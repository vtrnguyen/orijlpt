// Build the complete reference coverage without confusing vocabulary with Kanji.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const context = vm.createContext({});
for (const match of fs.readFileSync(path.join(root, 'index.html'), 'utf8').matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
  if (!match[1].includes('src=')) vm.runInContext(match[2], context);
}
vm.runInContext(fs.readFileSync(path.join(root, 'n4-data.js'), 'utf8'), context);
const legacy = vm.runInContext('N4_VOCAB', context);
const reference = JSON.parse(fs.readFileSync(path.join(root, 'data/n4-vocab-reference.json'), 'utf8'));
const clean = value => (value || '').normalize('NFKC')
  .replace(/\[[^\]]*\]|\([^)]*\)/g, '')
  .replace(/[\s～〜~・。！？!?,、]/g, '');
function masu(word, pos) {
  const irregular = {'いらっしゃる':'いらっしゃいます', 'おっしゃる':'おっしゃいます', 'くださる':'くださいます', 'なさる':'なさいます'};
  if (irregular[word]) return irregular[word];
  if (pos.includes('v1')) return word.slice(0, -1) + 'ます';
  if (pos.some(p => p.startsWith('vs'))) return word.endsWith('する') ? word.slice(0, -2) + 'します' : word + 'します';
  if (pos.includes('vk')) return word === 'くる' ? 'きます' : word === '来る' ? '来ます' : null;
  const endings = {'う':'い', 'く':'き', 'ぐ':'ぎ', 'す':'し', 'つ':'ち', 'ぬ':'に', 'ぶ':'び', 'む':'み', 'る':'り'};
  if (pos.some(p => p.startsWith('v5')) && endings[word.at(-1)]) return word.slice(0, -1) + endings[word.at(-1)] + 'ます';
  return null;
}
function findLegacy(word) {
  const words = [word.word, ...(word.other_forms || [])];
  const readings = [word.reading, ...(word.other_readings || [])];
  const forms = values => values.flatMap(s => [s, masu(s, word.pos || [])]).filter(Boolean).map(clean);
  const written = forms(words), kana = forms(readings);
  const candidates = legacy.filter(c => kana.includes(clean(c.kana)) || (/^[［\[]お[］\]]/.test(c.kana) && kana.includes('お' + clean(c.kana))));
  return candidates.find(c => c.kanji && c.kanji.split(/[／/]/).some(s => written.includes(clean(s))))
    || candidates.find(c => !c.kanji || !/[\u3400-\u9fff]/.test(word.word));
}
const idOfLegacy = c => c.id;
const matches = reference.map(word => ({word, legacy: findLegacy(word)}));
const missing = matches.filter(m => !m.legacy).map(m => m.word);
if (process.argv.includes('--audit')) {
  console.log(`Reference: ${reference.length}; matched: ${matches.length - missing.length}; missing: ${missing.length}`);
  for (const w of missing) console.log(`${w.word}|${w.reading}|${w.meanings.join('; ')}`);
  process.exit(0);
}
const additions = fs.readFileSync(path.join(root, 'data/n4-vocab-additions.psv'), 'utf8').trim().split(/\r?\n/).map(line => {
  const [word, meaning, example, translation] = line.split('|');
  return {word, meaning, example, translation};
});
const additionalByWord = new Map(additions.map(c => [c.word, c]));
const rows = missing.map((word, i) => {
  const translation = additionalByWord.get(word.word);
  if (!translation?.meaning || !translation.example || !translation.translation) throw new Error(`Missing Vietnamese content: ${word.word}`);
  return {id: `n4-vocab-${word.id}`, kind: 'vocab', level: 'N4', lesson: `extra-${Math.floor(i / 20) + 1}`,
    kana: word.reading, kanji: word.word, romaji: word.romaji, meaning: translation.meaning,
    example: translation.example, translation: translation.translation};
});
const coverage = matches.map(({word, legacy}) => ({sourceId: word.id, word: word.word, reading: word.reading,
  romaji: word.romaji, targetId: legacy ? idOfLegacy(legacy) : `n4-vocab-${word.id}`}));
const header = '// Reference: OpenJLPT @ 0d1d3410bec90bd4098a7c72de820543cb4f707c.\n'
  + '// Derived vocabulary data: CC BY-SA 4.0. Vietnamese additions: OriJLPT, same license.\n'
  + '// See OPENJLPT-NOTICE.md, OPENJLPT-LICENSE.txt, and STUDY-DATA-SOURCES.md.\n';
const code = header + `const N4_VOCAB_ADDITIONS = ${JSON.stringify(rows, null, 2)};\n`
  + `const N4_VOCAB_COVERAGE = ${JSON.stringify(coverage, null, 2)};\n`
  + `const N4_COMPLETE_VOCAB = (() => {
  const byWord = new Map();
  const byId = new Map();
  for (const original of N4_VOCAB) {
    const legacyId = original.id;
    const key = original.kana + '|' + original.kanji;
    let card = byWord.get(key);
    if (!card) {
      card = {...original, id: legacyId, kind: 'vocab', level: 'N4', legacyIds: [], dictionaryForms: [], referenceIds: []};
      byWord.set(key, card);
    }
    card.legacyIds.push(legacyId);
    byId.set(legacyId, card);
  }
  const result = [...byWord.values(), ...N4_VOCAB_ADDITIONS.map(c => ({...c, dictionaryForms: [], referenceIds: []}))];
  for (const c of result) byId.set(c.id, c);
  for (const item of N4_VOCAB_COVERAGE) {
    const card = byId.get(item.targetId);
    if (!card) throw new Error('Missing N4 vocabulary target: ' + item.word);
    card.referenceIds.push(item.sourceId);
    card.dictionaryForms.push(item.word, item.reading, item.romaji);
  }
  return result;
})();\n`;
fs.writeFileSync(path.join(root, 'n4-complete-data.js'), code);
console.log(`Generated N4 vocabulary: ${reference.length} reference entries covered; ${rows.length} additions.`);
