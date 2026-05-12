const fs = require('fs');
const path = require('path');

const mappings = JSON.parse(fs.readFileSync('/home/nuc1/.gemini/tmp/nuc1/mega_mappings.json', 'utf8'));
const yamlPath = '/home/nuc1/Documents/Coding Projects/Pokemon Champions Advance/regulations/m-a.yaml';
let yamlContent = fs.readFileSync(yamlPath, 'utf8');

// Filter mappings by what's actually legal in the YAML
const parts = yamlContent.split('legal:');
const legalSection = parts[1].split('overrides:')[0];
const legalLines = legalSection.split('\n');
const legalIds = new Set(legalLines.filter(l => l.includes('- ')).map(l => l.trim().split('- ')[1]));

const filteredMappings = mappings.filter(m => legalIds.has(m.base) && legalIds.has(m.stone) && legalIds.has(m.mega));

// Format for YAML
let mappingYaml = '      mappings:\n';
filteredMappings.forEach(m => {
  mappingYaml += `        - base: ${m.base}\n          stone: ${m.stone}\n          mega: ${m.mega}\n`;
});

// Update the gimmick section
const target = '      effects: [stat_change, ability_change, typing_change]';
yamlContent = yamlContent.replace(target, target + '\n' + mappingYaml.trimEnd());

fs.writeFileSync(yamlPath, yamlContent);
console.log('Updated ' + filteredMappings.length + ' Mega mappings.');
