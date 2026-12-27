;(() => {
  'use strict'
  const get = id => document.getElementById(id)
  let subject = ReflectionKit.createProcess()
  let phase
  function switchMode(mirror) {
    get('mirror').hidden = !mirror
    get('builder').hidden = mirror
    get('toMirror').setAttribute('aria-pressed',String(mirror))
    get('toBuilder').setAttribute('aria-pressed',String(!mirror))
  }
  get('toMirror').onclick = () => switchMode(true)
  get('toBuilder').onclick = () => switchMode(false)
  function block(tag,text) {
    const node = document.createElement(tag)
    node.textContent = text
    return node
  }
  const kind = key => key === 'actions' ? 'action item' : 'question'
  function display(n,heading,parts,tag,button) {
    phase = n
    get('verdict').textContent = tag
    get('arc').replaceChildren(...Array.from('{[(<>)]}',(symbol,i)=>{
      const mark = block('span',symbol)
      if (i < n) mark.className = 'done'
      return mark
    }))
    get('voice').replaceChildren(block('h2',heading),...parts.map(t=>block('p',t)))
    get('decide').hidden = !button
    get('decide').textContent = button || ''
    get('saveProcess').disabled = n !== 8 && subject.snapshot().cycles === 0
    get('saveProcess').hidden = n !== 8 && n !== 0
    get('inputs').disabled = n !== 0
    get('work').hidden = n !== 0
  }
  function updateAssignment() {
    get('order').textContent = subject.describe(get('need').value,get('rush').checked).assignment
  }
  function updatePolicy() {
    const state = subject.snapshot()
    const gap = state.missing.map(kind).join(' and ')
    get('policy').textContent = (state.careful ? 'Check every line on the first pass, even when rushed.' :
      'Follow the requested pace on the first pass.') + (gap ? ' Prioritize missing evidence when requested again — '+ gap+'.' : '')
  }
  function ready() {
    const cycle = subject.snapshot().cycles+1
    get('lap').textContent = 'Cycle '+cycle
    get('problem').hidden = true
    get('report').textContent = ''
    get('evidence').replaceChildren()
    updatePolicy()
    updateAssignment()
    display(0,cycle===1?'What counts as done?':'What will I carry forward?',
      [cycle===1?'Someone else has decided how fast the process should work. Let it make a first pass, then give it time to decide whether the work is finished.':'The previous cycle’s rule stays with this process. Try the same assignment again, or change the notes.'],
      'Waiting')
  }
  get('need').onchange = get('rush').onchange = updateAssignment
  get('completeExample').onclick = () => { get('sourceNotes').value = get('sourceNotes').defaultValue }
  get('gapExample').onclick = () => { get('sourceNotes').value = 'TODO: Review the handoff.\nThe draft went out at noon.' }
  get('brief').onsubmit = e => {
    e.preventDefault()
    if (phase !== 0) return
    try {
      const pass = subject.assign(get('sourceNotes').value,get('need').value,get('rush').checked)
      get('problem').hidden = true
      get('report').textContent = pass.report
      display(2,'The first pass is over.',['The instruction was about pace. Has the process met the objective?'],'Work','Pause and reflect →')
      get('decide').focus()
    } catch(err) {
      get('problem').textContent = err.message
      get('problem').hidden = false
    }
  }
  get('decide').onclick = () => {
    if (phase === 2) {
      const r = subject.reflect()
      display(6,r.observation,[r.objective,r.assessment,r.choice],r.decision,
        r.decision === 'REVIEW' ? 'Check the remaining lines →' : 'Record decision →')
    } else if (phase === 6) {
      const result = subject.finish()
      display(8,result.conclusion,[result.revision],result.status,'Next cycle ↻')
      const box = get('evidence')
      box.append(block('small','Evidence · '+result.evidence.length+' matches'))
      // Keep an example of each marked kind visible, even under truncation.
      const examples = new Set()
      for (const key of ['actions','questions']) {
        const found = result.evidence.find(hit=>hit.key===key)
        if (found) examples.add(found)
      }
      for (const hit of result.evidence) {
        if (examples.size >= 10) break
        examples.add(hit)
      }
      for (const hit of [...examples].sort((a,b)=>a.line-b.line)) {
        box.append(block('p','L'+hit.line+' · '+kind(hit.key)+' — '+hit.text))
      }
      if (result.evidence.length>10) box.append(block('p','Showing ten matches with each available category represented.'))
      const entry = block('details','')
      entry.append(block('summary','Cycle '+result.memory.cycles+' · '+result.status))
      for (const [symbol,text] of result.trace) entry.append(block('p',symbol+'  '+text))
      get('diary').hidden = false
      get('recordCount').textContent = 'Reflection journal · '+result.memory.cycles
      get('entries').prepend(entry)
      updatePolicy()
    } else if (phase === 8) {
      ready()
      get('work').focus()
    }
  }
  get('fresh').onclick = () => {
    subject = ReflectionKit.createProcess()
    get('brief').reset()
    get('diary').hidden = true
    get('entries').replaceChildren()
    ready()
  }
  get('saveProcess').onclick = () => download(ReflectionKit.emitReflection(subject),'reflection.mjs','text/javascript')
  ready()
})()
