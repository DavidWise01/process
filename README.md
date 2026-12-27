# Process

**001 · From intent to a reusable framework**

Process a set of notes, then change the profile and see what changes in the generated program. This first implementation uses deterministic keyword matching and local JavaScript. It has no package dependencies, model calls, background workers or telemetry.

## Try it

Open `index.html` from a downloaded copy. The browser reads the CSS and scripts from the same folder.

1. **Initiate** with `Count words and lines`. The preview shows the operations matched by the goal.
2. **Personalize** the process. Choose a name, a role, a row limit and optional words to ignore. The role inserts one priority step, removing any overlap with the goal.
3. **Build** to run on sample notes. Change the notes and use **Next cycle** to reuse the same plan. Expand **Session history** for the eight phases of each successful run.
4. **Export** the program or the JSON plan. Each contains the goal and profile. Neither embeds the input notes or results. History stays in the tab until reload. A new process resets the form and sample notes while keeping the session history.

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

## What the vocabulary means

| Recognized examples | Behavior |
| --- | --- |
| recurring words, keywords, themes | Count repeated lowercase alphanumeric tokens longer than two UTF-16 units, filtering a small English stop list and profile exclusions. Ties keep first occurrence. |
| questions, queries | Keep lines ending in ? or ？. |
| tasks, action items, todos | Keep lines beginning with TODO, TASK or ACTION followed by a colon, or an unchecked box such as `- [ ]`. |
| duplicates, repeated lines | Count identical trimmed nonempty lines, preserving case. |
| count, statistics, metrics | Count Unicode letter/number tokens and nonempty lines. |
| swarm it, zerg it | Select all five operations, executed sequentially. |

Only recognized positive keywords select steps. Negation and arbitrary instructions are outside this grammar. Selecting a chip rewrites the goal as the selected terms. Unrecognized goals stop at initiation. Inputs are limited to 100,000 UTF-16 units. The role always contributes its priority step.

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

The trace describes the operations of a completed cycle. The checks cover structure, not semantic correctness. No training or automatic personalization happens between runs.

## Verify

Run `node --test engine.test.js` to exercise all 31 nonempty step sets across three roles, error handling and the exported module. For the browser test, run `python3 -m http.server 8000 --bind 127.0.0.1` and open [the check page](http://127.0.0.1:8000/tests/browser.html). It exercises the builder at two viewport widths.

The root contains the static site for GitHub Pages. To serve it from this branch, use **Settings → Pages → Deploy from a branch → main → / (root)**.
