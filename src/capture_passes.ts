import * as T from 'three'
import { civicGarden } from './garden'
import type { Terrain } from './world'

// Display bytes, also read as JSON by tools/photo_diff.py.
export const PALETTE = {
  "sky": [152, 205, 255],
  "terrain": [186, 157, 111],
  "road": [105, 100, 118],
  "building_wall": [245, 216, 169],
  "roof": [185, 65, 58],
  "vegetation": [56, 145, 72],
  "railway_bridge": [90, 56, 114],
  "fence_wall": [240, 147, 42],
  "activity_prop": [220, 54, 148],
  "water": [24, 96, 211],
  "monument": [49, 219, 194]
} as const

type Category = keyof typeof PALETTE

export function diagnosticMode() {
  const mode = new URLSearchParams(location.search).get('capture')
  return mode === 'semantic' || mode === 'depth' ? mode : undefined
}

const vertexShader = `
  #include <common>
  #include <morphtarget_pars_vertex>
  #include <skinning_pars_vertex>
  #include <logdepthbuf_pars_vertex>
  varying vec3 world;
  varying float depthM, water;
  varying vec2 cutoutUv;
  void main() {
    cutoutUv = uv;
    #include <skinbase_vertex>
    #include <begin_vertex>
    #include <morphtarget_vertex>
    #include <skinning_vertex>
    #include <project_vertex>
    #include <logdepthbuf_vertex>
    depthM = -mvPosition.z;
    vec4 p = vec4(transformed, 1.);
    #ifdef USE_INSTANCING
      p = instanceMatrix * p;
    #endif
    world = (modelMatrix * p).xyz;
    // The GLB includes the basin surface in the stone mesh (see planting.ts).
    water = abs(position.y - .41) < .0001 && normal.y > .99 ? 1. : 0.;
  }
`

// Positive camera-axis depth, rounded to millimetres, high byte first.
// Zero is sky. 0xffffff denotes saturation at 16,777.215 m (far horizon).
const depth = `
  float mm = min(16777215., floor(depthM * 1000. + .5));
  vec3 bytes = mod(floor(mm / vec3(65536., 256., 1.)), 256.);
  gl_FragColor = vec4(bytes / 255., 1.);
`

function rgb(category: Category) {
  return `(vec3(${PALETTE[category].join(',')}) / 255.)`
}

function semantic(category: Category) {
  // Roads share the terrain mesh. Use the same plan mask as landscape.ts,
  // without its noisy edge displacement. Roof includes upward masonry caps.
  const classification: Partial<Record<Category, string>> = {
    terrain: `
      vec2 uv = world.xz / (2. * extent) + .5;
      if (all(lessThan(abs(uv - .5), vec2(.5))) && texture2D(surfaceMask, uv).r >= .5)
        label = ${rgb('road')};
    `,
    building_wall: `
      vec3 face = normalize(cross(dFdx(world), dFdy(world)));
      if (face.y > .6) label = ${rgb('roof')};
    `,
    monument: `if (water > .5) label = ${rgb('water')};`,
    // The late memorial, steps and boundary wall share instanced batches.
    fence_wall: `if (distance(world.xz, garden) < 4.1) label = ${rgb('monument')};`,
  }
  return `
    vec3 label = ${rgb(category)};
    ${classification[category] ?? ''}
    gl_FragColor = vec4(label, 1.);
  `
}

export function capturePass(mode: 'semantic' | 'depth', scene: T.Scene, { world, surface }: Terrain) {
  scene.background = mode === 'depth'
    ? new T.Color(0)
    : new T.Color(...PALETTE.sky).multiplyScalar(1 / 255).convertSRGBToLinear()
  scene.fog = null
  const { x, z } = civicGarden(world)
  const materials = new Map<string, T.ShaderMaterial>()
  function material(category: Category, original: T.Material) {
    const { side, alphaTest } = original
    const cutout = alphaTest && original instanceof T.MeshLambertMaterial ? original.map : null
    const key = (mode === 'depth' ? String(side) : category + side) + (cutout ? original.uuid : '')
    const existing = materials.get(key)
    if (existing) return existing
    const flat = new T.ShaderMaterial({
      side, toneMapped: false,
      uniforms: {
        extent: { value: world.extent }, surfaceMask: { value: surface },
        garden: { value: new T.Vector2(x, z) },
        cutout: { value: cutout }, threshold: { value: alphaTest },
      },
      vertexShader,
      fragmentShader: `
        #include <logdepthbuf_pars_fragment>
        varying vec3 world;
        varying float depthM, water;
        varying vec2 cutoutUv;
        uniform sampler2D cutout;
        uniform float threshold;
        uniform sampler2D surfaceMask;
        uniform float extent;
        uniform vec2 garden;
        void main() {
          ${cutout ? 'if (texture2D(cutout, cutoutUv).a < threshold) discard;' : ''}
          #include <logdepthbuf_fragment>
          ${mode === 'depth' ? depth : semantic(category)}
        }
      `,
    })
    materials.set(key, flat)
    return flat
  }

  // Record ownership as each generator finishes. Some GLBs move under
  // the activity group later, so resolve the final hierarchy only once.
  const roots = new Map<T.Object3D, Category>()
  let start = 0
  function mark(category: Category) {
    for (; start < scene.children.length; start++) roots.set(scene.children[start], category)
  }

  function apply(gravel: T.InstancedMesh[], fountain: T.Group | undefined, collect: (m: T.Material) => void) {
    if (fountain) roots.set(fountain, 'monument')
    for (const tile of gravel) roots.set(tile, 'road')
    for (const root of scene.children) {
      const group = roots.get(root) ?? 'activity_prop'
      root.traverse(mesh => {
        if (mesh instanceof T.Points) mesh.visible = false // Steam has no solid surface.
        if (!(mesh instanceof T.Mesh)) return
        const replace = (original: T.Material) => {
          collect(original)
          // Pedestrians reset contact-shadow visibility every frame.
          if (original.transparent && !original.depthWrite) mesh.layers.disableAll()
          let category = group
          if (mesh.name === 'vegetation') category = 'vegetation'
          else if (mesh.name === 'trough-water') category = 'water'
          else if (group === 'fence_wall' && mesh.geometry instanceof T.IcosahedronGeometry) category = 'terrain'
          return material(category, original)
        }
        mesh.material = Array.isArray(mesh.material) ? mesh.material.map(replace) : replace(mesh.material)
      })
    }
  }
  return { mark, apply }
}
