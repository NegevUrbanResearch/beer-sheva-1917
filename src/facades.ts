import * as T from 'three'
import { noise, reliefNormal } from './relief'
import type { Building, Height } from './world'

export const finishes = {
  plain: { shutters: [0x6e5540, 0x665747, 0x554333], coping: 0xc4ac89, parapet: 0.13 },
  round: { shutters: [0x536455, 0x735138, 0x526165], coping: 0xe4cda8, parapet: 0.39 },
  lintel: { shutters: [0x455e61, 0x626f5d, 0x7c5c47], coping: 0xe8d6b7, parapet: 0.58 },
} satisfies Record<NonNullable<Building['inferredFacade']>, { shutters: number[], coping: number, parapet: number }>

const stone = `
  float fine = grain(p * 86.) * (1. - smoothstep(.005,.027,pixel));
  float chip = grain(p * 17.) * (1. - smoothstep(.03,.12,pixel));
  float streaks = grain(p * vec2(2.8,.63));
  float wash = smoothstep(-.2,.43,grain(p * .31) + streaks * .42);
  vec2 block = p * vec2(1.42,3.27) + chip * .058 + fine * .024;
  vec2 aa = max(fwidth(block) * .55,vec2(.002));
  float row = seed(vec2(floor(block.y),9.));
  block.x = block.x * (.87 + .33 * row) + row * 9.;
  vec2 edge = min(fract(block),1. - fract(block));
  vec2 gap = vec2(.013,.03) * (1. + chip * .95);
  vec2 slab = smoothstep(gap - aa,gap + aa,edge);
  float rock = (seed(floor(block)) - .5) * (1. - smoothstep(.1,.45,pixel));
  float joint = (1. - slab.x * slab.y) * (1. - smoothstep(.04,.19,pixel));
  float exposed = 1. - wash * .76;
  diffuseColor.rgb *= 1. + .23 * streaks + .29 * chip + .36 * fine + .18 * wash
                      + exposed * (rock * vec3(.29,.33,.39) - .46 * joint);
  float relief = .012 * chip + .003 * fine - exposed * .014 * joint;
`

const boards = `
  float plank = p.x * 6.;
  float joint = 1. - smoothstep(.013,.036 + pixel * 3.,abs(fract(plank) - .5));
  float grainLine = grain(p * vec2(86.,3.)) * (1. - smoothstep(.005,.04,pixel));
  float stain = grain(p * vec2(14.,1.5));
  float tint = seed(vec2(floor(plank + .5),4.)) - .5;
  float fade = 1. - smoothstep(.015,.1,pixel);
  diffuseColor.rgb *= 1. + .45 * stain + .48 * grainLine + fade * (.43 * tint - .75 * joint);
  float relief = .0015 * grainLine - .005 * fade * joint;
`

export function surface(finish: 'stone' | 'limestone' | 'boards') {
  const material = new T.MeshLambertMaterial()
  material.customProgramCacheKey = () => finish
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 faceUV;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
          #include <begin_vertex>
          vec3 world = (instanceMatrix * vec4(position,1.)).xyz;
          vec3 n = normalize(mat3(instanceMatrix) * normal);
          faceUV = abs(n.y) > .7 ? world.xz : vec2(dot(world.xz,vec2(n.z,-n.x)),world.y);
        `,
      )
    shader.fragmentShader =
      'varying vec2 faceUV;\n' + noise +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
          #include <color_fragment>
          vec2 p = faceUV * ${finish === 'limestone' ? 'vec2(1.35, 1.48)' : '1.'};
          float pixel = length(fwidth(p));
          ${finish === 'boards' ? boards : stone}
        `,
      ).replace('#include <normal_fragment_maps>', reliefNormal)
  }
  return material
}

export function footprintShade(height: Height) {
  const vertices: number[] = [], opacity: number[] = [], indices: number[] = []

  function add(x: number, z: number, width: number, depth: number, bearing = 0) {
    for (let side = 0; side < 4; side++) {
      const angle = bearing - side * Math.PI / 2
      const c = Math.cos(angle), s = Math.sin(angle)
      const length = side % 2 ? depth : width
      const edge = (side % 2 ? width : depth) / 2
      const steps = Math.ceil(length / 1.5)
      for (let i = 0; i <= steps; i++) {
        const k = vertices.length / 3
        for (const offset of [0, 0.85]) {
          const u = (i / steps - 0.5) * (length + 2 * offset)
          const v = edge + offset
          const a = x + c * u - s * v, b = z + s * u + c * v
          vertices.push(a, height(a, b) + 0.014, b)
          opacity.push(offset === 0 ? 0.21 : 0)
        }
        if (i < steps) indices.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
      }
    }
  }

  function draw(parent: T.Object3D) {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    geometry.setAttribute('occlusion', new T.Float32BufferAttribute(opacity, 1))
    geometry.setIndex(indices)
    // Black contact shading works in either color space. Sharing the program
    // across direct and HDR draws also keeps the same camera uniforms current.
    const mesh = new T.Mesh(geometry, new T.RawShaderMaterial({
      glslVersion: T.GLSL3, transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
      vertexShader: `
        uniform mat4 projectionMatrix, viewMatrix, modelMatrix;
        in vec3 position;
        in float occlusion;
        out float shade;
        void main() {
          vec4 eye = viewMatrix * modelMatrix * vec4(position, 1.);
          shade = occlusion * (1. - smoothstep(65., 450., -eye.z));
          gl_Position = projectionMatrix * eye;
        }`,
      fragmentShader: `
        precision highp float;
        uniform float logDepthBufFC;
        in float shade;
        out vec4 color;
        void main() {
          gl_FragDepth = log2(1. + 1. / gl_FragCoord.w) * logDepthBufFC * .5;
          color = vec4(0., 0., 0., shade);
        }`,
    }))
    mesh.name = 'contact'
    parent.add(mesh)
  }

  return { add, draw }
}
