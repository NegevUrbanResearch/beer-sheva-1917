import { clamp, ease, layers, mix, type Building } from './model'
import { paint, type Context } from './paint'

function section(era: number, start: number, expected: number) {
  return {
    era, start, expected, rate: 1 / expected, fraction: 0, observed: start,
    phase: 0, rise: 0, next: 0, additions: layers[era].additions,
  }
}

export function createMiniature(ctx: Context) {
  const starts = [0, Infinity, Infinity, Infinity]
  const births = new Map<Building, { at: number, rise: number }>()
  let current = section(0, 0, 2.4)
  let time = 0, trainDuration = 0
  let riseUntil = 0, lastPaint = -1, paintedWidth = 0

  function reveal(rank: number, at: number) {
    const s = current
    while (s.next < s.additions.length && s.additions[s.next].rank <= rank) {
      const rise = s.rise || .155
      births.set(s.additions[s.next++], { at, rise })
      riseUntil = at + rise
    }
  }

  // A milestone changes the rate of new starts. A building already rising keeps its own clock.
  function advance(now: number) {
    const s = current
    while (time < now && s.next < s.additions.length) {
      const dt = Math.min(now - time, 1 / 120)
      time += dt
      const age = time - s.start
      if (!s.fraction && age > .25) s.expected = Math.min(15, age * 10)
      const forecast = Math.min(1, s.fraction + (time - s.observed) / s.expected)
      const target = Math.min(2.6, Math.max(1 / 15, 1 / s.expected + 2.1 * (forecast - s.phase)))
      const stall = ease((time - s.observed - Math.max(.33, s.expected * .22)) / .55)
      s.rate = mix(s.rate, mix(target, .025, stall), 1 - Math.exp(-dt / .18))
      s.phase = clamp(s.phase + s.rate * dt)
      if (age < .1) continue
      const quick = s.expected < 1.05
      if (!s.rise) {
        s.rise = quick ? .155 : .265
        if (!s.era && !quick) trainDuration = Math.min(4.6, Math.max(2.05, s.expected))
      }
      if (!s.era && !quick && age < .19) continue
      const lead = s.era ? .03 : .068
      const span = Math.max(.36, 1 - lead - (s.rise + .045) / s.expected)
      reveal(clamp((s.phase - lead) / span), time)
    }
  }

  function progress(era: number, fraction: number, at: number) {
    advance(at)
    while (era > current.era) {
      reveal(1, at)
      const next = current.era + 1
      const prior = at - current.start
      const estimate = next === 1 ? prior * .7 : Math.min(prior * 1.18, at * .52)
      starts[next] = time = at
      current = section(next, at, Math.max(.42, estimate))
      lastPaint = -1
    }
    const s = current
    if (era !== s.era || fraction <= s.fraction) return
    const age = at - s.start
    // Later eras already have their terrain in memory. Their download time cannot predict scene construction.
    if (fraction >= .2 || era === 0) {
      const estimate = mix(s.expected, age / fraction, s.fraction ? .38 : .9)
      s.expected = Math.min(15, Math.max(.42, estimate))
      if (!s.fraction && age < .36) s.rate = 1 / s.expected
    }
    s.observed = at
    s.fraction = fraction
    if (fraction === 1) reveal(1, at)
  }

  function draw(now: number) {
    advance(now)
    const settled = Math.max(current.start + 1.2, trainDuration, riseUntil)
    if (lastPaint >= settled && paintedWidth === ctx.canvas.width) return
    paintedWidth = ctx.canvas.width
    lastPaint = now
    const [, entry, exit] = starts
    const focus = ease((entry - 1.2) / 3.2) * ease((now - entry) / 1.16) * (1 - ease((now - exit) / 1.12))
    function growth(b: Building) {
      const birth = births.get(b)
      if (!birth) return 0
      const fade = 1 - ease((now - starts[b.until] - b.random * .085) / .17)
      return fade * clamp((now - birth.at) / birth.rise)
    }
    paint(ctx, { now, era: current.era, elapsed: now - current.start, focus, trainDuration, growth })
  }
  return { progress, draw }
}
