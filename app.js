const KEY = "minna_n5_flashcard_progress_v1";
let saved = {};
try {
  const value = JSON.parse(localStorage.getItem(KEY) || "{}");
  if (value && typeof value === "object" && !Array.isArray(value)) saved = value;
} catch (e) {}
// The existing N5 key and card IDs are retained when migrating old progress.
const progress = saved.version === 2 && saved.levels && typeof saved.levels === "object"
  ? saved : {version: 2, level: "N5", levels: {N5: saved}};
if (!["N5", "N4"].includes(progress.level)) progress.level = "N5";
let state;
function initLevel() {
  const existing = progress.levels[progress.level];
  state = existing && typeof existing === "object" && !Array.isArray(existing) ? existing : {};
  progress.levels[progress.level] = state;
  state.idx = Number.isInteger(state.idx) ? state.idx : 0;
  state.grammarIdx = Number.isInteger(state.grammarIdx) ? state.grammarIdx : 0;
  state.grammarRevealed = false;
  if (!["vocab", "common", "grammar", "kanji"].includes(state.contentType)) state.contentType = "vocab";
  for (const prefix of ["", "grammar", "common", "kanji"]) {
    const key = field => prefix ? prefix + field[0].toUpperCase() + field.slice(1) : field;
    if (!state[key("known")] || typeof state[key("known")] !== "object" || Array.isArray(state[key("known")])) state[key("known")] = {};
    state[key("lesson")] ||= "all";
    state[key("status")] ||= "all";
    if (typeof state[key("search")] !== "string") state[key("search")] = "";
    if (!Array.isArray(state[key("order")])) state[key("order")] = [];
  }
}
initLevel();
const $ = (id) => document.getElementById(id);
const lesson = $("lesson");
const grammarLesson = $("grammarLesson");
const N5_COMMON_TOPICS = {1: "Từ và cụm từ", 2: "Thời gian", 3: "Sức khỏe"};
function isN4() { return progress.level === "N4"; }
function isKanjiMode() { return state.contentType === "kanji"; }
function isCommonMode() { return state.contentType === "common"; }
function grammarData() { return isN4() ? N4_GRAMMAR : GRAMMAR_LESSONS; }
function commonTopics() { return isN4() ? N4_COMMON_TOPICS : N5_COMMON_TOPICS; }
function modeKey(field) {
  return isGrammarMode() ? "grammar" + field[0].toUpperCase() + field.slice(1)
    : isKanjiMode() ? "kanji" + field[0].toUpperCase() + field.slice(1)
    : isCommonMode() ? "common" + field[0].toUpperCase() + field.slice(1) : field;
}
function lessonLabel(value) {
  return isKanjiMode() ? `Nhóm ${value}` : isCommonMode() ? commonTopics()[value]
    : String(value).startsWith("extra-") ? `Từ ${progress.level} bổ sung · Nhóm ${String(value).slice(6)}` : `Bài ${value}`;
}
function lessonOptions(data, label, allLabel) {
  return `<option value="all">${esc(allLabel)}</option>` + [...new Set(data.map(c => c.lesson))]
    .sort((a, b) => String(a).localeCompare(String(b), "vi", {numeric: true}))
    .map(n => `<option value="${esc(n)}">${esc(label(n))}</option>`).join("");
}
function syncLessonOptions() {
  $("lessonLabel").textContent = isKanjiMode() ? "Nhóm Kanji (tối đa 10 chữ)" : isCommonMode() ? "Chủ đề" : "Bài học";
  $("search").placeholder = isKanjiMode() ? "Chữ / On / Kun / Hán Việt / Từ ghép / Nghĩa"
    : isGrammarMode() ? "Mẫu câu / Ý nghĩa / Ví dụ" : "Kana / Kanji / Romaji / Nghĩa";
  const all = isKanjiMode() ? `Tất cả ${activeData().length} chữ ${progress.level}`
    : isCommonMode() ? "Tất cả chủ đề" : !isGrammarMode()
      ? `Tất cả ${activeData().length.toLocaleString("vi")} từ ${progress.level}` : `Tất cả bài ${isN4() ? "26–50" : "1–25"}`;
  lesson.innerHTML = lessonOptions(activeData(), lessonLabel, all);
  if (state[modeKey("lesson")] !== "all" && !activeData().some(c => String(c.lesson) === String(state[modeKey("lesson")]))) state[modeKey("lesson")] = "all";
  lesson.value = state[modeKey("lesson")];
  $("contentNote").innerHTML = isKanjiMode()
    ? `${activeData().length} chữ ${progress.level} · Học từng chữ với âm On, âm Kun, Hán Việt và từ ghép có ví dụ.<br>Từ ghép ở đây chỉ minh họa cách dùng chữ; bộ Từ vựng có danh sách và tiến độ riêng. <a href="STUDY-DATA-SOURCES.md" target="_blank" rel="noopener noreferrer">Nguồn và phạm vi</a>`
    : isCommonMode() && !isN4()
      ? '129 từ và cụm từ theo bảng LTN5, chia thành từ chung, thời gian và sức khỏe. <a href="https://docs.google.com/spreadsheets/d/1nYFItvcfD91oEd5LY-fmWCM-72H7k6_l7EfpSmR1pn0/edit#gid=1643700422" target="_blank" rel="noopener noreferrer">Xem nguồn</a>'
      : isN4() && isCommonMode() ? "60 từ thường gặp N4 theo ba chủ đề, lấy từ bộ Từ vựng; có ví dụ và bản dịch tiếng Việt."
      : isN4() && isGrammarMode() ? "75 mẫu ngữ pháp N4 thực hành theo bài 26–50, có ví dụ và bản dịch tiếng Việt."
      : isN4() ? `${N4_COMPLETE_VOCAB.length} thẻ từ/cụm từ N4: bài 26–50 và các nhóm bổ sung, bao phủ trọn danh mục đối chiếu N4. Có nghĩa, ví dụ và bản dịch tiếng Việt. Từ vựng và Kanji có tiến độ riêng. <a href="STUDY-DATA-SOURCES.md" target="_blank" rel="noopener noreferrer">Nguồn và phạm vi</a>`
      : isGrammarMode() ? "Ngữ pháp N5 · Bài 1–25."
      : `${N5_VOCAB.length.toLocaleString("vi")} thẻ từ/cụm từ N5: bài 1–25 và các nhóm bổ sung. Đã gộp thẻ trùng; các dạng từ điển có thể tìm bằng ô tìm kiếm. Không tính từ ghép minh họa trong mục Kanji. <a href="STUDY-DATA-SOURCES.md" target="_blank" rel="noopener noreferrer">Nguồn và phạm vi</a>`;
}
function syncControls() {
  $("level").value = progress.level;
  $("levelBadge").textContent = `JLPT ${progress.level} • Bài ${isN4() ? "26–50" : "1–25"}`;
  $("contentType").value = state.contentType;
  syncLessonOptions();
  $("status").value = state[modeKey("status")];
  $("search").value = state[modeKey("search")];
  grammarLesson.innerHTML = lessonOptions(grammarData(), n => `Bài ${n}`, "Tất cả bài");
  grammarLesson.value = state.grammarLesson;
  $("grammarSearch").value = state.grammarSearch;
}
function isGrammarMode() {
  return state.contentType === "grammar";
}
function activeData() {
  return isKanjiMode() ? KANJI_DATA.filter(c => c.level === progress.level)
    : isGrammarMode() ? grammarData() : isCommonMode() ? (isN4() ? N4_COMMON : COMMON_VOCAB) : (isN4() ? N4_COMPLETE_VOCAB : N5_VOCAB);
}
function idOf(c) {
  return c.id || `${isCommonMode() ? "common|" : ""}${c.lesson}|${c.kana}|${c.kanji}`;
}
function isKnown(c) {
  const known = state[modeKey("known")];
  return !!known[idOf(c)] || (c.legacyIds || []).some(id => !!known[id]);
}

 // Verb classifications from the existing OpenJLPT reference; legacy lesson verbs
 // absent from that reference are classified by their masu stem and explicit exceptions.
const VERB_REFERENCE = {"N4":{"2710211107":["訪ねる","たずねる","v1"],"3597362058":["貿易","ぼうえき","vs"],"c3c3ac9f48":["あいさつする","あいさつする","vs"],"54e1f7a772":["合う","あう","v5u"],"4a3152836b":["上がる","あがる","v5r"],"91f0d5ac9e":["空く","あく","v5k"],"8c98c01eff":["集まる","あつまる","v5r"],"b00801af22":["集める","あつめる","v1"],"1056f23586":["謝る","あやまる","v5r"],"88d4196563":["アルバイト","アルバイト","vs"],"d06643e4e1":["安心","あんしん","vs"],"52a79a5d69":["案内","あんない","vs"],"db01fd59d7":["生きる","いきる","v1"],"770aa71095":["いじめる","いじめる","v1"],"05b5de61ab":["急ぐ","いそぐ","v5g"],"6dbf756da1":["致す","いたす","v5s"],"47cc7185d5":["いただく","いただく","v5k"],"877a39a99f":["祈る","いのる","v5r"],"bc25dff617":["いらっしゃる","いらっしゃる","v5aru"],"833af5347e":["植える","うえる","v1"],"bf69a1d9f2":["うかがう","うかがう","v5u"],"4bdd43130b":["受付","うけつけ","vs"],"20989c0cb5":["受ける","うける","v1"],"e54d4fef93":["動く","うごく","v5k"],"e6f3a7d91a":["打つ","うつ","v5t"],"69589e0288":["写す","うつす","v5s"],"c7362b5e02":["移る","うつる","v5r"],"44f33984fb":["運転","うんてん","vs"],"47487b1e85":["運動","うんどう","vs"],"60c9784974":["選ぶ","えらぶ","v5b"],"5ceed9165d":["遠慮","えんりょ","vs"],"53c76e5c6e":["おいでになる","おいでになる","v5r"],"af1dae5588":["送る","おくる","v5r"],"ae8ce3986c":["遅れる","おくれる","v1"],"99de4451f7":["起す","おこす","v5s"],"2139fab218":["行う","おこなう","v5u"],"2e0f32c097":["怒る","おこる","v5r"],"981ee66f59":["落ちる","おちる","v1"],"050024e2d9":["おっしゃる","おっしゃる","v5aru"],"f786333cf9":["落す","おとす","v5s"],"3280103eb8":["踊る","おどる","v5r"],"6d69734463":["驚く","おどろく","v5k"],"3e4c1468c7":["思い出す","おもいだす","v5s"],"bad913ed8f":["思う","おもう","v5u"],"4806278f5b":["下りる","おりる","v1"],"ac3d1de39a":["折る","おる","v5r"],"d517e5d931":["折れる","おれる","v1"],"83af91b7eb":["会議","かいぎ","vs"],"81b9c23c14":["会話","かいわ","vs"],"64e3e16740":["変える","かえる","v1"],"2d6f99582c":["飾る","かざる","v5r"],"119fdf575e":["片付ける","かたづける","v1"],"021c00423f":["勝つ","かつ","v5t"],"e7dca3ae5a":["かまう","かまう","v5u"],"6b240c6105":["噛む","かむ","v5m"],"d1cd028481":["通う","かよう","v5u"],"84c24fbab6":["乾く","かわく","v5k"],"ec1bdccf03":["変わる","かわる","v5r"],"cc34f28850":["考える","かんがえる","v1"],"f960d43119":["関係","かんけい","vs"],"7225b79db5":["聞こえる","きこえる","v1"],"e4e7e09df0":["決まる","きまる","v5r"],"6a98f898ab":["決める","きめる","v1"],"319186af72":["教育","きょういく","vs"],"a9dcbea815":["競争","きょうそう","vs"],"b8da4537a2":["くださる","くださる","v5aru"],"5bfe1d2c25":["比べる","くらべる","v1"],"7d2f81c2a3":["くれる","くれる","v1-s"],"17279b1beb":["暮れる","くれる","v1"],"836311c7d4":["計画","けいかく","vs"],"9746b57413":["経験","けいけん","vs"],"8fb005254a":["けがする","けがする","vs"],"c3da539389":["下宿","げしゅく","vs"],"43f91bcf9d":["原因","げんいん","vs"],"063c94089d":["けんかする","けんかする","vs"],"607f3c4430":["研究","けんきゅう","vs"],"a9a71878f0":["見物","けんぶつ","vs"],"8063587e53":["講義","こうぎ","vs"],"d64432f194":["交通","こうつう","vs"],"ce133477e7":["故障","こしょう","vs"],"0470fc929f":["込む","こむ","v5m"],"17fb3976d2":["ごらんになる","ごらんになる","v5r"],"0b089107f6":["壊す","こわす","v5s"],"63290aef69":["壊れる","こわれる","v1"],"0f4440571e":["探す","さがす","v5s"],"608037bdca":["下がる","さがる","v5r"],"92226ca7db":["下げる","さげる","v1"],"4d497f75cf":["差し上げる","さしあげる","v1"],"5afe333d1c":["騒ぐ","さわぐ","v5g"],"6d0bb40a1f":["触る","さわる","v5r"],"fd00937783":["試合","しあい","vs"],"7855de335f":["試験","しけん","vs"],"ecb83e16fd":["支度","したく","vs"],"48fce6928c":["しっかり","しっかり","vs"],"a89d2853ea":["失敗","しっぱい","vs"],"694ea10b56":["じゃま","じゃま","vs"],"93f910e281":["出席","しゅっせき","vs"],"c614552d23":["出発","しゅっぱつ","vs"],"6ce523bcb6":["準備","じゅんび","vs"],"c151fe4163":["紹介","しょうかい","vs"],"6111e87e72":["招待","しょうたい","vs"],"b377c7b2ea":["承知","しょうち","vs"],"1ad2f6d941":["食事","しょくじ","vs"],"1a680b4cf9":["知らせる","しらせる","v1"],"beb32f751c":["調べる","しらべる","v1"],"ff60f2830f":["心配","しんぱい","vs"],"78de196fe8":["水泳","すいえい","vs"],"6701f8cbba":["過ぎる","すぎる","v1"],"8065461ace":["すく","すく","v5k"],"5c8702fe01":["進む","すすむ","v5m"],"424826c446":["すっと","すっと","vs"],"49ac3c55c7":["捨てる","すてる","v1"],"081d0fb4bb":["滑る","すべる","v5r"],"1e1b53a2d3":["済む","すむ","v5m"],"7817c4eed6":["生活","せいかつ","vs"],"75acde1d68":["生産","せいさん","vs"],"123ee74d43":["説明","せつめい","vs"],"dac7bb4374":["世話","せわ","vs"],"8c83cac81c":["戦争","せんそう","vs"],"aa663833e4":["相談","そうだん","vs"],"ec43853e0f":["育てる","そだてる","v1"],"6a89d1feee":["卒業","そつぎょう","vs"],"ced7c01cf1":["退院","たいいん","vs"],"23afff6d4b":["倒れる","たおれる","v1"],"12d94456b3":["足す","たす","v5s"],"d73148e8d0":["尋ねる","たずねる","v1"],"c5741f54d6":["建てる","たてる","v1"],"cad7f1010a":["立てる","たてる","v1"],"9f86b83cad":["楽しむ","たのしむ","v5m"],"19f08c094e":["足りる","たりる","v1"],"aaac8221c9":["暖房","だんぼう","vs"],"4e6d200127":["注意","ちゅうい","vs"],"3f26d1cef7":["注射","ちゅうしゃ","vs"],"ef537ea4a9":["捕まえる","つかまえる","v1"],"356e03170b":["付く","つく","v5k"],"c206b05b9d":["漬ける","つける","v1"],"bbe4edb30f":["伝える","つたえる","v1"],"a1db204b87":["続く","つづく","v5k"],"d177796b00":["続ける","つづける","v1"],"ce21381e4f":["包む","つつむ","v5m"],"15f9f72b7c":["釣る","つる","v5r"],"0319cd1801":["連れる","つれる","v1"],"b4206ea6cb":["手伝う","てつだう","v5u"],"e9c1a3ae2c":["通る","とおる","v5r"],"bc1e0c2895":["届ける","とどける","v1"],"1200266b8d":["泊まる","とまる","v5r"],"3aadcbc234":["止める","とめる","v1"],"7becfb8f21":["取り替える","とりかえる","v1"],"8b7b602246":["直す","なおす","v5s"],"9f64a96651":["治る","なおる","v5r"],"b43872b197":["直る","なおる","v5r"],"a777a7ce62":["泣く","なく","v5k"],"2adec6b9b4":["亡くなる","なくなる","v5r"],"1d28dbb450":["無くなる","なくなる","v5r"],"1b35adeae4":["投げる","なげる","v1"],"74c23dc218":["なさる","なさる","v5aru"],"3a915c9be5":["鳴る","なる","v5r"],"ce2f134cda":["慣れる","なれる","v1"],"f7a51f2c1c":["逃げる","にげる","v1"],"178daf8296":["入院","にゅういん","vs"],"433da13afb":["入学","にゅうがく","vs"],"ea2fe2f5de":["似る","にる","v1"],"88710a5d10":["盗む","ぬすむ","v5m"],"6631558c00":["塗る","ぬる","v5r"],"cdabcdd725":["ぬれる","ぬれる","v1"],"1af14ddd32":["寝坊","ねぼう","vs"],"3575e37548":["眠る","ねむる","v5r"],"d7f56d8d34":["残る","のこる","v5r"],"0114521256":["乗り換える","のりかえる","v1"],"88a295c433":["拝見","はいけん","vs"],"2404bdfdb3":["運ぶ","はこぶ","v5b"],"4610276c99":["始める","はじめる","v1"],"3ce079af0b":["発音","はつおん","vs"],"8825d6d645":["花見","はなみ","vs"],"a6b7fa4afc":["払う","はらう","v5u"],"d48ed47f5e":["反対","はんたい","vs"],"28c2a94407":["冷える","ひえる","v1"],"8b7dab271d":["光る","ひかる","v5r"],"5d8e0ae01f":["引き出す","ひきだす","v5s"],"ab4a88a2c0":["びっくりする","びっくりする","vs"],"d801b8b37a":["引っ越す","ひっこす","v5s"],"dddceb65a5":["開く","ひらく","v5k"],"a441432c8a":["拾う","ひろう","v5u"],"ced6d3f112":["ファックス","ファックス","vs"],"59bc2e87aa":["増える","ふえる","v1"],"c00788993b":["復習","ふくしゅう","vs"],"f6b676e45f":["太る","ふとる","v5r"],"375c7ef77f":["踏む","ふむ","v5m"],"927b45c2eb":["降り出す","ふりだす","v5s"],"cb716261e6":["プレゼント","プレゼント","vs"],"ff9e385277":["返事","へんじ","vs"],"96799b1b11":["放送","ほうそう","vs"],"9097d5cc39":["ほめる","ほめる","v1"],"36dc0ccd26":["翻訳","ほんやく","vs"],"7c74c440e5":["参る","まいる","v5r"],"cb6d7546fb":["負ける","まける","v1"],"91094911c0":["間違える","まちがえる","v1"],"675232ef05":["間に合う","まにあう","v5u"],"b7644eb3fc":["回る","まわる","v5r"],"0c27b9183f":["見える","みえる","v1"],"a4e2dc046c":["見つかる","みつかる","v5r"],"64f85b7fdf":["見つける","みつける","v1"],"6978e278b2":["向かう","むかう","v5u"],"1687840ea3":["迎える","むかえる","v1"],"d9c64cdfa1":["召し上がる","めしあがる","v5r"],"5434f0c376":["申し上げる","もうしあげる","v1"],"8e7b945555":["申す","もうす","v5s"],"c858640672":["戻る","もどる","v5r"],"ad62110b55":["もらう","もらう","v5u"],"506aca7161":["焼く","やく","v5k"],"2ef2e06612":["約束","やくそく","vs"],"8011fa51a8":["役に立つ","やくにたつ","v5t"],"7d2bcb5a30":["焼ける","やける","v1"],"3771ac0921":["痩せる","やせる","v1"],"10ee6bdb9e":["止む","やむ","v5m"],"ad11ce072b":["輸出","ゆしゅつ","vs"],"5d0d49b3fe":["輸入","ゆにゅう","vs"],"fa8716c349":["揺れる","ゆれる","v1"],"cbb67e1b4d":["用意","ようい","vs"],"cd96cff1ab":["汚れる","よごれる","v1"],"de815ae4e6":["予習","よしゅう","vs"],"a9fe0e98c1":["予定","よてい","vs"],"ed37fe04b5":["予約","よやく","vs"],"7ffceb4055":["寄る","よる","v5r"],"82b0bf966f":["喜ぶ","よろこぶ","v5b"],"977d6bf88c":["利用","りよう","vs"],"0989d94de1":["留守","るす","vs"],"8ff4f12975":["冷房","れいぼう","vs"],"d9f9f17224":["レポート","レポート","vs"],"6926bbe9d4":["連絡","れんらく","vs"],"58c9a21aa1":["沸かす","わかす","v5s"],"e1641974f4":["別れる","わかれる","v1"],"f7e0744822":["沸く","わく","v5k"],"327c67b830":["笑う","わらう","v5u"],"27046b71e1":["割れる","われる","v1"]},"N5":{"ada066edfd":["会う","あう","v5u"],"fc3bc1e6f1":["開く","あく","v5k"],"321963ed35":["開ける","あける","v1"],"9661cbac61":["上げる","あげる","v1"],"2d55571300":["遊ぶ","あそぶ","v5b"],"a5aceb6426":["あびる","あびる","v1"],"f8fa96946f":["洗う","あらう","v5u"],"ac08788418":["ある","ある","v5r-i"],"55f3080ce4":["歩く","あるく","v5k"],"ae0cc00f94":["言う","いう","v5u"],"66e4692df7":["行く","いく","v5k-s"],"cb29ccdd2a":["意味","いみ","vs"],"9438889173":["いる","いる","v1"],"7a84208708":["要る","いる","v5r"],"6d824d5110":["入れる","いれる","v1"],"3464318c23":["歌う","うたう","v5u"],"63bc7722fa":["生まれる","うまれる","v1"],"f7e1da43df":["売る","うる","v5r"],"248a353e09":["起きる","おきる","v1"],"96845304fd":["置く","おく","v5k"],"f2fa049fdd":["教える","おしえる","v1"],"ce8facdf69":["押す","おす","v5s"],"dad2d16220":["覚える","おぼえる","v1"],"3c5bb8f223":["泳ぐ","およぐ","v5g"],"ae00442122":["降りる","おりる","v1"],"d7960dc78d":["終る","おわる","v5r"],"a771d4f949":["買い物","かいもの","vs"],"bdb125e5c6":["買う","かう","v5u"],"8ea4b03d7f":["返す","かえす","v5s"],"1d22f1d023":["帰る","かえる","v5r"],"687082e55c":["かかる","かかる","v5r"],"f7c7f35d9e":["書く","かく","v5k"],"0ce2b98d3b":["かける","かける","v1"],"1122cac409":["貸す","かす","v5s"],"8cd440a181":["借りる","かりる","v1"],"6030b50276":["消える","きえる","v1"],"dc19a213cd":["聞く","きく","v5k"],"cf23f5fba1":["切る","きる","v5r"],"45fbcb8670":["着る","きる","v1"],"c34fdb6092":["曇る","くもる","v5r"],"2e2abd26ca":["来る","くる","vk"],"19f270c68f":["消す","けす","v5s"],"2eb252da72":["結婚","けっこん","vs"],"d5d8c608aa":["答える","こたえる","v1"],"f586d7d023":["コピーする","コピーする","vs"],"61994485cb":["困る","こまる","v5r"],"4c39babf5f":["咲く","さく","v5k"],"c10cb3070d":["作文","さくぶん","vs"],"4e2aefb855":["差す","さす","v5s"],"e2695084c9":["散歩","さんぽ","vs"],"573bc15b1d":["仕事","しごと","vs"],"2c5c99977c":["質問","しつもん","vs"],"ec6fd2f845":["死ぬ","しぬ","v5n"],"01420cdf0f":["閉まる","しまる","v5r"],"8e6c15bef9":["締める","しめる","v1"],"95827b08e3":["閉める","しめる","v1"],"5bae559507":["授業","じゅぎょう","vs"],"1fcb2fece8":["知る","しる","v5r"],"e82727193e":["吸う","すう","v5u"],"d671097071":["住む","すむ","v5m"],"c4cdc162d7":["する","する","vs-i"],"c9a15e8777":["座る","すわる","v5r"],"b48d0c99d4":["せっけん","せっけん","vs"],"4d0ca7b320":["洗濯","せんたく","vs"],"501df34d31":["掃除","そうじ","vs"],"6298cfc5d6":["出す","だす","v5s"],"932afda20b":["立つ","たつ","v5t"],"7e9d38afeb":["頼む","たのむ","v5m"],"86f67e2dc3":["食べる","たべる","v1"],"35e9881c22":["違う","ちがう","v5u"],"c88e0ba104":["使う","つかう","v5u"],"156f17113e":["疲れる","つかれる","v1"],"9d4a68ce12":["着く","つく","v5k"],"6e922a750e":["作る","つくる","v5r"],"edc22b8d98":["つける","つける","v1"],"ba6c46f68c":["勤める","つとめる","v1"],"375cfbefdd":["出かける","でかける","v1"],"69d0d632fa":["できる","できる","v1"],"90e9410bff":["テスト","テスト","vs"],"5ef4f7dde9":["出る","でる","v1"],"3c039918ba":["電話","でんわ","vs"],"397b682fa7":["飛ぶ","とぶ","v5b"],"9d1aa046d6":["止まる","とまる","v5r"],"4cc27797ba":["撮る","とる","v5r"],"1313ed47fb":["取る","とる","v5r"],"07a4101167":["鳴く","なく","v5k"],"04015c3825":["無くす","なくす","v5s"],"a95b0a87ad":["習う","ならう","v5u"],"1227b20370":["並ぶ","ならぶ","v5b"],"1635de1a94":["並べる","ならべる","v1"],"e05de4981d":["なる","なる","v5r"],"3af80b5b2a":["脱ぐ","ぬぐ","v5g"],"0c6e923ef9":["寝る","ねる","v1"],"7817fc9d64":["登る","のぼる","v5r"],"e0bcec9bd9":["飲む","のむ","v5m"],"822c5e11a6":["乗る","のる","v5r"],"c428d02d43":["入る","はいる","v5r"],"4729cc56f4":["はく","はく","v5k"],"8fea1e3f3c":["始まる","はじまる","v5r"],"244e138920":["走る","はしる","v5r"],"9ea671262d":["働く","はたらく","v5k"],"9d5bde24ec":["話す","はなす","v5s"],"f47c4aee42":["貼る","はる","v5r"],"3be88666ba":["晴れる","はれる","v1"],"5b84039234":["引く","ひく","v5k"],"23911a0718":["弾く","ひく","v5k"],"15f4136421":["吹く","ふく","v5k"],"5791e248f1":["降る","ふる","v5r"],"65783b95dd":["勉強","べんきょう","vs"],"ae3e0a705f":["曲る","まがる","v5r"],"6a39701228":["待つ","まつ","v5t"],"7309a238e8":["磨く","みがく","v5k"],"db35a99e28":["見せる","みせる","v1"],"85b37b6884":["見る","みる","v1"],"16fda19d79":["持つ","もつ","v5t"],"3e3efcb45f":["休む","やすむ","v5m"],"f81d503d6f":["やる","やる","v5r"],"d980cb1531":["ゆっくりと","ゆっくりと","vs"],"76f05a0739":["呼ぶ","よぶ","v5b"],"eb7e675902":["読む","よむ","v5m"],"ee85169acd":["料理","りょうり","vs"],"2ba96bef9a":["旅行","りょこう","vs"],"d23f06249a":["練習","れんしゅう","vs"],"ecee43eb04":["分かる","わかる","v5r"],"0ca0de9dea":["忘れる","わすれる","v1"],"b1d440d4e1":["渡す","わたす","v5s"],"78255b9860":["渡る","わたる","v5r"]}};
const ICHIDAN_I = new Set("おきます います みます きます あびます おります かります たります できます おちます しんじます すぎます にます いきます".split(" "));
const GODAN_E = new Set("かえります へります すべります しゃべります".split(" "));
const VERB_CACHE = new WeakMap();
function conjugateVerb(word, reading, type) {
  function forms(s, kana) {
    if (type.startsWith("vs")) {
      const root = s.endsWith("する") ? s.slice(0,-2) : s;
      return [root+"する",root+"して",root+"しない",root+"した"];
    }
    if (type === "vk") {
      const root = s.slice(0,-2);
      if (s.endsWith("来る")) return [s,s.slice(0,-1)+"て",s.slice(0,-1)+"ない",s.slice(0,-1)+"た"];
      return [s,root+"きて",root+"こない",root+"きた"];
    }
    const root = s.slice(0,-1), end = s.at(-1);
    if (type.startsWith("v1")) return [s,root+"て",root+"ない",root+"た"];
    const endings = {"う":["わ","って","った"],"く":["か","いて","いた"],"ぐ":["が","いで","いだ"],"す":["さ","して","した"],"つ":["た","って","った"],"ぬ":["な","んで","んだ"],"ぶ":["ば","んで","んだ"],"む":["ま","んで","んだ"],"る":["ら","って","った"]};
    const e = endings[end]; if (!e) return null;
    const go = type === "v5k-s" || /(?:行く|いく)$/.test(s) && /いく$/.test(reading);
    return [s,root+(go?"って":e[1]),type==="v5r-i" ? "ない" : root+e[0]+"ない",root+(go?"った":e[2])];
  }
  const a=forms(word), b=forms(reading,true); if (!a||!b) return null;
  return {group:type.startsWith("v1")?"Nhóm II":/^(vs|vk)/.test(type)?"Nhóm III":"Nhóm I",written:[...a,a[2].slice(0,-1)+"かった"],kana:[...b,b[2].slice(0,-1)+"かった"]};
}
function verbForms(c) {
  if (!c || !c.kana || c.pattern || c.character) return [];
  if (VERB_CACHE.has(c)) return VERB_CACHE.get(c);
  const result=[];
  const add=(w,k,t)=>{const f=conjugateVerb(w,k,t);if(f&&!result.some(x=>x.written[0]===f.written[0]&&x.kana[0]===f.kana[0]))result.push(f);};
  for(const id of c.referenceIds||[]) {
    const r=VERB_REFERENCE[c.level || progress.level]?.[id];
    if(r) add(...r);
  }
  if (!result.length) {
    let k=c.kana.replace(/[［\[]([^］\]]*)[］\]]/g,"$1"), w=(c.kanji||k).split(/[／/]/)[0];
    if (!w.endsWith("ます")) w=k;
    if (/^[ぁ-ゖァ-ヺー]+ます$/.test(k) && !/^(どうぞよろしくおねがいします|おめでとうございます)$/.test(k)) {
      if (/^(しっています|すんでいます)$/.test(k)) {const known=k==="しっています";add(known?"知る":"住む",known?"しる":"すむ",known?"v5r":"v5m");}
      else if (k.endsWith("します") && !/^(はなします|だします|かします|けします|おします|なおします|もどします|おもいだします|おろします|わかします|わたします|まわします|もうします|いたします|さします|なくします|かえします)$/.test(k)) add(w.slice(0,-3)+"する",k.slice(0,-3)+"する","vs");
      else if (["きます","もってきます","つれてきます"].includes(k) && !/着ます$/.test(w)) add(w.slice(0,-3)+(w.endsWith("来ます")?"来る":"くる"),k.slice(0,-3)+"くる","vk");
      else if (["いらっしゃいます","おっしゃいます","くださいます","なさいます"].includes(k)) add(w.slice(0,-3)+"る",k.slice(0,-3)+"る","v5r");
      else {
        const stem=k.slice(0,-2), ws=w.slice(0,-2);
        const map={"い":"う","き":"く","ぎ":"ぐ","し":"す","ち":"つ","に":"ぬ","び":"ぶ","み":"む","り":"る"};
        const ichidan=ICHIDAN_I.has(k)&&k!=="いきます" || (!map[stem.at(-1)]&&!GODAN_E.has(k));
        if(ichidan) add(ws+"る",stem+"る","v1");
        else if(map[stem.at(-1)]) {const end=map[stem.at(-1)];add(ws.slice(0,-1)+end,stem.slice(0,-1)+end,k==="あります"?"v5r-i":/(?:いきます)$/.test(k)?"v5k-s":"v5"+end);}
      }
    }
  }
  VERB_CACHE.set(c,result);return result;
}
function renderVerbForms(c) {
  const el=$("example");
  if(isGrammarMode()||isKanjiMode()||!c)return;
  const forms=verbForms(c); if(!forms.length)return;
  el.hidden=false;
  el.style.whiteSpace="pre-line";
  const labels=["Thể từ điển (る)","Thể て","Thể ない","Thể た","Quá khứ phủ định"];
  const blocks=forms.map(f=>f.group+" · Chia động từ\n"+labels.map((label,i)=>label+": "+f.written[i]+(f.written[i]!==f.kana[i]?"（"+f.kana[i]+"）":"")).join("\n")+"\nThể thông thường: "+[0,2,3,4].map(i=>f.written[i]).join(" / "));
  el.textContent=[el.textContent,...blocks].filter(Boolean).join("\n\n");
}

function filtered() {
  const selectedLesson = state[modeKey("lesson")];
  const selectedStatus = state[modeKey("status")];
  const selectedSearch = state[modeKey("search")];
  const q = (selectedSearch || "").trim().toLowerCase();
  let a = activeData().filter(
    (c) =>
      (selectedLesson === "all" || String(c.lesson) === String(selectedLesson)) &&
      (selectedStatus === "all" ||
        (selectedStatus === "known" && isKnown(c)) ||
        (selectedStatus === "learning" && !isKnown(c))) &&
      (!q ||
        [c.kana || c.pattern, c.kanji, c.romaji, c.meaning, c.example, c.translation, ...(c.dictionaryForms || []), ...(!isKanjiMode() && !isGrammarMode() ? verbForms(c).flatMap(f=>[...f.written,...f.kana]) : []),
          c.character, c.hanViet, ...(c.on || []), ...(c.on || []).map(katakana), ...(c.kun || []),
          ...(c.kun || []).map(x => x.replace(/[.\-]/g, "")),
          ...(c.words || []).flatMap(w => [w.word, w.reading, w.meaning, w.example, w.translation])]
          .join(" ")
          .toLowerCase()
          .includes(q)),
  );
  const order = state[modeKey("order")];
  if (order?.length) {
    const rank = new Map(order.map((x, i) => [x, i]));
    a = [...a].sort(
      (x, y) => (rank.get(idOf(x)) ?? 1e9) - (rank.get(idOf(y)) ?? 1e9),
    );
  }
  return a;
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(progress)); } catch (e) {}
}
function current() {
  const a = filtered();
  if (!a.length) return null;
  state.idx = Math.max(0, Math.min(state.idx, a.length - 1));
  return a[state.idx];
}
function render() {
  const a = filtered(),
    c = current();
  $("card").classList.toggle("grammar-card-mode", isGrammarMode());
  $("card").classList.toggle("kanji-card-mode", isKanjiMode());
  $("card").classList.toggle("vocab-example-mode", !isKanjiMode() && !isGrammarMode() && (!!c?.example || !!(c && verbForms(c).length)));
  $("totalLabel").textContent = isKanjiMode() ? "Tổng chữ" : isGrammarMode() ? "Tổng mẫu" : "Tổng từ";
  $("total").textContent = a.length;
  $("allCount").textContent = activeData().length;
  $("known").textContent = activeData().filter(isKnown).length;
  $("listTitle").textContent = isKanjiMode() ? `Kanji ${progress.level} trong bộ lọc` : isGrammarMode()
    ? "Danh sách mẫu ngữ pháp trong bộ lọc"
    : "Danh sách từ trong bộ lọc";
  $("counter").textContent = a.length
    ? `${state.idx + 1} / ${a.length}`
    : "0 / 0";
  $("bar").style.width = a.length
    ? `${((state.idx + 1) / a.length) * 100}%`
    : "0%";
  $("card").classList.remove("flipped");
  $("card").setAttribute("aria-expanded", "false");
  $("card").querySelector(".front").inert = false;
  $("card").querySelector(".back").inert = true;
  $("kanjiDetails").hidden = !isKanjiMode() || !c;
  $("kanjiDetails").innerHTML = "";
  $("card").querySelector(".back").scrollTop = 0;
  if (!c) {
    $("kana").textContent = "Không có nội dung phù hợp";
    $("kanji").textContent = "";
    $("romaji").textContent = "";
    $("meaning").textContent = "";
    $("example").hidden = true;
    $("currentLesson").textContent = "";
    for (const id of ["frontLesson", "backLesson", "frontStatus", "backStatus"]) $(id).textContent = "";
    $("speak").disabled = true;
    renderTable(a);
    save();
    return;
  }
  const status = isKnown(c)
    ? isGrammarMode() ? "✓ Đã hiểu" : "✓ Đã thuộc"
    : isGrammarMode() ? "• Đang học" : "• Chưa thuộc";
  const b = `${progress.level} · ${lessonLabel(c.lesson)}`;
  $("currentLesson").textContent = b;
  $("frontLesson").textContent = b;
  $("backLesson").textContent = b;
  $("frontStatus").textContent = status;
  $("backStatus").textContent = status;
  $("kana").textContent = isKanjiMode() ? c.character : isGrammarMode() ? c.pattern : c.kana;
  $("kanji").textContent = isKanjiMode() ? c.character : isGrammarMode() ? "Ý nghĩa" : c.kanji || c.kana;
  $("romaji").textContent = isKanjiMode() ? `Hán Việt: ${c.hanViet} · ${c.strokes} nét` : isGrammarMode() ? `Ngữ pháp ${progress.level}` : c.romaji;
  $("meaning").textContent = c.meaning;
  $("example").hidden = !c.example || isKanjiMode();
  $("example").textContent = c.example ? `Ví dụ: ${c.example}${c.translation ? `\n${c.translation}` : ""}` : "";
  renderVerbForms(c);
  if (isKanjiMode()) renderKanjiDetails(c);
  $("speak").style.visibility = isGrammarMode() ? "hidden" : "visible";
  $("speak").disabled = false;
  $("speak").textContent = isKanjiMode() ? "🔊 Nghe từ ghép đầu tiên" : "🔊 Phát âm";
  $("markKnown").textContent = isGrammarMode() ? "✓ Đã hiểu" : "✓ Đã thuộc";
  $("learning").textContent = isGrammarMode() ? "📌 Chưa hiểu" : "📌 Chưa thuộc";
  renderTable(a);
  save();
}
function katakana(text) {
  return text.replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60));
}
function renderKanjiDetails(c) {
  $("kanjiDetails").innerHTML = `
    <div class="readings">
      <div class="reading"><b>Âm On · 音読み</b><span lang="ja">${esc(c.on.map(katakana).join("、") || "Không có âm On trong dữ liệu")}</span></div>
      <div class="reading"><b>Âm Kun · 訓読み</b><span lang="ja">${esc(c.kun.join("、") || "Không có âm Kun trong dữ liệu")}</span></div>
    </div>
    <p class="kanji-note">Dấu chấm tách phần chữ Hán với đuôi kana: た.べる → 食べる. Cách đọc trong từ ghép có thể biến âm hoặc là cách đọc đặc biệt; hãy nghe cả từ.</p>
    <h3>Từ ghép và ví dụ</h3>
    <div class="compound-list">${c.words.map((w, i) => `
      <section class="compound">
        <div class="compound-heading"><span class="compound-word" lang="ja">${esc(w.word)}</span><button type="button" class="btn sound-btn" data-word-sound="${i}" aria-label="Nghe từ ${esc(w.word)}">🔊</button></div>
        <div class="compound-reading" lang="ja">${esc(w.reading)}</div>
        <div>${esc(w.meaning)}</div>
        <p lang="ja">${esc(w.example)} <button type="button" class="btn sound-btn" data-example-sound="${i}" aria-label="Nghe câu ví dụ của ${esc(w.word)}">🔊</button></p>
        <p class="translation">${esc(w.translation)}</p>
      </section>`).join("")}</div>`;
  $("kanjiDetails").querySelectorAll("[data-word-sound], [data-example-sound]").forEach(button => {
    button.onclick = e => {
      e.stopPropagation();
      const isExample = button.dataset.exampleSound !== undefined;
      const word = c.words[Number(isExample ? button.dataset.exampleSound : button.dataset.wordSound)];
      speakText(isExample ? word.example : word.reading);
    };
  });
}
function renderTable(a) {
  const headers = isKanjiMode() ? ["#", "Kanji", "Hán Việt", "Nghĩa", "TT"] : isGrammarMode()
    ? ["#", "Mẫu câu", "Loại", "Ý nghĩa", "TT"]
    : ["#", "Từ", "Kanji", "Nghĩa", "TT"];
  $("table").innerHTML =
    `<div class="tr head">${headers.map((header) => `<div>${header}</div>`).join("")}</div>` +
    a
      .map(
        (c, i) =>
          `<div class="tr" data-i="${i}" tabindex="0" role="button" aria-label="Mở thẻ ${esc(c.character || c.pattern || c.kana)}"><div>${i + 1}</div><div>${esc(isKanjiMode() ? c.character : isGrammarMode() ? c.pattern : c.kana)}</div><div>${esc(isKanjiMode() ? c.hanViet : isGrammarMode() ? "Ngữ pháp" : c.kanji || "—")}</div><div>${esc(c.meaning)}</div><div class="${isKnown(c) ? "known" : ""}">${isKnown(c) ? isGrammarMode() ? "Đã hiểu" : "Đã thuộc" : "Học"}</div></div>`,
      )
      .join("");
  document.querySelectorAll(".tr[data-i]").forEach(
    (r) => {
      r.onclick = () => {
        state.idx = +r.dataset.i;
        render();
      };
      r.onkeydown = e => {
        if (e.key === "Enter" || e.code === "Space") { e.preventDefault(); e.stopPropagation(); r.onclick(); $("card").focus(); }
      };
    },
  );
}
function esc(s) {
  return String(s).replace(
    /[&<>"]/g,
    (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[m],
  );
}
function move(d) {
  const a = filtered();
  if (!a.length) return;
  state.idx = (state.idx + d + a.length) % a.length;
  render();
}
function playTone(type) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const tone = (freq, start, dur, vol = 0.12, typeName = "sine") => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = typeName;
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.exponentialRampToValueAtTime(vol, now + start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.03);
    };

    if (type === "correct") {
      tone(523.25, 0.0, 0.13, 0.11, "sine");
      tone(659.25, 0.11, 0.13, 0.11, "sine");
      tone(783.99, 0.22, 0.2, 0.13, "sine");
    } else {
      tone(220.0, 0.0, 0.18, 0.1, "square");
      tone(164.81, 0.15, 0.26, 0.09, "square");
    }

    setTimeout(() => ctx.close().catch(() => {}), 700);
  } catch (e) {}
}
function mark(v) {
  const c = current();
  if (!c) return;
  if (v) {
    (state[modeKey("known")])[idOf(c)] = 1;
    playTone("correct");
  } else {
    delete (state[modeKey("known")])[idOf(c)];
    for (const id of c.legacyIds || []) delete state[modeKey("known")][id];
    playTone("wrong");
  }
  save();
  render();
}
function speak() {
  const c = current();
  if (!c || isGrammarMode() || !("speechSynthesis" in window)) return;
  speakText(isKanjiMode() ? c.words[0].reading : c.kana.replace(/[［\[].*?[］\]]/g, ""));
}
function speakText(text) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "ja-JP";
  u.rate = 0.82;
  window.speechSynthesis.speak(u);
}
function flipCard() {
  const flipped = $("card").classList.toggle("flipped");
  $("card").setAttribute("aria-expanded", String(flipped));
  // Only the visible face is keyboard-accessible, including its sound buttons.
  $("card").querySelector(".front").inert = flipped;
  $("card").querySelector(".back").inert = !flipped;
}
$("card").onclick = flipCard;
$("prev").onclick = () => move(-1);
$("next").onclick = () => move(1);
$("markKnown").onclick = () => mark(true);
$("learning").onclick = () => mark(false);
$("speak").onclick = speak;
lesson.onchange = (e) => {
  state[modeKey("lesson")] = e.target.value;
  state.idx = 0;
  state[modeKey("order")] = [];
  render();
};
$("status").onchange = (e) => {
  state[modeKey("status")] = e.target.value;
  state.idx = 0;
  render();
};
$("search").oninput = (e) => {
  state[modeKey("search")] = e.target.value;
  state.idx = 0;
  render();
};
$("contentType").onchange = (e) => {
  state.contentType = e.target.value;
  syncLessonOptions();
  lesson.value = state[modeKey("lesson")];
  $("status").value = state[modeKey("status")];
  $("search").value = state[modeKey("search")];
  state.idx = 0;
  render();
};
$("level").onchange = e => {
  if (!["N5", "N4"].includes(e.target.value)) return;
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  const contentType = state.contentType;
  progress.level = e.target.value;
  initLevel();
  state.contentType = contentType;
  syncControls();
  render();
  renderGrammar();
};
$("shuffle").onclick = () => {
  const a = filtered().map(idOf);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  state[modeKey("order")] = a;
  state.idx = 0;
  render();
};
$("reset").onclick = () => {
  const label = isGrammarMode() ? "Đã hiểu" : "Đã thuộc";
  if (confirm(`Xóa tiến độ ${label} của mục ${$("contentType").selectedOptions[0].textContent} (${progress.level})?`)) {
    state[modeKey("known")] = {};
    state.idx = 0;
    save();
    render();
  }
};
document.addEventListener("keydown", (e) => {
  if (e.target.closest("input,select,textarea,button,[contenteditable='true'],.tr[data-i]")) return;
  if (e.code === "Space" || (e.key === "Enter" && e.target === $("card"))) {
    e.preventDefault();
    flipCard();
  } else if (e.key === "ArrowLeft") move(-1);
  else if (e.key === "ArrowRight") move(1);
  else if (e.key.toLowerCase() === "k") mark(true);
  else if (e.key.toLowerCase() === "s") speak();
});
// Khu học ngữ pháp: giữ tiến độ riêng, nhưng dùng cùng localStorage với từ vựng.
function grammarFiltered() {
  const q = state.grammarSearch.trim().toLowerCase();
  return grammarData().filter(
    (g) =>
      (state.grammarLesson === "all" || String(g.lesson) === String(state.grammarLesson)) &&
      (!q || `${g.pattern} ${g.meaning}`.toLowerCase().includes(q)),
  );
}
function grammarCurrent() {
  const items = grammarFiltered();
  if (!items.length) return null;
  state.grammarIdx = Math.max(0, Math.min(state.grammarIdx, items.length - 1));
  return items[state.grammarIdx];
}
function renderGrammar() {
  const items = grammarFiltered();
  const item = grammarCurrent();
  const learned = grammarData().filter(c => state.grammarKnown[c.id]).length;
  $("grammarCounter").textContent = items.length ? `${state.grammarIdx + 1} / ${items.length}` : "0 / 0";
  $("grammarStats").textContent = `${learned} / ${grammarData().length} mẫu đã hiểu`;
  $("grammarBar").style.width = items.length ? `${((state.grammarIdx + 1) / items.length) * 100}%` : "0%";
  if (!item) {
    $("grammarLessonBadge").textContent = "Không có kết quả";
    $("grammarPattern").textContent = "Thử đổi bộ lọc hoặc từ khóa";
    $("grammarMeaning").textContent = "";
    $("grammarList").innerHTML = "";
    return;
  }
  $("grammarLessonBadge").textContent = `Bài ${item.lesson}${state.grammarKnown[item.id] ? " • Đã hiểu" : ""}`;
  $("grammarPattern").textContent = item.pattern;
  $("grammarMeaning").textContent = state.grammarRevealed ? item.meaning : "?";
  $("grammarTip").textContent = state.grammarRevealed
    ? "Đọc lại: mẫu này dùng khi nào? Bấm để ẩn nghĩa và tự kiểm tra."
    : "Tự nói nghĩa trước, rồi bấm vào thẻ hoặc “Hiện đáp án”.";
  $("grammarReveal").textContent = state.grammarRevealed ? "Ẩn đáp án" : "Hiện đáp án";
  $("grammarKnown").textContent = state.grammarKnown[item.id] ? "✓ Đã hiểu" : "✓ Đánh dấu đã hiểu";
  $("grammarList").innerHTML = items
    .map((g, index) => `<button class="grammar-item ${index === state.grammarIdx ? "active" : ""}" data-grammar-index="${index}"><b>${esc(g.pattern)}</b><span>${esc(g.meaning)}</span>${state.grammarKnown[g.id] ? '<em class="known">✓ Đã hiểu</em>' : ""}</button>`)
    .join("");
  document.querySelectorAll("[data-grammar-index]").forEach((button) => {
    button.onclick = () => {
      state.grammarIdx = Number(button.dataset.grammarIndex);
      state.grammarRevealed = false;
      renderGrammar();
      save();
    };
  });
}
function grammarMove(distance) {
  const items = grammarFiltered();
  if (!items.length) return;
  state.grammarIdx = (state.grammarIdx + distance + items.length) % items.length;
  state.grammarRevealed = false;
  renderGrammar();
  save();
}
function toggleGrammarAnswer() {
  if (!grammarCurrent()) return;
  state.grammarRevealed = !state.grammarRevealed;
  renderGrammar();
  save();
}
$("grammarCard").onclick = toggleGrammarAnswer;
$("grammarCard").onkeydown = (e) => {
  if (e.code === "Space" || e.key === "Enter") {
    e.preventDefault();
    toggleGrammarAnswer();
  }
};
$("grammarPrev").onclick = () => grammarMove(-1);
$("grammarNext").onclick = () => grammarMove(1);
$("grammarReveal").onclick = toggleGrammarAnswer;
$("grammarKnown").onclick = () => {
  const item = grammarCurrent();
  if (!item) return;
  if (state.grammarKnown[item.id]) delete state.grammarKnown[item.id];
  else state.grammarKnown[item.id] = 1;
  state.grammarRevealed = true;
  renderGrammar();
  save();
};
grammarLesson.onchange = (e) => {
  state.grammarLesson = e.target.value;
  state.grammarIdx = 0;
  state.grammarRevealed = false;
  renderGrammar();
  save();
};
$("grammarSearch").oninput = (e) => {
  state.grammarSearch = e.target.value;
  state.grammarIdx = 0;
  state.grammarRevealed = false;
  renderGrammar();
  save();
};
syncControls();
render();
renderGrammar();


// Document Picture-in-Picture: one study state, two synchronized views.
(function setupFloatingStudy() {
  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "btn";
  trigger.textContent = "▣ Cửa sổ nổi";
  trigger.title = "Mở flashcard luôn hiển thị trên các cửa sổ khác";
  const api = window.documentPictureInPicture;
  // Only expose the control on supported desktop browsers.
  if (!api || typeof api.requestWindow !== "function") return;
  const visibilityStyle = document.createElement("style");
  visibilityStyle.textContent = "@media (max-width: 820px), (hover: none) and (pointer: coarse) { .floating-study-trigger { display: none !important; } }";
  document.head.appendChild(visibilityStyle);
  trigger.classList.add("floating-study-trigger");
  $("speak").parentElement.appendChild(trigger);
  let floating = null, observer = null, opening = false;
  function closeView() {
    observer?.disconnect();
    observer = null;
    floating = null;
    trigger.textContent = "▣ Cửa sổ nổi";
    trigger.setAttribute("aria-pressed", "false");
  }
  function refresh() {
    if (!floating || floating.closed) return;
    const d = floating.document;
    const c = current();
    const flipped = $("card").classList.contains("flipped");
    const set = (id, value) => { d.getElementById(id).textContent = value || ""; };
    d.getElementById("miniLevel").value = progress.level;
    d.getElementById("miniMode").value = state.contentType;
    set("miniCounter", $("counter").textContent + " · " + $("currentLesson").textContent);
    set("miniWord", $("kana").textContent);
    set("miniStatus", $("frontStatus").textContent);
    set("miniBackStatus", $("backStatus").textContent);
    set("miniKanji", $("kanji").textContent);
    set("miniReading", $("romaji").textContent);
    set("miniMeaning", $("meaning").textContent);
    set("miniExample", $("example").hidden ? "" : $("example").textContent);
    const details = d.getElementById("miniKanjiDetails");
    details.textContent = isKanjiMode() && c ? [
      "On: " + (c.on || []).map(katakana).join("、"),
      "Kun: " + (c.kun || []).join("、"),
      ...(c.words || []).map(w => [w.word, w.reading, w.meaning, w.example, w.translation].filter(Boolean).join(" · "))
    ].join("\n") : "";
    const card = d.getElementById("miniCard");
    const front = d.getElementById("miniFront");
    const answer = d.getElementById("miniAnswer");
    const cardKey = c ? progress.level + "|" + state.contentType + "|" + idOf(c) : "";
    if (card.dataset.cardKey !== cardKey) {
      card.dataset.cardKey = cardKey;
      card.classList.add("instant");
      card.classList.toggle("flipped", flipped);
      answer.scrollTop = 0;
      void card.offsetWidth;
      card.classList.remove("instant");
    } else {
      card.classList.toggle("flipped", flipped);
    }
    card.setAttribute("aria-expanded", String(flipped));
    card.setAttribute("aria-disabled", String(!c));
    front.inert = flipped;
    answer.inert = !flipped;
    for (const id of ["miniPrev","miniNext","miniKnown","miniLearning"]) d.getElementById(id).disabled = !c;
    d.getElementById("miniSpeak").disabled = !c || isGrammarMode();
    set("miniKnown", isGrammarMode() ? "✓ Đã hiểu" : "✓ Đã thuộc");
    set("miniLearning", isGrammarMode() ? "Chưa hiểu" : "Chưa thuộc");
  }
  trigger.onclick = async () => {
    if (floating && !floating.closed) { floating.close(); return; }
    if (opening) return;
    if (!api || typeof api.requestWindow !== "function") {
      alert("Trình duyệt chưa hỗ trợ cửa sổ nổi. Hãy mở OriJLPT bằng Chrome hoặc Edge phiên bản hỗ trợ Document Picture-in-Picture.");
      return;
    }
    opening = true;
    try {
      const pip = await api.requestWindow({width: 420, height: 520});
      floating = pip;
      pip.addEventListener("pagehide", closeView, {once:true});
      const d = pip.document;
      d.title = "OriJLPT · Cửa sổ nổi";
      d.documentElement.lang = "vi";
      const style = d.createElement("style");
      style.textContent = [
        ":root{color-scheme:light dark;font-family:system-ui,sans-serif}",
        "*{box-sizing:border-box}body{margin:0;padding:12px;display:flex;flex-direction:column;gap:10px;height:100vh;min-height:0;background:Canvas;color:CanvasText;overflow:hidden}",
        "header,.toolbar,.actions{display:flex;gap:6px;align-items:center;flex-wrap:wrap}header strong{flex:1}button,select{font:inherit;font-size:13px;padding:8px;border:1px solid #8888;border-radius:8px;background:Canvas;color:CanvasText;cursor:pointer}button:disabled{opacity:.45;cursor:default}",
        ".study{flex:1;min-height:0;perspective:1000px}.mini-card{height:100%;position:relative;transform-style:preserve-3d;transition:transform .5s;cursor:pointer;outline-offset:3px}.mini-card.flipped{transform:rotateY(180deg)}.mini-card.instant{transition:none}.mini-face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;border:1px solid #8886;border-radius:14px;padding:14px;text-align:center;background:Canvas;overflow:auto;display:flex;flex-direction:column;align-items:center}.mini-front{justify-content:center}.mini-back{transform:rotateY(180deg)}.mini-front #miniStatus{position:absolute;top:12px;right:12px}.mini-hint{font-size:11px;opacity:.65;margin-top:12px}.mini-front .mini-hint{position:absolute;bottom:12px;left:10px;right:10px}.mini-card[aria-disabled=true]{cursor:default}#miniWord{font-size:clamp(22px,7vw,40px);font-weight:700;overflow-wrap:anywhere;margin:12px 0;max-width:100%}#miniKanji{font-size:24px;font-weight:600;overflow-wrap:anywhere;max-width:100%}#miniReading,#miniStatus,#miniBackStatus,#miniCounter{font-size:12px;opacity:.8}#miniMeaning{font-size:18px;font-weight:600;margin:8px 0}#miniExample,#miniKanjiDetails{white-space:pre-wrap;text-align:left;line-height:1.6;font-size:14px;overflow-wrap:anywhere;width:100%}.actions button{flex:1}.good{border-color:#22a06b}.warn{border-color:#d97706}@media(prefers-reduced-motion:reduce){.mini-card{transition:none}}"
      ].join("\n");
      d.head.appendChild(style);
      d.body.innerHTML = '<header><strong>OriJLPT</strong><button id="miniClose" type="button">Đóng</button></header>'+
        '<div class="toolbar"><select id="miniLevel" aria-label="Cấp độ"><option>N5</option><option>N4</option></select>'+
        '<select id="miniMode" aria-label="Nội dung"><option value="vocab">Từ vựng</option><option value="common">Từ thường gặp</option><option value="grammar">Ngữ pháp</option><option value="kanji">Kanji</option></select><button id="miniSpeak" type="button">🔊 Nghe</button></div>'+
        '<div id="miniCounter"></div><section class="study"><div class="mini-card" id="miniCard" role="button" tabindex="0" aria-label="Lật flashcard" aria-expanded="false" aria-controls="miniAnswer"><div class="mini-face mini-front" id="miniFront"><div id="miniStatus"></div><div id="miniWord" lang="ja"></div><div class="mini-hint">Nhấn vào thẻ hoặc Space để xem đáp án</div></div><div class="mini-face mini-back" id="miniAnswer" inert><div id="miniBackStatus"></div><div id="miniKanji" lang="ja"></div><div id="miniReading"></div><div id="miniMeaning"></div><div id="miniExample"></div><div id="miniKanjiDetails"></div><div class="mini-hint">Nhấn lại để quay về mặt trước</div></div></div></section>'+
        '<div class="actions"><button id="miniPrev" type="button">← Trước</button><button id="miniNext" type="button">Tiếp →</button></div><div class="actions"><button class="warn" id="miniLearning" type="button">Chưa thuộc</button><button class="good" id="miniKnown" type="button">✓ Đã thuộc</button></div>';
      const bind = (id, action) => { d.getElementById(id).onclick = () => { action(); refresh(); }; };
      bind("miniClose", () => pip.close());
      bind("miniCard", () => { if (current()) flipCard(); });
      d.getElementById("miniCard").onkeydown = e => {
        if (e.key === "Enter" || e.code === "Space") {
          e.preventDefault();
          e.stopPropagation();
          if (current()) { flipCard(); refresh(); }
        }
      };
      bind("miniPrev", () => move(-1));
      bind("miniNext", () => move(1));
      bind("miniKnown", () => mark(true));
      bind("miniLearning", () => mark(false));
      bind("miniSpeak", speak);
      for (const [mini, main] of [["miniLevel","level"],["miniMode","contentType"]]) {
        d.getElementById(mini).onchange = e => {
          $(main).value = e.target.value;
          $(main).dispatchEvent(new Event("change", {bubbles:true}));
          refresh();
        };
      }
      d.addEventListener("keydown", e => {
        if (e.target.closest("button,select,input,textarea")) return;
        if (e.code === "Space") { e.preventDefault(); if (current()) flipCard(); }
        else if (e.key === "ArrowLeft") { e.preventDefault(); move(-1); }
        else if (e.key === "ArrowRight") { e.preventDefault(); move(1); }
        else if (e.key.toLowerCase() === "k") mark(true);
        else if (e.key.toLowerCase() === "s") speak();
        refresh();
      });
      observer = new MutationObserver(refresh);
      observer.observe($("card"), {subtree:true,childList:true,characterData:true,attributes:true});
      observer.observe($("counter"), {childList:true,characterData:true,subtree:true});
      trigger.textContent = "▣ Đóng cửa sổ nổi";
      trigger.setAttribute("aria-pressed", "true");
      refresh();
    } catch (error) {
      if (floating && !floating.closed) floating.close();
      closeView();
      alert("Không mở được cửa sổ nổi: " + (error.message || "Vui lòng thử lại."));
    } finally { opening = false; }
  };
})();
