# Technical Vocabulary — this project, three ways

The same story told three times: (1) in full industry jargon, (2) in plain
language with the matching technical term after each phrase, (3) as a
glossary table anchoring every term to the moment it appeared in this
project. Read 1 to test yourself, 2 to decode it, 3 to make it stick.

---

## 1. The jargon-dense version

### What it is

This project is a small **data-extraction script** (`extract.cjs`) that
computes the legal **metagame** — the set of Pokémon, moves, items, and
abilities allowed in one specific competitive **format** — by driving the
official Smogon **battle simulator library** (`pokemon-showdown`) as a
**dependency**, rather than re-implementing its rules by hand. The target
format is `[Gen 9 Champions] VGC 2026 Reg M-A`, a **community-run mod**
("Champions") layered on top of the base simulator via Showdown's **mod
system**.

### Sourcing the rules

Showdown ships that mod's TypeScript source (`showdown_repo/data/mods/champions/*.ts`
— `rulesets.ts`, `formats-data.ts`, `moves.ts`, `abilities.ts`, `items.ts`,
`learnsets.ts`, `conditions.ts`, `scripts.ts`) inside its **monorepo**, but not
in the published **npm package** (`node_modules/pokemon-showdown`), so the
project **shallow-clones** (`git clone --depth 1`) the upstream repo to get
current mod data and treats it as a build **artifact** excluded from
**version control** via `.gitignore`. Because those `.ts` files reference
global types that only exist inside the full monorepo's **type-checking**
context, they can't be run through the strict TypeScript **compiler**
(`tsc`); instead `npm run setup` uses **esbuild** to **transpile** (strip
types, no type-checking) and bundle them straight to **CommonJS** (`.cjs`),
writing the compiled output directly into
`node_modules/pokemon-showdown/dist/data/mods/champions/` so the installed
library's own **module loader** picks the mod up as if it shipped there.

### Computing legality

`extract.cjs` calls `Dex.mod('champions')` to get a **modded Dex** (Showdown's
per-format data-access object over species/moves/items/abilities), builds a
**format descriptor** object naming the ruleset (`Flat Rules`, `VGC Timer`,
`Open Team Sheets` — Champions' equivalent of Reg M/M-A legality: no
**Mythicals**, no **Restricted Legendaries**, **Species Clause**, **Item
Clause**), and asks the Dex for that format's **`RuleTable`** — a resolved,
flattened lookup of every ban/unban/whitelist rule after **rule
inheritance** is applied. For every entry in the Dex's full catalogs
(`dex.species.all()`, `.moves.all()`, `.items.all()`, `.abilities.all()`) it
filters out anything flagged **`isNonstandard`** (unless the mod explicitly
marks it merely `'Unobtainable'`, a softer flag it still lets through) and
anything the `RuleTable.check()` method reports as banned by prefixed key
(`'pokemon:' + id`, `'move:' + id`, etc.) — `check()` returns `''` for an
explicit **whitelist** entry, a ban-reason string if banned, or `null` if
neither, which the script treats as "keep." What survives is **serialized**
to four flat JSON arrays (`output/pokemon.json`, `moves.json`, `items.json`,
`abilities.json`), each entry trimmed to only the fields this project cares
about (types, **base stats**, hidden/regular **ability slots**, competitive
**tier**, move **base power**/**accuracy**/**PP**, etc.) rather than
Showdown's full internal object shape.

### The sibling tool

`update_mappings.cjs` is a one-off **post-processing** script for a
*different, sibling* project (`Pokemon Champions Advance`): it reads a
pre-generated JSON list of Mega Evolution **base → stone → mega** triplets,
**cross-references** it against that other project's own legal-species
**YAML** config (string-splitting on the `legal:`/`overrides:` section
markers rather than a YAML parser) to drop any triplet whose base, stone, or
mega isn't legal there, and **injects** the filtered result as a new
`mappings:` block back into that YAML file. It shares no runtime code path
with `extract.cjs` — it's a maintenance helper that happens to live in this
repo.

---

## 2. The plain-language version

This project is a script that figures out which Pokémon, moves, items, and
abilities are legal to use in a specific competitive ruleset (**format**) —
here, a fan-made ruleset called "Champions," version "VGC 2026 Reg M-A"
(**metagame**). Rather than trying to re-derive all those rules by hand, the
script leans on the real, actively-maintained battle engine that Smogon
(the group that runs competitive Pokémon) publishes as a code library
(**battle simulator library**, the npm package `pokemon-showdown`), and just
asks *it* what's legal (**dependency**).

The catch: that library's public, installable version doesn't include the
"Champions" ruleset — that lives only in Smogon's full source code
repository (**monorepo**) at `showdown_repo/`. So a setup step
(`npm run setup`) downloads a fresh copy of just that repository
(**shallow clone** — history-free, to keep it quick) to get the Champions
rule files, which are deliberately left out of this project's own tracked
history (`.gitignore`) since they're downloaded fresh each time, not
authored here.

Those rule files are written in a typed dialect of JavaScript
(**TypeScript**) that expects to run inside the full downloaded repo's
setup, so the project can't use the normal, careful type-checking compiler
(**tsc**) on them — that would fail on missing context. Instead it uses a
very fast tool called **esbuild** to just strip out the type annotations and
convert the files to a format Node.js can run directly (**CommonJS**,
`.cjs` files), and drops the result straight into the folder where the
installed simulator library expects to find "mods" — so the library loads
Champions as if it had shipped with it all along.

With that in place, the main script asks the simulator library for the
"Champions" **rules engine** (`Dex.mod('champions')`), describes the exact
format it wants checked (which ban-list, which extra rules — no Mythical
Pokémon, no Restricted Legendaries, only one of each held item across a
team, and so on), and asks the library to resolve all of that down into one
master answer sheet (**`RuleTable`**) that says, for any given Pokémon,
move, item, or ability, whether it's explicitly allowed, explicitly banned,
or neither. The script then walks every Pokémon/move/item/ability the
library knows about, skips anything flagged as not normally obtainable in
games, skips anything the answer sheet marks as banned, and keeps the rest
— writing four clean, trimmed-down lists to `output/*.json` with just the
facts this project needs (a Pokémon's types and stats, a move's power and
PP, and so on), rather than every internal detail the library tracks.

There's also a second, unrelated helper script (`update_mappings.cjs`) that
does maintenance for a *different* project next door
("Pokemon Champions Advance"): it takes a list of Mega Evolution
combinations, throws out any that reference a Pokémon or item not legal in
that other project's own settings file, and pastes the survivors into that
file. It doesn't share any logic with the main extractor — it just happens
to be kept in this same folder.

---

## 3. Glossary — term → meaning → where it happened here

### Simulator & mod architecture

| Term | Plain meaning | In this project |
|---|---|---|
| **battle simulator library** | reusable code that runs Pokémon battles/rules, published as a package | `pokemon-showdown` npm dependency in `package.json`, imported in `extract.cjs` line 1 |
| **monorepo** | one repository holding many related pieces of a project | `showdown_repo/`, the full cloned Smogon Pokémon Showdown source |
| **mod system** | Showdown's mechanism for layering a custom ruleset/data over the base game | `Dex.mod('champions')`; source at `showdown_repo/data/mods/champions/` |
| **modded Dex** | the data-access object returned once a mod is selected | `const dex = Dex.mod('champions');` in `extract.cjs` |
| **format** | one specific named ruleset/metagame to validate against | the `CHAMPIONS_MA` object in `extract.cjs`, id `gen9championsvgc2026regma` |
| **format descriptor** | the plain object describing a format's name/mod/ruleset/banlist | the `CHAMPIONS_MA` literal (name, mod, gameType, ruleset, banlist, restricted) |
| **RuleTable** | the fully resolved (inherited, flattened) set of ban/whitelist rules for a format | `dex.formats.getRuleTable(CHAMPIONS_MA)`; implemented in `showdown_repo/sim/dex-formats.ts:154` |
| **rule inheritance** | a ruleset built by extending/overriding a base ruleset | `flatrules` in `showdown_repo/data/mods/champions/rulesets.ts` sets `inherit: true` and adds to a parent ruleset |
| **`RuleTable.check()`** | look up whether one thing is banned, whitelisted, or untouched by the rules | called as `ruleTable.check('pokemon:' + species.id)` etc.; returns `''`/reason-string/`null` per `dex-formats.ts:154-158` |
| **`isNonstandard`** | a Dex-level flag marking something not normally obtainable/standard | checked and skipped (except `'Unobtainable'`) for species, moves, items, abilities in `extract.cjs` |
| **tier** | Smogon's competitive usage-based ranking of a species | `species.tier` field kept in `output/pokemon.json` (e.g. `"UU"`), and used to skip `'Illegal'`-tier species |
| **hidden ability** | a species' rarer, non-default ability slot | the `"H"` key inside each Pokémon's `abilities` object in `output/pokemon.json` |
| **Species Clause / Item Clause** | ruleset rules limiting duplicate species/items on a team | named inside `flatrules`'s `ruleset` array in `showdown_repo/data/mods/champions/rulesets.ts` |
| **Mythical / Restricted Legendary** | Showdown's ban-list categories for the rarest species | listed in `flatrules`'s `banlist` in the same file — this is what keeps them out of Reg M-A |

### Build & tooling

| Term | Plain meaning | In this project |
|---|---|---|
| **npm package vs. repo source** | what's published for `npm install` can be smaller than the full source tree | why Champions mod data (in `showdown_repo/`) isn't already inside `node_modules/pokemon-showdown` |
| **shallow clone** | a git clone that skips full commit history for speed | `git clone --depth 1 ...` in the `setup` script in `package.json` |
| **transpile** | convert/strip source to a runnable form without full type-checking | `esbuild` invocation in `npm run setup`, converting the mod's `.ts` files to `.cjs` |
| **esbuild** | a very fast JS/TS bundler/transpiler | the tool used instead of `tsc` for the mod files, per the README's "Why use esbuild?" section |
| **CommonJS (`.cjs`)** | Node's older `require()`-based module format | `extract.cjs`, `update_mappings.cjs`, and the compiled mod output all use it, per the README's "Why Node.js & CommonJS?" |
| **`tsc` / strict type-checking** | TypeScript's own compiler, with full type validation | configured in `tsconfig.json` but deliberately *not* used to build the champions mod files (would fail on missing global types) |
| **serialize** | convert in-memory data to a storable text format | `JSON.stringify(results.pokemon, null, 2)` etc. in `extract.cjs`, written to `output/*.json` |
| **build artifact** | generated output that isn't hand-authored source | `showdown_repo/` and `output/*.json`; the former is excluded via `.gitignore`, the latter is committed |

### The sibling helper script

| Term | Plain meaning | In this project |
|---|---|---|
| **post-processing script** | a script that transforms already-generated data rather than producing it from scratch | `update_mappings.cjs`, which edits another project's YAML file |
| **cross-reference / filter** | keep only entries also present in a second data source | `mappings.filter(m => legalIds.has(m.base) && ...)` in `update_mappings.cjs` |
| **string-splitting parse** | reading structured text by splitting on markers instead of a real parser | `yamlContent.split('legal:')` / `.split('overrides:')` in `update_mappings.cjs`, rather than a YAML library |
| **injection (text)** | inserting generated text into an existing file at a known anchor | `yamlContent.replace(target, target + '\n' + mappingYaml...)` in `update_mappings.cjs` |
