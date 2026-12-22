import * as T from 'three'
import { random, type Terrain } from './world'

function noiseTexture() {
  const rng = random(321)
  const pixels = new Uint8Array(512 * 512)
  for (let i = 0; i < pixels.length; i++) pixels[i] = rng() * 256
  const t = new T.DataTexture(pixels, 512, 512, T.RedFormat)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.minFilter = T.LinearMipmapLinearFilter
  t.magFilter = T.LinearFilter
  t.generateMipmaps = t.needsUpdate = true
  return t
}

const ground = `
  vec2 p = vGround;
  vec2 uv = p/(extent*2.)+.5;
  float fine = texture2D(grain,p/7.3).r;
  float grit = texture2D(grain,p/1.74).r;
  float dust = texture2D(grain,p/61.).r;
  float patches = texture2D(grain,p/622.).r;
  float hills = texture2D(grain,p/10600.).r;
  float wide = texture2D(grain,p/69900.).r;
  vec4 area = texture2D(survey,uv + ((patches-.5)*.53+(dust-.5)*.26)/extent);
  vec3 mask = area.rgb;
  mask *= 1.-smoothstep(.48,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
  float road = smoothstep(.06,.9,mask.r);
  float grass = smoothstep(.41,.75, .32*patches + .3*hills + .38*wide + .11*dust - .05);
  vec3 sand = mix(vec3(.51,.37,.236),vec3(.21,.223,.101),grass);
  sand = mix(sand,vec3(.51,.411,.294),mask.g*(.9+.1*dust));
  sand = mix(sand,vec3(.16,.198,.064),mask.b);
  sand = mix(sand,vec3(.565,.455,.331),road*.98);
  float wear = (1.-mask.r) * road * .17;
  float tone = .985 - wear + (fine-.5)*.39 + (grit-.5)*.34 + (dust-.5)*.29 + (patches-.5)*.17 + (hills-.5)*.12;
  tone *= mix(1.,area.a,smoothstep(65.,125.,length(cameraPosition.xz-p)+max(cameraPosition.y-55.,0.)));
  diffuseColor.rgb = sand * tone * (1. - .14*smoothstep(.81,.95,grit));
`

export function landscape(scene: T.Scene, { world, heights, surface }: Terrain) {
  const grain = noiseTexture()
  const axis = world.axis,
    n = axis.length
  const mesh = new T.PlaneGeometry(1, 1, n - 1, n - 1)
  const pos = mesh.getAttribute('position')
  for (let i = 0; i < heights.length; i++)
    pos.setXYZ(i, axis[i % n], heights[i] / 100, axis[Math.floor(i / n)])
  mesh.computeVertexNormals()
  const mat = new T.MeshLambertMaterial()
  surface.flipY = false
  surface.anisotropy = 4
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      survey: { value: surface },
      grain: { value: grain },
      extent: { value: world.extent },
    })
    s.vertexShader =
      'varying vec2 vGround;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround=position.xz;')
    s.fragmentShader =
      'varying vec2 vGround; uniform sampler2D grain, survey; uniform float extent;\n' +
      s.fragmentShader.replace('#include <map_fragment>', ground)
  }
  const land = new T.Mesh(mesh, mat)
  land.receiveShadow = true
  scene.add(land)
  const haze = new T.Color(0xe6d8c2)
  scene.fog = new T.FogExp2(haze, 0.00036)
  const sky = new T.Mesh(
    new T.SphereGeometry(7500, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthTest: false,
      depthWrite: false,
      uniforms: { grain: { value: grain }, haze: { value: haze } },
      vertexShader: `varying vec3 ray;
      void main(){ray=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 ray; uniform sampler2D grain; uniform vec3 haze;
      float n(vec2 p){return texture2D(grain,p/512.).r;}
      void main(){
        vec3 r=normalize(ray);
        float y=max(0.,r.y);
        vec3 sun=normalize(vec3(-.46,.5,.725));
        float s=max(0.,dot(r,sun));
        vec3 col=mix(haze,vec3(.12,.375,.70),1.-exp(-4.4*y));
        vec2 p=r.xz/(y+.03)*2.45;
        float clouds=n(p)*.5+n(p*3.)*.25+n(p*7.)*.14+n(p*15.)*.07+n(p*33.)*.04;
        col=mix(col,vec3(.99,.94,.86),smoothstep(.565,.75,clouds)*smoothstep(.03,.27,y)*.76);
        col+=vec3(1.,.83,.57)*(.21*pow(s,7.)+.66*pow(s,110.)+3.*pow(s,3000.));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  sky.renderOrder = -1
  scene.add(sky)
  const sun = new T.DirectionalLight(0xffe3bb, 3.18)
  sun.castShadow = true
  sun.shadow.autoUpdate = false
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.068
  sun.shadow.bias = -0.00016
  Object.assign(sun.shadow.camera, { left: -112, right: 112, top: 112, bottom: -112, near: 3, far: 560 })
  sun.shadow.camera.updateProjectionMatrix()
  scene.add(sun, sun.target, new T.HemisphereLight(0xdceaff, 0xe1b888, 1.18))
  return (camera: T.Camera) => {
    sky.position.copy(camera.position)
    const p = camera.position
    const x = Math.round(p.x / 20) * 20,
      z = Math.round(p.z / 20) * 20
    if (sun.target.position.x !== x || sun.target.position.z !== z || !sun.shadow.map) {
      sun.target.position.set(x, 5, z)
      sun.position.set(x - 115, 130, z + 181.25)
      sun.shadow.needsUpdate = true
    }
  }
}
