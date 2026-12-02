const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.join(__dirname, '..');

function app(saved) {
  const elements = new Map();
  const storage = { value: saved || null };
  const spoken = [];
  const get = id => {
    if (!elements.has(id)) elements.set(id, {
      value: '', style: {}, classList: { toggle() {}, remove() {}, add() {} },
    });
    return elements.get(id);
  };
  const speechSynthesis = { cancel() {}, speak(value) { spoken.push(value); } };
  const context = vm.createContext({
    document: { getElementById: get, querySelectorAll: () => [], addEventListener() {} },
    localStorage: { getItem: () => storage.value, setItem: (_, value) => storage.value = value },
    window: { speechSynthesis }, speechSynthesis,
    SpeechSynthesisUtterance: function(text) { this.text = text; }, confirm: () => true,
  });
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  for (const match of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
    const src = match[1].match(/src="([^"]+)"/);
    vm.runInContext(src ? fs.readFileSync(path.join(root, src[1]), 'utf8') : match[2], context);
  }
  return { run: code => vm.runInContext(code, context), storage, spoken, get };
}

test('imports all Kanji and filters each JLPT level without dropping unclassified entries', () => {
  const a = app();
  a.run(`$('contentType').onchange({target:{value:'kanji'}})`);
  assert.equal(a.run('activeData().length'), 2136);
  assert.equal(a.run('new Set(activeData().map(idOf)).size'), 2136);
  assert.equal(a.run('activeData().every(c => c.romaji && c.meaning)'), true);
  for (const [level, count] of [['5',79],['4',166],['3',367],['2',367],['1',985],['unclassified',172]]) {
    a.run(`lesson.onchange({target:{value:'${level}'}})`);
    assert.equal(a.run('filtered().length'), count);
  }
  assert.equal(a.run('KANJI_DATA.filter(c => c.englishFallback).length'), 113);
});

test('searches character, Han Viet, On/Kun and radical; reveals readings and speaks kana', () => {
  const a = app();
  a.run(`$('contentType').onchange({target:{value:'kanji'}})`);
  for (const query of ['一', 'nhất', 'いち', 'ひと.つ']) {
    a.run(`$('search').oninput({target:{value:${JSON.stringify(query)}}})`);
    assert.equal(a.run(`filtered().some(c => c.kana === '一')`), true);
  }
  a.run(`$('search').oninput({target:{value:'一'}}); state.idx = filtered().findIndex(c => c.kana === '一'); render(); speak();`);
  assert.match(a.get('example').textContent, /On: いち/);
  assert.match(a.get('romaji').textContent, /nhất/);
  assert.equal(a.spoken[0].text, 'いち');
  a.run(`$('search').oninput({target:{value:'nhất 一'}})`);
  assert.equal(a.run(`filtered().some(c => c.kana === '一')`), true);
});

test('persists Kanji filters and progress separately and preserves other learning modes', () => {
  const a = app();
  a.run(`$('contentType').onchange({target:{value:'kanji'}}); lesson.onchange({target:{value:'5'}}); mark(true);`);
  assert.equal(a.run('Object.keys(state.kanjiKnown).length'), 1);
  assert.equal(a.run('Object.keys(state.known).length'), 0);
  a.run(`$('status').onchange({target:{value:'known'}})`);
  assert.equal(a.run('filtered().length'), 1);
  const restored = app(a.storage.value);
  assert.equal(restored.run('filtered().length'), 1);
  assert.equal(restored.get('lesson').value, '5');
  assert.equal(restored.get('status').value, 'known');
  for (const mode of ['common', 'vocab', 'grammar']) {
    restored.run(`$('contentType').onchange({target:{value:'${mode}'}})`);
    assert.ok(restored.run('filtered().length') > 0);
  }
  restored.run(`$('contentType').onchange({target:{value:'kanji'}}); $('reset').onclick();`);
  assert.equal(restored.run('Object.keys(state.kanjiKnown).length'), 0);
});
