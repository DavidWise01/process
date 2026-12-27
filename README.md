# Process

**002 · Experiential personalization**

Start with an anonymous process. Run it, choose which result helped you, then watch the next framework change. This is a deterministic ranking rule over five text operations. Everything runs locally without a model, account, package install or server.

## See a preference emerge

Open `index.html` from a downloaded copy. Leave the example goal in place and select **Initiate process**. Leave the name blank, keep **Adaptive** and choose **Build framework**. The sample notes run immediately.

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

Only recognized positive keywords select steps. Negation and arbitrary instructions are outside this grammar. Selecting a chip rewrites the goal as the selected terms. Unrecognized goals stop at initiation. Inputs are limited to 100,000 UTF-16 units. Only fixed roles add a priority step. Adaptive mode reorders operations already selected by the goal.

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

The trace describes the operations of a completed cycle. The checks cover structure, not semantic correctness. An optional rating after closure changes only the next plan. The browser holds no trained model.

## Verify

Run `node --test engine.test.js` to exercise all 31 nonempty step sets across three fixed roles, all 3,906 ordered histories of length zero through five for the five-step goal, window eviction, plan import, invalid inputs and independent module execution. For the browser test, run `python3 -m http.server 8000 --bind 127.0.0.1` and open [the check page](http://127.0.0.1:8000/tests/browser.html). It exercises the builder at two viewport widths.

The root contains the static site for GitHub Pages. To serve it from this branch, use **Settings → Pages → Deploy from a branch → main → / (root)**.
