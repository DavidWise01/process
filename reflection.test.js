'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const {createProcess,emitReflection} = require('./reflection')
const late = 'TODO: Review\nReport\n\nWho owns it?'
test('the same assignment changes after reflection and can be reset',()=>{
  const p=createProcess()
  const a=p.cycle(late)
  const b=p.cycle(late)
  assert.equal(a.external.assignment,b.external.assignment)
  assert.equal(a.external.read,1)
  assert.equal(a.reflection.decision,'REVIEW')
  assert.deepEqual(a.recovered,['questions'])
  assert.equal(a.evidence.at(-1).line,3)
  assert.equal(a.status,'READY')
  assert.equal(a.trace.map(t=>t[0]).join(''),'{[(<>)]}')
  assert.equal(b.external.read,3)
  assert.equal(b.reflection.decision,'READY')
  assert.deepEqual(b.previous,a.memory)
  assert.deepEqual(createProcess().cycle(late),a)
})
test('HOLD persists without fresh support, then redirects the next search',()=>{
  const p=createProcess()
  assert.equal(p.cycle(late).status,'READY')
  const h=p.cycle('TASK: Check')
  assert.equal(h.status,'HOLD')
  assert.deepEqual(h.memory.missing,['questions'])
  const r=p.cycle(late)
  assert.deepEqual(r.external.keys,['questions','actions'])
  assert.equal(r.status,'READY')
  assert.deepEqual(r.memory.missing,[])
})
test('early success still needs coverage, and does not teach a false rescue',()=>{
  const x=createProcess().cycle('TODO: Ready?\nNoise')
  assert.equal(x.reflection.decision,'REVIEW')
  assert.equal(x.status,'READY')
  assert.equal(x.memory.careful,false)
  assert.deepEqual(x.recovered,[])
})
test('the phases cannot be skipped or repeated, and external edits cannot change state',()=>{
  const p=createProcess()
  assert.throws(()=>p.reflect())
  assert.throws(()=>p.assign('   '))
  assert.throws(()=>p.assign('Hello','unknown'))
  const r=p.assign(late)
  r.hits.length=0
  assert.throws(()=>p.assign('other'))
  assert.throws(()=>p.finish())
  p.reflect().decision='READY'
  assert.throws(()=>p.reflect())
  assert.equal(p.snapshot().cycles,0)
  const a=p.finish()
  assert.equal(a.status,'READY')
  a.memory.missing.push('actions')
  assert.deepEqual(p.snapshot().missing,[])
  assert.throws(()=>p.finish())
})
test('all one to four line inputs, both paces and three goals agree with a separate oracle',()=>{
  const inputs=['plain','TASK: Check','Ready？','[ ] Ready?']
  let count=0
  for(let size=1;size<=4;size++) for(let i=0;i<4**size;i++){
    const codes=Array.from({length:size},(_,k)=>(i>>(2*k))&3)
    const text=codes.map(c=>inputs[c]).join('\r\n')
    const all=codes.reduce((a,b)=>a|b)
    for(const [goal,mask] of [['both',3],['questions',2],['actions',1]]) for(const hurry of [true,false]){
      const p=createProcess()
      const a=p.cycle(text,goal,hurry)
      const rescue=Boolean(hurry && (all & mask & ~codes[0]))
      assert.equal(a.status,(all & mask)===mask?'READY':'HOLD')
      assert.equal(a.memory.careful,rescue)
      assert.equal(p.cycle(text,goal,hurry).external.read,rescue||!hurry?size:1)
      count++
    }
  }
  assert.equal(count,2040)
})
test('export carries the last closed state without the working notes',async()=>{
  const p=createProcess()
  p.cycle(late)
  p.cycle('TODO: private_draft')
  const src=emitReflection(p)
  assert.ok(!src.includes('private_draft'))
  const lib=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
  const copy=lib.createProcess()
  assert.deepEqual(copy.cycle(late),p.cycle(late))
})
