import { MathUtils } from 'three'

export function gait(speed: number) {
  const { smoothstep } = MathUtils
  const trotting = smoothstep(speed, 2.6, 3.8)
  const cantering = smoothstep(speed, 6, 8)
  const galloping = smoothstep(speed, 11, 13)
  const sprint = smoothstep(speed, 17, 22)
  return {
    walk: smoothstep(speed, 0.1, 1.5) - trotting,
    trot: trotting - cantering,
    canter: cantering - galloping,
    gallop: galloping - sprint,
    turbo: sprint,
    breath: 0.1 * cantering + 0.08 * galloping + 0.1 * sprint,
  }
}

export function strideRate(speed: number) {
  const { walk, trot, canter, gallop, turbo } = gait(speed)
  // The head bobs once per recorded stride, every two camera cycles.
  const cycles = walk + 1.6 * trot + 2 * (canter / 0.545 + gallop / 0.469 + turbo / 0.394)
  return 2 * Math.PI * cycles
}
