// Keep the combat board 2D on narrow viewports. The live 3D renderer is desktop-only:
 // phone/tablet layouts need the larger original character silhouettes and avoid WebGL
 // context loss, GPU pressure, and tiny perspective models in the stacked battlefield.
if(window.matchMedia?.("(max-width: 900px)")?.matches){
 console.info("Narrow combat viewport: using original 2D character art.");
}else{
 import("./combat-renderer.js").then(({mountBattleRenderer})=>mountBattleRenderer()).catch(error=>{
  console.warn("3D renderer unavailable; retaining original character art.",error);
  document.querySelector(".realtime-arena")?.remove();
  document.querySelectorAll(".fighter.has-realtime-model").forEach(node=>node.classList.remove("has-realtime-model"));
  document.querySelectorAll(".fighter-art svg").forEach(svg=>svg.style.opacity="1");
 });
}
