import * as T from 'three'
import { byId } from './scenery'
import { civicGarden } from './garden'
import { size } from './landmarks'
import { random, type World } from './world'

function filtered(texture: T.DataTexture) {
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.magFilter = T.LinearFilter
  texture.anisotropy = 4
  texture.generateMipmaps = texture.needsUpdate = true
  return texture
}

function soilDetail() {
  const rng = random(414)
  const n = 512
  const pixels = new Uint8ClampedArray(n * n * 4)
  const heights = new Float32Array(n * n)
  const wrapped = (x: number, z: number) => ((z + n) % n) * n + (x + n) % n
  const toneChannel = 2, roughnessChannel = 3
  for (let i = 0; i < heights.length; i++) {
    const grain = rng() - 0.5
    heights[i] = grain * 0.19
    pixels[4 * i + toneChannel] = 128 + grain * 50
    pixels[4 * i + roughnessChannel] = 240 + rng() * 10
  }
  for (let i = 0; i < 4600; i++) {
    const x = Math.floor(rng() * n),
      z = Math.floor(rng() * n)
    const radius = 0.85 + 4.4 * rng() ** 4
    const angle = rng() * Math.PI,
      c = Math.cos(angle),
      s = Math.sin(angle)
    const aspect = 1 + rng()
    const tone = 96 + rng() * 103
    const roughness = 217 + 20 * rng()
    const range = Math.ceil(radius * 1.5)
    for (let j = -range; j <= range; j++) {
      for (let k = -range; k <= range; k++) {
        const u = (k * c + j * s) / radius
        const v = ((j * c - k * s) * aspect) / radius
        const r = u * u + v * v + (rng() - 0.5) * 0.34
        const p = wrapped(x + k, z + j)
        if (r < 1) {
          heights[p] = radius * 0.35 * Math.sqrt(1 - r)
          pixels[4 * p + toneChannel] = tone
          pixels[4 * p + roughnessChannel] = roughness
        } else if (r < 1.7 && heights[p] < 0.1) {
          pixels[4 * p + toneChannel] *= 0.6 + (r - 1) * 0.57
        }
      }
    }
  }
  for (let z = 0; z < n; z++) {
    for (let x = 0; x < n; x++) {
      const i = wrapped(x, z) * 4
      const normalX = heights[wrapped(x - 1, z)] - heights[wrapped(x + 1, z)]
      const normalZ = heights[wrapped(x, z - 1)] - heights[wrapped(x, z + 1)]
      pixels[i] = 128 + 64 * normalX
      pixels[i + 1] = 128 + 64 * normalZ
    }
  }
  const texture = filtered(new T.DataTexture(new Uint8Array(pixels.buffer), n, n))
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  return texture
}

function streetDetail(world: World, town: T.Vector3) {
  const { annex } = world.config.scenery
  const n = 2048
  const channels = world.roads.some(road => road.paved) ? 4 : 2
  const pixels = new Uint8Array(n * n * channels)
  const step = town.z / n
  function stamp(x: number, z: number, bearing: number, w: number, d: number, layer: 'wall' | 'rut' | 'paving' | 'track') {
    const c = Math.cos(bearing),
      s = Math.sin(bearing)
    const reach = layer === 'wall' ? 16 : layer === 'rut' ? 2.5 : d + 2
    const dx = Math.abs(c) * w + Math.abs(s) * d + reach
    const dz = Math.abs(s) * w + Math.abs(c) * d + reach
    const left = Math.max(0, Math.floor((x - town.x - dx) / step))
    const top = Math.max(0, Math.floor((z - town.y - dz) / step))
    const right = Math.min(n, Math.ceil((x - town.x + dx) / step))
    const bottom = Math.min(n, Math.ceil((z - town.y + dz) / step))
    for (let j = top; j < bottom; j++) {
      const b = town.y + (j + 0.5) * step - z
      for (let i = left; i < right; i++) {
        const a = town.x + (i + 0.5) * step - x
        const u = Math.abs(a * c + b * s),
          v = Math.abs(b * c - a * s)
        const index = (j * n + i) * channels
        if (layer === 'wall') {
          const distance = Math.sqrt(Math.max(u - w, 0) ** 2 + Math.max(v - d, 0) ** 2)
          pixels[index] = Math.max(pixels[index], 255 * (1 - distance / reach))
        } else if (layer === 'paving' || layer === 'track') {
          const edge = d - Math.hypot(Math.max(0, u - w), v)
          const channel = index + (layer === 'paving' ? 2 : 3)
          pixels[channel] = Math.min(255, Math.max(pixels[channel], 128 + 64 * edge))
        } else if (u < w + 0.15) {
          const along = a * c + b * s
          const across = b * c - a * s
          const taper = Math.min(1, (w - u) / 9)
          const turn = (0.38 * Math.sin(along * 0.093 + x) + 0.08 * Math.sin(along * 0.42 + z)) * taper
          const rut = (offset: number) => 1 - Math.abs(Math.abs(across - offset) - 0.8) / 0.8
          const passing = d > 0 ? 0.91 * rut(d - turn) : 0
          const wear = 0.68 + 0.32 * taper
          pixels[index + 1] = Math.max(pixels[index + 1], 255 * wear * Math.max(rut(turn), passing))
        }
      }
    }
  }
  for (const b of world.buildings) {
    const { at: [x, z], bearing, kind, width, depth } = b
    if (b.inferredForm === 'courtyard') {
      const c = Math.cos(bearing), s = Math.sin(bearing)
      for (const part of b.court.parts) {
        const { u, v } = part
        stamp(x + c * u - s * v, z + s * u + c * v, bearing, part.width / 2, part.depth / 2, 'wall')
      }
      continue
    }
    const [w, d] =
      kind === 'mosque' || kind === 'residence' || kind === 'palace' || kind === 'station'
        ? size(kind, width, depth)
        : [width, depth]
    if (kind === 'palace') {
      const c = Math.cos(bearing),
        s = Math.sin(bearing)
      const scaleX = w / 17
      const scaleZ = d / 17
      const base = (u: number, v: number, width: number, depth: number) =>
        stamp(
          x + c * u * scaleX - s * v * scaleZ,
          z + s * u * scaleX + c * v * scaleZ,
          bearing,
          (width * scaleX) / 2,
          (depth * scaleZ) / 2,
          'wall',
        )
      base(0, -1.5, 17, 14)
      base(0, 7, 9.16, 3)
    } else {
      if (kind === 'mosque') {
        const c = Math.cos(bearing),
          s = Math.sin(bearing)
        stamp(
          x + c * annex.x - s * annex.z,
          z + s * annex.x + c * annex.z,
          bearing,
          annex.width / 2,
          annex.depth / 2,
          'wall',
        )
      }
      const edge = kind === 'mosque' ? 0.52 : 0.08
      stamp(x, z, bearing, w / 2 + edge, d / 2 + edge, 'wall')
    }
  }
  for (const { points, width, paved } of world.roads) {
    if (width < 6 && channels === 2) continue
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1],
        [x, z] = points[i]
      const segment: [number, number, number, number] = [
        (a + x) / 2, (b + z) / 2, Math.atan2(z - b, x - a), Math.hypot(x - a, z - b) / 2,
      ]
      if (channels === 4) stamp(...segment, (paved ?? width) / 2, paved ? 'paving' : 'track')
      if (!paved && width >= 6) stamp(...segment, width >= 10 ? 2.7 : 0, 'rut')
    }
  }
  return filtered(new T.DataTexture(pixels, n, n, channels === 4 ? T.RGBAFormat : T.RGFormat))
}

export function groundUniforms(world: World) {
  const { x, z, angle, planes } = civicGarden(world)
  const town = new T.Vector3(...world.config.ground.town)
  const { at, bearing } = byId(world.buildings, world.config.scenery.mosque)
  return {
    mosque: { value: new T.Vector4(...at, Math.cos(bearing), Math.sin(bearing)) },
    borders: { value: planes.map(([x, y, z]) => new T.Vector3(x, y, z)) },
    garden: { value: new T.Vector4(x, z, Math.cos(angle), Math.sin(angle)) },
    town: { value: town },
    street: { value: streetDetail(world, town) },
    soilDetail: { value: soilDetail() },
  }
}
