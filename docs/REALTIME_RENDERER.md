# Realtime 2.5D combat renderer

## Scope
A WebGL presentation layer for the isolated combat preview. Combat engine, party state, character kits, planning UI and resolution remain unchanged. Existing SVG character artwork is retained as a fallback if WebGL or Three.js cannot load.

## Pipeline
- Three.js with ACES Filmic tone mapping, soft shadow maps and Unreal Bloom.
- Runtime procedural normal and roughness textures on physical materials.
- Stylized subsurface approximation through transmission, thickness and sheen.
- Directional key light, cool rim lighting, hemisphere fill and colored point lights.
- Reflector-based planar stage reflection, animated water-caustics shader, raymarched volumetric fog and atmospheric haze particles.
- Emissive cores/halos and procedurally assembled original 3D puppet silhouettes keyed to fighter names.

## Limits
This is a procedural 3D prototype, not final authored character sculpting. Characters have deterministic palette/shape variation, but bespoke anatomy, clothing, facial design, skeletal animation and hand-authored texture atlases remain future art production. SSS is approximated with physical-material transmission/thickness/sheen, not a dedicated screen-space diffusion pass. Caustics are stylized. Mobile performance and iOS Safari compatibility require physical-device profiling and are not yet validated.
