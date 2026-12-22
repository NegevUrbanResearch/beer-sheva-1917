import * as T from 'three'
import horizon from '../data/horizon.json'
import { groundUniforms } from './ground'
import { soilNormal } from './relief'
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
  vec2 p = vGround.xz;
  vec2 uv = p/(extent*2.)+.5;
  mat2 turn = mat2(.8,.6,-.6,.8);
  vec2 q = turn*p;
  float dust = texture2D(grain,q/77.).r;
  float clods = texture2D(grain,p/212.).r;
  float patches = texture2D(grain,q/790.).r;
  float hills = texture2D(grain,p/10600.,-1.).r;
  float wide = texture2D(grain,p/69900.,-2.).r;
  vec2 drift = vec2(patches-.5,clods-.5);
  vec4 area = texture2D(survey,uv + (drift*.37+(dust-.5)*.11)/extent);
  vec2 local = (p-town.xy)/town.z;
  vec2 detail = texture2D(street,local + drift*.14/town.z).rg;
  detail *= 1.-smoothstep(.46,.5,max(abs(local.x-.5),abs(local.y-.5)));
  float wall = (1.-detail.r)*16.;
  float yard = 1.-smoothstep(2.,15.,wall+drift.x*4.);
  float mapped = 1.-smoothstep(.48,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
  vec3 mask = area.rgb * mapped;
  vec3 land = texture2D(landforms,uv + (drift*.75+vec2(dust-.5,hills-.5)*.4)/extent).rgb;
  float bank = max(land.r*mapped,smoothstep(.025,.16,vGround.w));
  float rill = land.g*mapped;
  float road = smoothstep(.04,.91,mask.r + (dust-.5)*.09);
  float grass = smoothstep(.5,.79,.28*patches + .28*hills + .24*wide + .16*clods + .1*dust);
  vec3 sand = mix(vec3(.48,.358,.239),vec3(.236,.213,.107),grass*(1.-.92*yard));
  sand = mix(sand,vec3(.481,.383,.277),yard*.72);
  sand = mix(sand,vec3(.61,.517,.4),mask.g*(.8+.2*patches));
  float scree = bank*smoothstep(.23,.76,.49*patches+.29*clods+.22*dust+.19*rill);
  sand = mix(sand,vec3(.409,.283,.175),bank*.83);
  sand = mix(sand,vec3(.548,.462,.344),scree);
  sand = mix(sand,vec3(.253,.206,.155),rill*.8);
  sand = mix(sand,vec3(.186,.189,.086),mask.b*(.75+.25*clods));
  vec2 offset = p - garden.xy;
  vec2 plot = mat2(garden.z, -garden.w, garden.w, garden.z) * offset;
  vec2 bed = abs(plot);
  float radius = length(bed);
  float boundary = -100.;
  for (int i=0; i<GARDEN_SIDES; i++) boundary = max(boundary,dot(borders[i],vec3(plot,1.)));
  float axis = min(bed.x,bed.y);
  float path = min(axis,min(abs(radius-14.5),abs(radius-3.9)));
  float edge = path + (dust-.5)*.14 + (clods-.5)*.16;
  float planted = smoothstep(1.19,1.41,edge);
  float insideBed = 1.-smoothstep(-.14,.08,boundary);
  float threshold = (1.-smoothstep(-.4,5.8,boundary+drift.y*.72))*
                    (1.-smoothstep(.84,1.65,axis+drift.x*.26));
  float worn = max(threshold,insideBed*(1.-planted));
  vec3 earth = mix(vec3(.157,.109,.068),vec3(.119,.151,.056),smoothstep(.26,.81,patches+.32*drift.y));
  float sparse = smoothstep(7.,11.,-plot.x) * smoothstep(3.,7.,-plot.y) * smoothstep(15.,18.,radius);
  earth = mix(earth,vec3(.351,.258,.165),sparse*(.64+.25*dust));
  worn *= 1.-.55*sparse;
  float field = (1.-smoothstep(20.6,21.5,abs(plot.y+5.5))) * smoothstep(46.7,47.5,-plot.x) * (1.-smoothstep(82.,96.,-plot.x));
  sand = mix(sand,vec3(.31,.237,.149),field*(.71+.17*clods));
  float rows = abs(fract((plot.x+drift.y*.35)*.54)-.5);
  sand *= 1. - field*(.09+.17*patches)*smoothstep(.22,.49,rows);
  sand = mix(sand,earth,insideBed);
  vec2 nursery = abs(plot - vec2(9.5,56.25));
  float soil = 1.-smoothstep(-.4,.36,max(nursery.x-15.,nursery.y-10.75)+drift.x*.23);
  float bedRow = smoothstep(.65,1.5,min(nursery.y,abs(plot.x-7.5)));
  sand = mix(sand,mix(vec3(.57,.45,.32),vec3(.154,.129,.068),bedRow),soil*(.91+.07*cos(plot.x*2.17)));
  vec2 court = mat2(mosque.z, -mosque.w, mosque.w, mosque.z) * (p - mosque.xy);
  float border = max(abs(court.y-11.3)-3.1,min(abs(court.x+3.),abs(court.x-16.))-6.);
  float gate = abs(court.x - 7.45 + .13*(court.y-8.) + drift.x*.76);
  float approach = (1.-smoothstep(.65,2.6,gate+drift.y*.43))*(1.-smoothstep(6.,14.,abs(court.y-17.)));
  sand = mix(sand,vec3(.563,.445,.304),max(approach,road));
  float walk = smoothstep(-.08,.24,boundary) * (1.-smoothstep(2.1,3.1,boundary+drift.x*.72));
  float scuff = smoothstep(.18,.8,patches+.45*drift.y+.18*(dust-.5));
  sand = mix(sand,vec3(.61,.485,.337),walk*(.64+.29*scuff));
  sand = mix(sand,vec3(.642,.516,.366),worn*(.84+.16*scuff));
  sand = mix(sand,earth,1.-smoothstep(-.21,.1,border));
  float verge = 4.*road*(1.-road);
  float rut = detail.g + .12*(dust-.5) + drift.y*.08;
  float tracks = smoothstep(.54,.9,rut) * (.08+.25*patches) * (1.-worn);
  vec4 fine = texture2D(soilDetail,(p+drift*.08)/4.7);
  vec4 coarse = texture2D(soilDetail,(q-drift*.14)/8.3);
  fine.xy = (fine.xy-.502)*2.;
  coarse.xy = ((coarse.xy-.502)*2.)*turn;
  vec4 pebbles = mix(fine,coarse,smoothstep(.19,.83,.62*clods+.38*patches));
  float scatter = (.83+.52*clods+.35*verge-.3*road-.32*approach+.57*scree+.2*mask.g)*(1.-.69*worn);
  float tone = 1.-verge*.19-tracks + (pebbles.b-.5)*1.68*scatter;
  tone *= 1.-.35*exp(-abs(border)*3.2)-.31*insideBed*exp(-abs(edge-1.34)*6.);
  tone *= 1.-.3*exp(-abs(boundary)*4.)*smoothstep(1.36,1.62,axis);
  tone *= 1.-.24*smoothstep(.32,.81,clods+.45*drift.x)*verge;
  tone *= 1. - walk*(.21*(1.-scuff)+.12*clods) - .22*field*(1.-scuff);
  float strata = sin(vGround.y*9.+drift.x*2.8+drift.y*1.4);
  float natural = (1.-max(road,mask.b))*(1.-.8*yard);
  float relief = (.012*dust+.014*clods)*scatter-.12*tracks-.026*worn;
  relief += natural*(.015*bank*strata-.19*rill+.15*(land.b-.5)*mapped);
  tone += (dust-.5)*.25 + (clods-.5)*.2 + (patches-.5)*.14 + (hills-.5)*.09;
  tone *= 1. + natural*((land.b-.502)*mapped + bank*(.065*strata-.14) - .18*rill);
  tone *= 1.-.38*exp(-wall*3.6)-.16*exp(-wall*.65);
  tone *= mix(1.,area.a,smoothstep(65.,125.,length(cameraPosition.xz-p)+max(cameraPosition.y-55.,0.)));
  float country = smoothstep(500.,1600.,length(p)) * (1.-max(mask.r,max(mask.g,mask.b)));
  float cover = smoothstep(.28,.68,.64*wide+.36*hills);
  vec3 steppe = mix(vec3(.425,.316,.198),vec3(.233,.218,.12),cover);
  diffuseColor.rgb = mix(sand, steppe, .63*country*(1.-bank)) * max(.18,tone);
`

const atmosphere = `
  float range = length(vViewPosition);
  float air = 1.-exp(-range*.000165);
  vec3 mist = mix(fogColor,vec3(.625,.667,.712),smoothstep(0.,4500.,range));
  mist = mix(mist,fogColor,smoothstep(6000.,26000.,range));
  gl_FragColor.rgb = mix(gl_FragColor.rgb,mist,air);
`

export function landscape(scene: T.Scene, { world, heights, surface, landforms }: Terrain) {
  const grain = noiseTexture()
  const detail = groundUniforms(world)
  const axis = world.axis,
    n = axis.length
  const mesh = new T.PlaneGeometry(1, 1, n - 1, n - 1)
  const pos = mesh.getAttribute('position')
  for (let i = 0; i < heights.length; i++)
    pos.setXYZ(i, axis[i % n], heights[i] / 100, axis[Math.floor(i / n)])
  mesh.computeVertexNormals()
  const mat = new T.MeshStandardMaterial({ roughness: 0.94 })
  for (const texture of [surface, landforms]) {
    texture.flipY = false
    texture.anisotropy = 4
  }
  mat.onBeforeCompile = (s) => {
    s.defines = { ...s.defines, GARDEN_SIDES: detail.borders.value.length }
    Object.assign(s.uniforms, {
      ...detail,
      survey: { value: surface },
      landforms: { value: landforms },
      grain: { value: grain },
      extent: { value: world.extent },
    })
    s.vertexShader =
      'varying vec4 vGround;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround=vec4(position,1.-normal.y);')
    s.fragmentShader =
      'varying vec4 vGround; uniform sampler2D grain, survey, street, soilDetail, landforms; uniform vec3 town; uniform vec4 garden, mosque; uniform vec3 borders[GARDEN_SIDES]; uniform float extent;\n' +
      s.fragmentShader
        .replace('#include <map_fragment>', ground)
        .replace('#include <roughnessmap_fragment>',
          'float roughnessFactor = clamp(mix(roughness,pebbles.a,.87) - .035*scree, .85, .98);')
        .replace('#include <normal_fragment_maps>', soilNormal)
        .replace('#include <fog_fragment>', atmosphere)
  }
  const tiles: T.Mesh[] = []
  const index = mesh.getIndex()!.array
  const cells = n - 1
  const size = 128
  for (let j = 0; j < cells; j += size) {
    for (let i = 0; i < cells; i += size) {
      const right = Math.min(i + size, cells)
      const bottom = Math.min(j + size, cells)
      const row = (right - i) * 6
      const triangles = new Uint32Array(row * (bottom - j))
      let low = Infinity, high = -Infinity
      for (let z = j; z <= bottom; z++) {
        for (let x = i; x <= right; x++) {
          const y = pos.getY(z * n + x)
          low = Math.min(low, y)
          high = Math.max(high, y)
        }
      }
      for (let z = j; z < bottom; z++) {
        const start = (z * cells + i) * 6
        triangles.set(index.subarray(start, start + row), (z - j) * row)
      }
      const tile = new T.BufferGeometry()
      tile.setAttribute('position', pos)
      tile.setAttribute('normal', mesh.getAttribute('normal'))
      tile.setIndex(new T.BufferAttribute(triangles, 1))
      tile.boundingBox = new T.Box3(
        new T.Vector3(axis[i], low, axis[j]),
        new T.Vector3(axis[right], high, axis[bottom]),
      )
      tile.boundingSphere = tile.boundingBox.getBoundingSphere(new T.Sphere())
      const land = new T.Mesh(tile, mat)
      land.frustumCulled = false
      land.receiveShadow = true
      tiles.push(land)
      scene.add(land)
    }
  }
  const far = new T.RingGeometry(
    horizon.inner,
    horizon.outer,
    horizon.heights[0].length - 1,
    horizon.heights.length - 1,
  )
  far.rotateX(-Math.PI / 2)
  const points = far.getAttribute('position')
  horizon.heights.flat().forEach((y, i) => {
    const overlap = axis[n - 1] - Math.max(Math.abs(points.getX(i)), Math.abs(points.getZ(i)))
    points.setY(i, y - Math.max(0, overlap) * 0.1)
  })
  far.computeVertexNormals()
  scene.add(new T.Mesh(far, mat))
  const haze = new T.Color(0xe6d8c2)
  const walkingFog = 0.00049
  const fog = new T.FogExp2(haze, walkingFog)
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
  sky.name = 'sky'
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
  const farClip = horizon.outer + Math.SQRT2 * world.extent
  const frustum = new T.Frustum()
  const projection = new T.Matrix4()
  function updateSky(camera: T.Camera) {
    if (camera instanceof T.PerspectiveCamera && camera.far < farClip) {
      camera.far = farClip
      camera.updateProjectionMatrix()
    }
    sky.position.copy(camera.position)
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    for (const tile of tiles) tile.visible = frustum.intersectsBox(tile.geometry.boundingBox!)
    const p = camera.position
    fog.density = T.MathUtils.lerp(walkingFog, 0.000175, T.MathUtils.smoothstep(p.y, 55, 460))
    const x = Math.round(p.x / 20) * 20,
      z = Math.round(p.z / 20) * 20
    if (sun.target.position.x !== x || sun.target.position.z !== z || !sun.shadow.map) {
      sun.target.position.set(x, 5, z)
      sun.position.copy(sun.target.position).add(sunlight)
      sun.shadow.needsUpdate = true
    }
  }
  return { sky: updateSky, groundMaterial: mat }
}
