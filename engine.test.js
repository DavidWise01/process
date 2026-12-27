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
