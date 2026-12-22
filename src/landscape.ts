import * as T from 'three'
import { groundUniforms } from './ground'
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
  vec2 q = mat2(.8,.6,-.6,.8)*p;
  float fine = texture2D(grain,q/6.1).r;
  float grit = texture2D(grain,p/19.7).r;
  float dust = texture2D(grain,q/77.).r;
  float clods = texture2D(grain,p/212.).r;
  float patches = texture2D(grain,q/790.).r;
  float hills = texture2D(grain,p/10600.).r;
  float wide = texture2D(grain,p/69900.).r;
  vec2 drift = vec2(patches-.5,clods-.5);
  vec4 area = texture2D(survey,uv + (drift*.37+(dust-.5)*.11)/extent);
  vec2 local = (p-town.xy)/town.z;
  vec2 detail = texture2D(street,local + drift*.14/town.z).rg;
  detail *= 1.-smoothstep(.46,.5,max(abs(local.x-.5),abs(local.y-.5)));
  float wall = (1.-detail.r)*16.;
  float yard = 1.-smoothstep(2.,15.,wall+drift.x*4.);
  vec3 mask = area.rgb;
  mask *= 1.-smoothstep(.48,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
  float road = smoothstep(.04,.91,mask.r + (dust-.5)*.09);
  float grass = smoothstep(.42,.75,.24*patches + .3*hills + .36*wide + .16*clods + .1*dust - .08);
  vec3 sand = mix(vec3(.46,.336,.224),vec3(.215,.226,.104),grass*(1.-.92*yard));
  sand = mix(sand,vec3(.481,.383,.277),yard*.72);
  sand = mix(sand,vec3(.63,.527,.387),mask.g*(.9+.1*dust));
  sand = mix(sand,vec3(.186,.189,.086),mask.b*(.75+.25*clods));
  vec2 offset = p - garden.xy;
  vec2 bed = abs(mat2(garden.z, -garden.w, garden.w, garden.z) * offset);
  float path = min(min(bed.x,bed.y),abs(length(bed)-14.5));
  float insideBed = 1.-smoothstep(24.1,24.7,max(bed.x*.96,bed.y));
  float edge = path + (dust-.5)*.29 + (clods-.5)*.21;
  float planted = max(1.-smoothstep(2.5,2.75,length(bed)),smoothstep(.92,1.4,edge));
  vec3 earth = mix(vec3(.157,.109,.068),vec3(.119,.151,.056),smoothstep(.26,.81,patches+.32*drift.y));
  vec3 planting = mix(vec3(.59,.458,.295),earth,planted);
  sand = mix(sand,planting,insideBed);
  vec2 court = mat2(mosque.z, -mosque.w, mosque.w, mosque.z) * (p - mosque.xy);
  float border = max(abs(court.y-11.3)-3.1,min(abs(court.x+3.),abs(court.x-16.))-6.);
  float gate = abs(court.x - 7.45 + .13*(court.y-8.) + drift.x*.76);
  float approach = (1.-smoothstep(.65,2.6,gate+drift.y*.43))*(1.-smoothstep(6.,14.,abs(court.y-17.)));
  sand = mix(sand,vec3(.563,.445,.304),max(approach,road));
  sand = mix(sand,earth,1.-smoothstep(-.21,.1,border));
  float verge = 4.*road*(1.-road);
  float tracks = smoothstep(.44,.91,detail.g+.16*(dust-.5)) * (.096+.23*patches);
  float chips = texture2D(gravel,p/5.8).r-.502;
  float stones = texture2D(gravel,(p+drift*.046)/11.3).r-.502;
  float scatter = .74+.64*clods+.54*verge-.23*road-.32*approach;
  float tone = 1.-verge*.19-tracks + (chips*1.35+stones*1.12)*scatter;
  tone *= 1.-.35*exp(-abs(border)*3.2)-.23*insideBed*exp(-abs(edge-1.24)*4.);
  tone *= 1.-.24*smoothstep(.32,.81,clods+.45*drift.x)*verge;
  float relief = (.003*grit+.009*dust+.008*chips+.014*stones)*scatter-.068*tracks;
  tone += (fine-.5)*.35 + (grit-.5)*.29 + (dust-.5)*.28 + (clods-.5)*.21 + (patches-.5)*.18 + (hills-.5)*.11;
  tone *= 1. - .53 * mask.g * (1.-mask.g) - .18 * mask.g * (1.-smoothstep(.28,.52,patches));
  tone *= 1.-.38*exp(-wall*3.6)-.16*exp(-wall*.65);
  tone *= mix(1.,area.a,smoothstep(65.,125.,length(cameraPosition.xz-p)+max(cameraPosition.y-55.,0.)));
  diffuseColor.rgb = sand * max(.18,tone);
`

export function landscape(scene: T.Scene, { world, heights, surface }: Terrain) {
  const grain = noiseTexture()
  const detail = groundUniforms(world)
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
      ...detail,
      survey: { value: surface },
      grain: { value: grain },
      extent: { value: world.extent },
    })
    s.vertexShader =
      'varying vec2 vGround;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround=position.xz;')
    s.fragmentShader =
      'varying vec2 vGround; uniform sampler2D grain, survey, street, gravel; uniform vec3 town; uniform vec4 garden, mosque; uniform float extent;\n' +
      s.fragmentShader.replace('#include <map_fragment>', ground).replace(
        '#include <normal_fragment_maps>',
        `
        vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
        vec3 slope = dFdx(relief) * cross(dy, normal) + dFdy(relief) * cross(normal, dx);
        float areaScale = dot(dx, cross(dy, normal));
        normal = normalize(normal - slope * sign(areaScale) / max(abs(areaScale), 1e-8));
        `,
      )
  }
  const land = new T.Mesh(mesh, mat)
  land.receiveShadow = true
  scene.add(land)
  const haze = new T.Color(0xe6d8c2)
  const fog = new T.FogExp2(haze, 0.00036)
  scene.fog = fog
  const sunlight = new T.Vector3(...world.sun)
  const sky = new T.Mesh(
    new T.SphereGeometry(7500, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthTest: false,
      depthWrite: false,
      uniforms: { grain: { value: grain }, haze: { value: haze }, sunDirection: { value: sunlight } },
      vertexShader: `varying vec3 ray;
      void main(){ray=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 ray; uniform sampler2D grain; uniform vec3 haze, sunDirection;
      float n(vec2 p){return texture2D(grain,p/512.).r;}
      void main(){
        vec3 r=normalize(ray);
        float y=max(0.,r.y);
        vec3 sun=normalize(sunDirection);
        float s=max(0.,dot(r,sun));
        vec3 col=mix(haze,vec3(.092,.304,.59),1.-exp(-4.1*y));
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
  const sun = new T.DirectionalLight(0xffefd5, 3.64)
  sun.castShadow = true
  sun.shadow.autoUpdate = false
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.047
  sun.shadow.bias = -0.00016
  Object.assign(sun.shadow.camera, { left: -112, right: 112, top: 112, bottom: -112, near: 3, far: 560 })
  sun.shadow.camera.updateProjectionMatrix()
  scene.add(sun, sun.target, new T.HemisphereLight(0xd3e6ff, 0xe2b388, 0.94))
  return (camera: T.Camera) => {
    sky.position.copy(camera.position)
    const p = camera.position
    fog.density = T.MathUtils.lerp(0.00115, 0.000175, T.MathUtils.smoothstep(p.y, 55, 460))
    const x = Math.round(p.x / 20) * 20,
      z = Math.round(p.z / 20) * 20
    if (sun.target.position.x !== x || sun.target.position.z !== z || !sun.shadow.map) {
      sun.target.position.set(x, 5, z)
      sun.position.copy(sun.target.position).add(sunlight)
      sun.shadow.needsUpdate = true
    }
  }
}
