const pkg = require('pokemon-showdown');
const { Dex } = pkg;
const fs = require('fs');
const path = require('path');

async function main() {
    // Correcting the format target to Champions M-A (VGC 2026 Reg M-A)
    const CHAMPIONS_MA = {
        name: "[Gen 9 Champions] VGC 2026 Reg M-A",
        id: "gen9championsvgc2026regma",
        mod: 'champions',
        gameType: 'doubles',
        ruleset: ['Flat Rules', 'VGC Timer', 'Open Team Sheets'],
        banlist: [],
        restricted: [],
        unbattleable: [],
        unbanlist: [],
    };

    console.log(`Extracting legality for format: ${CHAMPIONS_MA.name}...`);

    try {
        const dex = Dex.mod('champions');
        const ruleTable = dex.formats.getRuleTable(CHAMPIONS_MA);

        const results = {
            pokemon: [],
            moves: [],
            items: [],
            abilities: [],
        };

        console.log('Processing Pokémon...');
        for (const species of dex.species.all()) {
            if (species.isNonstandard && species.isNonstandard !== 'Unobtainable') continue;
            
            if (ruleTable.check('pokemon:' + species.id)) continue;
            if (species.tier === 'Illegal') continue;

            results.pokemon.push({
                name: species.name,
                id: species.id,
                types: species.types,
                baseStats: species.baseStats,
                abilities: species.abilities,
                tier: species.tier,
                tags: species.tags || []
            });
        }

        console.log('Processing Moves...');
        for (const move of dex.moves.all()) {
            if (move.isNonstandard && move.isNonstandard !== 'Unobtainable') continue;
            if (ruleTable.check('move:' + move.id)) continue;

            results.moves.push({
                name: move.name,
                id: move.id,
                type: move.type,
                category: move.category,
                basePower: move.basePower,
                accuracy: move.accuracy,
                pp: move.pp,
            });
        }

        console.log('Processing Items...');
        for (const item of dex.items.all()) {
            if (item.isNonstandard && item.isNonstandard !== 'Unobtainable') continue;
            if (ruleTable.check('item:' + item.id)) continue;

            results.items.push({
                name: item.name,
                id: item.id,
                desc: item.desc,
            });
        }

        console.log('Processing Abilities...');
        for (const ability of dex.abilities.all()) {
            if (ability.isNonstandard && ability.isNonstandard !== 'Unobtainable') continue;
            if (ruleTable.check('ability:' + ability.id)) continue;

            results.abilities.push({
                name: ability.name,
                id: ability.id,
                desc: ability.desc,
            });
        }

        const outputDir = path.join(__dirname, 'output');
        if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir);
        }

        fs.writeFileSync(path.join(outputDir, 'pokemon.json'), JSON.stringify(results.pokemon, null, 2));
        fs.writeFileSync(path.join(outputDir, 'moves.json'), JSON.stringify(results.moves, null, 2));
        fs.writeFileSync(path.join(outputDir, 'items.json'), JSON.stringify(results.items, null, 2));
        fs.writeFileSync(path.join(outputDir, 'abilities.json'), JSON.stringify(results.abilities, null, 2));

        console.log(`Success! Extracted for ${CHAMPIONS_MA.name}:
        - ${results.pokemon.length} Pokémon
        - ${results.moves.length} Moves
        - ${results.items.length} Items
        - ${results.abilities.length} Abilities`);
        console.log(`Files written to: ${outputDir}`);
    } catch (err) {
        console.error('An error occurred during extraction:');
        console.error(err);
        if (err.stack) console.error(err.stack);
    }
}

main();
