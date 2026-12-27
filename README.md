# Process

## 004 · From “it” to “I”

**“Have it find a marked action item and a question. Hurry.”**

Who decides when the work is done? Here the request sets the pace. The process checks its own work and can withhold a claim of completion. We use **objectiveability** to mean stating a testable aim, comparing it with observable evidence and revising the next attempt.

Open `index.html` locally. The new **Reflection** view uses the same action and question extractors as the earlier framework builder. Switch views to access all previous modes.

1. Choose **Put it to work**. With **Hurry** checked, the first pass reads one nonempty line. The report describes the process in the third person.
2. Choose **Pause and reflect**. The voice changes to first person. The process compares its coverage and evidence with its stated objective. Any unread lines require **REVIEW**, even when the first line contains all requested markers.
3. Follow the decision. The process checks any remaining lines. **READY** means that it has inspected all lines and found every requested category. **HOLD** identifies missing evidence. It cannot borrow evidence from older cycles.
4. Choose **Next cycle** and repeat the same assignment. When checking the rest rescued a missing category, the process now reads all lines immediately, even when rushed. Try **Missing question** to see it hold the work open. On the next assignment, it checks any still-requested missing category first.

The **{[(<>)]}** journal captures assignment, first pass, objective, observation, assessment, decision, revision and conclusion. Each completed cycle retains its own report. **New process** clears the local journal and rule. **Process .mjs** exports the current rule, unresolved categories and completed cycle count, excluding the journal and working notes.

This is a deterministic model of reflective behavior. Its first-person statements are generated from measured state. The objective and decision rules are programmed. Markers are syntactic, so a line such as `TODO: Ready?` counts as both categories. The demo cannot judge whether a task has actually been performed or infer subjective experience.

### Reuse the process

Save the module and import it from a browser module or Node.js 20+. Each call to `createProcess()` starts an independent continuation of the exported state.

```js
import { createProcess } from './reflection.mjs'
const process = createProcess()
const input = 'TODO: Review the handoff.\nWho will check the final version?'
const outside = process.assign(input, 'both', true)
const inside = process.reflect()
const outcome = process.finish()
console.log(outside.report, inside.choice, outcome.status)
console.log(process.cycle(input).external.read)
```

Run `node --test engine.test.js reflection.test.js` to test the previous builder and the new state transitions. The independent check covers 340 ordered combinations of one to four lines, three goals and two paces, for **2,040 cases**. It checks the decision, the change in policy and the next pass. The browser checks cover both views at desktop and mobile widths.


**003 · Automatic ordering from execution outcomes**

The process can now predict which step will have a result to show first, without asking for a rating. It always executes all requested operations. This changes presentation and execution order. It does not establish that a result is useful to a person, or reduce the amount of work.

## Try Automatic

Open `index.html` from a downloaded copy. Keep the default goal. Choose **Initiate process**, leave **Automatic** selected, then choose **Build framework**. Building or importing alone records nothing. Choose **Run sample** three times. The first two task lists give action items a clear lead. On the third run action items appear first. Samples count as real observations and leave your editor untouched. Use **Clear preferences** before testing your own inputs if you want a clean start.

On each successful cycle, every content operation with at least one match earns one point, regardless of output volume. Word and line counts always produce a summary and do not compete. The last five completed cycles count, including misses and repeat submissions. A unique leader with two or more points goes first **on the next run**. Ties or insufficient evidence restore the original order. The other steps keep their relative order. Session history preserves the old run and its next decision.

Save **Plan .json** to resume in the builder. Version 3 embeds up to five arrays of matched operation names alongside the profile and goal. Raw notes and output strings stay out of the plan. Changing the goal, building another mode or changing the automatic word exclusions starts a new history. A saved plan may disclose the kind of material analyzed. The earlier fixed and rated plans still load.

## What the experiment found

We scored whether the first step matched **before** updating the order. Each synthetic input has exactly one matching operation among recurring words, questions and actions. Every stream starts fresh. The previous-match control starts with recurring words and then uses the last matching operation.

| Input sequence | Original order | Automatic | Previous match |
| --- | ---: | ---: | ---: |
| Eight tasks | 0/8 | 6/8 | 7/8 |
| Four tasks, four questions, four repeated-word inputs | 4/12 | 4/12 | 9/12 |
| Alternating tasks and repeated words | 4/8 | 1/8 | 0/8 |
| All 6,561 length-eight streams | 17,496/52,488 | 17,496/52,488 | 17,496/52,488 |

Recent frequency helps on repeated inputs but lags abrupt changes. For each possible prefix in the exhaustive set, all three next types appear equally often. Any method choosing one step from the prefix alone must score one third on that set. These synthetic streams do not estimate real-world performance.

Run `node experiment.js` to reproduce [the counts](experiment.json). The [experiment](experiment.js) uses the same engine as the builder. Run `node --test engine.test.js` to verify the results and earlier modes.

## Continue learning outside the browser

An Automatic JavaScript export includes a pure transition function. Pass the returned plan explicitly to keep learning. Calling `execute` or the one-shot CLI instead leaves the exported snapshot unchanged.

```js
import { framework, advance } from './framework.mjs'
let plan = framework
for (const input of ['TASK: Align', 'TODO: Record', '[ ] Publish']) {
  const { output, next } = advance(input, plan)
  console.log(output.results[0].label, '→', next.steps[0].label)
  plan = next
}
```

## PROCESS-002 · Explicit ratings

Start with an anonymous process. Run it, choose which result helped you, then watch the next framework change. This is a deterministic ranking rule over five text operations. Everything runs locally without a model, account, package install or server.

### See a preference emerge

Open `index.html` from a downloaded copy. Leave the example goal in place and select **Initiate process**. Leave the name blank, select **Adaptive** and choose **Build framework**. The sample notes run immediately.

| Completed run | Choose | What runs first next time |
| --- | --- | --- |
| 1 | Action items | Recurring words, the original first step |
| 2 | Action items | Action items |
| 3 | Open questions | Action items |
| 4 | Open questions | Recurring words, because the leaders tied |
| 5 | Open questions | Open questions |

Use **Next cycle** between choices. The last completed output keeps its order. The **Next run & export** list shows the new framework immediately. The session history records the steps that actually ran and any subsequent pick.

- Each completed adaptive run accepts at most one explicit choice. You can skip it. Editing notes closes the current rating.
- Only the five latest ratings count. A unique leader with at least two votes moves to the front. Otherwise the compiler's original order applies. The remaining steps keep their relative order. A goal with one step has no alternative order.
- Changing the goal or building a fixed role starts fresh. Renaming the same adaptive process preserves preferences. **Clear preferences** resets the ranking while keeping session history.
- **Plan .json** exports the goal, profile, ordered steps and up to five recent choices. To resume after reload, choose **Load a saved plan** at initiation and select an unmodified JSON export. The builder also accepts PROCESS-001 plans. It recompiles and compares the full structure before accepting a plan. This checks consistency and cannot authenticate who supplied it.
- **Framework .mjs** captures the current order for standalone execution. Ratings happen in the builder. Neither export includes the input notes or results. The goal, name, ignored words and choices may themselves be sensitive. Session history lasts until reload.

## Fixed profiles from PROCESS-001

For the same counting goal the three profiles generate different programs.

| Profile | First step | Next step |
| --- | --- | --- |
| Analyst | Rank recurring words | Count words and lines |
| Editor | Extract questions | Count words and lines |
| Planner | Extract actions | Count words and lines |

A name changes the output label. A role changes the ordered plan. The limit truncates each displayed list after counting matches. Ignored words only affect ranking.

## Run a downloaded framework

With Node.js 20 or later, supply UTF-8 notes on standard input.

```sh
node framework.mjs < notes.txt
```

Or import the generated module in JavaScript. It exports the plan as `framework` and an `execute(text)` function. Save the module next to the importing file.

```js
import { execute } from './framework.mjs'
console.log(execute('TODO: Compare both runs.\nWhich words repeat?'))
```

The plan is reusable configuration. The module includes the runtime and works without the builder. The generator serializes the goal and profile as data and only selects predefined operations.

## Compile from source

```js
const { initiate, personalize, build, cycle, emit } = require('./engine.js')
const processState = initiate('Find questions and repeated lines')
const configured = personalize(processState, {
  name: 'Jane', role: 'Planner', limit: 4, ignore: 'meeting'
})
const plan = build(configured)
const { output, trace } = cycle(plan, 'What changed?\nTODO: Compare versions')
console.log(output, trace)
require('node:fs').writeFileSync('framework.mjs', emit(plan))
```

To keep learning in JavaScript, use the builder API from this repository.

```js
const kit = require('./engine.js')
let plan = kit.build(kit.personalize(kit.initiate('terms and tasks'), {
  name: 'Anonymous', role: 'Adaptive', limit: 4
}))
for (const notes of ['TASK: Check cycle one', 'TODO: Compare cycle two']) {
  const run = kit.cycle(plan, notes)
  plan = run.prefer('actions') // illustrative choice from the operator
}
const resumed = kit.restore(JSON.parse(JSON.stringify(plan)))
console.log(resumed.steps.map(s => s.key)) // ['actions', 'terms']
```

## What the vocabulary means

| Recognized examples | Behavior |
| --- | --- |
| recurring words, keywords, themes | Count repeated lowercase alphanumeric tokens longer than two UTF-16 units, filtering a small English stop list and profile exclusions. Ties keep first occurrence. |
| questions, queries | Keep lines ending in ? or ？. |
| tasks, action items, todos | Keep lines beginning with TODO, TASK or ACTION followed by a colon, or an unchecked box such as `- [ ]`. |
| duplicates, repeated lines | Count identical trimmed nonempty lines, preserving case. |
| count, statistics, metrics | Count Unicode letter/number tokens and nonempty lines. |
| swarm it, zerg it | Select all five operations, executed sequentially. |

Only recognized positive keywords select steps. Negation and arbitrary instructions are outside this grammar. Selecting a chip rewrites the goal as the selected terms. Unrecognized goals stop at initiation. Inputs are limited to 100,000 UTF-16 units. Only fixed roles add a priority step. Both learning modes reorder operations already selected by the goal.

## The cycle `{[(<>)]}`

Each run in the builder replays the goal and profile, checks the regenerated plan against the saved one, and processes fresh input. The exported module runs the compiled plan directly.

| Symbol | Meaning |
| --- | --- |
| `{` | Receive goal |
| `[` | Bind profile |
| `(` | Compile plan |
| `<` | Read notes |
| `>` | Execute steps |
| `)` | Collect outputs |
| `]` | Check output structure and row limits |
| `}` | Record a summary and return to the ready state |

The trace describes the operations of a completed cycle. The checks cover structure, not semantic correctness. A rating or an automatic observation changes only the next plan. The browser holds no trained model.

## Verify

Run `node --test engine.test.js` to exercise all 31 nonempty step sets across three fixed roles, all 3,906 ordered histories of length zero through five for the five-step goal, window eviction, plan import, invalid inputs and independent module execution. For the browser test, run `python3 -m http.server 8000 --bind 127.0.0.1` and open [the check page](http://127.0.0.1:8000/tests/browser.html). It exercises the builder at two viewport widths.

The root contains the static site for GitHub Pages. To serve it from this branch, use **Settings → Pages → Deploy from a branch → main → / (root)**.
