import * as T from 'three'
import annex from '../data/annex.json'
import { size } from './landmarks'
import { random, type World } from './world'

function filtered(texture: T.DataTexture) {
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.magFilter = T.LinearFilter
  texture.anisotropy = 4
  texture.generateMipmaps = texture.needsUpdate = true
  return texture
}

function gravel() {
  const rng = random(414)
  const n = 512
  const pixels = new Uint8Array(n * n).fill(128)
  for (let i = 0; i < 3400; i++) {
    const x = Math.floor(rng() * n),
      z = Math.floor(rng() * n)
    const radius = 0.9 + 3.6 * rng() ** 4
    const angle = rng() * Math.PI,
      c = Math.cos(angle),
      s = Math.sin(angle)
    const aspect = 1 + rng(),
      tone = 90 + rng() * 114
    const range = Math.ceil(radius * 1.5)
    for (let j = -range; j <= range; j++) {
      for (let k = -range; k <= range; k++) {
        const u = (k * c + j * s) / radius
        const v = ((j * c - k * s) * aspect) / radius
        const r = u * u + v * v + (rng() - 0.5) * 0.38
        const index = ((z + j + n) % n) * n + ((x + k + n) % n)
        if (r < 1) pixels[index] = Math.min(255, tone + (j * 51 - k * 32) / radius)
        else if (r < 1.9) pixels[index] = 60 + (r - 1) * 75
      }
    }
  }
  const texture = filtered(new T.DataTexture(pixels, n, n, T.RedFormat))
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  return texture
}

// Local detail for the surveyed town. Each texel spans 37.5 cm.
const town = new T.Vector3(-664, -88, 768)

function streetDetail(world: World) {
  const n = 2048
  const pixels = new Uint8Array(n * n * 2)
  const step = town.z / n
  function stamp(x: number, z: number, bearing: number, w: number, d: number, layer: 'wall' | 'rut') {
    const c = Math.cos(bearing),
      s = Math.sin(bearing)
    const reach = layer === 'wall' ? 16 : 2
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
        const index = (j * n + i) * 2
        if (layer === 'wall') {
          const distance = Math.sqrt(Math.max(u - w, 0) ** 2 + Math.max(v - d, 0) ** 2)
          pixels[index] = Math.max(pixels[index], 255 * (1 - distance / reach))
        } else if (u < w + 0.15) {
          // Same wheel spacing as the broader, filtered tracks in surface.png.
          pixels[index + 1] = Math.max(pixels[index + 1], 255 * (1 - Math.abs(v - 0.8) / 0.8))
        }
      }
    }
  }
  for (const {
    at: [x, z],
    bearing,
    kind,
    width,
    depth,
  } of world.buildings) {
    const [w, d] =
      kind === 'mosque' || kind === 'residence' || kind === 'palace' || kind === 'station'
        ? size(kind, width, depth)
        : [width, depth]
    if (kind === 'residence' || kind === 'palace') {
      // The projecting porticoes leave part of the front corners open.
      const c = Math.cos(bearing),
        s = Math.sin(bearing)
      const scaleX = w / (kind === 'residence' ? 18 : 13)
      const scaleZ = d / (kind === 'residence' ? 14 : 17)
      const base = (u: number, v: number, width: number, depth: number) =>
        stamp(
          x + c * u * scaleX - s * v * scaleZ,
          z + s * u * scaleX + c * v * scaleZ,
          bearing,
          (width * scaleX) / 2,
          (depth * scaleZ) / 2,
          'wall',
        )
      if (kind === 'residence') {
        base(0, -2.5, 18, 9)
        base(0, 4.4, 10.6, 5)
      } else {
        base(0, -1.5, 13, 14)
        base(1.5, 7, 10.1, 3)
      }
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
      const edge = kind === 'mosque' ? 0.285 : 0.08
      stamp(x, z, bearing, w / 2 + edge, d / 2 + edge, 'wall')
    }
  }
  for (const { points, width } of world.roads) {
    if (width < 6) continue
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1],
        [x, z] = points[i]
      stamp((a + x) / 2, (b + z) / 2, Math.atan2(z - b, x - a), Math.hypot(x - a, z - b) / 2, 0, 'rut')
    }
  }
  return filtered(new T.DataTexture(pixels, n, n, T.RGFormat))
}

export function groundUniforms(world: World) {
  const [[x, z], [a, b], , [c, d]] = world.gardens.find((g) => g.kind === 'garden')!.points
  const angle = Math.atan2(b - z, a - x)
  return {
    garden: { value: new T.Vector4((a + c) / 2, (b + d) / 2, Math.cos(angle), Math.sin(angle)) },
    town: { value: town },
    street: { value: streetDetail(world) },
    gravel: { value: gravel() },
  }
}
