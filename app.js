'use strict'
const { initiate, personalize, build, cycle, stepsFor, preference, outcomeScores, restore, emit, labels, roles } = ProcessKit
const $ = id => document.getElementById(id)
const symbols = '{[(<>)]}'
const meanings = ['Receive goal','Bind profile','Compile plan','Read notes','Execute steps','Collect outputs','Check structure','Record result']
let stage = 0, current, plan, runs = 0, revision = 0
const historyLog = []
let pendingRating, sampleIndex = 0
const samples = ['TODO: Align the camera.', 'TASK: Test the microphone.', '[ ] Publish draft.']
function recentForGoal() {
  const role = $('personal').elements.role.value
  if (!plan || plan.goal !== current.goal || plan.profile.role !== role) return []
  if (role === 'Automatic' && JSON.stringify(plan.profile.ignored) !==
      JSON.stringify([...new Set($('ignore').value.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [])])) return []
  return plan.recent || []
}
function viewMemory(recent) {
  const auto = $('personal').elements.role.value === 'Automatic'
  const { scores, first, tied } = (auto ? outcomeScores : preference)(current.requested,recent)
  $('memoryTitle').textContent = auto ? 'Match history' : 'Preference history'
  $('memory').hidden = false
  $('total').textContent = recent.length + (auto ? ' / 5 runs' : ' / 5 ratings')
  $('bars').replaceChildren()
  for (const { key, votes } of scores) {
    const line = el('div','',first === key ? 'score winner' : 'score')
    const meter = el('div','','meter')
    for (let i=0;i<5;i++) meter.append(el('span','', i < votes ? 'fill' : ''))
    line.append(el('span',labels[key]),meter,el('span',String(votes)))
    $('bars').append(line)
  }
  $('reason').textContent = first
    ? labels[first] + ' leads with ' + scores.find(s=>s.key===first).votes + ' picks. It runs first next time.'
    : (tied ? 'Tied scores. Using the original order.' :
      'A step needs two picks and a clear lead in the last five ratings to take priority.')
  if (auto) {
    const why = scores.length < 2 ? 'Choose at least two content steps to see the order change.'
      : first ? labels[first]+' had matches in '+scores.find(s=>s.key===first).votes+' of the last '+recent.length+' runs and leads outright.'
      : tied ? 'The leaders are tied. The original order applies.'
      : 'A step must match in at least two runs and lead outright to take priority.'
    $('reason').textContent = 'One point per matching step in each of the last five runs. Counts are excluded.'
    if (stage === 1) $('reason').textContent += ' '+why
    if (stage === 2) {
      $('first').textContent = plan.steps[0].label+' first'
      $('explain').textContent = why
    }
  }
  $('clear').hidden = stage !== 2 || recent.length === 0
}
function refreshPlan() {
  $('code').textContent = emit(plan)
  $('purpose').textContent = plan.goal
  $('planTitle').textContent = 'Next run & export'
  renderSteps(plan.steps)
  $('prediction').hidden = plan.version !== 3
  $('memory').hidden = plan.version === 1
  if (plan.version !== 1) viewMemory(plan.recent)
}
function clearFeedback() {
  pendingRating = undefined
  $('rate').replaceChildren()
  $('feedback').hidden = true
}
function offerRating(result, detail) {
  clearFeedback()
  if (!result.prefer) return
  $('feedback').hidden = false
  $('prompt').textContent = 'One optional pick per run. Your choice updates the next run and both exports.'
  pendingRating = result.prefer
  for (const {key,label} of result.output.results) {
    const b = el('button',label)
    b.dataset.key = key
    b.onclick = () => {
      if (pendingRating !== result.prefer) return
      const next = pendingRating(key)
      pendingRating = undefined
      plan = next
      refreshPlan()
      detail.append(el('p','Preferred · '+label+' → Next first step · '+plan.steps[0].label))
      $('rate').replaceChildren()
      $('prompt').textContent = 'Saved “'+label+'”. Next cycle starts with '+plan.steps[0].label.toLowerCase()+'.'
      message(7,'Choice saved','The results below keep their original order. The next plan is ready.')
    }
    $('rate').append(b)
  }
}
$('clear').onclick = () => {
  plan = build(personalize(current,{...plan.profile, ignore:plan.profile.ignored.join(' ')}))
  clearFeedback()
  refreshPlan()
  message(7,'Cleared','The next cycle uses the original order. Session history is unchanged.')
}


function el(tag, text, cls) {
  const node = document.createElement(tag)
  node.textContent = text
  if (cls) node.className = cls
  return node
}

function draw(phase) {
  const svg = $('orbit')
  svg.replaceChildren()
  function shape(tag, attrs) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag)
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value)
    svg.append(node)
  }
  for (let i = 0; i < 56; i++) {
    const t = i * Math.PI / 28
    const x = 112 * Math.cos(t), y = 51 * Math.sin(t)
    const angle = Math.atan2(112*Math.sin(t),51*Math.cos(t))*180/Math.PI
    shape('ellipse', {cx:x,cy:y,rx:47,ry:12+10*Math.cos(2*t),fill:'none',
      transform:'rotate(-15) rotate('+angle+' '+x+' '+y+')',
      stroke:i%7 ? '#a9e2ab' : '#d4ff8f','stroke-width':i%7 ? 0.85 : 1.6,
      opacity:0.47 + 0.29*Math.sin(t)})
  }
  $('phases').replaceChildren()
  for (let i = 0; i < 8; i++) {
    const t = (i-2)*Math.PI/4
    const point = {cx:112*Math.cos(t),cy:51*Math.sin(t), transform:'rotate(-15)'}
    const active = phase === i
    if (active) shape('circle',{...point,r:14,fill:'#c5fa78',opacity:0.2})
    shape('circle',{...point,r:active?6:3,fill:active?'#e3ffa4':'#9caf9a',stroke:'#101616'})
    const symbol = el('span',symbols[i],active?'active':'')
    symbol.title = meanings[i]
    $('phases').append(symbol)
  }
}

function message(phase, status, caption) {
  draw(phase)
  $('state').textContent = status
  $('caption').textContent = caption
}
function renderSteps(steps) {
  $('count').textContent = String(steps.length).padStart(2,'0')
  $('steps').replaceChildren(...steps.map((s,i) => {
    const li = el('li','')
    li.append(el('span',String(i+1).padStart(2,'0'),'num'), el('span',s.label), el('span',s.source,'origin'))
    return li
  }))
}
function detect() {
  try { return initiate($('goal').value).requested } catch { return [] }
}
function preview() {
  $('error').hidden = true
  if (stage === 0) {
    const keys = detect()
    for (const b of $('choices').children) b.setAttribute('aria-pressed',String(keys.includes(b.dataset.key)))
    renderSteps(keys.map(key=>({ label:labels[key],source:'goal' })))
    $('planTitle').textContent = 'Detected steps'
    message(0,'Draft','Choose a goal to start the cycle.')
  } else if (stage === 1) {
    $('planTitle').textContent = 'Plan preview'
    const role = $('personal').elements.role.value
    $('memory').hidden = role !== 'Adaptive'
    if (role === 'Adaptive' || role === 'Automatic') {
      const recent = recentForGoal()
      viewMemory(recent)
      renderSteps(stepsFor(current.requested,role,recent))
      message(1,'Initiated',role === 'Automatic' ? 'Results from prior cycles set the next priority.' : 'Your choices set the order. All requested steps stay in the plan.')
      return
    }
    const first = roles[role]
    renderSteps(stepsFor(current.requested,role))
    message(1,'Initiated',role + ' puts ' + labels[first].toLowerCase() + ' first.')
  }
}
function show(n) {
  stage = n
  clearFeedback()
  $('memory').hidden = true
  $('error').hidden = true
  ;['start','personal','built'].forEach((id,i) => {
    $(id).hidden = n !== i
    const item = $('stages').children[i]
    item.classList.toggle('on', i <= n)
    if (n === i) item.setAttribute('aria-current','step')
    else item.removeAttribute('aria-current')
  })
  preview()
}

for (const [key,label] of Object.entries(labels)) {
  const b = el('button',label)
  b.type = 'button'
  b.dataset.key = key
  b.onclick = () => {
    const selected = new Set(detect())
    if (selected.has(key)) selected.delete(key)
    else selected.add(key)
    $('goal').value = Array.from(selected,k=>labels[k]).join(', ')
    preview()
  }
  $('choices').append(b)
}
for (const [name,key] of Object.entries({Automatic:null,Adaptive:null,...roles})) {
  const control = el('input','')
  control.type = 'radio'
  control.name = 'role'
  control.value = name
  control.defaultChecked = name === 'Automatic'
  const label = el('label','')
  label.append(control,name,el('span',labels[key] || (name === 'Automatic' ? 'Learn from matches' : 'Learn from ratings')))
  $('roles').append(label)
}
function bind(id,fn) {
  $(id).onsubmit = e => {
    e.preventDefault()
    $('error').hidden = true
    try { fn() } catch(err) {
      $('error').textContent = err.message
      $('error').hidden = false
    }
  }
}
$('goal').oninput = $('personal').oninput = preview
bind('start', () => {
  current = initiate($('goal').value)
  show(1)
  $('name').focus()
})
bind('personal', () => {
  const profile = {name:$('name').value.trim() || 'Anonymous', role:$('personal').elements.role.value,
    limit:$('limit').valueAsNumber, ignore:$('ignore').value}
  const recent = recentForGoal()
  activate(build(personalize(current,profile),recent),true)
})
function activate(next,autoRun) {
  plan = next
  sampleIndex = 0
  $('last').hidden = true
  $('sample').textContent = 'Run sample 1 of 3'
  revision++
  runs = 0
  show(2)
  refreshPlan()
  $('out').replaceChildren()
  $('resultTitle').textContent = plan.profile.name + ' · ' + plan.profile.role
  message(2,'Built','Ready to run on your notes.')
  $('rerun').textContent = 'Run framework →'
  if (autoRun && plan.version !== 3 && $('notes').value.trim()) execute()
}
$('load').onclick = () => $('file').click()
$('file').onchange = async () => {
  const file = $('file').files[0]
  if (!file) return
  $('file').value = ''
  try {
    if (file.size > 32768) throw Error('Plan exceeds 32 KiB.')
    const next = restore(JSON.parse(await file.text()))
    if (stage !== 0) return
    const profile = next.profile
    $('goal').value = next.goal
    current = initiate(next.goal)
    $('name').value = profile.name
    $('personal').elements.role.value = profile.role
    $('limit').value = profile.limit
    $('ignore').value = profile.ignored.join(' ')
    activate(next,false)
  } catch(err) {
    $('error').textContent = 'Could not load plan. Choose an unmodified Process JSON export.'
    $('error').hidden = false
  }
}
function execute(input = $('notes').value, sample = false) {
  const completed = cycle(plan,input)
  const { output: result, trace } = completed
  runs++
  $('out').replaceChildren()
  for (const r of result.results) {
    $('out').append(el('h3',r.label))
    const list = el('ul','')
    for (const item of r.items) list.append(el('li',item))
    $('out').append(list)
    if (!r.total) $('out').append(el('p','No matches.'))
    else if (r.total > r.items.length) $('out').append(el('p','Showing '+r.items.length+' of '+r.total))
  }
  $('rerun').textContent = 'Next cycle ↻'
  message(7,'Cycle ' + runs + ' complete',result.results.length + ' steps checked. Change the notes to run again.')
  const record = 'Build '+revision+' / Run '+runs+' · '+result.name+' · '+result.role+' · '+
    result.results.map(r=>r.label+' ('+r.total+')').join(' / ')
  historyLog.push({ record, trace })
  $('history').hidden = false
  $('logtitle').textContent = 'Session history · '+historyLog.length
  const line = el('li','')
  const details = el('details','')
  details.append(el('summary',record))
  for (const step of trace) details.append(el('p',step.symbol+' '+step.action+' · '+step.detail))
  line.append(details)
  $('log').prepend(line)
  offerRating(completed, details)
  if (completed.next) {
    plan = completed.next
    refreshPlan()
    const used = result.results[0]
    $('last').hidden = false
    $('last').textContent = (sample ? 'Sample · '+input : 'Your notes') +
      ' — '+used.label+' ran first and returned '+used.total+' match'+(used.total===1?'':'es')+'.'
    message(7,'Cycle '+runs+' complete','Next up · '+plan.steps[0].label)
  }
}
$('sample').onclick = () => {
  $('error').hidden = true
  execute(samples[sampleIndex],true)
  sampleIndex = (sampleIndex+1) % samples.length
  $('sample').textContent = 'Run sample '+(sampleIndex+1)+' of 3'
}
bind('execute',execute)
$('notes').oninput = () => {
  $('last').hidden = true
  clearFeedback()
  $('out').replaceChildren()
  $('error').hidden = true
  message(3,'Input changed','Run the framework to update the results.')
}
$('back').onclick = () => show(0)
$('edit').onclick = () => show(1)
$('reset').onclick = () => {
  $('start').reset()
  $('personal').reset()
  $('execute').reset()
  $('code').textContent = ''
  $('out').replaceChildren()
  current = plan = undefined
  show(0)
  $('goal').select()
}
function download(content,name,type) {
  const a = document.createElement('a')
  const url = URL.createObjectURL(new Blob([content],{type}))
  a.href = url
  a.download = name
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),2000)
}
$('download').onclick = () => download(emit(plan),'framework.mjs','text/javascript')
$('json').onclick = () => download(JSON.stringify(plan,null,2),'plan.json','application/json')
show(0)
