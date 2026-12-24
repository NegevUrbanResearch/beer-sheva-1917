import * as T from 'three'
import civic from './eras/civic.glsl?raw'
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

const ground = (civicPaths: boolean) => `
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
  vec4 area = texture2D(surfaceMask,uv + (drift*.37+(dust-.5)*.11)/extent);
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
  ${civicPaths ? civic : `
    float worn = 0., approach = 0., walk = 0., field = 0., insideBed = 0., edge = 0., scuff = 0.;
    float border = 100., boundary = 100., axis = 100.;
    sand = mix(sand,vec3(.563,.445,.304),road);
  `}
  #ifdef PAVED_STREETS
    vec2 lanes = texture2D(street, local).ba;
    float dirt = smoothstep(.19,.8,lanes.y);
    float feather = min(.16, .55*fwidth(lanes.x));
    float edgeWear = lanes.x + (dust-.5)*.035 + (clods-.5)*.025;
    float pavement = smoothstep(.39-.25*dirt-feather,.58+feather,edgeWear);
    float shoulder = (1.-smoothstep(.015,.12+feather,abs(edgeWear-.425)))*(1.-dirt);
    vec3 macadam = mix(vec3(.125,.113,.097),vec3(.213,.183,.15),.54*patches+.46*clods);
    sand = mix(sand,macadam,pavement);
    sand = mix(sand,vec3(.37,.302,.227),.54*shoulder);
  #endif
  float verge = 4.*road*(1.-road);
  float rut = detail.g + .12*(dust-.5) + drift.y*.08;
  float tracks = smoothstep(.54,.9,rut) * (.08+.25*patches) * (1.-worn);
  vec4 fine = texture2D(soilDetail,(p+drift*.08)/4.7);
  vec4 coarse = texture2D(soilDetail,(q-drift*.14)/8.3);
  fine.xy = (fine.xy-.502)*2.;
  coarse.xy = ((coarse.xy-.502)*2.)*turn;
  vec4 pebbles = mix(fine,coarse,smoothstep(.19,.83,.62*clods+.38*patches));
  float scatter = (.83+.52*clods+.35*verge-.3*road-.32*approach+.57*scree+.2*mask.g)*(1.-.69*worn);
  #ifdef PAVED_STREETS
    scatter = mix(scatter,.28,pavement);
    tracks *= 1.-pavement;
  #endif
  float tone = 1.-verge*.19-tracks + (pebbles.b-.5)*1.68*scatter;
  tone *= 1.-.35*exp(-abs(border)*3.2)-.31*insideBed*exp(-abs(edge-1.34)*6.);
  tone *= 1.-.3*exp(-abs(boundary)*4.)*smoothstep(1.36,1.62,axis);
  tone *= 1.-.24*smoothstep(.32,.81,clods+.45*drift.x)*verge;
  tone *= 1. - walk*(.21*(1.-scuff)+.12*clods) - .22*field*(1.-scuff);
  float strata = sin(vGround.y*9.+drift.x*2.8+drift.y*1.4);
  float natural = (1.-max(road,mask.b))*(1.-.8*yard);
  float relief = (.012*dust+.014*clods)*scatter-.12*tracks-.026*worn;
  #ifdef PAVED_STREETS
    relief += .018*shoulder;
  #endif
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
  vec3 mist = mix(fogColor,fogColor * vec3(.81,.95,1.24),smoothstep(0.,4500.,range));
  mist = mix(mist,fogColor,smoothstep(6000.,26000.,range));
  gl_FragColor.rgb = mix(gl_FragColor.rgb,mist,air);
`

export async function landscape(scene: T.Scene, { world, heights, surface, landforms }: Terrain, onTextures: () => Promise<void>) {
  const grain = noiseTexture()
  const detail = groundUniforms(world)
  await onTextures()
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
  const { civicPaths } = world.config.ground
  const paved = world.era === '1948' && detail.street.value.format === T.RGBAFormat
  mat.customProgramCacheKey = () => `soil-${civicPaths}-${detail.borders.value.length}-${paved}-${!!world.config.tegart}`
  mat.onBeforeCompile = (s) => {
    s.defines = { ...s.defines, GARDEN_SIDES: detail.borders.value.length }
    if (paved) s.defines.PAVED_STREETS = 1
    if (world.config.tegart) s.defines.MEMORIAL_GARDEN = 1
    Object.assign(s.uniforms, {
      ...detail,
      surfaceMask: { value: surface },
      pathRadius: { value: world.config.atlas.garden.pathRadius },
      landforms: { value: landforms },
      grain: { value: grain },
      extent: { value: world.extent },
    })
    s.vertexShader =
      'varying vec4 vGround;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround=vec4(position,1.-normal.y);')
    s.fragmentShader =
      'varying vec4 vGround; uniform sampler2D grain, surfaceMask, street, soilDetail, landforms; uniform vec3 town; uniform vec4 garden, mosque; uniform vec3 borders[GARDEN_SIDES]; uniform float extent, pathRadius;\n' +
      s.fragmentShader
        .replace('#include <map_fragment>', ground(civicPaths))
        .replace('#include <roughnessmap_fragment>',
          'float roughnessFactor = clamp(mix(roughness,pebbles.a,.87) - .035*scree, .85, .98);')
        .replace('#include <normal_fragment_maps>', soilNormal)
        .replace('#include <fog_fragment>', atmosphere)
  }
  const tiles: { land: T.Mesh; box: T.Box3 }[] = []
  const index = mesh.getIndex()?.array
  if (!index) throw Error('Missing terrain indices')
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
      tiles.push({ land, box: tile.boundingBox })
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
  const farClip = horizon.outer + Math.SQRT2 * world.extent
  const frustum = new T.Frustum()
  const projection = new T.Matrix4()
  function updateSky(camera: T.Camera) {
    if (camera instanceof T.PerspectiveCamera && camera.far < farClip) {
      camera.far = farClip
      camera.updateProjectionMatrix()
    }
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    for (const { land, box } of tiles) land.visible = frustum.intersectsBox(box)
    const p = camera.position
    fog.density = T.MathUtils.lerp(walkingFog, 0.000175, T.MathUtils.smoothstep(p.y, 55, 460))
  }
  return {
    sky: updateSky, groundMaterial: mat,
    textures: [surface, landforms, grain, detail.street.value, detail.soilDetail.value],
  }
}
