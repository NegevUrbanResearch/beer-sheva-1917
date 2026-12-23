import * as T from 'three'
import { CSM } from 'three/addons/csm/CSM.js'
import { Sky } from 'three/addons/objects/Sky.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { civicGarden } from './garden'
import { onLanguageChange, t } from './i18n'
import { random, type Point, type Terrain } from './world'
import './lighting.css'

const times = ['day', 'golden', 'night'] as const
type Time = typeof times[number]
const presets = {
  day: {
    label: 'Day', exposure: 1.23, sun: 0xffefd5, intensity: 3.64, fill: 0xd3e6ff, ground: 0xe2b388,
    ambient: 0.94, haze: 0xe6d8c2, environment: 0.19, mie: 0.004, rayleigh: 1.2, skyGain: 0.34,
    contrast: 0.20, saturation: 1.10, warmth: 0.009, shade: -0.009,
  },
  golden: {
    label: 'Golden', exposure: 1.42, sun: 0xffb467, intensity: 4.25, fill: 0xb5c4ff, ground: 0xd79a85,
    ambient: 0.78, haze: 0xffc48e, environment: 0.16, mie: 0.009, rayleigh: 2.2, skyGain: 0.42,
    contrast: 0.16, saturation: 1.11, warmth: 0.022, shade: -0.017,
  },
  night: {
    label: 'Night', exposure: 1.18, sun: 0x93bbff, intensity: 0.45, fill: 0x799deb, ground: 0x586797,
    ambient: 0.34, haze: 0x304362, environment: 0.32, mie: 0.005, rayleigh: 1, skyGain: 0.3,
    contrast: 0.06, saturation: 1.17, warmth: 0.008, shade: -0.014,
  },
}

export function mountLighting(signal: AbortSignal, invalidate: () => void) {
  const requested = new URL(location.href).searchParams.get('time')
  let selected = times.find(time => time === requested) ?? 'day'
  function syncUrl() {
    const url = new URL(location.href)
    if ((url.searchParams.get('time') ?? 'day') === selected) return
    url.searchParams.set('time', selected)
    history.replaceState(null, '', url)
  }
  const group = document.createElement('div')
  group.className = 'lighting'
  group.setAttribute('role', 'radiogroup')
  group.onkeydown = event => {
    if (event.key.startsWith('Arrow')) event.stopPropagation()
  }
  const labels = times.map(time => {
    const label = document.createElement('label')
    const radio = document.createElement('input')
    const text = document.createElement('span')
    radio.type = 'radio'
    radio.name = 'time'
    radio.value = time
    radio.checked = time === selected
    radio.onchange = () => {
      selected = time
      syncUrl()
      invalidate()
    }
    label.append(radio, text)
    group.append(label)
    return { time, text }
  })
  function translate() {
    group.setAttribute('aria-label', t('lighting'))
    for (const { time, text } of labels) text.textContent = t(time)
  }
  translate()
  onLanguageChange(translate, signal)
  document.querySelector('nav')!.prepend(group)
  signal.addEventListener('abort', () => group.remove(), { once: true })
  return { get time() { return selected }, syncUrl }
}

export const motionTime = { value: 0 }
export const motionStrength = { value: 0 }
const windowLight = { value: 0 }

export function windowGlass() {
  const glass = new T.MeshStandardMaterial({ roughness: 0.12, emissive: 0xffac52 })
  glass.onBeforeCompile = shader => {
    shader.uniforms.windowLight = windowLight
    shader.vertexShader = `
      #ifndef USE_INSTANCING
        attribute vec3 paneCenter;
      #endif
      varying float occupancy;
    ` + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 center = (modelMatrix * instanceMatrix[3]).xyz;
      #else
        vec3 center = (modelMatrix * vec4(paneCenter, 1.)).xyz;
      #endif
      vec3 seed = fract(center * vec3(.1031,.11369,.13787));
      seed += dot(seed, seed.yzx + 19.19);
      float light = fract((seed.x + seed.y) * seed.z);
      occupancy = light < .48 ? 0. : (light < .8 ? .22 + light * .76 : 3.5 + 12. * (light - .8));
    `)
    shader.fragmentShader = 'uniform float windowLight; varying float occupancy;\n' +
      shader.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= windowLight * occupancy;')
  }
  return glass
}

function oklab({ r, g, b }: T.Color) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}

function linearRgb(light: number, a: number, b: number) {
  const l = (light + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (light - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (light - 0.0894841775 * a - 1.291485548 * b) ** 3
  return new T.Color(
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  )
}

export function weatherStone(color: number, seed: number) {
  const rng = random(Math.imul(seed, 2654435761))
  const [light, a, b] = oklab(new T.Color(color))
  const tint = (rng() - 0.5) * 0.019
  return linearRgb(light * (0.95 + 0.1 * rng()), a + tint * 0.45, b + tint).getHex()
}

// OutputPass has already applied AgX and the sRGB transfer. Space the grid in
// display sRGB for shadow precision, grading each sample in perceptual Oklab.
function grade(time: Time) {
  const { contrast, saturation, warmth, shade } = presets[time]
  const pixels = new Uint8ClampedArray(32 ** 3 * 4)
  for (let i = 0; i < 32 ** 3; i++) {
    const sample = new T.Color((i & 31) / 31, ((i >> 5) & 31) / 31, (i >> 10) / 31)
    const [l, a, b] = oklab(sample.convertSRGBToLinear())
    const mid = 4 * l * (1 - l)
    const sun = T.MathUtils.smoothstep(l, 0.35, 0.78)
    const shift = T.MathUtils.lerp(shade, warmth, sun) * mid
    const light = l + contrast * mid * (l - 0.5) * 0.5 - 0.023 * l ** 6
    const rgb = linearRgb(light, a * saturation + shift * (time === 'golden' && shift < 0 ? -0.34 : 0.32),
      b * saturation + shift).convertLinearToSRGB()
    pixels.set([rgb.r * 255, rgb.g * 255, rgb.b * 255, 255], 4 * i)
  }
  const lut = new T.Data3DTexture(new Uint8Array(pixels.buffer), 32, 32, 32)
  lut.format = T.RGBAFormat
  lut.type = T.UnsignedByteType
  lut.minFilter = lut.magFilter = T.LinearFilter
  lut.wrapS = lut.wrapT = lut.wrapR = T.ClampToEdgeWrapping
  lut.needsUpdate = true
  return lut
}

export function createPostPipeline(renderer: T.WebGLRenderer) {
  const pmrem = new T.PMREMGenerator(renderer)
  const luts = { day: grade('day'), golden: grade('golden'), night: grade('night') }
  const composer = new EffectComposer(renderer)
  const render = new RenderPass(new T.Scene(), new T.Camera())
  const bloom = new UnrealBloomPass(new T.Vector2(1, 1), 0.32, 0.45, 1.28)
  const output = new OutputPass()
  const color = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, lut: { value: null } },
    vertexShader: `varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: `varying vec2 vUv;
      uniform sampler2D tDiffuse;
      uniform highp sampler3D lut;
      void main() {
        vec3 rgb = texture2D(tDiffuse, vUv).rgb;
        gl_FragColor = texture(lut, (clamp(rgb, 0., 1.) * 31. + .5) / 32.);
      }`,
  })
  composer.addPass(render)
  composer.addPass(bloom)
  composer.addPass(output)
  composer.addPass(color)
  return {
    pmrem,
    draw(scene: T.Scene, camera: T.PerspectiveCamera, time: Time) {
      const { width, height } = renderer.domElement
      if (composer.readBuffer.width !== width || composer.readBuffer.height !== height)
        composer.setSize(width, height)
      render.scene = scene
      render.camera = camera
      bloom.enabled = time === 'night'
      color.uniforms.lut.value = luts[time]
      composer.render()
    },
    release() {
      // Keep the passes and LUT data, but release all uploaded targets and
      // fullscreen geometry before the next era starts using this renderer.
      composer.dispose()
      bloom.dispose()
      output.dispose()
      color.dispose()
      for (const lut of Object.values(luts)) lut.dispose()
      pmrem.dispose()
    },
  }
}

function starfield() {
  const rng = random(1917)
  const points = [], colors = []
  for (let i = 0; i < 4200; i++) {
    const azimuth = rng() * Math.PI * 2
    const y = 0.045 + rng() * 0.955
    const radius = Math.sqrt(1 - y * y)
    points.push(radius * Math.cos(azimuth), y, radius * Math.sin(azimuth))
    const warmth = rng()
    const flux = (0.12 + 2.6 * rng() ** 7) * Math.min(1, y * 4)
    colors.push(flux * (0.65 + warmth * 0.5), flux * 0.87, flux * (1.2 - warmth * 0.55))
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const stars = new T.Points(geometry, new T.PointsMaterial({
    vertexColors: true, size: 1.35, sizeAttenuation: false, transparent: true,
    blending: T.AdditiveBlending, fog: false, depthWrite: false,
  }))
  stars.scale.setScalar(8200)
  return stars
}

function lanterns({ world, height }: Terrain) {
  const group = new T.Group()
  const sites: Point[] = []
  const lit: Point[] = []
  const garden = civicGarden(world)
  for (const side of [-1, 1]) {
    lit.push(garden.point(side * 5, -4))
    sites.push(garden.point(side * 11, 9), garden.point(side * 14, -13))
  }
  for (const road of world.roads) {
    if (road.id !== world.config.scenery.marketRoad && road.id !== 'civic-street') continue
    const { points, width } = road
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1], [a, b] = points[i]
      const dx = a - x, dz = b - z, length = Math.hypot(dx, dz)
      const count = Math.ceil(length / 34)
      for (let j = 0; j < count; j++) {
        const t = (j + 0.5) / count
        const side = (width / 2 - 1.25) * (j % 2 ? -1 : 1) / length
        const at: Point = [x + dx * t - side * dz, z + dz * t + side * dx]
        if (j === 0 && (i === 2 || i === 3)) lit.push(at)
        else sites.push(at)
      }
    }
  }
  if (world.era === '1930' || world.era === '1948') {
    lit.push([39, 285], [31, 296])
    sites.push([17, 280], [26, 269], [13, 294])
  }
  if (world.config.tegart) {
    const { at: [x, z], bearing, depth } = world.config.tegart
    for (const u of [-6, 6]) {
      const v = -depth / 2 - 2
      lit.push([x + u * Math.cos(bearing) - v * Math.sin(bearing), z + u * Math.sin(bearing) + v * Math.cos(bearing)])
    }
  }
  for (const [x, z] of lit) {
    const light = new T.PointLight(0xffa249, 46, 13, 2)
    light.position.set(x, height(x, z) + 3.15, z)
    group.add(light)
    sites.push([x, z])
  }
  const iron = new T.MeshStandardMaterial({ color: 0x332f27, roughness: 0.58 })
  const bulb = new T.MeshStandardMaterial({ color: 0xffcf87, emissive: 0xffa337, emissiveIntensity: 9 })
  function instances(shape: T.BufferGeometry, material: T.Material, y: number) {
    const mesh = new T.InstancedMesh(shape, material, sites.length)
    const matrix = new T.Matrix4()
    sites.forEach(([x, z], i) => mesh.setMatrixAt(i, matrix.makeTranslation(x, height(x, z) + y, z)))
    group.add(mesh)
  }
  instances(new T.CylinderGeometry(0.042, 0.075, 3, 8), iron, 1.48)
  instances(new T.CylinderGeometry(0.10, 0.15, 0.44, 8), iron, 0.21)
  instances(new T.CylinderGeometry(0.12, 0.19, 0.11, 6), iron, 2.96)
  instances(new T.CylinderGeometry(0.17, 0.11, 0.38, 6), bulb, 3.19)
  instances(new T.CylinderGeometry(0.035, 0.24, 0.18, 6), iron, 3.46)
  const pools = new T.PlaneGeometry(10, 10, 12, 12).rotateX(-Math.PI / 2)
  const positions = pools.getAttribute('position')
  const colors = []
  for (let i = 0; i < positions.count; i++) {
    const radius = Math.hypot(positions.getX(i), positions.getZ(i)) / 5
    const intensity = 0.35 * Math.max(0, 1 - radius) ** 2
    colors.push(intensity, intensity * 0.42, intensity * 0.095)
  }
  pools.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  instances(pools, new T.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  }), 0.035)
  return group
}

function cascades(scene: T.Scene, camera: T.PerspectiveCamera) {
  const csm = new CSM({
    camera, parent: scene, cascades: 3, maxFar: 580, shadowMapSize: 2048,
    mode: 'custom', customSplitsCallback: (_, __, far, splits) => splits.push(52 / far, 185 / far, 1),
    lightNear: 1, lightFar: 1900, lightMargin: 150, shadowBias: -0.000045,
  })
  csm.fade = true
  for (const [i, light] of csm.lights.entries()) {
    light.shadow.normalBias = [0.034, 0.085, 0.2][i]
    light.shadow.autoUpdate = false
  }
  // The renderer's default depth material retains shader variants for every
  // lantern count. Give shadow casters the same lifetime as their era instead.
  const depths = new Map<T.Material, T.MeshDepthMaterial>()
  function setup(root: T.Object3D) {
    root.traverse(object => {
      if (!(object instanceof T.Mesh)) return
      for (const mat of Array.isArray(object.material) ? object.material : [object.material]) {
        if (object.castShadow && !object.customDepthMaterial) {
          const depth = depths.get(mat) ?? new T.MeshDepthMaterial()
          depths.set(mat, depth)
          object.customDepthMaterial = depth
        }
        if (!(mat instanceof T.MeshLambertMaterial || mat instanceof T.MeshStandardMaterial ||
              mat instanceof T.MeshPhongMaterial) || csm.shaders.has(mat)) continue
        const compile = mat.onBeforeCompile
        const key = mat.customProgramCacheKey()
        csm.setupMaterial(mat)
        const inject = mat.onBeforeCompile
        mat.customProgramCacheKey = () => key
        mat.onBeforeCompile = (shader, renderer) => {
          compile.call(mat, shader, renderer)
          inject.call(mat, shader, renderer)
        }
      }
    })
  }
  setup(scene)
  const projection = new T.Matrix4()
  const pose = new T.Matrix4()
  let lastWind = 0
  function update(changed: boolean) {
    const resized = !projection.equals(camera.projectionMatrix)
    // At rest only the street cascade needs updates for moving foliage.
    if (!resized && !changed && pose.equals(camera.matrixWorld)) {
      if (motionTime.value - lastWind > 0.16) {
        csm.lights[0].shadow.needsUpdate = true
        lastWind = motionTime.value
      }
      return
    }
    if (resized) {
      csm.updateFrustums()
      projection.copy(camera.projectionMatrix)
    }
    pose.copy(camera.matrixWorld)
    lastWind = motionTime.value
    csm.update()
    for (const light of csm.lights) light.shadow.needsUpdate = true
  }
  return { csm, setup, update }
}

export function lightEra(renderer: T.WebGLRenderer, post: ReturnType<typeof createPostPipeline>,
  scene: T.Scene, camera: T.PerspectiveCamera, terrain: Terrain) {
  const daylight = new T.Vector3(...terrain.world.sun).normalize()
  const fill = new T.HemisphereLight(presets.day.fill, presets.day.ground, presets.day.ambient)
  scene.add(fill)
  if (!renderer.shadowMap.enabled) {
    const sun = new T.DirectionalLight(presets.day.sun, presets.day.intensity)
    sun.position.copy(daylight)
    scene.add(sun)
    return { renderFrame: () => renderer.render(scene, camera) }
  }

  const sky = new Sky()
  sky.scale.setScalar(9000)
  sky.renderOrder = -2
  const uniforms = sky.material.uniforms
  uniforms.cloudCoverage.value = 0
  uniforms.skyGain = { value: 1 }
  uniforms.twilight = { value: 0 }
  sky.material.fragmentShader = 'uniform float skyGain, twilight;\n' + sky.material.fragmentShader.replace(
    'gl_FragColor = vec4( texColor, 1.0 );', `
    vec3 nightAir = vec3(.003, .008, .024) + vec3(.043, .049, .071) * exp(-6. * max(direction.y, 0.));
    gl_FragColor = vec4(min(texColor * skyGain, vec3(12.)) + twilight * nightAir, 1.);
  `)
  const stars = starfield()
  const lamps = lanterns(terrain)
  scene.add(sky, stars, lamps)
  const { csm, setup, update } = cascades(scene, camera)
  const directions = {
    day: daylight,
    golden: new T.Vector3(-1, 0.16, 0.29).normalize(),
    night: new T.Vector3(0.64, 0.85, -0.48).normalize(),
  }
  const reflection = new T.Scene()
  let environment: T.WebGLCubeRenderTarget | undefined
  let current: Time | undefined
  function apply(time: Time) {
    const preset = presets[time]
    const night = time === 'night'
    const direction = directions[time]
    csm.lightDirection.copy(direction).negate()
    for (const light of csm.lights) {
      light.color.setHex(preset.sun)
      light.intensity = preset.intensity
    }
    renderer.toneMappingExposure = preset.exposure
    fill.color.setHex(preset.fill)
    fill.groundColor.setHex(preset.ground)
    fill.intensity = preset.ambient
    scene.fog?.color.setHex(preset.haze)
    stars.visible = lamps.visible = night
    windowLight.value = night ? 1 : 0
    uniforms.sunPosition.value.copy(direction)
    if (night) uniforms.sunPosition.value.y = -0.25
    uniforms.rayleigh.value = preset.rayleigh
    uniforms.mieCoefficient.value = preset.mie
    uniforms.skyGain.value = preset.skyGain
    uniforms.twilight.value = night ? 1 : 0
    uniforms.showSunDisc.value = 0
    sky.position.setScalar(0)
    reflection.add(sky)
    environment?.dispose()
    environment = post.pmrem.fromScene(reflection, 0, 1, 10000)
    scene.environment = environment.texture
    scene.environmentIntensity = preset.environment
    uniforms.showSunDisc.value = night ? 0 : 1
    scene.add(sky)
    current = time
  }
  function renderFrame(selected: Time, archival: boolean, animate: boolean, dt: number) {
    const time = archival ? 'day' : selected
    const changed = current !== time
    if (changed) apply(time)
    const strength = animate && !archival ? 1 : 0
    const windChanged = motionStrength.value !== strength
    motionStrength.value = strength
    motionTime.value += motionStrength.value * dt
    sky.position.copy(camera.position)
    stars.position.copy(camera.position)
    update(changed || windChanged)
    if (archival) renderer.render(scene, camera)
    else post.draw(scene, camera, time)
  }
  function dispose() {
    csm.dispose()
    csm.remove()
    for (const light of csm.lights) light.shadow.dispose()
    scene.remove(sky)
    sky.dispose()
    scene.environment = null
    environment?.dispose()
    post.release()
  }
  return { renderFrame, setup, dispose }
}
