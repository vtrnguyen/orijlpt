const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const KEY = 'minna_n5_flashcard_progress_v1';

function app(savedValue, storageDisabled = false) {
  const elements = new Map();
  const spoken = [];
  const prompts = [];
  const storage = {value: savedValue ? JSON.stringify(savedValue) : null};
  function get(id) {
    if (!elements.has(id)) {
      const classes = new Set();
      const attrs = {};
      const children = new Map();
      const element = {
        value: '', style: {}, dataset: {}, textContent: '', innerHTML: '',
        classList: {
          add: name => classes.add(name), remove: name => classes.delete(name),
          contains: name => classes.has(name),
          toggle(name, force) {
            const add = force === undefined ? !classes.has(name) : force;
            add ? classes.add(name) : classes.delete(name);
            return add;
          },
        },
        setAttribute: (key, value) => attrs[key] = value,
        getAttribute: key => attrs[key],
        querySelector(selector) {
          if (!children.has(selector)) children.set(selector, {});
          return children.get(selector);
        },
        querySelectorAll: () => [], focus() {},
      };
      Object.defineProperty(element, 'selectedOptions', {get: () => [{textContent: element.value}]});
      elements.set(id, element);
    }
    return elements.get(id);
  }
  const speechSynthesis = {cancel() {}, speak(value) {spoken.push(value);}};
  const context = vm.createContext({
    document: {getElementById: get, querySelectorAll: () => [], addEventListener() {}},
    localStorage: {
      getItem: () => {if (storageDisabled) throw new Error('disabled'); return storage.value;},
      setItem: (_, value) => {if (storageDisabled) throw new Error('disabled'); storage.value = value;},
    },
    window: {speechSynthesis},
    SpeechSynthesisUtterance: function(text) {this.text = text;},
    confirm: message => {prompts.push(message); return true;},
  });
  for (const match of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
    const src = match[1].match(/src="([^"]+)"/);
    vm.runInContext(src ? fs.readFileSync(path.join(root, src[1]), 'utf8') : match[2], context);
  }
  return {
    run: code => vm.runInContext(code, context), storage, spoken, get, prompts,
    level: value => vm.runInContext(`$('level').onchange({target:{value:${JSON.stringify(value)}}})`, context),
    mode: value => vm.runInContext(`$('contentType').onchange({target:{value:${JSON.stringify(value)}}})`, context),
    json: code => JSON.parse(vm.runInContext(`JSON.stringify(${code})`, context)),
  };
}

test('N4 has 25 populated lessons, Vietnamese examples, and stable unique card IDs', () => {
  const a = app();
  a.level('N4');
  for (const [mode, count] of [['vocab',723], ['grammar',75], ['common',60], ['kanji',207]]) {
    a.mode(mode);
    assert.equal(a.run('activeData().length'), count);
    assert.equal(a.run('new Set(activeData().map(idOf)).size'), count);
    if (['vocab','grammar'].includes(mode)) {
      assert.deepEqual(a.json('[...new Set(activeData().filter(c=>typeof c.lesson==="number").map(c=>c.lesson))]'), Array.from({length:25},(_,i)=>i+26));
      assert.ok(a.run('activeData().every(c => c.meaning && c.example && c.translation)'));
      for (let lesson = 26; lesson <= 50; lesson++) {
        a.run(`$('lesson').onchange({target:{value:'${lesson}'}})`);
        assert.equal(a.run('filtered().length'), mode === 'vocab' ? 10 : 3);
      }
    }
  }
});

test('Kanji have readings, meanings, compounds containing the character, and translated examples', () => {
  const a = app();
  const rows = a.json('KANJI_DATA');
  assert.equal(rows.filter(c=>c.level==='N5').length,103);
  assert.equal(rows.filter(c=>c.level==='N4').length,207);
  assert.equal(new Set(rows.map(c=>c.level+'|'+c.character)).size,310);
  const expectedN5 = '一二九七人入八十三上下口大女山川土千子小中五六円天手日月木水火出右四左本白目立万今分午友少父北半古外母休先名年気百耳男花見足車会多毎行西何来社言学空金雨安国店東長前南後食校時高週魚買道間話電飲聞語読生新駅書';
  assert.deepEqual(rows.filter(c=>c.level==='N5').map(c=>c.character).sort(),[...expectedN5].sort());
  for (const c of rows) {
    assert.ok(Array.isArray(c.on) && Array.isArray(c.kun));
    assert.ok(c.on.length + c.kun.length > 0);
    assert.ok(c.meaning && c.hanViet && c.strokes > 0);
    assert.ok(c.words.length > 0);
    assert.equal(new Set(c.words.map(w=>w.word)).size,c.words.length);
    for (const w of c.words) {
      assert.ok(w.word.includes(c.character), `${c.character} in ${w.word}`);
      assert.match(w.reading,/^[ぁ-ゖー]+$/);
      assert.ok(w.meaning && w.example && w.translation);
      assert.ok(w.example.includes(w.word),`${w.word} in example`);
    }
  }
  for (const level of ['N5','N4']) {
    a.level(level);a.mode('kanji');
    const lessons=a.json('[...new Set(activeData().map(c=>c.lesson))]');
    let total=0;
    for(const lesson of lessons) {
      a.run(`$('lesson').onchange({target:{value:'${lesson}'}})`);
      const count=a.run('filtered().length');
      assert.ok(count>0 && count<=10);
      total+=count;
    }
    assert.equal(total,level==='N5'?103:207);
  }
});

test('migrates old N5 progress and filters without changing the original IDs', () => {
  const first = app();
  const oldId=first.run('idOf(DATA[0])');
  const grammarId=first.run('GRAMMAR_LESSONS[0].id');
  const saved={known:{[oldId]:1},lesson:'1',status:'known',search:'',order:[oldId],idx:0,
    grammarKnown:{[grammarId]:1},grammarLesson:'1',commonKnown:{kept:1},contentType:'vocab'};
  const a=app(saved);
  assert.equal(a.run('progress.level'),'N5');
  assert.equal(a.run('filtered().length'),1);
  assert.equal(a.run('idOf(current())'),oldId);
  assert.equal(a.get('lesson').value,'1');
  a.mode('grammar');assert.equal(a.run('isKnown(current())'),true);
  const stored=JSON.parse(a.storage.value);
  assert.equal(stored.version,2);
  assert.equal(stored.levels.N5.known[oldId],1);
  assert.equal(stored.levels.N5.commonKnown.kept,1);
});

test('each level and mode has independent progress, filters, and reset', () => {
  const a=app();
  for(const level of ['N5','N4']) {
    a.level(level);
    for(const mode of ['vocab','grammar','common','kanji']) {
      a.mode(mode);a.run('mark(true)');
      a.run(`$('status').onchange({target:{value:'known'}})`);
      assert.equal(a.run('filtered().length'),1);
    }
  }
  a.run('$("reset").onclick()');
  assert.match(a.prompts[0],/N4/);
  assert.equal(a.run('filtered().length'),0);
  a.level('N5');assert.equal(a.run('filtered().length'),1);
  a.level('N4');a.mode('grammar');assert.equal(a.run('filtered().length'),1);
  const restored=app(JSON.parse(a.storage.value));
  assert.equal(restored.run('progress.level'),'N4');
  assert.equal(restored.run('state.contentType'),'grammar');
  assert.equal(restored.run('filtered().length'),1);
  restored.level('N5');restored.mode('vocab');assert.equal(restored.run('filtered().length'),1);
});

test('searches On, Kun without dots, Han Viet, compounds, meanings and examples', () => {
  const a=app();a.mode('kanji');
  for (const query of ['食','ショク','しょく','たべる','thực','食事','しょくじ','bữa ăn']) {
    a.run(`$('search').oninput({target:{value:${JSON.stringify(query)}}})`);
    assert.ok(a.run('filtered().some(c=>c.character==="食")'),query);
  }
  a.level('N4');a.mode('kanji');
  a.run(`$('search').oninput({target:{value:'ギン'}})`);
  assert.ok(a.run('filtered().some(c=>c.character==="銀")'));
});

test('Kanji pronunciation uses a full word, and empty states clear stale details', () => {
  const a=app();a.mode('kanji');a.run('speak()');
  assert.equal(a.spoken[0].text,'いちがつ');
  assert.equal(a.spoken[0].lang,'ja-JP');
  assert.match(a.get('kanjiDetails').innerHTML,/Âm On/);
  assert.match(a.get('kanjiDetails').innerHTML,/Âm Kun/);
  assert.match(a.get('kanjiDetails').innerHTML,/tháng một/);
  a.run('flipCard()');assert.equal(a.get('card').getAttribute('aria-expanded'),'true');
  a.run('move(1)');assert.equal(a.get('card').getAttribute('aria-expanded'),'false');
  a.run(`$('search').oninput({target:{value:'no-match-xyz'}})`);
  assert.equal(a.get('kanjiDetails').hidden,true);
  assert.equal(a.get('kanjiDetails').innerHTML,'');
  assert.equal(a.get('speak').disabled,true);
  assert.equal(a.get('frontLesson').textContent,'');
  const restored=app(JSON.parse(a.storage.value));assert.equal(restored.run('filtered().length'),0);
});

test('switching levels cancels speech, restores filters and never mixes lesson ranges', () => {
  const a=app();
  a.run(`$('lesson').onchange({target:{value:'5'}})`);
  a.level('N4');a.run(`$('lesson').onchange({target:{value:'30'}})`);
  assert.ok(a.run('filtered().every(c=>c.lesson===30)'));
  a.level('N5');assert.equal(a.get('lesson').value,'5');
  assert.ok(a.run('filtered().every(c=>c.lesson===5)'));
  a.level('N4');assert.equal(a.get('lesson').value,'30');
  a.mode('common');assert.match(a.get('lesson').innerHTML,/Giao tiếp/);
  a.mode('grammar');assert.match(a.get('romaji').textContent,/N4/);
  assert.match(a.get('example').textContent,/Vì tôi bị đau đầu/);
  a.mode('kanji');a.level('N5');
  assert.equal(a.run('state.contentType'),'kanji');
  assert.equal(a.run('activeData().length'),103);
  a.level('N4');assert.equal(a.run('activeData().length'),207);
});

test('shuffle preserves the set, and learning/known filters respond to marking in both levels', () => {
  const a=app();
  for(const level of ['N5','N4']) {
    a.level(level);a.mode('kanji');
    const ids=a.json('filtered().map(idOf).sort()');
    a.run('$("shuffle").onclick()');assert.deepEqual(a.json('filtered().map(idOf).sort()'),ids);
    a.run('move(-1)');assert.equal(a.run('state.idx'),ids.length-1);
    a.run('mark(true)');a.run(`$('status').onchange({target:{value:'learning'}})`);
    assert.equal(a.run('filtered().length'),ids.length-1);
    a.run(`$('status').onchange({target:{value:'known'}})`);
    assert.equal(a.run('filtered().length'),1);
    a.run('mark(false)');assert.equal(a.run('filtered().length'),0);
  }
});

test('handles unavailable storage and recovers invalid persisted levels/modes', () => {
  assert.ok(app(null,true).run('filtered().length')>0);
  const a=app({version:2,level:'N1',levels:{N5:{contentType:'removed-mode',lesson:'99'}}});
  assert.equal(a.run('progress.level'),'N5');
  assert.equal(a.run('state.contentType'),'vocab');
  assert.equal(a.get('lesson').value,'all');
  assert.ok(a.run('filtered().length')>0);
});

test('N5 vocabulary covers every reference entry while retaining every legacy card', () => {
  const a=app();
  const reference=JSON.parse(fs.readFileSync(path.join(root,'data/n5-vocab-reference.json'),'utf8'));
  assert.equal(reference.length,674);
  assert.equal(a.run('N5_VOCAB.length'),1037);
  assert.equal(a.run('new Set(N5_VOCAB.map(c=>c.id)).size'),1037);
  assert.equal(a.run('new Set(N5_VOCAB.map(c=>c.kana+"|"+c.kanji)).size'),1037);
  assert.deepEqual(a.json('N5_VOCAB.flatMap(c=>c.referenceIds).sort()'),reference.map(c=>c.id).sort());
  assert.equal(a.run('N5_VOCAB_ADDITIONS.length'),248);
  assert.ok(a.run('N5_VOCAB_ADDITIONS.every(c=>c.meaning && c.example && c.translation && c.romaji)'));
  assert.ok(a.run('DATA.every(c=>N5_VOCAB.some(n=>n.legacyIds?.includes(`${c.lesson}|${c.kana}|${c.kanji}`)))'));
  for(const group of a.json('[...new Set(N5_VOCAB_ADDITIONS.map(c=>c.lesson))]')) {
    a.run(`$('lesson').onchange({target:{value:${JSON.stringify(group)}}})`);
    assert.ok(a.run('filtered().length')>0);
    assert.ok(a.run('filtered().length')<=20);
  }
});

test('N5 vocabulary and Kanji remain different card types with independent progress', () => {
  const a=app();
  assert.equal(a.run('activeData().length'),1037);
  assert.ok(a.run('activeData().every(c=>c.kind==="vocab" && !c.on && !c.kun && !c.words)'));
  a.run('mark(true)');
  a.mode('kanji');assert.equal(a.run('activeData().length'),103);
  assert.ok(a.run('activeData().every(c=>c.kind==="kanji" && c.character.length===1)'));
  assert.equal(a.run('activeData().filter(isKnown).length'),0);
  a.run('mark(true)');
  a.mode('vocab');assert.equal(a.run('activeData().filter(isKnown).length'),1);
  a.run('$("reset").onclick()');
  a.mode('kanji');assert.equal(a.run('activeData().filter(isKnown).length'),1);
});

test('deduplication preserves progress on all old aliases and can unmark it', () => {
  const first=app();
  const duplicate=first.json('N5_VOCAB.find(c=>c.legacyIds?.length>1)');
  assert.ok(duplicate);
  const legacyId=duplicate.legacyIds.at(-1);
  const a=app({known:{[legacyId]:1},status:'known',contentType:'vocab'});
  assert.equal(a.run('filtered().length'),1);
  assert.equal(a.run('current().id'),duplicate.id);
  a.run('mark(false)');assert.equal(a.run('filtered().length'),0);
  for(const id of duplicate.legacyIds)assert.equal(JSON.parse(a.storage.value).levels.N5.known[id],undefined);
});

test('search finds dictionary forms without adding a second polite-form flashcard', () => {
  const a=app();
  a.run(`$('search').oninput({target:{value:'会う'}})`);
  assert.equal(a.run('filtered().length'),1);
  assert.ok(a.run('current().dictionaryForms.includes("会う")'));
  assert.match(a.get('kana').textContent,/あいます/);
  a.run(`$('search').oninput({target:{value:'せっけん'}})`);
  assert.match(a.get('meaning').textContent,/xà phòng/);
  a.run(`$('search').oninput({target:{value:'半分'}})`);
  assert.match(a.get('meaning').textContent,/một nửa/);
});

test('N4 covers the entire reference with Vietnamese examples and stable legacy IDs', () => {
  const a=app();a.level('N4');a.mode('vocab');
  const reference=JSON.parse(fs.readFileSync(path.join(root,'data/n4-vocab-reference.json'),'utf8'));
  assert.equal(reference.length,630);
  assert.equal(a.run('N4_COMPLETE_VOCAB.length'),723);
  assert.equal(a.run('N4_VOCAB_ADDITIONS.length'),473);
  assert.equal(a.run('new Set(N4_COMPLETE_VOCAB.map(c=>c.id)).size'),723);
  assert.equal(a.run('new Set(N4_COMPLETE_VOCAB.map(c=>c.kana+"|"+c.kanji)).size'),723);
  assert.deepEqual(a.json('N4_COMPLETE_VOCAB.flatMap(c=>c.referenceIds).sort()'),reference.map(c=>c.id).sort());
  assert.ok(a.run('N4_COMPLETE_VOCAB.every(c=>c.meaning && c.example && c.translation && c.kind==="vocab")'));
  assert.ok(a.run('N4_VOCAB.every(c=>N4_COMPLETE_VOCAB.some(n=>n.legacyIds?.includes(c.id)))'));
  for(const group of a.json('[...new Set(N4_VOCAB_ADDITIONS.map(c=>c.lesson))]')) {
    a.run(`$('lesson').onchange({target:{value:${JSON.stringify(group)}}})`);
    assert.ok(a.run('filtered().length')>0 && a.run('filtered().length')<=20);
  }
  assert.match(a.get('lesson').innerHTML,/Từ N4 bổ sung/);
  assert.doesNotMatch(a.get('lesson').innerHTML,/Từ N5 bổ sung/);
});

test('N4 Kanji cover both reference lists and preserve every existing character', () => {
  const a=app();a.level('N4');a.mode('kanji');
  const reference=JSON.parse(fs.readFileSync(path.join(root,'data/n4-kanji-reference.json'),'utf8'));
  assert.equal(reference.legacyLevel3.length,181);
  assert.equal(reference.modernN4.length,169);
  assert.equal(reference.preserved.length,166);
  const expected=[...new Set([...reference.legacyLevel3,...reference.modernN4,...reference.preserved])].sort();
  assert.deepEqual(a.json('activeData().map(c=>c.character).sort()'),expected);
  for(const character of ['太','坊','凄','痩','洗']) {
    assert.ok(a.run(`activeData().some(c=>c.character===${JSON.stringify(character)} && c.on.length && c.words.length)`));
  }
  assert.ok(a.run('activeData().every(c=>c.kind==="kanji" && !c.pendingExamples)'));
});

test('N4 old progress survives expansion and newly added words remain independent of Kanji', () => {
  const first=app();
  const legacyId=first.run('N4_VOCAB[0].id');
  const a=app({version:2,level:'N4',levels:{N4:{known:{[legacyId]:1},contentType:'vocab',status:'known',lesson:'26'}}});
  assert.equal(a.run('filtered().length'),1);
  assert.equal(a.run('current().id'),legacyId);
  a.run(`$('status').onchange({target:{value:'all'}})`);
  a.run(`$('lesson').onchange({target:{value:'all'}})`);
  a.run(`$('search').oninput({target:{value:'いらっしゃる'}})`);
  assert.equal(a.run('filtered().length'),1);
  assert.match(a.get('kana').textContent,/いらっしゃいます/);
  a.run(`$('search').oninput({target:{value:'ガス'}})`);
  assert.match(a.get('meaning').textContent,/khí ga/);
  a.run('mark(true)');a.mode('kanji');
  assert.equal(a.run('activeData().filter(isKnown).length'),0);
  a.run('mark(true)');a.mode('vocab');
  assert.equal(a.run('activeData().filter(isKnown).length'),2);
});
