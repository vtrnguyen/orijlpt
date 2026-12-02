# Kanji data attribution

`kanji-data.js` preserves every entry and field from `kanji-jouyou.json` in
[NVL4826/kanji-data-hanviet](https://github.com/NVL4826/kanji-data-hanviet),
at commit `1ceaa5ffb6fe755d3f5a296d9cc3b4f24f0fe514`.

The source repository provides 2,136 Jōyō characters. Its README mentions other
JSON variants, but they are not present in that revision. All characters in the
available dataset are included, including the 172 without a `jlpt_new` value.
JLPT labels reproduce the source classification. The 113 entries without
Vietnamese definitions use their original English meanings, explicitly labeled
in the learning card. No translations are generated.

The source is distributed under the MIT license, reproduced in
[KANJI-DATA-LICENSE.txt](KANJI-DATA-LICENSE.txt).

The upstream README credits KANJIDIC, Jonathan Waller's JLPT resources,
WaniKani, KanjiDictVN by trungnt2910, and Từ điển Hán Nôm for its combined data.
See the [upstream README](https://github.com/NVL4826/kanji-data-hanviet/blob/1ceaa5ffb6fe755d3f5a296d9cc3b4f24f0fe514/README.md)
for those source references.

Run feature checks with `node --test tests/kanji.test.cjs`.
