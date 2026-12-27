'use strict'
const { initiate, personalize, build, cycle, stepsFor, emit, labels, roles } = ProcessKit
const $ = id => document.getElementById(id)
const symbols = '{[(<>)]}'
const meanings = ['Receive goal','Bind profile','Compile plan','Read notes','Execute steps','Collect outputs','Check structure','Record result']
let stage = 0, current, plan, runs = 0, revision = 0
const historyLog = []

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
    const first = roles[role]
    renderSteps(stepsFor(current.requested,role))
    message(1,'Initiated',role + ' puts ' + labels[first].toLowerCase() + ' first.')
  }
}
function show(n) {
  stage = n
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
for (const [name,key] of Object.entries(roles)) {
  const control = el('input','')
  control.type = 'radio'
  control.name = 'role'
  control.value = name
  control.defaultChecked = name === 'Analyst'
  const label = el('label','')
  label.append(control,name,el('span',labels[key]))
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
  const profile = {name:$('name').value, role:$('personal').elements.role.value,
    limit:$('limit').valueAsNumber, ignore:$('ignore').value}
  plan = build(personalize(current,profile))
  revision++
  runs = 0
  show(2)
  $('code').textContent = emit(plan)
  $('purpose').textContent = plan.goal
  $('planTitle').textContent = 'Compiled steps'
  renderSteps(plan.steps)
  $('out').replaceChildren()
  $('resultTitle').textContent = plan.profile.name + ' · ' + plan.profile.role
  message(2,'Built','Ready to run on your notes.')
  $('rerun').textContent = 'Run framework →'
  if ($('notes').value.trim()) execute()
})
function execute() {
  const { output: result, trace } = cycle(plan,$('notes').value)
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
}
bind('execute',execute)
$('notes').oninput = () => {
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
