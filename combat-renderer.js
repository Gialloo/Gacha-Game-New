import * as THREE from "three";
import {EffectComposer} from "three/addons/postprocessing/EffectComposer.js";
import {RenderPass} from "three/addons/postprocessing/RenderPass.js";
import {SSAOPass} from "three/addons/postprocessing/SSAOPass.js";
import {UnrealBloomPass} from "three/addons/postprocessing/UnrealBloomPass.js";
import {AfterimagePass} from "three/addons/postprocessing/AfterimagePass.js";
import {ShaderPass} from "three/addons/postprocessing/ShaderPass.js";
import {Reflector} from "three/addons/objects/Reflector.js";

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};
const palette=["#a94e55","#6e879d","#9b7958","#718c78","#a28baf","#c17a56","#6f9c9b","#9a8b70","#8d6178","#8e9b60"];

function maps(){
 const n=128,N=n*n,h=new Uint8Array(N),r=new Uint8Array(N),metal=new Uint8Array(N),erosion=new Uint8Array(N);
 let seed=0x5eed1234;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=y*n+x,v=rand(),grain=rand();
  h[i]=95+v*145;r[i]=105+grain*140;metal[i]=Math.max(0,Math.min(255,35+grain*95));
  const broad=Math.sin(x*.115+Math.sin(y*.071)*2.1)+Math.cos(y*.093-x*.037);
  const fine=Math.sin(x*.39+y*.27+grain*3.2);
  const worn=clamp((broad*.24+fine*.12+v*.48+.48)*255,0,255);
  erosion[i]=worn;
 }
 const normal=new Uint8Array(N*4),rough=new Uint8Array(N*4),metalness=new Uint8Array(N*4),wear=new Uint8Array(N*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=y*n+x,nx=(h[y*n+(x+n-1)%n]-h[y*n+(x+1)%n])/255,ny=(h[((y+n-1)%n)*n+x]-h[((y+1)%n)*n+x])/255,l=Math.hypot(nx,ny,1),o=i*4;
  normal[o]=((nx/l)*.5+.5)*255;normal[o+1]=((ny/l)*.5+.5)*255;normal[o+2]=255;normal[o+3]=255;
  rough[o]=rough[o+1]=rough[o+2]=r[i];rough[o+3]=255;
  metalness[o]=metalness[o+1]=metalness[o+2]=metal[i];metalness[o+3]=255;
  wear[o]=wear[o+1]=wear[o+2]=erosion[i];wear[o+3]=255;
 }
 const make=(data)=>{const t=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,2);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;};
 return{nm:make(normal),rm:make(rough),mm:make(metalness),er:make(wear)};
}

function mat(color,m,o={}){
 const material=new THREE.MeshPhysicalMaterial({
  color,roughness:o.rough??.48,metalness:o.metal??.16,
  normalMap:m.nm,normalScale:new THREE.Vector2(.24,.24),
  roughnessMap:m.rm,metalnessMap:m.mm,
  clearcoat:o.coat??.32,clearcoatRoughness:o.coatRough??.28,
  sheen:o.sheen??.4,sheenColor:new THREE.Color(color),
  thickness:o.thick??.8,transmission:o.trans??.025,
  envMapIntensity:1.15,side:THREE.DoubleSide
 });
 material.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace("#include <common>","#include <common>\nvarying vec2 vErosionUv;");
  shader.vertexShader=shader.vertexShader.replace("#include <uv_vertex>","#include <uv_vertex>\nvErosionUv = uv * 2.0;");
  shader.fragmentShader=shader.fragmentShader.replace("#include <common>","#include <common>\nvarying vec2 vErosionUv;\nuniform sampler2D uErosionMap;");
  shader.fragmentShader=shader.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\nfloat wearMask = texture2D(uErosionMap, vErosionUv).r;\nfloat erodedEdge = smoothstep(0.18, 0.72, wearMask);\ndiffuseColor.rgb *= mix(0.52, 1.06, erodedEdge);\nfloat rim = pow(1.0 - max(dot(normalize(vNormal), normalize(vViewPosition)), 0.0), 2.5);\nfloat grain = sin(vViewPosition.x * 43.0) * sin(vViewPosition.y * 37.0) * 0.012;\ndiffuseColor.rgb *= 1.0 + grain;\ndiffuseColor.rgb += vec3(0.24, 0.12, 0.10) * rim * 0.42;");
  shader.uniforms.uErosionMap={value:m.er};
 };
 material.customProgramCacheKey=()=>"packet-pbr-erosion-fresnel-v3";
 return material;
}

function limb(a,b,r,m){
 const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A);
 const o=new THREE.Mesh(new THREE.CapsuleGeometry(r,Math.max(.05,d.length()-2*r),4,8),m);
 o.position.copy(A.add(B).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
 o.castShadow=true;o.receiveShadow=true;return o;
}

function model(name,index,m){
 const seed=hash(name),c=new THREE.Color(palette[seed%palette.length]),g=new THREE.Group();
 const skin=mat(c,m,{sheen:.7,thick:1,coat:.38}),cloth=mat(new THREE.Color("#201b25").lerp(c,.24),m,{rough:.72,metal:.04}),metal=mat(new THREE.Color("#a28a70").lerp(c,.18),m,{rough:.28,metal:.78,coat:.7});
 const glow=new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:2.4,roughness:.25});
 const add=(geo,ma,x,y,z,sx=1,sy=1,sz=1)=>{const o=new THREE.Mesh(geo,ma);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;};
 add(new THREE.CapsuleGeometry(.43,.92,6,12),skin,0,1.72,0,1,.95,.72);
 add(new THREE.ConeGeometry(.68,1.65,7,1,true),cloth,0,1.02,-.08,1,.9,.72).rotation.x=Math.PI;
 add(new THREE.SphereGeometry(.34,16,12),skin,0,2.52,.04,.82,1.16,.82);
 add(new THREE.SphereGeometry(.27,12,10),metal,0,2.52,.3,.82,.56,.25);
 for(const side of [-1,1]){
  add(new THREE.SphereGeometry(.29,10,8),metal,side*.55,2.05,0,1,.72,.8);
  g.add(limb([side*.57,1.98,0],[side*.72,1.25,.04],.17,skin));
  add(new THREE.SphereGeometry(.16,10,8),cloth,side*.72,1.16,.06);
  g.add(limb([side*.22,.98,0],[side*.27,.22,.02],.19,cloth));
  add(new THREE.BoxGeometry(.34,.18,.52),metal,side*.27,.12,.12);
 }
 const core=add(new THREE.OctahedronGeometry(.2,1),glow,0,1.82,.38,.8,1.25,.55);
 for(let i=0;i<1+seed%3;i++){const horn=add(new THREE.ConeGeometry(.105,.58,7),metal,(i-(seed%3)/2)*.24,2.98,.02);horn.rotation.z=(i-.5)*-.34;}
 add(new THREE.BoxGeometry(.075,1.18,.13),glow,(seed%2?1:-1)*.92,1.72,.05).rotation.z=seed%2?-.18:.18;
 const halo=add(new THREE.TorusGeometry(.48,.025,6,32),glow,0,3.05,-.12);halo.rotation.x=Math.PI/2.5;
 g.userData={name,index,core,halo,pose:"idle"};return g;
}

const ColorGradeShader={
 uniforms:{tDiffuse:{value:null},saturation:{value:1.08},contrast:{value:1.06},warmth:{value:.035},vignette:{value:.22}},
 vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
 fragmentShader:"uniform sampler2D tDiffuse;uniform float saturation;uniform float contrast;uniform float warmth;uniform float vignette;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);vec3 col=(c.rgb-.5)*contrast+.5;float l=dot(col,vec3(.2126,.7152,.0722));col=mix(vec3(l),col,saturation);col.r+=warmth*(1.0-l*.35);col.b-=warmth*.42;float d=distance(vUv,vec2(.5));float shade=1.0-vignette*smoothstep(.28,.78,d);col*=shade;gl_FragColor=vec4(max(col,vec3(0.0)),c.a);}"
};

function makeAtmosphere(){
 return new THREE.Mesh(new THREE.SphereGeometry(58,32,20),new THREE.ShaderMaterial({
  side:THREE.BackSide,depthWrite:false,depthTest:false,
  vertexShader:"varying vec3 vWorld;void main(){vec4 w=modelMatrix*vec4(position,1.0);vWorld=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
  fragmentShader:"varying vec3 vWorld;void main(){vec3 ray=normalize(vWorld-cameraPosition);float horizon=1.0-abs(dot(ray,vec3(0.0,1.0,0.0)));float scatter=pow(max(horizon,0.0),3.2);float sun=pow(max(dot(ray,normalize(vec3(-.35,.72,.6))),0.0),22.0);vec3 zenith=vec3(.025,.025,.052);vec3 haze=vec3(.24,.19,.25);vec3 col=mix(zenith,haze,scatter*.82)+vec3(.25,.17,.12)*sun*.5;gl_FragColor=vec4(col,1.0);}"
 }));
}

function makeCloudVolume(){
 return new THREE.Mesh(new THREE.BoxGeometry(28,5.2,9),new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,depthTest:true,side:THREE.BackSide,
  uniforms:{time:{value:0}},
  vertexShader:"varying vec3 vWorld;void main(){vec4 w=modelMatrix*vec4(position,1.0);vWorld=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
  fragmentShader:"varying vec3 vWorld;uniform float time;float h3(vec3 p){p=fract(p*.1031);p+=vec3(dot(p,p.yzx+33.33));return fract((p.x+p.y)*p.z);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}void main(){vec3 ro=cameraPosition;vec3 rd=normalize(vWorld-ro);float endT=length(vWorld-ro);float alpha=0.0;vec3 cloud=vec3(.57,.53,.62);for(int i=0;i<12;i++){float t=(float(i)+.5)/12.0*endT;vec3 p=ro+rd*t;float bounds=step(-13.8,p.x)*step(p.x,13.8)*step(4.4,p.y)*step(p.y,9.6)*step(-13.8,p.z)*step(p.z,-4.2);float n=n3(p*.32+vec3(time*.012,0.0,-time*.009))*.65+n3(p*.78)*.35;float density=bounds*smoothstep(.48,.78,n)*.12;alpha+=(1.0-alpha)*density;}gl_FragColor=vec4(cloud,alpha);}"
 }));
}

export function mountBattleRenderer(){
 const arena=document.querySelector(".arena");if(!arena)return;
 const canvas=document.createElement("canvas");canvas.className="realtime-arena";canvas.setAttribute("aria-hidden","true");arena.prepend(canvas);
 let renderer;
 try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"high-performance"});}
 catch(e){canvas.remove();console.warn("WebGL unavailable; SVG fallback retained.",e);return;}
 const scene=new THREE.Scene();scene.background=new THREE.Color("#09080d");
 const camera=new THREE.OrthographicCamera(-7.5,7.5,5,-5,.1,100);camera.position.set(0,7.8,13.8);camera.lookAt(0,1.2,0);
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.35));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.outputColorSpace=THREE.SRGBColorSpace;
 const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));
 const ssao=new SSAOPass(scene,camera,800,450);ssao.kernelRadius=10;ssao.minDistance=.005;ssao.maxDistance=.12;composer.addPass(ssao);
 composer.addPass(new UnrealBloomPass(new THREE.Vector2(800,450),.58,.62,.78));
 const motionBlur=new AfterimagePass();motionBlur.uniforms.damp.value=.94;composer.addPass(motionBlur);
 const grade=new ShaderPass(ColorGradeShader);composer.addPass(grade);
 scene.add(makeAtmosphere());
 scene.add(new THREE.HemisphereLight("#b9b8d2","#171018",1.65));
 const key=new THREE.DirectionalLight("#f4d7b4",3.1);key.position.set(-4,9,7);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-11;key.shadow.camera.right=11;key.shadow.camera.top=9;key.shadow.camera.bottom=-4;key.shadow.bias=-.0002;key.shadow.radius=5;scene.add(key);
 const rim=new THREE.DirectionalLight("#8e9fc9",3.5);rim.position.set(5,5,-7);scene.add(rim);
 const red=new THREE.PointLight("#b34b57",26,13);red.position.set(-5,3,1);scene.add(red);
 const blue=new THREE.PointLight("#6888b0",24,13);blue.position.set(5,3,-1);scene.add(blue);
 const m=maps(),floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200),mat("#211d27",m,{rough:.23,metal:.48,coat:.9}));floor.rotation.x=-Math.PI/2;floor.position.y=-.06;floor.receiveShadow=true;scene.add(floor);
 const mirror=new Reflector(new THREE.PlaneGeometry(17,12),{clipBias:.004,textureWidth:512,textureHeight:512,color:0x77717c});mirror.rotation.x=-Math.PI/2;mirror.position.y=-.045;mirror.material.transparent=true;mirror.material.opacity=.24;scene.add(mirror);
 const waveField=new THREE.Mesh(new THREE.PlaneGeometry(17,12,48,32),new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{time:{value:0}},
  vertexShader:"uniform float time;varying vec2 vUv;varying float vWave;void main(){vUv=uv;vec3 p=position;float a=sin(p.x*1.35+time*1.1)*.035+cos(p.y*1.8-time*.82)*.025;p.z+=a;vWave=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}",
  fragmentShader:"varying vec2 vUv;varying float vWave;uniform float time;void main(){float crest=smoothstep(.018,.055,abs(vWave));float ripple=sin(vUv.x*62.0+time*1.8)*sin(vUv.y*47.0-time*1.3);float alpha=.045+crest*.10+max(0.0,ripple)*.035;gl_FragColor=vec4(.34,.51,.65,alpha);}"
 }));waveField.rotation.x=-Math.PI/2;waveField.position.y=-.018;scene.add(waveField);
 const caustics=new THREE.Mesh(new THREE.PlaneGeometry(17,12),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0}},vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",fragmentShader:"varying vec2 vUv;uniform float time;float wave(vec2 p){return sin(p.x*19.0+time*.7)*cos(p.y*14.0-time*.55)+sin((p.x+p.y)*27.0-time*.4);}void main(){float c=pow(max(0.0,wave(vUv*2.0)*.5+.5),12.0);gl_FragColor=vec4(.32,.56,.72,c*.16);}"}));caustics.rotation.x=-Math.PI/2;caustics.position.y=-.012;scene.add(caustics);
 const platform=new THREE.Mesh(new THREE.CylinderGeometry(7.7,8.2,.16,64,1,true),new THREE.MeshPhysicalMaterial({color:"#30212b",metalness:.68,roughness:.34,clearcoat:.4,side:THREE.DoubleSide}));platform.position.y=-.01;platform.receiveShadow=true;scene.add(platform);
 const ringMat=new THREE.MeshBasicMaterial({color:"#c18b67",transparent:true,opacity:.32});for(const radius of [5.1,6.6]){const ring=new THREE.Mesh(new THREE.TorusGeometry(radius,.012,6,128),ringMat);ring.rotation.x=Math.PI/2;ring.position.y=.08;scene.add(ring);}
 const cloudVolume=makeCloudVolume();cloudVolume.position.set(0,7,-9);cloudVolume.renderOrder=1;scene.add(cloudVolume);
 const fogVolume=new THREE.Mesh(new THREE.BoxGeometry(17,6.4,11),new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,side:THREE.BackSide,uniforms:{time:{value:0}},vertexShader:"varying vec3 vWorldPosition;void main(){vec4 world=modelMatrix*vec4(position,1.0);vWorldPosition=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}",fragmentShader:"varying vec3 vWorldPosition;uniform float time;float field(vec3 p){return sin(p.x*1.17+time*.12)*sin(p.z*1.43-time*.09)+sin((p.x+p.y+p.z)*.73);}void main(){vec3 ro=cameraPosition;vec3 rd=normalize(vWorldPosition-ro);float endT=length(vWorldPosition-ro);float alpha=0.0;for(int i=0;i<20;i++){float t=(float(i)+.5)/20.0*endT;vec3 p=ro+rd*t;float inside=step(-8.6,p.x)*step(p.x,8.6)*step(-.8,p.y)*step(p.y,5.6)*step(-5.6,p.z)*step(p.z,5.6);float n=field(p)*.5+.5;float density=inside*smoothstep(.22,.86,n)*.028;alpha+=(1.0-alpha)*density;}gl_FragColor=vec4(.34,.30,.39,alpha);}"}));fogVolume.position.set(0,2.4,0);fogVolume.renderOrder=2;scene.add(fogVolume);
 const haze=new THREE.Group();scene.add(haze);for(let i=0;i<24;i++){const p=new THREE.Sprite(new THREE.SpriteMaterial({color:i%2?"#8e687f":"#66839a",transparent:true,opacity:.055,depthWrite:false}));p.position.set((Math.random()-.5)*17,.35+Math.random()*2.5,(Math.random()-.5)*7);p.scale.set(1.2+Math.random()*2,.45+Math.random()*.7,1);haze.add(p);}
 let w=1,h=1;const fighters=new Map();
 const resize=()=>{const r=arena.getBoundingClientRect();w=Math.max(1,r.width);h=Math.max(1,r.height);renderer.setSize(w,h,false);composer.setSize(w,h);const hh=5.1,hw=hh*w/h;camera.left=-hw;camera.right=hw;camera.top=hh;camera.bottom=-hh;camera.updateProjectionMatrix();};
 const ro=new ResizeObserver(resize);ro.observe(arena);resize();
 function sync(){
  const nodes=[...arena.querySelectorAll(".fighter[data-unit]")],seen=new Set(),rect=arena.getBoundingClientRect(),hw=5.1*w/h;
  nodes.forEach((node,i)=>{
   const id=node.dataset.unit;seen.add(id);const name=node.querySelector(".fighter-name")?.textContent?.trim()||id;let item=fighters.get(id);
   if(!item){const g=model(name,i,m);scene.add(g);item={g,seed:hash(name)};fighters.set(id,item);}
   const art=node.querySelector(".fighter-art")||node,b=art.getBoundingClientRect(),ally=node.classList.contains("ally");
   item.g.position.x=((b.left+b.width/2-rect.left)/w-.5)*2*hw;item.g.position.z=ally?1.1:-1.1;
   item.g.scale.setScalar(clamp(b.height/h*2.85,1.45,3.25));item.g.rotation.y=ally?Math.PI/2:-Math.PI/2;
   item.g.visible=!node.classList.contains("dead");
   item.g.userData.pose=node.classList.contains("pose-stagger")?"stagger":node.classList.contains("pose-victory")?"victory":node.classList.contains("pose-defeat")?"defeat":node.classList.contains("pose-guard")?"guard":node.classList.contains("pose-strike")?"strike":"idle";
   node.classList.add("has-realtime-model");
  });
  for(const[id,v]of fighters)if(!seen.has(id)){scene.remove(v.g);fighters.delete(id);}
 }
 const clock=new THREE.Clock();let raf=0;
 function animate(){
  raf=requestAnimationFrame(animate);const t=reducedMotion?0:clock.getElapsedTime();sync();
  caustics.material.uniforms.time.value=reducedMotion?0:t;waveField.material.uniforms.time.value=reducedMotion?0:t;fogVolume.material.uniforms.time.value=reducedMotion?0:t;cloudVolume.material.uniforms.time.value=reducedMotion?0:t;
  let activeMotion=false;
  for(const v of fighters.values()){
   const g=v.g,p=g.userData.pose,phase=reducedMotion?0:t*1.7+(v.seed%100)*.07;
   if(p==="strike"||p==="stagger")activeMotion=true;
   g.position.y=p==="victory"?Math.sin(t*4)*.08:p==="stagger"?-.16:Math.sin(phase)*.045;
   g.rotation.z=p==="stagger"?.19*Math.sin(t*9):p==="defeat"?-.6:p==="strike"?-.12*Math.sin(t*12):0;
   g.rotation.x=p==="guard"?-.12:0;g.userData.core.material.emissiveIntensity=2+Math.sin(phase*1.7)*.8;g.userData.halo.rotation.z=t*.22;
  }
  motionBlur.uniforms.damp.value=activeMotion&&!reducedMotion?0.84:0.0;
  if(!reducedMotion)haze.children.forEach((p,i)=>{p.position.x+=Math.sin(t*.16+i)*.0018;p.material.opacity=.035+Math.sin(t*.5+i)*.02;});
  composer.render();
 }
 const atmosphere=scene.children.find(o=>o.material?.fragmentShader?.includes("float horizon"));if(atmosphere)atmosphere.renderOrder=-100;
 const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)").matches;
 if(reducedMotion){motionBlur.enabled=false;waveField.material.uniforms.time.value=0;cloudVolume.material.uniforms.time.value=0;fogVolume.material.uniforms.time.value=0;}
 animate();
  let disposed=false;
  const dispose=({restoreSprites=false}={})=>{
   if(disposed)return;disposed=true;cancelAnimationFrame(raf);ro.disconnect();
   try{composer.dispose();}catch{}
   try{renderer.dispose();}catch{}
   for(const t of [m.nm,m.rm,m.mm,m.er]){try{t.dispose();}catch{}}
   if(restoreSprites){canvas.remove();arena.querySelectorAll(".fighter.has-realtime-model").forEach(node=>node.classList.remove("has-realtime-model"));}
  };
  canvas.addEventListener("webglcontextlost",event=>{
   event.preventDefault();
   console.warn("WebGL context lost; reverting to original character art.");
   dispose({restoreSprites:true});
  },{once:true});
  window.addEventListener("pagehide",()=>dispose(),{once:true});
 console.info("Advanced renderer active: erosion noise, PBR maps, animated wave field, atmospheric scattering, volumetric clouds, motion blur, color grading, SSAO, bloom and ACES.");
}
