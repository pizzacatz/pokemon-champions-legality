# Pokemon Champions Legality Extractor

This project extracts legal Pokemon, Moves, Items, and Abilities for the **Champions M-A** format from the Smogon Pokemon Showdown repository.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Run the setup script to fetch and compile the Champions mod:
   ```bash
   npm run setup
   ```

## Usage

Run the extractor:
```bash
npm start
```

The output will be generated in the `output/` directory as JSON files.

## Technical Decisions

### Target Format: Champions M-A
The script targets the `[Gen 9 Champions] VGC 2026 Reg M-A` format. This format is defined in the `champions` mod and uses the `Flat Rules` ruleset, which correctly filters for the "M-A" legality requirements (excluding Mythicals and Restricted Legendaries).

### Why Node.js & CommonJS?
The core `pokemon-showdown` library is a Node.js package. While the source is in TypeScript, the npm distribution uses CommonJS. Using `.cjs` ensures maximum compatibility with the library's internal loaders.

### Why clone the Showdown repo?
The "Champions" mod is a custom/specific Smogon format not included in the standard `pokemon-showdown` npm package. We clone the official repository to get the latest mod data.

### Why use esbuild?
The mod files in the repository are TypeScript but lack global type definitions in their local scope. `esbuild` is used to strip types and compile to CommonJS rapidly without the strict type-checking that would fail due to the missing global context.

### Legality Logic
The script uses the official Showdown `Dex` and `RuleTable` logic. This ensures that the extracted list matches exactly what is legal in the simulator, accounting for complex rules like `Flat Rules` and mod-specific overrides.
