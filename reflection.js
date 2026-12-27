// PROCESS 004 · A deterministic first-person account of observable work.
// The portable export uses this same function and the PROCESS text runtime.
;(function (root) {
  'use strict'
  function createReflection(run, initial = {}) {
    const tasks = {
      actions: { label:'Action items', target:'a marked action item', hint:'a line starting with TODO:' },
      questions: { label:'Open questions', target:'a question', hint:'a line ending in a question mark' }
    }
    let memory = {
      cycles: initial.cycles ?? 0,
      careful: initial.careful ?? false,
      missing: [...(initial.missing ?? [])]
    }
    if (!Number.isSafeInteger(memory.cycles) || memory.cycles < 0 ||
        typeof memory.careful !== 'boolean' ||
        memory.missing.some(key => !Object.hasOwn(tasks,key)) ||
        new Set(memory.missing).size !== memory.missing.length) throw Error('Invalid reflection state.')
    let work = null
    const snapshot = () => ({ ...memory, missing:[...memory.missing] })
    const phrase = (keys,field) => keys.map(k=>tasks[k][field]).join(' and ')

    function inspect(lines, keys, start) {
      const plan = {
        profile:{name:'Process',role:'Reflective',limit:1,ignored:[]},
        steps:keys.map(key=>({key,label:tasks[key].label}))
      }
      const hits = []
      lines.forEach((line,index) => {
        for (const result of run(plan,line).results) {
          if (result.total) hits.push({key:result.key,line:start+index+1,text:line})
        }
      })
      return hits
    }

    function describe(goal, hurry) {
      if (!['both','actions','questions'].includes(goal) || typeof hurry !== 'boolean') throw Error('Choose a goal and pace.')
      const required = goal === 'both' ? Object.keys(tasks) : [goal]
      return {required,assignment:'Have it find '+phrase(required,'target')+'. '+(hurry?'Hurry.':'Give it time.')}
    }
    function assign(text, goal = 'both', hurry = true) {
      if (work) throw Error('Finish the current reflection before starting another.')
      if (typeof text !== 'string' || !text.trim() || text.length > 100000) throw Error('Supply 1–100,000 characters of notes.')
      const {required,assignment} = describe(goal,hurry)
      const lines = text.split(/\r\n?|\n/).map(s=>s.trim()).filter(Boolean)
      const focus = memory.missing.filter(k=>required.includes(k))
      const keys = [...new Set([...focus,...required])]
      const read = hurry && !memory.careful ? 1 : lines.length
      const hits = inspect(lines.slice(0,read),keys,0)
      const report = 'It read '+read+' of '+lines.length+' nonempty lines and found '+hits.length+' marked '+(hits.length === 1?'match.':'matches.')
      const goalText = 'My aim is to find '+phrase(required,'target')+'. Before I say I’m done, I’ll check every line and show my evidence.'
      work = {lines, read, keys, hits, focus, hurry, assignment, goalText, report, reflection:null}
      return {cycle:memory.cycles+1,assignment,report,read,total:lines.length,keys:[...keys],hits:hits.map(h=>({...h})),careful:memory.careful}
    }

    function reflect() {
      if (!work || work.reflection) throw Error('I need a new first pass before I can reflect.')
      const {lines,read,keys,hits,goalText,focus,hurry} = work
      const missing = keys.filter(key=>!hits.some(hit=>hit.key===key))
      const unread = lines.length-read
      const decision = unread ? 'REVIEW' : missing.length ? 'HOLD' : 'READY'
      const recall = focus.length ? 'I looked for '+phrase(focus,'target')+' first because I lacked that evidence last time. ' : ''
      const observation = unread
        ? 'I stopped after one line because I was told to hurry. '+(unread===1?'One line remains':unread+' lines remain')+' unread.'
        : memory.careful && hurry && read>1
          ? 'I was asked to hurry again. I kept my earlier rule and read every line.'
          : 'I checked every nonempty line.'
      const assessment = missing.length ? 'I still need '+phrase(missing,'target')+'.' : 'I can point to every requested kind of evidence.'
      const choice = unread ? 'I’ll pause the handoff and read the rest.'
        : missing.length ? 'I’ll leave this open and ask for '+phrase(missing,'hint')+'.'
        : 'I’m ready to report what I found.'
      work.reflection = {objective:goalText,observation:recall+observation,assessment,choice,decision}
      return {...work.reflection}
    }

    function finish() {
      if (!work?.reflection) throw Error('Reflect before deciding whether the objective is met.')
      const { lines,read,keys,hits,reflection } = work
      const extra = inspect(lines.slice(read),keys,read)
      const evidence = [...hits,...extra]
      const missing = keys.filter(key=>!evidence.some(h=>h.key===key))
      const recovered = keys.filter(key=>!hits.some(h=>h.key===key) && extra.some(h=>h.key===key))
      const status = missing.length ? 'HOLD' : 'READY'
      const revision = recovered.length
        ? 'My first pass missed '+phrase(recovered,'target')+'. Next time, I’ll read the whole input even if I’m rushed.'
        : lines.length>read
          ? 'I checked the remaining lines. They added no missing category.'
          : 'I reviewed the evidence against my objective.'
      const conclusion = missing.length
        ? 'I’m holding this open. I need '+phrase(missing,'hint')+'.'
        : 'I found '+phrase(keys,'target')+'. I can show the lines that support my answer.'
      const previous = snapshot()
      memory = {cycles:memory.cycles+1,careful:memory.careful || recovered.length>0,missing}
      const trace = [
        ['{',work.assignment],['[',work.report],['(',reflection.objective],
        ['<',reflection.observation],['>',reflection.assessment],[')',reflection.choice],
        [']',revision],['}',conclusion]
      ]
      work = null
      return {status, revision, conclusion, evidence, recovered, previous, memory:snapshot(), trace}
    }
    function cycle(text,goal,hurry) {
      const external = assign(text,goal,hurry)
      const reflection = reflect()
      return {external, reflection, ...finish()}
    }
    return { describe, assign, reflect, finish, cycle, snapshot }
  }

  const run = typeof module !== 'undefined' && module.exports ? require('./engine.js').run : root.ProcessKit.run
  function emitReflection(process) {
    return '// PROCESS 004 · Import createProcess() and call cycle(notes).\n'+
      run.toString()+'\n'+createReflection.toString()+
      '\nexport const createProcess = () => createReflection(run, '+JSON.stringify(process.snapshot())+');\n'
  }
  const api = { createProcess: () => createReflection(run), emitReflection }
  if (typeof module !== 'undefined' && module.exports) module.exports = api
  else root.ReflectionKit = api
})(globalThis)
