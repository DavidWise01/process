// Score the first step selected BEFORE the new notes arrive.
'use strict'
const { initiate, personalize, build, cycle } = require('./engine.js')
const assert = require('node:assert/strict')
const profile = {name:'Anonymous',role:'Automatic',limit:4}
const start = build(personalize(initiate('terms, questions and actions'),profile))
const types = ['terms','questions','actions']

function evaluate(sequences) {
  const scores = { sequences:0, inputs:0, original:0, automatic:0, previous:0 }
  for (const sequence of sequences) {
    scores.sequences++
    let plan = start
    let last = types[0]
    for (const [index,code] of [...sequence].entries()) {
      const first = plan.steps[0].key
      const text = ['echo echo','Ready','TASK: Check'][code]+' '+index+(code==='1'?'?':'')
      const { output, next } = cycle(plan,text)
      const target = types[code]
      assert.deepEqual(output.results.filter(r=>r.total>0).map(r=>r.key),[target])
      scores.inputs++
      scores.automatic += Number(first === target)
      scores.original += Number(types[0] === target)
      scores.previous += Number(last === target)
      plan = next
      last = target
    }
  }
  return scores
}
function* streams() {
  for (let i=0;i<3**8;i++) yield i.toString(3).padStart(8,'0')
}
function experiment() {
  return {
    metric:'Number of inputs where the first operation returned a match',
    types, digitOrder:'0 = terms, 1 = questions, 2 = actions',
    repeatedTasks:evaluate(['22222222']),
    changingBlocks:evaluate(['222211110000']),
    alternating:evaluate(['20202020']),
    allLengthEight:evaluate(streams())
  }
}
if (require.main===module) console.log(JSON.stringify(experiment(),null,2))
module.exports = { experiment }
