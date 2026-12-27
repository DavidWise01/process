// PROCESS 003 • The exported module embeds this same runtime, without the UI.
;(function (root) {
  'use strict'
  const roles = Object.freeze({ Analyst: 'terms', Editor: 'questions', Planner: 'actions' })
  const labels = Object.freeze({
    terms: 'Recurring words', questions: 'Open questions',
    actions: 'Action items', duplicates: 'Repeated lines', stats: 'Word & line counts'
  })
  const patterns = {
    terms: /\b(keywords?|themes?|patterns?|terms?|frequency|recurring words|frequent words|repeated words)\b/i,
    questions: /\b(questions?|queries)\b/i,
    actions: /\b(actions?|tasks?|to[ -]?dos?|follow[ -]?ups?)\b/i,
    duplicates: /\b(duplicates?|repeated lines|duplicate lines)\b/i,
    stats: /\b(counts?|stats|statistics|metrics)\b/i
  }
  function initiate(input) {
    if (typeof input !== 'string' || !input.trim() || input.length > 400)
      throw Error('Enter a goal between 1 and 400 characters.')
    const goal = input.trim()
    const all = /\b(swarm it|zerg it)\b/i.test(goal)
    const requested = Object.keys(patterns).filter(key => all || patterns[key].test(goal))
    if (!requested.length) throw Error('Choose a supported task below or mention it in your goal.')
    return { stage: 'initiated', goal, requested }
  }

  function personalize(process, { name, role, limit, ignore = '' }) {
    if (process?.stage !== 'initiated') throw Error('Initiate a process first.')
    if (typeof name !== 'string' || !name.trim() || name.length > 40)
      throw Error('Enter a process name of 1–40 characters.')
    if (typeof role !== 'string' || (role !== 'Adaptive' && role !== 'Automatic' && !Object.hasOwn(roles, role))) throw Error('Select a role.')
    if (!Number.isInteger(limit) || limit < 1 || limit > 20) throw Error('Choose a limit of 1–20.')
    if (typeof ignore !== 'string' || ignore.length > 300) throw Error('Use up to 300 characters for ignored words.')
    const ignored = [...new Set(ignore.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [])]
    return { ...process, stage: 'personalized', profile: { name: name.trim(), role, limit, ignored } }
  }

  // The adaptive process never inserts an unrequested operation.
  function preference(requested, recent = []) {
    if (!Array.isArray(recent) || recent.length > 5 ||
        Array.from(recent).some(key => !requested.includes(key)))
      throw Error('Invalid preference history.')
    const scores = requested.map(key => ({
      key, votes: recent.filter(vote => vote === key).length
    }))
    const high = Math.max(...scores.map(s => s.votes))
    const leaders = scores.filter(s => s.votes === high)
    const first = high >= 2 && leaders.length === 1 ? leaders[0].key : null
    return { first, scores, tied: high >= 2 && leaders.length > 1 }
  }

  // Each row lists operations with a nonempty result in one completed run.
  // Stats always returns a summary, so it cannot compete for priority.
  function outcomeScores(requested, recent = []) {
    const eligible = requested.filter(key => key !== 'stats')
    if (!Array.isArray(recent) || recent.length > 5) throw Error('Invalid outcome window.')
    for (const row of recent) {
      if (!Array.isArray(row) || row.length > eligible.length ||
          row.some((key,i) => !eligible.includes(key) ||
            (i > 0 && eligible.indexOf(key) <= eligible.indexOf(row[i-1]))) ||
          Object.keys(row).length !== row.length) throw Error('Invalid outcome row.')
    }
    const scores = eligible.map(key => ({
      key, votes: recent.filter(row => row.includes(key)).length
    }))
    const high = Math.max(0,...scores.map(s => s.votes))
    const leaders = scores.filter(s => s.votes === high)
    const first = high >= 2 && leaders.length === 1 ? leaders[0].key : null
    return { first, scores, tied: high >= 2 && leaders.length > 1 }
  }

  function automaticSteps(requested, recent, titles) {
    const { first } = outcomeScores(requested,recent)
    const order = first ? [first, ...requested.filter(k => k !== first)] : requested
    return order.map(key => ({
      key, label: titles[key], source: key === first ? 'outcomes' : 'goal'
    }))
  }

  // Shared with the standalone module. Compute the next priority only AFTER execution.
  function afterRun(plan, output, titles) {
    const requested = Object.keys(titles).filter(key => plan.steps.some(s => s.key === key))
    const hits = requested.filter(key => key !== 'stats' &&
      output.results.some(r => r.key === key && r.total > 0))
    const recent = [...plan.recent, hits].slice(-5)
    return { ...plan, steps: automaticSteps(requested,recent,titles), recent }
  }

  function stepsFor(requested,role,recent = []) {
    if (role === 'Automatic') return automaticSteps(requested, recent, labels)
    if (role === 'Adaptive') {
      const { first } = preference(requested,recent)
      const order = first ? [first, ...requested.filter(k => k !== first)] : requested
      return order.map(key => ({
        key, label: labels[key], source: key === first ? 'feedback' : 'goal'
      }))
    }
    const first = roles[role]
    return [...new Set([first, ...requested])].map(key => ({
      key, label: labels[key],
      source: key === first ? (requested.includes(key) ? 'role + goal' : 'role') : 'goal'
    }))
  }
  function build(process, recent = []) {
    if (process?.stage !== 'personalized') throw Error('Personalize the process first.')
    const { goal, profile, requested } = process
    if (profile.role === 'Automatic') {
      const steps = stepsFor(requested,profile.role,recent)
      return { version: 3, cycle: '{[(<>)]}', goal, profile, steps, recent: recent.map(row=>[...row]) }
    }
    if (profile.role === 'Adaptive') {
      const steps = stepsFor(requested, profile.role, recent)
      return { version: 2, cycle: '{[(<>)]}', goal, profile, steps, recent: [...recent] }
    }
    if (!Array.isArray(recent) || recent.length) throw Error('Fixed roles cannot take feedback.')
    const steps = stepsFor(requested, profile.role)
    return { version: 1, cycle: '{[(<>)]}', goal, profile, steps }
  }

  // Self-contained: keep all dependencies inside this function for export.
  function run(plan, input) {
    if (typeof input !== 'string' || !input.trim() || input.length > 100000)
      throw Error('Supply 1–100,000 characters of notes.')
    const lines = input.split(/\r\n?|\n/).map(line => line.trim()).filter(Boolean)
    const words = input.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []
    const { name, role, limit, ignored } = plan.profile
    const skip = new Set([...ignored, ...'the and that this are for from with what when who how can will was have our into should'.split(' ')])
    function repeated(items) {
      const counts = new Map()
      for (const s of items) counts.set(s, (counts.get(s) || 0) + 1)
      return [...counts].filter(([,n]) => n > 1).sort((a,b) => b[1]-a[1])
        .map(([s,n]) => s + ' × ' + n)
    }
    const operations = {
      terms: () => repeated(words.filter(w => w.length > 2 && !skip.has(w))),
      questions: () => lines.filter(s => /[?？]$/.test(s)),
      actions: () => lines.filter(s => /^(?:(?:todo|action|task)\s*:|(?:[-*]\s*)?\[ \])/i.test(s)),
      duplicates: () => repeated(lines),
      stats: () => [words.length + ' words · ' + lines.length + ' nonempty lines']
    }
    const results = plan.steps.map(({key, label}) => {
      if (!Object.hasOwn(operations, key)) throw Error('Unsupported step.')
      const matches = operations[key]()
      return { key, label, total: matches.length, items: matches.slice(0,limit) }
    })
    if (!results.length || new Set(results.map(r => r.key)).size !== results.length ||
        results.some(r => r.items.length !== Math.min(limit,r.total) || r.items.some(s => typeof s !== 'string')))
      throw Error('Invalid result structure.')
    return { name, role, results }
  }

  function restore(plan) {
    // Recreate from known operations only. Never evaluate a saved program.
    if (!plan || !Array.isArray(plan.profile?.ignored) ||
        plan.profile.ignored.some(word => typeof word !== 'string'))
      throw Error('Expected a Process plan.')
    const opened = initiate(plan.goal)
    const bound = personalize(opened, {...plan.profile, ignore:plan.profile.ignored.join(' ')})
    const rebuilt = build(bound, plan.recent)
    if (JSON.stringify(rebuilt) !== JSON.stringify(plan)) throw Error('Plan differs from the compiled profile.')
    return rebuilt
  }

  function cycle(plan, input) {
    const rebuilt = restore(plan)
    const output = run(rebuilt,input)
    const result = {
      output,
      trace: [
        ['Receive goal', rebuilt.goal],
        ['Bind profile', output.name + ' · ' + output.role],
        ['Compile plan', rebuilt.steps.map(s=>s.key).join(' → ')],
        ['Read notes', input.length + ' characters'],
        ['Execute steps', output.results.length + ' operations'],
        ['Collect outputs', output.results.reduce((n,r)=>n+r.items.length,0) + ' displayed rows'],
        ['Check structure', 'Unique steps and row limits checked'],
        ['Record result', 'Run complete']
      ].map(([action,detail],i)=>({symbol:plan.cycle[i],action,detail}))
    }
    if (rebuilt.version === 3) {
      result.next = afterRun(rebuilt,output,labels)
      const hits = result.next.recent.at(-1)
      result.trace[7].detail = 'Matches · ' + (hits.join(', ') || 'none') +
        ' → Next first step · ' + result.next.steps[0].label
    }
    if (rebuilt.version === 2) {
      const profile = rebuilt.profile
      const bound = personalize(initiate(rebuilt.goal), {...profile, ignore:profile.ignored.join(' ')})
      let used = false
      result.prefer = key => {
        if (used) throw Error('This run has already been rated.')
        if (!bound.requested.includes(key)) throw Error('Choose a step from this run.')
        const next = build(bound, [...rebuilt.recent, key].slice(-5))
        used = true
        return next
      }
    }
    return result
  }
  function emit(plan) {
    plan = restore(plan)
    const automatic = plan.version === 3 ? [
      'const titles = '+JSON.stringify(labels)+';',
      outcomeScores.toString(), automaticSteps.toString(), afterRun.toString(),
      'export function advance(input, state = framework) {',
      '  const output = run(state, input);',
      '  return { output, next: afterRun(state, output, titles) };',
      '}', ''
    ].join('\n') : ''
    // User content enters generated source only as a serialized data literal.
    return '// PROCESS 003 · node framework.mjs < notes.txt\n' +
      'export const framework = ' + JSON.stringify(plan,null,2) + ';\n\n' +
      'export ' + run.toString() + '\n\n' +
      'export const execute = input => run(framework, input);\n' +
      automatic +
      "if (typeof process !== 'undefined' && process.argv?.[1] && process.versions?.node) {\n" +
      "  const { pathToFileURL } = await import('node:url');\n" +
      "  if (import.meta.url === pathToFileURL(process.argv[1]).href) {\n" +
      "    const { readFileSync } = await import('node:fs');\n" +
      "    try { console.log(JSON.stringify(execute(readFileSync(0,'utf8')),null,2)); }\n" +
      "    catch (e) { console.error(e.message); process.exitCode = 1; }\n  }\n}\n"
  }
  const api = { initiate, personalize, build, run, cycle, stepsFor, preference, outcomeScores, restore, emit, labels, roles }
  if (typeof module !== 'undefined' && module.exports) module.exports = api
  else root.ProcessKit = api
})(globalThis)
