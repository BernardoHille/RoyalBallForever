import { Match } from '../src/sim/match'
import { coach } from '../src/sim/tactics'
import { DT, type Level } from '../src/sim/model'
const results = []
const count = Number(process.argv[2]) || 3
for (let level = 0; level < 3; level++) {
  for (let n = 0; n < count; n++) {
    const m = new Match(level as Level, false, true, 400 + n)
    m.coach = coach
    let longest = 0,
      held = 0,
      holder = -1,
      posts = 0,
      dives = 0,
      loose = 0
    for (let i = 0; i < 650 / DT && m.phase !== 'end'; i++) {
      m.step()
      if (m.phase !== 'play') continue
      if (m.events.some((e) => e.type === 'post')) posts++
      if (m.players.some((p) => p.motion === 'dive' && p.anim > 0.47)) dives++
      if (!m.owner) loose += DT
      held = holder === m.b.owner ? held + DT : 0
      holder = m.b.owner
      longest = Math.max(longest, held)
      if (!Number.isFinite(m.b.x + m.b.y + m.b.z)) throw Error('invalid ball')
    }
    const [a, b] = m.tally
    results.push({
      level,
      n,
      score: m.score.join('-'),
      time: Math.round(m.age),
      shots: [a.shots, b.shots].join('-'),
      saves: a.saves + b.saves,
      posts,
      dives,
      passes: a.passes + b.passes,
      complete: Math.round(((a.complete + b.complete) / (a.passes + b.passes)) * 100),
      tackles: a.tackles + b.tackles,
      fouls: a.fouls + b.fouls,
      poss: Math.round((a.poss / (a.poss + b.poss)) * 100),
      loose: Math.round(loose),
      longest: longest.toFixed(1),
      end: m.phase,
    })
  }
}
console.table(results)
