'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const { mkdtempSync, writeFileSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { initiate, personalize, build, run, cycle, emit, labels, roles } = require('./engine.js')

const base = { name:'Jane', role:'Analyst', limit:4 }
const notes = 'TODO: Test signal\r\nWhy signal?\nWhy signal?\n- [ ] Save\nTASK: Read trace'
const compile = (goal,options={}) => build(personalize(initiate(goal),{...base,...options}))

test('rejects unsupported goals, invalid transitions and invalid profiles', () => {
  for (const goal of ['',null,'unrecognized','x'.repeat(401)]) assert.throws(()=>initiate(goal))
  assert.throws(()=>build(initiate('stats')))
  assert.throws(()=>personalize({},base))
  for (const bad of [{role:'__proto__'},{name:' '},{limit:0},{limit:21},{limit:1.5},{ignore:2}])
    assert.throws(()=>compile('tasks',bad))
})
test('all nonempty task subsets and three profiles compile with role first, once', () => {
  const keys = Object.keys(labels)
  for (let mask=1;mask<32;mask++) for (const [role,first] of Object.entries(roles)) {
    const requested = keys.filter((_,i)=>mask & (1<<i))
    const goal = requested.map(k=>labels[k]).join(', ')
    assert.deepEqual(initiate(goal).requested, requested)
    const plan = compile(goal,{role})
    assert.deepEqual(plan.steps.map(s=>s.key),[...new Set([first,...requested])])
    assert.equal(plan.steps[0].source,requested.includes(first)?'role + goal':'role')
    const {output,trace} = cycle(plan, notes)
    assert.equal(trace.map(s=>s.symbol).join(''),'{[(<>)]}')
    assert.deepEqual(output,run(plan,notes))
    assert.deepEqual(cycle(plan, notes),cycle(plan,notes))
  }
})
test('same goal, personal priorities change the actual generated steps', () => {
  const outputs = Object.keys(roles).map(role=>run(compile('count',{role}),notes))
  assert.deepEqual(outputs.map(o=>o.results[0].items), [
    ['signal × 3','why × 2'], ['Why signal?','Why signal?'], ['TODO: Test signal','- [ ] Save','TASK: Read trace']
  ])
  assert.deepEqual(outputs.map(o=>o.results[1].items[0]),Array(3).fill('11 words · 5 nonempty lines'))
})
test('role and goal overlap once, ignore list and cap change results', () => {
  const plan = compile('keywords and terms',{ignore:'SIGNAL, signal',limit:1})
  assert.deepEqual(plan.profile.ignored,['signal'])
  assert.deepEqual(run(plan,notes+'\nRuby ruby').results,[{key:'terms',label:'Recurring words',items:['why × 2'],total:2}])
})
test('shorthand, exact duplicate lines and Unicode', () => {
  for (const goal of ['Swarm it','Zerg it!']) {
    const {results} = run(compile(goal),'Été été\n猫？\n猫？')
    assert.equal(results.length,5)
    assert.deepEqual(results.map(r=>r.total),[1,2,0,1,1])
    assert.deepEqual(results[0].items,['été × 2'])
    assert.deepEqual(results[3].items,['猫？ × 2'])
  }
})
test('bad notes, changed plans and unknown steps fail', () => {
  const plan = compile('actions')
  for (const input of [' ',null,'x'.repeat(100001)]) assert.throws(()=>cycle(plan,input))
  plan.steps.reverse()
  assert.throws(()=>cycle(plan,notes))
  plan.steps[0].key = 'constructor'
  assert.throws(()=>run(plan,notes))
})
test('exported JavaScript runs independently on stdin and as an import', async () => {
  const dir = mkdtempSync(join(tmpdir(),'process-'))
  try {
    const path = join(dir,'framework.mjs')
    const plan = compile('swarm it " ; throw Error() //',{name:'`$'+'{bad}</script>',limit:1})
    writeFileSync(path,emit(plan))
    const {execute} = await import(require('node:url').pathToFileURL(path))
    for (const input of [notes,'One two three?', 'ACTION: test']) {
      const cli = spawnSync(process.execPath,[path],{input,encoding:'utf8'})
      assert.equal(cli.status,0,cli.stderr)
      assert.deepEqual(JSON.parse(cli.stdout),run(plan,input))
      assert.deepEqual(execute(input),run(plan,input))
    }
    assert.equal(spawnSync(process.execPath,[path],{input:''}).status,1)
    assert.ok(!emit(plan).includes(notes))
  } finally { rmSync(dir,{recursive:true,force:true}) }
})

const { restore, preference } = require('./engine.js')
const adaptive = (goal='swarm it') => compile(goal,{name:'Anonymous',role:'Adaptive'})
const vote = (plan,key) => cycle(plan,notes).prefer(key)
test('anonymous process changes on its third run only after repeated ratings', () => {
  const original = adaptive('terms and tasks')
  const first = cycle(original, notes)
  assert.equal(first.output.name,'Anonymous')
  assert.deepEqual(original.recent,[])
  assert.throws(()=>first.prefer('questions'))
  const rated = first.prefer('actions')
  assert.throws(()=>first.prefer('terms'))
  assert.equal(rated.steps[0].key,'terms')
  assert.equal(cycle(rated,notes).output.results[0].key,'terms')
  const learned = vote(rated,'actions')
  assert.deepEqual(learned.recent,['actions','actions'])
  assert.deepEqual(learned.steps.map(s=>s.key),['actions','terms'])
  assert.equal(cycle(learned,notes).output.results[0].key,'actions')
  assert.equal(first.output.results[0].key,'terms')
  assert.deepEqual(original,adaptive('terms and tasks'))
  assert.equal(cycle(compile('tasks'),notes).prefer,undefined)
})
test('a tie releases the priority and expired votes stop influencing the next plan', () => {
  let plan = adaptive()
  for (const key of ['questions','questions','actions','actions']) plan = vote(plan,key)
  assert.deepEqual(plan.steps,adaptive().steps)
  plan = vote(plan,'questions')
  assert.equal(plan.steps[0].key,'questions')
  plan = vote(plan,'actions')
  assert.equal(plan.steps[0].key,'actions')
  assert.deepEqual(plan.recent,['questions','actions','actions','questions','actions'])
})
test('every rating history through five votes matches an independent tally', () => {
  const keys = Object.keys(labels)
  let checked = 0
  function visit(plan,sequence) {
    checked++
    const tally = keys.map(key=>[key,sequence.join(',').split(key).length-1])
    tally.sort((a,b)=>b[1]-a[1])
    const [[key,n],[,runnerUp]] = tally
    const lead = n >= 2 && n > runnerUp ? key : null
    assert.equal(preference(keys,sequence).first,lead)
    assert.deepEqual(plan.steps.map(s=>s.key),lead ? [lead,...keys.filter(k=>k!==lead)] : keys)
    assert.deepEqual(restore(JSON.parse(JSON.stringify(plan))),plan)
    if (sequence.length < 5)
      for (const next of keys) visit(vote(plan,next),[...sequence,next])
  }
  visit(adaptive(),[])
  assert.equal(checked,3906)
})
test('bounded plan import rejects unsupported or inconsistent histories', () => {
  const plan = adaptive('questions and actions')
  for (const recent of [['terms'],['actions','actions'],['questions',null],Array(6).fill('questions'),{},null])
    assert.throws(()=>restore({...plan,recent}))
  assert.throws(()=>restore({...plan,extra:1}))
  assert.throws(()=>restore({...plan,steps:[]}))
  assert.throws(()=>restore({...plan,profile:{...plan.profile,role:'Analyst'}}))
  assert.throws(()=>cycle(plan,' '))
  assert.deepEqual(restore(compile('stats')),compile('stats'))
})
test('the saved plan resumes feedback and the exported module runs the learned order', async () => {
  const learned = vote(vote(adaptive(),'actions'),'actions')
  const saved = JSON.stringify(learned)
  assert.ok(!saved.includes('Test signal'))
  const restored = restore(JSON.parse(saved))
  assert.deepEqual(vote(restored,'terms'),vote(learned,'terms'))
  const js = emit(restored)
  const module = await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
  assert.deepEqual(module.execute(notes),cycle(learned,notes).output)
  assert.equal(module.execute(notes).results[0].key,'actions')
  assert.deepEqual(module.framework.recent,['actions','actions'])
})
