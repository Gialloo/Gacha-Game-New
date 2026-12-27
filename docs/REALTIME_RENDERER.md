# Realtime 2.5D combat renderer

## Scope
A WebGL presentation layer for the isolated combat preview. Combat engine, party state, character kits, planning UI and resolution remain unchanged. Existing SVG character artwork is retained as a fallback if WebGL or Three.js cannot load.

## Rendering pipeline
- Three.js with ACES Filmic tone mapping, soft directional shadows, SSAO and Unreal Bloom.
- Procedural PBR material set: normal, roughness, metalness and erosion/wear maps; clearcoat, sheen and Fresnel rim response.
- Animated stage wave shader layered with planar reflection and water-caustics shader.
- Atmospheric scattering sky gradient, ray-marched volumetric cloud layer, ray-marched local fog and atmospheric haze particles.
- Motion blur via temporal afterimage, activated only while a fighter is in strike/stagger motion; disabled for reduced-motion preference.
- Final color-grade pass for saturation, contrast, warm highlights and vignette.
- Emissive cores/halos and procedurally assembled original 3D puppet silhouettes keyed to fighter names.

## Performance and validation
The renderer caps device pixel ratio at 1.35 and uses bounded cloud raymarch steps. The visual effects remain presentation-only and do not alter combat state or timing. Automated checks validate JavaScript syntax and existing combat tests; they do not prove GPU shader compilation, frame rate, visual quality or iOS Safari compatibility. Physical-device profiling is still required.

## Limits
This is a procedural 3D prototype, not final authored character sculpting. Characters have deterministic palette/shape variation, but bespoke anatomy, clothing, facial design, skeletal animation and hand-authored texture atlases remain future art production. Subsurface scattering remains approximated rather than a dedicated screen-space diffusion pass. Volumetric clouds and atmospheric scattering are stylized real-time approximations, not a physically complete atmospheric renderer.
