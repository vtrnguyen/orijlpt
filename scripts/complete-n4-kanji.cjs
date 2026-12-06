const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const context = vm.createContext({});
for (const file of ['kanji-data.js','n4-data.js','n4-complete-data.js']) vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context);
const rows = vm.runInContext('KANJI_DATA',context);
const vocab = vm.runInContext('N4_COMPLETE_VOCAB',context);
const practice = fs.readFileSync(path.join(root,'data/n4-kanji-additions.psv'),'utf8').trim().split(/\r?\n/).map(line => {
  const [character,meaning,word,reading,wordMeaning,example,translation] = line.split('|');
  return {character,meaning,word,reading,wordMeaning,example,translation};
});
for (const p of practice) {
  const card = rows.find(c=>c.level==='N4'&&c.character===p.character);
  if (!card) throw new Error('Missing N4 Kanji: '+p.character);
  card.meaning = p.meaning;
  card.words = [{word:p.word,reading:p.reading,meaning:p.wordMeaning,example:p.example,translation:p.translation}];
  const related = vocab.filter(c=>c.kanji.includes(p.character)&&c.kanji!==p.word&&c.example?.includes(c.kanji));
  for(const c of related.slice(0,2)) card.words.push({word:c.kanji,reading:c.kana,meaning:c.meaning,example:c.example,translation:c.translation});
  delete card.pendingExamples;
}
if(rows.some(c=>!c.words?.length||!c.meaning)) throw new Error('Incomplete Kanji practice data');
const header = '// Readings: NVL4826/kanji-data-hanviet @ 1ceaa5ffb6fe755d3f5a296d9cc3b4f24f0fe514.\n'
  + '// N4 scope includes old level 3 and OpenJLPT N4, retaining existing cards.\n'
  + '// Extended dataset: CC BY-SA 4.0. See STUDY-DATA-SOURCES.md and upstream license notices.\n';
fs.writeFileSync(path.join(root,'kanji-data.js'),header+'const KANJI_DATA = '+JSON.stringify(rows,null,2)+';\n');
console.log('N4 Kanji complete:',rows.filter(c=>c.level==='N4').length);
