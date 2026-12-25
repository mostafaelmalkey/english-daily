/* English كل يوم — التطبيق */
(function () {
  'use strict';

  /* ================= الحالة ================= */
  var KEY = 'en7_v1';
  var APP_V = 'v47 · 2026-12-25';
  var DEFAULT = {
    v: 1,
    streak: { n: 0, last: null },
    freeze: { n: 2, m: '' },   /* فريز الستريك: اتنين كل شهر */
    days: {},            /* '2026-12-24': {items:6, answers:12, ok:9, secs:300} */
    items: {},           /* 'edit:0': {seen,correct,wrong,ivl,due,best} */
    totals: { answers: 0, correct: 0, speakN: 0, speakSum: 0, sessions: 0 },
    custom: [],
    replies: [],
    byType: {},
    byTypeFirst: {},
    zero: { items: {}, sessions: 0, lesson: 0 },
    pay: { unlocked: false, code: '', at: '', first: '', uses: 0 },
    free: { session: false },
    settings: { rate: 0.9, voice: '', autoPlay: true, installHintSeen: false }
  };
  var S = load();

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function normalize(s) {
    var base = clone(DEFAULT);
    if (!s || typeof s !== 'object') return base;
    base.streak = s.streak || base.streak;
    base.freeze = s.freeze || base.freeze;
    base.days = s.days || {};
    Object.keys(base.days).forEach(function (k) {
      var d = base.days[k];
      if (d && d.firstN == null) { d.firstN = d.answers || 0; d.firstOk = d.ok || 0; }
      if (d && !d.keys) d.keys = [];
      if (d && !d.zero && !d.sentence) d.sentence = true;
    });
    base.items = s.items || {};
    base.totals = Object.assign(base.totals, s.totals || {});
    base.settings = Object.assign(base.settings, s.settings || {});
    base.inflight = s.inflight || null;
    base.custom = s.custom || [];
    base.replies = s.replies || [];
    base.byType = s.byType || {};
    base.byTypeFirst = s.byTypeFirst || {};
    base.zero = s.zero || { items: {}, sessions: 0, lesson: 0 };
    if (!base.zero.items) base.zero.items = {};
    if (typeof base.zero.lesson !== 'number') base.zero.lesson = 0;
    base.pay = s.pay || { unlocked: false, code: '', at: '', first: '', uses: 0 };
    if (typeof base.pay.unlocked !== 'boolean') base.pay.unlocked = false;
    base.free = s.free || { session: false };
    base.seenIntro = !!s.seenIntro;
    return base;
  }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return clone(DEFAULT);
      return normalize(JSON.parse(raw));
    } catch (e) { return clone(DEFAULT); }
  }
  var saveWarned = false;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); }
    catch (e) {
      if (!saveWarned) {
        saveWarned = true;
        try { toast('مفيش مساحة على الجهاز، فالتقدم مش بيتحفظ. فضّي شوية مساحة أو امسح بيانات مواقع تانية.'); } catch (e2) {}
      }
    }
  }

  /* ================= تواريخ ================= */
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function dkey(d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function today() { return dkey(new Date()); }
  function addDays(k, n) {
    var p = k.split('-'); var d = new Date(+p[0], +p[1] - 1, +p[2]);
    d.setDate(d.getDate() + n); return dkey(d);
  }
  function daysBetween(a, b) {
    var pa = a.split('-'), pb = b.split('-');
    var da = new Date(+pa[0], +pa[1] - 1, +pa[2]), db = new Date(+pb[0], +pb[1] - 1, +pb[2]);
    return Math.round((db - da) / 86400000);
  }
  function minsLabel(n) {
    if (n <= 1) return 'دقيقة';
    if (n <= 10) return n + ' دقايق';
    return n + ' دقيقة';
  }
  function itemByAr(t) { return ITEMS.filter(function (x) { return x.ar === t; })[0]; }
  function installed() {
    try {
      return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || !!navigator.standalone;
    } catch (e) { return false; }
  }
  function streakView() {
    var t = today();
    if (!S.streak.last) return { n: 0, freeze: false };
    var gap = daysBetween(S.streak.last, t);
    if (gap <= 1) return { n: S.streak.n, freeze: false };
    if (gap === 2 && S.streak.n > 0 && freezeLeft() > 0) return { n: S.streak.n, freeze: true };
    return { n: 0, freeze: false };
  }
  function freezeLeft() {
    var m = today().slice(0, 7);
    if (!S.freeze || S.freeze.m !== m) S.freeze = { n: 2, m: m };
    return S.freeze.n;
  }
  function useFreeze() {
    freezeLeft();
    if (S.freeze.n <= 0) return false;
    S.freeze.n--;
    return true;
  }
  function dayName(k) {
    var p = k.split('-'); var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'][d.getDay()];
  }
  function dayShort(k) {
    var p = k.split('-'); var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return ['أحد', 'تنين', 'تلات', 'أربع', 'خميس', 'جمعة', 'سبت'][d.getDay()];
  }
  function humanDate(k) {
    var p = k.split('-'); var d = new Date(+p[0], +p[1] - 1, +p[2]);
    var months = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
    return dayName(k) + ' ' + d.getDate() + ' ' + months[d.getMonth()];
  }

  /* ================= العناصر ================= */
  var ITEMS = [], BYKEY = {};
  (window.UNITS || []).forEach(function (u) {
    u.items.forEach(function (it, i) {
      var o = { key: u.id + ':' + i, en: it.en, ar: it.ar, tip: it.tip || '', near: it.near || [], nearAr: it.nearAr || [], unit: u.id, unitTitle: u.title, idx: i };
      ITEMS.push(o); BYKEY[o.key] = o;
    });
  });
  var SCEN = window.SCENARIOS || [];

  function registerCustom() {
    (S.custom || []).forEach(function (c, i) {
      var key = 'mine:' + c.id;
      if (BYKEY[key]) return;
      var o = { key: key, en: c.en, ar: c.ar, tip: c.tip || '',
        near: (c.near || []).filter(function (x) { return x && x !== c.en; }).slice(0, 2),
        nearAr: (c.nearAr || []).filter(function (x) { return x && x !== c.ar; }).slice(0, 2),
        unit: 'mine', unitTitle: 'جملاتي', idx: i };
      ITEMS.push(o); BYKEY[key] = o;
    });
  }
  registerCustom();

  function otherText(exclude, field, n) {
    var pool = ITEMS.filter(function (x) { return x.key !== exclude.key && x[field]; });
    var out = [], guard = 0;
    while (out.length < n && guard++ < 120) {
      var c = pool[Math.floor(Math.random() * pool.length)];
      if (!c || !c[field] || c[field] === exclude[field]) continue;
      if (out.indexOf(c[field]) >= 0) continue;
      out.push(c[field]);
    }
    return out;
  }

  function st(key) {
    if (!S.items[key]) S.items[key] = { seen: 0, correct: 0, wrong: 0, ivl: 0, due: today(), best: 0 };
    return S.items[key];
  }
  function mastered(key) { var s = S.items[key]; return !!(s && s.correct >= 3); }
  function learned(key) { var s = S.items[key]; return !!(s && s.cdays && s.cdays.length >= 2); }

  /* ================= الصوت ================= */
  var voices = [], ttsOk = ('speechSynthesis' in window);
  function loadVoices() {
    if (!ttsOk) return;
    voices = (speechSynthesis.getVoices() || []).filter(function (v) { return /^en/i.test(v.lang); });
  }
  if (ttsOk) {
    loadVoices();
    if (speechSynthesis.onvoiceschanged !== undefined) speechSynthesis.onvoiceschanged = loadVoices;
  }
  function pickVoice() {
    if (!voices.length) loadVoices();
    if (S.settings.voice) {
      for (var i = 0; i < voices.length; i++) if (voices[i].name === S.settings.voice) return voices[i];
    }
    var pref = ['Google US English', 'Samantha', 'Microsoft Aria', 'Microsoft Zira', 'Google UK English Female'];
    for (var p = 0; p < pref.length; p++) {
      for (var j = 0; j < voices.length; j++) if (voices[j].name.indexOf(pref[p]) === 0) return voices[j];
    }
    return voices[0] || null;
  }
  function pickVoiceFor(lang) {
    var want = (lang || 'en').toLowerCase().slice(0, 2);
    var hit = (voices || []).filter(function (v) { return (v.lang || '').toLowerCase().indexOf(want) === 0; })[0];
    return hit || null;
  }
  function speak(text, cb, opts) {
    opts = opts || {};
    if (!ttsOk) { if (opts.onError) opts.onError('no-tts'); if (cb) cb(); return; }
    try { speechSynthesis.cancel(); } catch (e) {}
    var u = new SpeechSynthesisUtterance(text);
    u.lang = opts.lang || 'en-US';
    u.rate = opts.rate || S.settings.rate || 0.9;
    var v = pickVoiceFor(opts.lang || 'en');
    if (!v && !opts.lang) v = pickVoice();
    // بعض الأجهزة بترجع voice object مش صالح، وده مايوقفش الصوت كله
    try { if (v) u.voice = v; } catch (e) {}
    u.onstart = function () { if (opts.onStart) opts.onStart(); };
    u.onend = function () { if (cb) cb(); };
    u.onerror = function (e) { if (opts.onError) opts.onError((e && e.error) || 'error'); if (cb) cb(); };
    try { speechSynthesis.speak(u); } catch (e) { if (opts.onError) opts.onError('throw'); if (cb) cb(); }
  }
  function stopSpeak() { try { speechSynthesis.cancel(); } catch (e) {} }

  /* ================= المايك ================= */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var rec = null, recBusy = false;
  function norm(s) {
    return (' ' + s.toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ');
  }
  var CONTR = { "i'll": 'i will', "i'm": 'i am', "i've": 'i have', "i'd": 'i would',
    "don't": 'do not', "doesn't": 'does not', "didn't": 'did not', "can't": 'can not',
    "won't": 'will not', "isn't": 'is not', "aren't": 'are not', "wasn't": 'was not',
    "haven't": 'have not', "hasn't": 'has not', "wouldn't": 'would not', "couldn't": 'could not',
    "shouldn't": 'should not', "it's": 'it is', "that's": 'that is', "let's": 'let us',
    "you're": 'you are', "we're": 'we are', "they're": 'they are', "he's": 'he is',
    "she's": 'she is', "what's": 'what is', "there's": 'there is', "we've": 'we have',
    "you've": 'you have', "they've": 'they have',
    "im": 'i am', "ive": 'i have', "dont": 'do not', "doesnt": 'does not', "didnt": 'did not',
    "cant": 'can not', "wont": 'will not', "isnt": 'is not', "thats": 'that is', "lets": 'let us',
    "youre": 'you are', "theyre": 'they are', "weve": 'we have' };
  function words(s) {
    var raw = String(s).toLowerCase().replace(/[\u2019']/g, "'").replace(/-/g, ' ');
    var out = [];
    raw.split(/\s+/).forEach(function (w) {
      w = w.replace(/^[^a-z0-9']+/, '').replace(/[^a-z0-9']+$/, '');
      if (!w) return;
      if (CONTR[w]) { CONTR[w].split(' ').forEach(function (x) { out.push(x); }); return; }
      out.push(w);
    });
    return out;
  }
  function lcsAlign(t, s) {
    var m = t.length, n = s.length, i, j;
    var dp = [];
    for (i = 0; i <= m; i++) { var row = []; for (j = 0; j <= n; j++) row.push(0); dp.push(row); }
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) {
      dp[i][j] = t[i - 1] === s[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
    var hits = []; for (i = 0; i < m; i++) hits.push(false);
    i = m; j = n;
    while (i > 0 && j > 0) {
      if (t[i - 1] === s[j - 1]) { hits[i - 1] = true; i--; j--; }
      else if (dp[i - 1][j] >= dp[i][j - 1]) i--;
      else j--;
    }
    return { len: dp[m][n], hits: hits };
  }
  function editDist(a, b) {
    a = a.toLowerCase(); b = b.toLowerCase();
    var m = a.length, n = b.length, prev = [], cur = [], i, j;
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur[0] = i;
      for (j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur.slice();
    }
    return prev[n];
  }
  var REALWORDS = null;
  function realWord(w) {
    if (!w) return false;
    if (!REALWORDS) {
      REALWORDS = {};
      ITEMS.forEach(function (it) {
        words(it.en).forEach(function (x) { REALWORDS[String(x).toLowerCase().replace(/[^a-z']/g, '')] = 1; });
      });
    }
    return !!REALWORDS[w];
  }
  function isNeg(w) {
    return ['not', 'never', 'no', "don't", "doesn't", "didn't", "can't", "won't", "isn't", "aren't", "wasn't", "cannot"].indexOf(String(w).toLowerCase().replace(/[^a-z']/g, '')) >= 0;
  }
  function compare(target, said) {
    var t = words(target), s = words(said);
    if (!t.length) return { score: 0, hits: [], pass: false, missing: [], extra: s.length, typos: [] };
    var al = lcsAlign(t, s);
    var ratio = al.len / t.length;
    var extra = Math.max(0, s.length - al.len);
    var missing = [];
    for (var i = 0; i < t.length; i++) if (!al.hits[i]) missing.push(t[i]);
    // a one-letter slip should cost one word, not one word plus an extra
    var typos = [], usedS = {};
    for (var k = 0; k < s.length; k++) {
      var saidW = String(s[k]).toLowerCase().replace(/[^a-z']/g, '');
      if (t.map(function (x) { return x.toLowerCase(); }).indexOf(String(s[k]).toLowerCase()) >= 0) continue;
      if (realWord(saidW)) continue;
      for (var q = 0; q < t.length; q++) {
        if (al.hits[q]) continue;
        if (missing.indexOf(t[q]) < 0) continue;
        var tw = String(t[q]).toLowerCase().replace(/[^a-z']/g, '');
        if (tw.length < 6) continue;
        if (editDist(tw, saidW) <= 1) {
          typos.push({ said: s[k], right: t[q] });
          missing.splice(missing.indexOf(t[q]), 1);
          al.hits[q] = 1;
          usedS[k] = 1;
          break;
        }
      }
    }
    var extraN = Math.max(0, s.length - al.len - typos.length);
    var ratio2 = (al.len + typos.length) / t.length;
    var score = Math.round(100 * ratio2) - Math.min(24, extraN * 4) - typos.length * 4;
    score = Math.max(0, Math.min(100, score));
    var negT = t.some(isNeg), negS = s.some(isNeg);
    var pass = missing.length === 0 && ratio2 >= 0.85 && extraN <= 1 && score >= 70 && negT === negS;
    return { score: score, hits: al.hits, pass: pass, missing: missing, extra: extraN, typos: typos, negFlip: negT !== negS };
  }

  function startRec(onResult, onFail) {
    if (!SR) { onFail('unsupported'); return; }
    if (recBusy) return;
    try { rec = new SR(); } catch (e) { onFail('error'); return; }
    rec.lang = 'en-US'; rec.interimResults = false; rec.maxAlternatives = 3; rec.continuous = false;
    var done = false;
    recBusy = true;
    rec.onresult = function (ev) {
      done = true; recBusy = false;
      var best = '', bestScore = -1, target = startRec.target || '';
      for (var i = 0; i < ev.results[0].length; i++) {
        var alt = ev.results[0][i].transcript || '';
        var sc = compare(target, alt).score;
        if (sc > bestScore) { bestScore = sc; best = alt; }
      }
      onResult(best);
    };
    rec.onerror = function (ev) { done = true; recBusy = false; onFail(ev.error || 'error'); };
    rec.onend = function () { recBusy = false; if (!done) onFail('no-speech'); };
    var guard = setTimeout(function () {
      if (done) return;
      done = true; recBusy = false;
      try { rec.stop(); } catch (e) {}
      onFail('timeout');
    }, 8000);
    var _onResult = onResult, _onFail = onFail;
    onResult = function (text) { clearTimeout(guard); _onResult(text); };
    onFail = function (err) { clearTimeout(guard); _onFail(err); };
    try { rec.start(); } catch (e) { clearTimeout(guard); recBusy = false; onFail('error'); }
  }

  /* ================= الاختيار للجلسة ================= */
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function dueList() {
    var t = today();
    return ITEMS.filter(function (it) { var s = S.items[it.key]; return s && s.seen > 0 && s.due <= t; })
      .sort(function (a, b) { return (S.items[a.key].due < S.items[b.key].due) ? -1 : 1; });
  }
  function newList() { return ITEMS.filter(function (it) { var s = S.items[it.key]; return !s || s.seen === 0; }); }

  /* ================= من الصفر ================= */
  function zItems() {
    var out = [];
    (window.ZERO || []).forEach(function (st) {
      (st.items || []).forEach(function (it) {
        out.push({ key: 'zero:' + st.id + ':' + it.k, stage: st.id, stageTitle: st.title, letter: it.letter, say: it.say,
          sound: it.sound, ex: it.ex, exAr: it.exAr, emoji: it.emoji, en: it.en, ar: it.ar, type: it.en ? 'word' : 'letter' });
      });
    });
    return out;
  }
  function zState(key) {
    if (!S.zero.items[key]) S.zero.items[key] = { seen: 0, correct: 0, wrong: 0, ivl: 0, due: today() };
    return S.zero.items[key];
  }
  function zDue() {
    var t = today();
    return zItems().filter(function (it) { var x = S.zero.items[it.key]; return x && x.seen > 0 && x.due <= t; });
  }
  function zNew() { return zItems().filter(function (it) { var x = S.zero.items[it.key]; return !x || !x.seen; }); }
  function zLearned() { return zItems().filter(function (it) { var x = S.zero.items[it.key]; return x && x.correct >= 1; }).length; }
  function zToday() {
    var n = 0;
    zItems().forEach(function (it) {
      var x = S.zero.items[it.key];
      if (x && x.correct >= 1 && x.due && x.due > today()) n++;
    });
    return n;
  }
  function zLessonKeys(l) {
    var out = [];
    (l.letters || []).forEach(function (k) { out.push('zero:letters:' + k); });
    (l.pairs || []).forEach(function (k) { out.push('zero:pairs:' + k); });
    (l.words || []).forEach(function (k) { out.push('zero:words:' + k); });
    (l.phrases || []).forEach(function (k) { out.push('zero:phrases:' + k); });
    return out;
  }
  function zLessonN() { return (window.ZLESSONS || []).length; }
  function zFreeN() { return window.ZFREE_LESSONS || 3; }
  function zLessonIdx() {
    var i = (S.zero && S.zero.lesson) || 0;
    return Math.max(0, Math.min(i, zLessonN()));
  }
  function zUnlocked() { return !!(S.pay && S.pay.unlocked); }
  function zCanOpen(i) { return true; }  /* من الصفر كله مجاني */
  function buildZeroSession(lessonIdx) {
    var li = (lessonIdx == null) ? zLessonIdx() : lessonIdx;
    var l = (window.ZLESSONS || [])[li];
    var keys = l ? zLessonKeys(l) : [];
    var steps = [];
    var review = zDue().filter(function (it) { return keys.indexOf(it.key) < 0; }).slice(0, 2);
    review.forEach(function (it) { steps.push({ type: it.type === 'word' ? 'zword' : 'zletter', z: it.key }); });
    var items = keys.map(zByKey).filter(Boolean);
    var letters = items.filter(function (x) { return x.type !== 'word'; });
    var words = items.filter(function (x) { return x.type === 'word'; });
    var seq = [], wi = 0;
    letters.forEach(function (it, i) {
      seq.push(it);
      if ((i + 1) % 2 === 0 && words[wi]) { seq.push(words[wi]); wi++; }
    });
    while (wi < words.length) { seq.push(words[wi]); wi++; }
    seq.forEach(function (it) { steps.push({ type: it.type === 'word' ? 'zword' : 'zletter', z: it.key }); });
    if (!steps.length) {
      var fallback = zDue().concat(zNew()).slice(0, 10);
      steps = fallback.map(function (it) { return { type: it.type === 'word' ? 'zword' : 'zletter', z: it.key }; });
    }
    var picked = steps.map(function (s) { return s.z; });
    return { steps: steps, i: 0, right: 0, wrong: 0, start: Date.now(), requeued: {}, quiet: true,
      kind: 'zero', lesson: li, planned: steps.length, items: picked,
      tally: { answers: 0, ok: 0, first: { answers: 0, ok: 0 }, by: {} } };
  }
  function zByKey(key) { return zItems().filter(function (x) { return x.key === key; })[0]; }
  function gradeZero(key, ok) {
    var s2 = zState(key);
    s2.seen++;
    if (ok) { s2.correct++; s2.ivl = nextIvl(s2.ivl || 0); }
    else { s2.wrong++; s2.ivl = 1; }
    s2.due = addDays(today(), s2.ivl || 1);
    if (sess) { sess.tally.answers++; if (ok) sess.tally.ok++; if (ok) sess.right++; else sess.wrong++; }
    save();
  }
  function startZero(lessonIdx) {
    var li = (lessonIdx == null) ? zLessonIdx() : lessonIdx;
    
    var unfinished = S.inflight && S.inflight.i > 0 && S.inflight.steps && S.inflight.i < S.inflight.steps.length;
    if (unfinished && !confirm('عندك جلسة ناقصة. تبدأ الدرس ده وتضيع اللي وقفت عنده؟')) return;
    S.seenIntro = true;
    sess = buildZeroSession(li);
    saveInflight();
    go('session');
  }

  function buildSession(opts) {
    opts = opts || {};
    var size = Math.max(2, Math.min(12, opts.size || 6));
    if (!zUnlocked() && !opts.only && !opts.dueOnly && !opts.extra) {
      // الجلسة المجانية: 6 جمل من أول وحدة + بريف واحد + موقف واحد، مرة واحدة بس
      var u0 = (window.UNITS && window.UNITS[0]) ? window.UNITS[0].id : null;
      var freeItems = ITEMS.filter(function (x) { return x.unit === u0; }).slice(0, 6);
      var stepsF = [];
      freeItems.forEach(function (it, i) {
        stepsF.push({ type: (i % 2 === 0 ? 'listen' : 'meaning'), item: it.key });
        stepsF.push({ type: (opts.quiet ? 'produce' : (i % 2 === 1 ? 'speak' : 'produce')), item: it.key });
      });
      if ((window.BRIEFS || []).length) stepsF.push({ type: 'brief', brief: 0 });
      if (SCEN.length) stepsF.push({ type: 'scenario', scen: 0 });
      return { steps: stepsF, i: 0, right: 0, wrong: 0, start: Date.now(), requeued: {}, quiet: !!opts.quiet,
        freeSession: true, kind: 'normal',
        tally: { answers: 0, ok: 0, first: { answers: 0, ok: 0 }, by: {} }, planned: stepsF.length,
        items: freeItems.map(function (p) { return p.key; }) };
    }
    var due = dueList(), nw = shuffle(newList().slice());
    if (opts.only === 'mine') {
      var mine = shuffle(ITEMS.filter(function (x) { return x.unit === 'mine'; }));
      var stepsM = [];
      mine.slice(0, size).forEach(function (it, i) {
        stepsM.push({ type: (i % 2 === 0 ? 'listen' : 'meaning'), item: it.key });
        stepsM.push({ type: (opts.quiet ? 'produce' : (i % 2 === 1 ? 'speak' : 'produce')), item: it.key });
      });
      return { steps: stepsM, i: 0, right: 0, wrong: 0, start: Date.now(), requeued: {}, quiet: !!opts.quiet, kind: 'drill',
        tally: { answers: 0, ok: 0, first: { answers: 0, ok: 0 }, by: {} }, planned: stepsM.length,
        items: mine.slice(0, size).map(function (p) { return p.key; }) };
    }
    if (opts.dueOnly) due = due.slice(0, size);
    nw = nw.filter(function (x) { return x.unit === 'mine'; }).concat(nw.filter(function (x) { return x.unit !== 'mine'; }));
    var picked = due.slice(0, size);
    var newCount = Math.max(0, size - picked.length);
    picked = picked.concat(nw.slice(0, newCount));
    if (!picked.length) picked = shuffle(ITEMS.slice()).slice(0, size);
    picked = shuffle(picked);
    var steps = [];
    var quiet = !!opts.quiet;
    picked.forEach(function (it, i) {
      steps.push({ type: (i % 2 === 0 ? 'listen' : 'meaning'), item: it.key });
      var prod = quiet ? 'produce' : (i % 2 === 1 ? 'speak' : 'produce');
      steps.push({ type: prod, item: it.key });
    });
    var BR = window.BRIEFS || [];
    if (BR.length && !opts.dueOnly) steps.push({ type: 'brief', brief: Math.floor(Math.random() * BR.length) });
    if (SCEN.length) steps.push({ type: 'scenario', scen: Math.floor(Math.random() * SCEN.length) });
    return { steps: steps, i: 0, right: 0, wrong: 0, start: Date.now(), requeued: {}, quiet: !!opts.quiet,
      tally: { answers: 0, ok: 0, first: { answers: 0, ok: 0 }, by: {} }, planned: steps.length,
      items: picked.map(function (p) { return p.key; }) };
  }

  /* ================= التقييم ================= */
  function nextIvl(ivl) {
    var steps = [1, 2, 4, 8, 16, 30];
    for (var i = 0; i < steps.length; i++) if (steps[i] > ivl) return steps[i];
    return 30;
  }

  function grade(key, ok, type) {
    var s = st(key);
    if (sess) {
      if (!sess.results) { sess.results = {}; sess.base = {}; }
      if (!sess.requeued) sess.requeued = {};
      if (!sess.tally) sess.tally = { answers: 0, ok: 0, first: { answers: 0, ok: 0 }, by: {} };
      if (!sess.tally.first) sess.tally.first = { answers: 0, ok: 0 };
      if (!sess.tally.by) sess.tally.by = {};
      sess.tally.answers++; if (ok) sess.tally.ok++;
      var wasFirst = !(key in sess.results);
      if (wasFirst) { sess.tally.first.answers++; if (ok) sess.tally.first.ok++; }
      var bt = sess.tally.by[type || 'other'] || (sess.tally.by[type || 'other'] = { answers: 0, ok: 0 });
      bt.answers++; if (ok) bt.ok++;
      if (wasFirst) {
        var bf = sess.tally.byFirst || (sess.tally.byFirst = {});
        var bfx = bf[type || 'other'] || (bf[type || 'other'] = { answers: 0, ok: 0 });
        bfx.answers++; if (ok) bfx.ok++;
      }
      if (!(key in sess.base)) sess.base[key] = { ivl: s.ivl || 0 };
      if (!(key in sess.results)) { S.totals.answers++; if (ok) S.totals.correct++; sess.results[key] = ok; }
      if (ok) sess.right++; else sess.wrong++;
      if (!ok && sess.steps && !sess.requeued[key]) {
        sess.requeued[key] = 1;
        if (type === 'listen') sess.steps.push({ type: 'listen', item: key });
        sess.steps.push({ type: 'produce', item: key });
      }
      save();
      return;
    }
    s.seen++; S.totals.answers++;
    if (sess) { if (ok) sess.right++; else sess.wrong++; }
    if (ok) {
      S.totals.correct++; s.correct++;
      s.ivl = s.ivl ? Math.min(s.ivl * 2, 30) : 1;
      s.due = addDays(today(), s.ivl);
    } else {
      s.wrong++; s.ivl = 1; s.due = addDays(today(), 1);
    }
    save();
  }

  /* ================= الرسم ================= */
  var view = document.getElementById('view');
  var nav = document.getElementById('nav');
  var route = { name: 'home', arg: null };
  var sess = null;

  function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function toast(msg) {
    var t = document.getElementById('toast');
    t.textContent = msg; t.setAttribute('aria-hidden', 'false'); t.classList.add('show');
    clearTimeout(t._h);
    t._h = setTimeout(function () { t.classList.remove('show'); t.setAttribute('aria-hidden', 'true'); }, 2200);
  }
  function go(name, arg) {
    route = { name: name, arg: arg || null };
    try { history.pushState({ r: name, a: arg || null }, '', '#' + name); } catch (e) {}
    render();
    window.scrollTo(0, 0);
  }
  window.addEventListener('popstate', function (ev) {
    var st = ev.state || {};
    if (sess && st.r !== 'session') sess = null;
    route = { name: st.r || 'home', arg: st.a || null };
    render();
  });

  var ICONS = {
    home: '<svg viewBox="0 0 24 24"><path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V21h13V9.5"/></svg>',
    lib: '<svg viewBox="0 0 24 24"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v18H6.5A2.5 2.5 0 0 1 4 18.5z"/><path d="M8 3v18"/></svg>',
    book: '<svg viewBox="0 0 24 24"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v18H6.5A2.5 2.5 0 0 1 4 18.5z"/><path d="M9 8h7M9 12h5"/></svg>',
    stats: '<svg viewBox="0 0 24 24"><path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/></svg>',
    set: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2 2 2 0 1 1-4 0 1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15a2 2 0 1 1 0-4 1.7 1.7 0 0 0 1.4-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 4a2 2 0 1 1 4 0 1.7 1.7 0 0 0 2.9 1.4l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 21 11a2 2 0 1 1 0 4z"/></svg>'
  };

  function renderNav() {
    var tabs = [['home', 'النهاردة', ICONS.home], ['dict', 'القاموس', ICONS.book], ['library', 'المكتبة', ICONS.lib], ['stats', 'التقدم', ICONS.stats], ['settings', 'الإعدادات', ICONS.set]];
    nav.innerHTML = tabs.map(function (t) {
      var on = (route.name === t[0] || (route.name === 'unit' && t[0] === 'library') || (route.name === 'session' && t[0] === 'home'));
      return '<button data-go="' + t[0] + '" aria-label="' + t[1] + '" class="' + (on ? 'on' : '') + '">' + t[2] + ' <span>' + t[1] + '</span></button>';
    }).join('');
  }

  function updateHeader() {
    var streakN = streakView().n;
    var hs = document.getElementById('hdrStreak');
    hs.innerHTML = ICO.flame + ' <span>' + streakN + '</span>';
  }

  function render() {
    updateHeader();
    document.getElementById('app').classList.remove('hidden');
    nav.classList.toggle('hidden', route.name === 'session');
    renderNav();
    if (route.name === 'home') viewHome();
    else if (route.name === 'session') viewSession();
    else if (route.name === 'library') viewLibrary();
    else if (route.name === 'unit') viewUnit(route.arg);
    else if (route.name === 'add') viewAdd(route.arg);
    else if (route.name === 'zero') viewZero();
    else if (route.name === 'stats') viewStats();
    else if (route.name === 'dict') viewDict(route.arg);
    else if (route.name === 'dictcat') viewDictCat(route.arg);
    else if (route.name === 'settings') viewSettings();
  }

  /* ---------- الرئيسية ---------- */
  function viewHome() {
    var t = today();
    var doneToday = !!(S.days[t] && S.days[t].sentence);
    var h = new Date().getHours();
    var hi = h < 5 ? 'لسه صاحي؟' : h < 12 ? 'صباح الخير' : h < 18 ? 'إزاي حالك' : 'مساء الخير';
    var due = dueList().length, total = ITEMS.length;
    var known = ITEMS.filter(function (i) { return learned(i.key); }).length;
    var pod = ITEMS[Math.abs(hashStr(t)) % ITEMS.length];

    var html = '';
    if (!S.seenIntro) {
      html += '<div class="card"><h2>إزاي التطبيق بيمشي</h2>' +
        '<div class="muted">جلسة قصيرة كل يوم: ٦ جمل.</div>' +
        '<div class="muted">كل جملة بتتسمع، بتتكتب بالإنجليزي، وبتتقال بصوتك.</div>' +
        '<div class="muted">وفي النص بريف من عميل بالإنجليزي: تقراه وتحدد المطلوب (مين، إيه، وإمتى).</div>' +
        '<div class="muted">وآخر حاجة موقف عميل تختار ترد عليه إزاي، وتكتب ردك بكلماتك.</div>' +
        '<button class="btn primary mt" id="introBtn">فهمت، يلا</button></div>';
    }
    html += '<h1>' + hi + (S.settings && S.settings.name ? ' يا ' + esc(S.settings.name) : '') + '</h1>';
    html += '<div class="muted mb">' + humanDate(t) + ' · ' + (doneToday ? 'جلسة النهاردة خلصت' : (Object.keys(S.days || {}).length ? 'لسه فاضل جلسة واحدة' : 'جاهز تبدأ؟')) + '</div>';

    var inflight = S.inflight && S.inflight.i > 0 && S.inflight.steps && S.inflight.i < S.inflight.steps.length ? S.inflight : null;
    if (inflight) {
      html += '<div class="card" style="border-color:rgba(52,211,153,.5)">' +
        '<div class="row" style="justify-content:space-between"><div><div style="font-weight:700">' + (inflight.kind === 'zero' ? 'درس الصفر ناقص' : inflight.kind === 'drill' ? 'تمرين جملاتي ناقص' : 'جلسة ناقصة') + '</div>' +
        '<div class="muted" style="font-size:12.5px">وقفت عند ' + inflight.i + ' من ' + inflight.steps.length + '</div></div>' +
        '<button class="btn small primary" id="resumeBtn">كمّل</button></div></div>';
    }
    var sess = '';
    var zeroBlock = '';
    var zTotal = zItems().length, zDone = zLearned();
    var brandNew = !Object.keys(S.days || {}).length && zDone === 0;
    var zLi = zLessonIdx(), zFree = zFreeN(), zLs = window.ZLESSONS || [];
    if (zTotal && zLi < zLs.length) {
      var Lnow = zLs[zLi] || {};
      zeroBlock += '<div class="card" style="border-color:rgba(96,165,250,.45)"><div class="row" style="justify-content:space-between">' +
        '<div><div style="font-weight:700">' + (brandNew ? 'ابدأ من هنا' : 'من الصفر') + ' · الدرس ' + (zLi + 1) + ' من ' + zLs.length + '</div>' +
        '<div class="muted" style="font-size:12.5px">' + esc(Lnow.sub || '') + '</div></div>' +
        '<button class="btn small primary" id="zeroBtn">ابدأ الدرس</button></div>' +
        '<div class="bar mt"><i style="width:' + Math.round(100 * zDone / zTotal) + '%"></i></div>' +
        '<div class="muted" style="font-size:11.5px;margin-top:6px">من الصفر كله مجاني · ' + zLs.length + ' دروس</div></div>';
    } else if (zTotal && !zUnlocked()) {
      zeroBlock += paywallCard();
    } else if (zTotal && zLi < zLs.length) {
      var Lnext = zLs[zLi] || {};
      zeroBlock += '<div class="card" style="border-color:rgba(96,165,250,.45)"><div class="row" style="justify-content:space-between">' +
        '<div><div style="font-weight:700">من الصفر · الدرس ' + (zLi + 1) + ' من ' + zLs.length + '</div>' +
        '<div class="muted" style="font-size:12.5px">' + esc(Lnext.sub || '') + '</div></div>' +
        '<button class="btn small primary" id="zeroBtn">كمّل</button></div>' +
        '<div class="bar mt"><i style="width:' + Math.round(100 * zDone / zTotal) + '%"></i></div></div>';
    }
    if (!zUnlocked() && S.free && S.free.session) {
      sess = zeroBlock
        ? '<div class="card"><div style="font-weight:700">الجلسة المجانية خلصت</div>' +
          '<div class="muted" style="font-size:13px;margin-top:6px">الاشتراك بيفتح جلسة كل يوم، وكل جمل الشغل، والبريفات، ومواقف العملاء.</div></div>'
        : paywallCard();
    }
    var zeroFirst = !!(zTotal && zLi < zLs.length);
    if (!doneToday) {
      sess += '<div class="card" style="background:linear-gradient(160deg,#16213c,#121a2e)">' +
        '<div class="row" style="justify-content:space-between">' +
        '<div><div class="big">' + (brandNew ? 'جلسة الجمل' : 'جلسة النهاردة') + '</div><div class="muted">' + (brandNew ? 'بعد الحروف: 6 جمل · بريف · موقف رد' : '6 جمل · بريف عميل · موقف رد · 5 دقايق') + '</div></div>' +
        '<div class="hico">' + ICO.phones + '</div></div>' +
        '<div class="mt2"><button class="btn primary" id="startBtn">يلا نبدأ</button></div>' +
        '<div class="mt"><button class="btn small ghost" id="quietBtn" style="width:100%">جلسة من غير كلام (مش هتكلم دلوقتي)</button></div>' +
        '<div class="muted center mt" style="font-size:12px">المتصفح هيسألك تسمح بالمايك أول مرة.</div>' +
        '</div>';
    } else {
      var d = S.days[t];
      sess += '<div class="card center">' +
        '<div class="hico">' + ICO.check + '</div>' +
        '<div class="big">خلصت النهاردة</div>' +
        '<div class="muted">' + ((d.keys && d.keys.length) || d.items || 6) + ' جمل · ' + (d.answers || 12) + ' سؤال · ' + Math.round(((d.firstOk != null ? d.firstOk : d.ok) || 0) * 100 / Math.max(1, (d.firstN || d.answers) || 1)) + '٪ من أول محاولة</div>' +
        '<div class="mt2"><button class="btn" id="extraBtn">جلسة زيادة (اختياري)</button></div>' +
        '</div>';
    }

    html += zeroFirst ? (zeroBlock + sess) : (sess + zeroBlock);

    var svH = streakView();
    if (svH.freeze) {
      html += '<div class="card" style="border-color:rgba(52,211,153,.45)"><div class="muted" style="font-size:12.5px">غبت يوم، والفريز شغال: الستريك (' + S.streak.n + ' يوم) لسه محفوظ. خلّص جلسة النهاردة وهيتخصم فريز، وفاضلك ' + (freezeLeft() - 1) + '.</div></div>';
    }
    var tmr = ITEMS.filter(function (it) { var x = S.items[it.key]; return x && x.seen > 0 && x.due === addDays(t, 1); }).length;
    if (doneToday && tmr > 0) {
      html += '<div class="muted mb" style="font-size:13px">بكرة: ' + tmr + ' جمل للمراجعة.</div>';
    }
    if (due > 0 && !doneToday) {
      html += '<div class="muted mb" style="font-size:13px">عندك ' + due + ' جمل مستنية مراجعة النهاردة، والجلسة هتبدأ بيهم.</div>';
    }
    html += '<div class="stat">' +
      '<div><div class="n">' + streakView().n + '</div><div class="l">يوم ورا يوم</div></div>' +
      '<div><div class="n">' + ITEMS.filter(function (i) { var x = S.items[i.key]; return x && x.seen > 0; }).length + '</div><div class="l">جملة شفتها</div></div>' +
      '<div><div class="n">' + due + '</div><div class="l">مستنية النهاردة</div></div>' +
      '</div>';

    html += '<div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">جملة النهاردة</h2><button class="btn small ghost" id="podSay">' + ICO.say + ' اسمع</button></div>' +
      '<div class="en big" style="margin-top:8px">' + esc(pod.en) + '</div>' +
      '<div class="muted">' + esc(pod.ar) + '</div>' +
      (pod.tip ? '<div class="pill green mt">' + esc(pod.tip) + '</div>' : '') +
      '</div>';

    html += '<div class="card"><h2>تقدمك في الـ ' + total + ' جملة</h2><div class="bar"><i style="width:' + Math.round(100 * known / total) + '%"></i></div>' +
      '<div class="muted mt" style="font-size:12.5px">' + known + ' اتعلمتها (صح في يومين مختلفين) · الباقي لسه</div></div>';

    if (!installed() && S.settings.installHintDay !== today()) {
      html += '<div class="card" style="border-color:rgba(96,165,250,.4)"><div class="row" style="justify-content:space-between;gap:10px">' +
        '<div><div style="font-weight:700">ثبّت التطبيق على الشاشة</div>' +
        '<div class="muted" style="font-size:12.5px">يفتح بضغطة واحدة، وبسرعة، ومن غير نت بعد أول مرة.</div></div>' +
        '<button class="btn small primary" id="howInstall">إزاي؟</button></div>' +
        '<button class="btn small ghost mt" id="hideInstall" style="width:100%">مش دلوقتي</button></div>';
    }
    view.innerHTML = '<div class="fade">' + html + '</div>';
    var ib = document.getElementById('introBtn');
    if (ib) ib.onclick = function () { S.seenIntro = true; save(); render(); };
    var rb2 = document.getElementById('resumeBtn');
    if (rb2) rb2.onclick = resumeSession;
    var zb = document.getElementById('zeroBtn');
    if (zb) zb.onclick = function () { startZero(zLi); };
    bindPaywall();
    var hi2 = document.getElementById('howInstall');
    if (hi2) hi2.onclick = function () { go('settings'); };
    var hideI = document.getElementById('hideInstall');
    if (hideI) hideI.onclick = function () { S.settings.installHintDay = today(); save(); render(); };
    var qb = document.getElementById('quietBtn');
    if (qb) qb.onclick = function () { startSession(6, true); };
    var sb = document.getElementById('startBtn');
    if (sb) sb.onclick = function () { startSession(6); };
    var eb = document.getElementById('extraBtn');
    if (eb) eb.onclick = function () { startSession(4); };
    document.getElementById('podSay').onclick = function () { speak(pod.en); };
  }
  function hashStr(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }

  /* ---------- الجلسة ---------- */
  function startSession(size, quiet, extra) {
    var unfinished = S.inflight && S.inflight.i > 0 && S.inflight.steps && S.inflight.i < S.inflight.steps.length;
    if (unfinished && !(extra && extra.force)) {
      if (!confirm('عندك جلسة ناقصة. تبدأ جلسة جديدة وتضيع اللي وقفت عنده؟')) return;
    }
    S.seenIntro = true;
    sess = buildSession(Object.assign({ size: size, quiet: !!quiet }, extra || {}));
    saveInflight();
    go('session');
  }

  function saveInflight() {
    if (sess && sess.i > 0 && sess.i < sess.steps.length) S.inflight = sess;
    else delete S.inflight;
    save();
  }

  function resumeSession() {
    if (!S.inflight || !S.inflight.steps || !S.inflight.steps.length) { delete S.inflight; save(); go('home'); return; }
    if (!S.inflight.results) S.inflight.results = {};
    if (!S.inflight.base) S.inflight.base = {};
    if (!S.inflight.requeued) S.inflight.requeued = {};
    if (!S.inflight.steps) S.inflight.steps = [];
    if (!S.inflight.items) S.inflight.items = [];
    if (typeof S.inflight.i !== 'number' || S.inflight.i < 0) S.inflight.i = 0;
    sess = S.inflight;
    go('session');
  }

  function stepUsable(st) {
    if (!st || !st.type) return false;
    if (st.item && !BYKEY[st.item]) return false;
    if (st.type === 'brief' && !(window.BRIEFS || [])[st.brief]) return false;
    return true;
  }
  function viewSession() {
    if (!sess) { go('home'); return; }
    if (!sess.steps || !sess.steps.length) { sess = null; delete S.inflight; save(); go('home'); return; }
    while (sess.i < sess.steps.length && !stepUsable(sess.steps[sess.i])) sess.i++;
    if (sess.i >= sess.steps.length) { return sessionDone(); }
    var step = sess.steps[sess.i];
    produceRetry = null;
    var pct = Math.round(100 * sess.i / sess.steps.length);
    var head = '<div class="row" style="justify-content:space-between;margin-bottom:8px">' +
      '<button class="btn small ghost" id="quitBtn" aria-label="اقفل الجلسة" style="padding:6px 10px;min-width:44px;min-height:44px">✕</button>' +
      '<div class="muted" style="font-size:12.5px">' + (sess.i + 1) + ' من ' + sess.steps.length +
      (sess.steps.length > (sess.planned || 0) ? ' · +' + (sess.steps.length - sess.planned) + ' مراجعة' : '') + '</div></div>' +
      '<div class="bar mb"><i style="width:' + pct + '%"></i></div>';

    if (step.type === 'zletter') { view.innerHTML = '<div class="fade">' + head + zLetterCard(step) + '</div>'; bindZLetter(step); }
    else if (step.type === 'zword') { view.innerHTML = '<div class="fade">' + head + zWordCard(step) + '</div>'; bindZWord(step); }
    else if (step.type === 'scenario') { view.innerHTML = '<div class="fade">' + head + scenarioCard(step) + '</div>'; bindScenario(step); }
    else if (step.type === 'listen') { view.innerHTML = '<div class="fade">' + head + listenCard(step) + '</div>'; bindListen(step); }
    else if (step.type === 'meaning') { view.innerHTML = '<div class="fade">' + head + meaningCard(step) + '</div>'; bindMeaning(step); }
    else if (step.type === 'build') { view.innerHTML = '<div class="fade">' + head + buildCard(step) + '</div>'; bindBuild(step); }
    else if (step.type === 'speak') { view.innerHTML = '<div class="fade">' + head + speakCard(step) + '</div>'; bindSpeak(step); }
    else if (step.type === 'produce') { view.innerHTML = '<div class="fade">' + head + produceCard(step) + '</div>'; bindProduce(step); }
    else if (step.type === 'brief') { view.innerHTML = '<div class="fade">' + head + briefCard(step) + '</div>'; bindBrief(step); }

    var q = document.getElementById('quitBtn');
    if (q) q.onclick = function () {
      if (confirm('تخرج من الجلسة؟ الجلسة بتتحفظ، وهتلاقي "جلسة ناقصة" في الرئيسية وتكمل من عندك.')) { saveInflight(); sess = null; go('home'); }
    };
  }

  function distractors(correct, pool, n, field) {
    var out = [], tries = 0;
    while (out.length < n && tries < 200) {
      tries++;
      var c = pool[Math.floor(Math.random() * pool.length)];
      if (!c || c[field] === correct[field]) continue;
      if (out.some(function (o) { return o[field] === c[field]; })) continue;
      out.push(c);
    }
    return out;
  }

  /* ---------- الاشتراك والكود ---------- */
  var PAY_LINK = ''; // لينك الدفع (EasyKash) يتحط هنا لما ييجي
  function normCode(raw) { return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function codeValid(raw) {
    var c = normCode(raw);
    if (c.length < 10 || c.length > 16) return Promise.resolve(false);
    if (!(window.crypto && window.crypto.subtle && window.TextEncoder)) return Promise.resolve(false);
    var buf = new TextEncoder().encode('en7|' + c);
    return window.crypto.subtle.digest('SHA-256', buf).then(function (d) {
      var arr = Array.prototype.slice.call(new Uint8Array(d));
      var hex = arr.map(function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
      return !!(window.CODE_HASHES && window.CODE_HASHES[hex.slice(0, 20)]);
    }).catch(function () { return false; });
  }
  function unlockWith(raw) {
    var c = normCode(raw);
    S.pay = { unlocked: true, code: c, at: today(), first: today(), uses: 1 };
    save();
  }
  function paywallCard(head, body) {
    return '<div class="card" style="border-color:rgba(251,191,36,.45)">' +
      '<div style="font-weight:800;font-size:17px">' + esc(head || 'خلصت التلات دروس المجانية') + '</div>' +
      '<div class="muted" style="font-size:13px;margin-top:6px">' + esc(body || 'الدرس الجاي فيه آخر الحروف، والأصوات المركبة، وكلمات الشغل، وجمل تبعتها للعميل.') + '</div>' +
      '<div class="mt" style="font-size:15.5px;line-height:1.9"><b style="font-size:27px;color:var(--gold)">149 ج.م</b> أول شهر، وبعدها <b>199 ج.م</b> في الشهر.</div>' +
      '<div class="muted" style="font-size:12.5px;margin-top:4px">أو <b style="color:var(--text)">1,990 ج.م</b> للسنة كلها، بتوفر <b style="color:var(--text)">398 ج.م</b> عن الدفع الشهري.</div>' +
      '<button class="btn primary mt" id="payBtn">عايز أشترك</button>' +
      '<div class="hidden" id="waitRow">' +
      '<div class="muted" style="font-size:12.5px;margin-top:8px">لينك الدفع لسه مش مفتوح. سيب رقمك أو إيميلك وهنبلغك أول ما يفتح، والسعر يتثبت لك.</div>' +
      '<div class="row mt" style="gap:8px"><input id="waitIn" dir="ltr" autocomplete="off" placeholder="01xxxxxxxxx" style="flex:1;min-width:0;padding:12px;border-radius:12px;background:var(--card2);border:1px solid var(--line);color:var(--text);font-size:16px;text-align:center">' +
      '<button class="btn small primary" id="waitBtn">سجّل</button></div>' +
      '<div class="muted" id="waitMsg" style="font-size:12px;margin-top:6px"></div></div>' +
      '<div class="divider"></div>' +
      '<div class="muted" style="font-size:12.5px">عندك كود تفعيل؟ اكتبه هنا:</div>' +
      '<div class="row mt" style="gap:8px"><input id="codeIn" dir="ltr" autocomplete="off" placeholder="XXXX-XXXX-XXXX" style="flex:1;min-width:0;padding:12px;border-radius:12px;background:var(--card2);border:1px solid var(--line);color:var(--text);font-size:16px;text-align:center;letter-spacing:1px">' +
      '<button class="btn small primary" id="codeBtn">تفعيل</button></div>' +
      '<div class="muted" id="codeMsg" style="font-size:12px;margin-top:6px"></div>' +
      '<div class="mt" style="font-size:12px"><a href="landing.html" style="color:var(--blue)">الأسعار والشروط وسياسة الاسترداد</a></div>' +
      '</div>';
  }
  function bindPaywall() {
    var pb = document.getElementById('payBtn');
    if (pb) pb.onclick = function () {
      if (PAY_LINK) { try { window.open(PAY_LINK, '_blank'); } catch (e) { location.href = PAY_LINK; } return; }
      var w = document.getElementById('waitRow');
      if (w) w.classList.remove('hidden');
    };
    var wb = document.getElementById('waitBtn');
    if (wb) wb.onclick = function () {
      var inp = document.getElementById('waitIn');
      var msg = document.getElementById('waitMsg');
      var v = (inp && inp.value || '').trim();
      if (v.replace(/[^0-9]/g, '').length < 8 && v.indexOf('@') < 0) {
        if (msg) msg.textContent = 'اكتب رقم موبايلك أو إيميلك.';
        return;
      }
      S.wait = S.wait || [];
      S.wait.unshift({ v: v, d: today() });
      S.wait = S.wait.slice(0, 50);
      save();
      if (inp) inp.value = '';
      if (msg) msg.textContent = 'اتسجل. هنكلمك أول ما الدفع يفتح.';
    };
    var cb = document.getElementById('codeBtn');
    if (cb) cb.onclick = function () {
      var inp = document.getElementById('codeIn');
      var msg = document.getElementById('codeMsg');
      var v = inp ? inp.value : '';
      if (msg) msg.textContent = 'بنراجع الكود...';
      codeValid(v).then(function (ok) {
        if (ok) {
          unlockWith(v);
          toast('الكود اتقبل. الدروس اتفتحت.');
          render();
        } else if (msg) {
          msg.textContent = 'الكود مش مظبوط. راجع الحروف والأرقام.';
        }
      });
    };
  }

  function zWordCard(step) {
    var it = zByKey(step.z);
    var pool = zItems().filter(function (x) { return x.type === 'word' && x.stage === it.stage && x.key !== it.key; });
    var near = shuffle(pool.slice()).slice(0, 2);
    var opts = shuffle([it].concat(near));
    return '<div class="card center">' +
      '<div class="muted mb">اسمع الكلمة واختارها</div>' +
      '<div style="font-size:46px;line-height:1">' + esc(it.emoji || '🔤') + '</div>' +
      '<div class="big" style="font-size:20px;margin-top:6px">' + esc(it.ar) + '</div>' +
      '<button class="btn primary" id="zPlay" style="width:auto;margin:12px auto 0;padding:16px 26px;font-size:18px">' + ICO.say + ' اسمع الكلمة</button>' +
      '<button class="btn small ghost mt" id="zSlow">0.6x أبطأ</button>' +
      '<div id="zWarn" class="hidden"></div>' +
      '</div>' +
      '<div id="zopts" class="row" style="gap:10px;justify-content:center;flex-wrap:wrap">' +
      opts.map(function (o) { return '<button class="opt zopt en" data-k="' + esc(o.key) + '" style="font-size:17px;min-width:96px;min-height:56px;direction:ltr">' + esc(o.en) + '</button>'; }).join('') +
      '</div><div id="fb"></div>';
  }
  function bindZWord(step) {
    var it = zByKey(step.z);
    var slowMode = false;
    var missed = false;
    var noEn = !pickVoiceFor('en');
    function showWarn() {
      var w = document.getElementById('zWarn');
      if (!w) return;
      w.className = 'pill gold mt audio-warn';
      w.style.fontSize = '12px';
      w.textContent = 'الصوت مش شغال على الجهاز ده، فالكلمة مكتوبة تحت. اقراها واختار اللي شبهها.';
    }
    function play() {
      var r = slowMode ? 0.6 : 0.9;
      var started = false;
      var t = setTimeout(function () { if (!started) showWarn(); }, 2800);
      speak(it.en, null, { rate: r, lang: 'en-US', onStart: function () { started = true; clearTimeout(t); }, onError: function () { started = true; clearTimeout(t); showWarn(); } });
    }
    var pb = document.getElementById('zPlay');
    if (pb) pb.onclick = play;
    var sl = document.getElementById('zSlow');
    if (sl) sl.onclick = function () {
      slowMode = !slowMode;
      sl.textContent = slowMode ? 'سرعة عادية' : '0.6x أبطأ';
      sl.className = 'btn small mt ' + (slowMode ? 'primary' : 'ghost');
      play();
    };
    if (!noEn) setTimeout(play, 350);
    Array.prototype.forEach.call(document.querySelectorAll('.zopt'), function (b) {
      b.onclick = function () {
        var k = b.getAttribute('data-k');
        if (k !== it.key) {
          b.classList.add('wrong');
          b.disabled = true;
          missed = true;
          var f0 = document.getElementById('fb');
          if (f0) f0.innerHTML = '<div class="card center"><div class="muted">مش دي. جرب تاني.</div></div>';
          return;
        }
        stopSpeak();
        Array.prototype.forEach.call(document.querySelectorAll('.zopt'), function (x) {
          x.disabled = true;
          if (x.getAttribute('data-k') === it.key) x.classList.add('correct');
        });
        gradeZero(it.key, !missed);
        var fb = document.getElementById('fb');
        fb.innerHTML = '<div class="card center">' +
          '<div style="font-size:40px">' + esc(it.emoji || '') + '</div>' +
          '<div class="en" style="font-size:22px;font-weight:700;direction:ltr">' + esc(it.en) + '</div>' +
          '<div class="muted">' + esc(it.ar) + '</div>' +
          '<div class="mt" style="font-weight:600;color:var(--green)">' + (missed ? 'صح. هتشوفها تاني بكرة عشان تثبّت.' : 'صح') + '</div>' +
          '<button class="btn primary mt" id="nextBtn">كمّل</button></div>';
        document.getElementById('nextBtn').onclick = next;
        try { fb.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
      };
    });
  }

  function zLetterCard(step) {
    var it = zByKey(step.z);
    var pool = zItems().filter(function (x) { return x.stage === it.stage && x.key !== it.key && x.sound !== it.sound; });
    var near = shuffle(pool.slice()).slice(0, 2);
    var opts = shuffle([it].concat(near));
    return '<div class="card center">' +
      '<div class="muted mb">' + (it.stage === 'letters' ? 'اسمع الصوت واختار الحرف' : 'اسمع الصوت واختار شكله') + '</div>' +
      '<button class="btn primary" id="zPlay" style="width:auto;margin:0 auto;padding:16px 26px;font-size:18px">' + ICO.say + ' اسمع الصوت</button>' +
      '<button class="btn small ghost mt" id="zSlow">0.6x أبطأ</button>' +
      '<div class="muted mt" style="font-size:12.5px">زي «' + esc(it.sound) + '» في ' + esc(it.exAr) + ' ' + esc(it.emoji) + '</div>' +
      '<div id="zWarn" class="hidden"></div>' +
      '</div>' +
      '<div id="zopts" class="row" style="gap:10px;justify-content:center;flex-wrap:wrap">' +
      opts.map(function (o) { return '<button class="opt zopt" data-k="' + esc(o.key) + '" style="font-size:26px;min-width:88px;min-height:64px;direction:ltr">' + esc(o.letter) + '</button>'; }).join('') +
      '</div><div id="fb"></div>';
  }
  function bindZLetter(step) {
    var it = zByKey(step.z);
    var slowMode = false;
    var noAr = !pickVoiceFor('ar');
    var missed = false;
    function showWarn(kind) {
      var w = document.getElementById('zWarn');
      if (!w) return;
      w.className = 'pill gold mt audio-warn';
      w.style.fontSize = '12px';
      w.textContent = kind === 'novoice'
        ? 'الجهاز ده مفيهوش صوت عربي، فالصوت مش هيطلع. الصوت مكتوب: «' + it.sound + '» — اقرأه بالمصري، واختار ' + (it.stage === 'letters' ? 'الحرف' : 'الشكل') + ' اللي بيطلع الصوت ده.'
        : 'الصوت مش شغال على الجهاز ده (خطأ في التشغيل). جرّب تسمع تاني، ولو مش اشتغل اقرا الصوت المكتوب: «' + it.sound + '».';
    }
    function play() {
      var r = slowMode ? 0.55 : 0.9;
      var started = false;
      var t = setTimeout(function () { if (!started) showWarn(noAr ? 'novoice' : 'error'); }, 2800);
      // الصوت بالمصري، وبعده الكلمة بالإنجليزي. اسم الحرف مكتوب مش منطوق
      speak(it.sound, function () { speak(it.ex, null, { rate: r, lang: 'en-US' }); }, {
        rate: r, lang: 'ar-EG',
        onStart: function () { started = true; clearTimeout(t); },
        onError: function () { started = true; clearTimeout(t); showWarn(noAr ? 'novoice' : 'error'); }
      });
    }
    var pb = document.getElementById('zPlay');
    if (pb) pb.onclick = function () { play(); };
    if (noAr) showWarn('novoice');
    var sl2 = document.getElementById('zSlow');
    if (sl2) sl2.onclick = function () {
      slowMode = !slowMode;
      sl2.textContent = slowMode ? 'سرعة عادية' : '0.6x أبطأ';
      sl2.className = 'btn small mt ' + (slowMode ? 'primary' : 'ghost');
      play();
    };
    if (!noAr) setTimeout(function () { play(); }, 350);
    Array.prototype.forEach.call(document.querySelectorAll('.zopt'), function (b) {
      b.onclick = function () {
        var k = b.getAttribute('data-k');
        if (k !== it.key) {
          b.classList.add('wrong');
          b.disabled = true;
          missed = true;
          var f0 = document.getElementById('fb');
          if (f0) f0.innerHTML = '<div class="card center"><div class="muted">مش ده. جرب تاني.</div></div>';
          return;
        }
        stopSpeak();
        Array.prototype.forEach.call(document.querySelectorAll('.zopt'), function (x) {
          x.disabled = true;
          if (x.getAttribute('data-k') === it.key) x.classList.add('correct');
        });
        // غلطة واحدة معناها إنه لسه مش عارفها: تتحسب محتاجة مراجعة بكرة
        gradeZero(it.key, !missed);
        var fb = document.getElementById('fb');
        fb.innerHTML = '<div class="card center">' +
          '<div style="font-size:44px">' + esc(it.emoji) + '</div>' +
          '<div class="en" style="font-size:22px;font-weight:700;direction:ltr">' + esc(it.letter) + ' · ' + esc(it.ex) + '</div>' +
          '<div class="muted">' + esc(it.exAr) + ' · صوته زي «' + esc(it.sound) + '»</div>' +
          '<div class="mt" style="font-weight:600;color:var(--green)">' + (missed ? 'صح، ده ' + esc(it.letter) + '. هتشوفه تاني بكرة عشان تثبّت.' : 'صح') + '</div>' +
          '<button class="btn primary mt" id="nextBtn">كمّل</button></div>';
        document.getElementById('nextBtn').onclick = next;
        try { fb.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
      };
    });
  }

  function listenCard(step) {
    var it = BYKEY[step.item];
    var near = (it.near && it.near.length === 2) ? it.near
      : (it.near && it.near.length === 1 ? it.near.concat(otherText(it, 'en', 1)) : otherText(it, 'en', 2));
    var opts = shuffle([{ t: it.en, ok: 1 }].concat(near.map(function (n) { return { t: n, ok: 0 }; })));
    var authored = !!(it.near && it.near.length === 2);
    return '<div class="card center">' +
      '<div class="muted mb">اسمع الجملة واختار اللي سمعته بالظبط</div>' +
      '<button class="btn primary" id="playBtn" style="width:auto;margin:0 auto 6px;padding:14px 22px">' + ICO.say + ' اسمع</button>' +
      '<div class="row" style="justify-content:center;gap:8px"><button class="btn small ghost" id="slowBtn">0.6x أبطأ</button></div>' +
      (authored ? '<div class="muted" style="font-size:12px">الاختيارات قريبة من بعضها، ركّز على الكلمة اللي بتفرق</div>' : '') + '</div>' +
      '<div id="opts">' + opts.map(function (o) {
        return '<button class="opt en" data-ok="' + o.ok + '">' + esc(o.t) + '</button>';
      }).join('') + '</div>' +
      '<div id="fb"></div>';
  }

  function bindListen(step) {
    var it = BYKEY[step.item];
    var playBtn = document.getElementById('playBtn');
    var noVoices = !voices.length;
    var readingMode = noVoices;
    function toReading(reason) {
      readingMode = true;
      playBtn.style.display = 'none';
      var sb0 = document.getElementById('slowBtn'); if (sb0) sb0.style.display = 'none';
      var card0 = document.querySelector('#view .card');
      if (card0) {
        card0.innerHTML = '<div class="muted mb">اقرا الجملة واختار معناها</div>' +
          '<div class="en" style="font-size:19px;font-weight:700;direction:ltr;line-height:1.5">' + esc(it.en) + '</div>' +
          '<div class="pill gold mt" style="font-size:12px">' + esc(reason) + '</div>';
      }
      var nearA = (it.nearAr && it.nearAr.length === 2) ? it.nearAr
        : (it.nearAr && it.nearAr.length === 1 ? it.nearAr.concat(otherText(it, 'ar', 1)) : otherText(it, 'ar', 2));
      var mopts = shuffle([{ t: it.ar, ok: 1 }].concat(nearA.map(function (n) { return { t: n, ok: 0 }; })));
      var btns = document.querySelectorAll('#opts .opt');
      mopts.forEach(function (o, i) {
        var b = btns[i];
        if (!b) return;
        b.textContent = o.t;
        b.setAttribute('data-ok', o.ok);
        b.className = 'opt';
        b.disabled = false;
      });
    }
    if (noVoices) toReading('الصوت مش شغال على الجهاز ده، فالسؤال بقى معنى.');
    var started = false, played = false;
    var myCard = document.querySelector('#view .card');
    function warn(msg) {
      var card = myCard;
      if (!card || !card.isConnected) return;
      var d = card.querySelector('.audio-warn');
      if (!d) { d = document.createElement('div'); d.className = 'pill gold mt audio-warn'; d.style.fontSize = '12px'; card.appendChild(d); }
      d.textContent = msg;
    }
    function clearWarn() {
      var d = myCard && myCard.querySelector ? myCard.querySelector('.audio-warn') : null;
      if (d && d.parentNode) d.parentNode.removeChild(d);
    }
    function play(rate) {
      if (noVoices) return;
      started = false;
      clearWarn();
      var t = setTimeout(function () { if (!started) { toReading('الصوت مش شغال على الجهاز ده (سايلنت أو مفيش صوت). الجملة مكتوبة تحت.'); } }, 2600);
      speak(it.en, function () { played = true; if (playBtn) playBtn.innerHTML = ICO.say + ' اسمع تاني'; }, {
        rate: rate,
        onStart: function () { started = true; clearTimeout(t); clearWarn(); if (playBtn) playBtn.innerHTML = ICO.say + ' اسمع تاني'; },
        onError: function (err) {
          clearTimeout(t);
          toReading('الصوت مش شغال على الجهاز ده (' + (err === 'not-allowed' ? 'المتصفح مانع الصوت' : err === 'no-tts' ? 'مفيش أصوات' : 'خطأ في التشغيل') + '). الجملة مكتوبة تحت، اختار معناها.');
        }
      });
    }
    playBtn.onclick = function () { play(); };
    var slow = document.getElementById('slowBtn');
    if (slow) slow.onclick = function () { play(0.6); };
    if (S.settings.autoPlay && !noVoices) setTimeout(function () { play(); }, 320);
    Array.prototype.forEach.call(document.querySelectorAll('#opts .opt'), function (b) {
      b.onclick = function () {
        var ok = b.getAttribute('data-ok') === '1';
        var picked = b.innerText.trim();
        stopSpeak();
        Array.prototype.forEach.call(document.querySelectorAll('#opts .opt'), function (x) {
          x.disabled = true;
          if (x.getAttribute('data-ok') === '1') x.classList.add('correct');
          else if (x === b) x.classList.add('wrong');
        });
        grade(it.key, ok, readingMode ? 'reading' : 'listen');
        var fb = document.getElementById('fb');
        var t = words(it.en);
        var chips = t.map(function (w, i) {
          var inPick = picked.toLowerCase().indexOf(w.toLowerCase()) >= 0;
          var same = inPick;
          return '<span style="display:inline-block;margin:3px;padding:3px 8px;border-radius:8px;font-size:13px;direction:ltr;' +
            (same ? 'background:rgba(52,211,153,.18);color:#a7f3d0' : 'background:rgba(248,113,113,.16);color:#fecaca') + '">' + esc(w) + '</span> ';
        }).join('');
        fb.innerHTML = '<div class="card"><div class="row" style="gap:8px"><div style="font-size:20px">' + (ok ? ICO.check : ICO.cross) + '</div>' +
          '<div style="font-weight:600">' + (ok ? 'صح' : 'لأ، مش كده') + '</div></div>' +
          (ok ? '' : '<div class="muted mt" style="font-size:12.5px">اللي انت اخترته:</div>' +
            '<div class="en" style="font-size:15px">' + esc(picked) + '</div>' +
            '<div class="muted mt" style="font-size:12.5px">والجملة الصح:</div>') +
          '<div class="en" style="font-size:16px;margin-top:' + (ok ? '6px' : '2px') + '">' + tappable(it.en) + '</div>' +
          '<div class="mt" dir="ltr">' + chips + '</div>' +
          (it.tip ? '<div class="pill green mt" style="font-size:12px">' + esc(it.tip) + '</div>' : '') +
          (ok ? '' : '<div class="row mt"><button class="btn small ghost" id="replayPick">اسمع اختيارك</button>' +
            '<button class="btn small ghost" id="replayRight">اسمع الصح</button></div>') +
          '<button class="btn primary mt" id="nextBtn">كمّل</button></div>';
        document.getElementById('nextBtn').onclick = next;
        try { fb.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
        var rp = document.getElementById('replayPick');
        if (rp) rp.onclick = function () { speak(picked, function () { speak(it.en); }); };
        var rr = document.getElementById('replayRight');
        if (rr) rr.onclick = function () { speak(it.en); };
      };
    });
  }

  function meaningCard(step) {
    var it = BYKEY[step.item];
    var nearA = (it.nearAr && it.nearAr.length === 2) ? it.nearAr : otherText(it, 'ar', 2);
    var opts = shuffle([{ t: it.ar, ok: 1 }].concat(nearA.map(function (n) { return { t: n, ok: 0 }; })));
    return '<div class="card">' +
      '<div class="muted mb">يعني إيه بالظبط؟</div>' +
      '<div class="en big">' + esc(it.en) + '</div>' +
      '<button class="btn small ghost mt" id="playBtn" style="margin-right:0">' + ICO.say + ' اسمع</button></div>' +
      '<div id="opts">' + opts.map(function (o) {
        return '<button class="opt" data-ok="' + o.ok + '">' + esc(o.t) + '</button>';
      }).join('') + '</div><div id="fb"></div>';
  }

  function bindMeaning(step) {
    var it = BYKEY[step.item];
    document.getElementById('playBtn').onclick = function () { speak(it.en); };
    Array.prototype.forEach.call(document.querySelectorAll('#opts .opt'), function (b) {
      b.onclick = function () {
        var ok = b.getAttribute('data-ok') === '1';
        Array.prototype.forEach.call(document.querySelectorAll('#opts .opt'), function (x) {
          x.disabled = true;
          if (x.getAttribute('data-ok') === '1') x.classList.add('correct');
          else if (x === b) x.classList.add('wrong');
        });
        grade(it.key, ok, 'meaning');
        feedback(ok, it, '');
        if (!ok) {
          var other = itemByAr(b.innerText.trim());
          var fbx = document.getElementById('fb');
          if (fbx && other) {
            fbx.innerHTML += '<div class="card" style="border-color:rgba(148,163,184,.35)"><div class="muted" style="font-size:12.5px">اللي انت اخترته معناه:</div>' +
              '<div class="en" style="font-size:15px;margin-top:4px">' + esc(other.en) + '</div>' +
              '<div class="muted" style="font-size:12px;margin-top:4px">وجملة السؤال معناها: ' + esc(it.ar) + '</div></div>';
          }
        }
      };
    });
  }

  function tokens(str) {
    return str.trim().split(/\s+/).map(function (x) {
      return x.replace(/^[\u201c\u201d"'(\[]+/, '').replace(/[.,!?;:)\]]+$/, '');
    }).filter(Boolean);
  }

  function buildCard(step) {
    var it = BYKEY[step.item];
    var w = tokens(it.en);
    var idx = w.map(function (x, i) { return i; });
    shuffle(idx);
    return '<div class="card">' +
      '<div class="muted mb">رتّب الكلمات</div>' +
      '<div class="big" style="font-size:18px">' + esc(it.ar) + '</div></div>' +
      '<div class="slot" id="slot"></div>' +
      '<div class="mt" id="pool" dir="ltr">' + idx.map(function (i) {
        return '<button class="word en" data-i="' + i + '">' + esc(w[i]) + '</button>';
      }).join('') + '</div>' +
      '<div id="fb"></div>' +
      '<button class="btn primary mt" id="checkBuild" style="width:100%">تحقق</button>';
  }
  function bindBuild(step) {
    var it = BYKEY[step.item];
    var w = tokens(it.en);
    var chosen = [];
    var slot = document.getElementById('slot'), pool = document.getElementById('pool');
    function redraw() {
      slot.innerHTML = chosen.map(function (i) {
        return '<button class="word en" data-r="' + i + '">' + esc(w[i]) + '</button>';
      }).join('');
      Array.prototype.forEach.call(slot.querySelectorAll('.word'), function (b) {
        b.onclick = function () {
          var i = +b.getAttribute('data-r');
          var p = chosen.indexOf(i); if (p >= 0) chosen.splice(p, 1);
          redraw();
        };
      });
      Array.prototype.forEach.call(pool.querySelectorAll('.word'), function (b) {
        b.classList.toggle('used', chosen.indexOf(+b.getAttribute('data-i')) >= 0);
      });
      if (chosen.length === w.length) check(true);
    }
    var done = false, presses = 0;
    function check(auto) {
      if (done) return;
      if (!auto && chosen.length < w.length) {
        presses++;
        if (presses < 2) { toast('لسه فيه كلمات مش متحطّة. دوس تحقق تاني وهنوريك الترتيب الصح.'); return; }
      }
      done = true;
      var said = chosen.map(function (i) { return w[i]; }).join(' ');
      var ok = chosen.length === w.length && said.toLowerCase() === w.join(' ').toLowerCase();
      Array.prototype.forEach.call(pool.querySelectorAll('.word'), function (b) { b.disabled = true; });
      Array.prototype.forEach.call(slot.querySelectorAll('.word'), function (b) { b.disabled = true; });
      grade(it.key, ok, 'build');
      feedback(ok, it, ok ? '' : 'الترتيب الصح:');
      if (!ok) {
        chosen = w.map(function (x, i) { return i; });
        slot.innerHTML = chosen.map(function (i) { return '<span class="word en" style="opacity:.9">' + esc(w[i]) + '</span>'; }).join('');
      }
    }
    Array.prototype.forEach.call(pool.querySelectorAll('.word'), function (b) {
      b.onclick = function () {
        if (b.classList.contains('used') || done) return;
        chosen.push(+b.getAttribute('data-i'));
        redraw();
      };
    });
    var cb = document.getElementById('checkBuild');
    if (cb) cb.onclick = function () { check(false); };
    redraw();
  }

  function produceCard(step) {
    var it = BYKEY[step.item];
    return '<div class="card">' +
      '<div class="muted mb">اكتبها بالإنجليزي من غير ما تشوفها</div>' +
      '<div class="big" style="font-size:19px">' + esc(it.ar) + '</div>' +
      '<div class="hidden" id="reveal"><div class="en big mt">' + tappable(it.en) + '</div>' +
      (it.tip ? '<div class="pill green mt">' + esc(it.tip) + '</div>' : '') + '</div></div>' +
      '<div class="sticky-actions">' +
      '<input id="prodInput" dir="ltr" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="Type it in English" ' +
      'style="width:100%;padding:14px;border-radius:14px;background:var(--card2);border:1px solid var(--line);color:var(--text);font-size:16px;font-family:inherit">' +
      '<div class="row mt"><button class="btn primary" id="checkProd" style="flex:1">تحقق</button>' +
      '<button class="btn small ghost" id="revealProd">أظهر</button>' +
      (voices.length ? '<button class="btn small ghost" id="hearProd" aria-label="اسمع الجملة">' + ICO.say + '</button>' : '') + '</div>' +
      '<div class="muted" id="heardNote" style="font-size:12px;margin-top:6px"></div>' +
      (SR && !(sess && sess.quiet) ? '<div class="center mt" style="margin-bottom:6px"><button class="btn small ghost" id="micProd" aria-label="قولها بالمايك">' + micSvg() + ' قولها بالمايك</button></div>' : '') +
      '</div>' +
      '<div id="fb"></div>';
  }

  function bindProduce(step) {
    var it = BYKEY[step.item];
    var graded = false;
    function gradeOnce(ok) { if (graded) return; graded = true; grade(it.key, ok, 'produce'); }
    produceRetry = function () {
      graded = false;
      var fb = document.getElementById('fb'); if (fb) fb.innerHTML = '';
      var inp = document.getElementById('prodInput'); if (inp) { inp.disabled = false; inp.value = ''; inp.focus(); }
      var cb = document.getElementById('checkProd'); if (cb) cb.disabled = false;
    };
    var input = document.getElementById('prodInput');
    function reveal() {
      var r = document.getElementById('reveal'); if (r) r.classList.remove('hidden');
    }
    function evaluate(text) {
      var r = compare(it.en, text);
      reveal();
      gradeOnce(!!r.pass && !heard);
      if (heard && r.pass) {
        var stp2 = st(it.key);
        stp2.ivl = 1; stp2.due = addDays(today(), 1); save();
      }
      showScore(r, text, it, 'typed');
    }
    var heard = false;
    var hb = document.getElementById('hearProd');
    if (hb) hb.onclick = function () {
      heard = true;
      speak(it.en, null, { rate: 0.8 });
      var n = document.getElementById('heardNote');
      if (n) n.textContent = 'سمعت الجملة. لو كتبتها بعد ما سمعتها، هتتحسب مراجعة مش صح جديد.';
    };
    function submit() {
      var v = (input.value || '').trim();
      if (!v) { toast('اكتب الجملة الأول، وبعدين دوس تحقق'); return; }
      if (/[\u0600-\u06FF]/.test(v)) { toast('الكيبورد بيحول عربي. حوّله إنجليزي واكتب تاني'); return; }
      evaluate(v);
    }
    document.getElementById('checkProd').onclick = submit;
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
    function revealWithNext() {
      reveal();
      var fb = document.getElementById('fb');
      if (!fb.innerHTML) {
        fb.innerHTML = '<div class="card">' +
          '<div class="muted" style="font-size:12.5px">هترجعلك تاني في آخر الجلسة.</div>' +
          '<button class="btn primary mt" id="nextBtn">كمّل</button></div>';
        var n = document.getElementById('nextBtn');
        n.onclick = function () { n.disabled = true; next(); };
      }
    }
    document.getElementById('revealProd').onclick = function () {
      // help, not an answer: the sentence comes back in review, but nothing is marked wrong
      var stp = st(it.key);
      stp.seen = Math.max(1, stp.seen || 1);
      stp.ivl = 1;
      stp.due = addDays(today(), 1);
      save();
      revealWithNext();
      input.disabled = true;
      var cb = document.getElementById('checkProd'); if (cb) cb.disabled = true;
    };
    var mic = document.getElementById('micProd');
    if (mic) mic.onclick = function () {
      if (recBusy) return;
      var micHTML = mic.innerHTML;
      mic.innerHTML = 'بتسمعك...';
      startRec.target = it.en;
      startRec(function (text) {
        mic.innerHTML = micHTML;
        if (!text) { toast('مسمعتش حاجة، جرب تاني'); return; }
        var rr = compare(it.en, text);
        reveal();
        gradeOnce(!!rr.pass);
        showScore(rr, text, it, 'spoken');
      },
        function (err) {
          mic.innerHTML = micHTML;
          var msg = (err === 'not-allowed' || err === 'service-not-allowed')
            ? 'المايك مقفول. من إعدادات المتصفح: الموقع ده ← المايك ← السماح، وبعدين جرب تاني.'
            : err === 'no-speech' ? 'مسمعتش حاجة. جرب تاني وقولها أوضح.'
            : err === 'timeout' ? 'مسمعتش حاجة، جرب تاني.' : 'حصلت مشكلة في المايك.';
          var fb = document.getElementById('fb');
          if (fb && !fb.innerHTML) {
            fb.innerHTML = '<div class="card"><div class="muted" style="font-size:13px">' + msg + '</div>' +
              '<div class="muted mt" style="font-size:12.5px">الخطوة دي مش هتتحسب غلط. اكتبها، أو قولها بصوت عالي واحسبها لنفسك.</div>' +
              '<div class="row mt"><button class="btn small ghost" id="retryMic2">جرب المايك تاني</button>' +
              '<button class="btn small primary" id="saidLoud2">قلتها بصوت عالي</button></div></div>';
            var rm = document.getElementById('retryMic2');
            if (rm) rm.onclick = function () { fb.innerHTML = ''; mic.click(); };
            var sl = document.getElementById('saidLoud2');
            if (sl) sl.onclick = function () { fb.innerHTML = ''; reveal(); next(); };
          }
        });
    };
  }

  function speakCard(step) {
    var it = BYKEY[step.item];
    return '<div class="card">' +
      '<div class="muted mb">قول الجملة دي بالإنجليزي</div>' +
      '<div class="big" style="font-size:19px">' + esc(it.ar) + '</div>' +
      '<div class="hidden" id="reveal"><div class="en big mt">' + tappable(it.en) + '</div>' +
      (it.tip ? '<div class="pill green mt">' + esc(it.tip) + '</div>' : '') + '</div>' +
      '</div>' +
      '<div class="center">' +
      (SR ? '<button class="mic" id="micBtn" aria-label="سجّل صوتك">' + micSvg() + '</button>' +
        '<div class="muted mt" id="micState">دوس واتكلم</div>' :
        '<div class="muted">المتصفح ده مش بيدعم المايك. قولها بصوت عالي الأول، وبعدين شوف الجملة.</div>') +
      '<div class="row mt" style="justify-content:center">' +
      '<button class="btn small ghost" id="revealBtn">أظهر الجملة</button>' +
      '</div>' +
      '<div class="row mt hidden" id="afterRow" style="justify-content:center">' +
      '<button class="btn small ghost" id="sayBtn">' + ICO.say + ' اسمع</button>' +
      (SR ? '' : '<button class="btn small primary" id="saidBtn">قلتها بصوت عالي</button>') +
      '<button class="btn small primary" id="nextBtn2">كمّل</button>' +
      '</div></div>' +
      '<div id="fb"></div>';
  }
  function micSvg() {
    return '<svg viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v4"/><path d="M8 22h8"/></svg>';
  }
  function bindSpeak(step) {
    var it = BYKEY[step.item];
    var graded = false;
    function gradeOnce(ok) { if (graded) return; graded = true; grade(it.key, ok, 'speak'); }
    function reveal() {
      var r = document.getElementById('reveal');
      if (r) r.classList.remove('hidden');
      var row = document.getElementById('afterRow');
      if (row) row.classList.remove('hidden');
      var rb = document.getElementById('revealBtn');
      if (rb) rb.classList.add('hidden');
    }
    document.getElementById('revealBtn').onclick = function () {
      reveal();
    };
    var say = document.getElementById('sayBtn');
    if (say) say.onclick = function () { speak(it.en); };
    var nx = document.getElementById('nextBtn2');
    if (nx) nx.onclick = next;
    var said = document.getElementById('saidBtn');
    if (said) said.onclick = function () { reveal(); gradeOnce(true); next(); };
    var mic = document.getElementById('micBtn');
    if (!mic) return;
    var state = document.getElementById('micState');
    mic.onclick = function () {
      if (recBusy) return;
      state.textContent = 'بتسمعك... اتكلم';
      mic.classList.add('rec');
      startRec.target = it.en;
      startRec(function (text) {
        mic.classList.remove('rec');
        state.textContent = 'دوس واتكلم';
        var r = compare(it.en, text);
        var s = S.items[it.key] || st(it.key);
        if (!s.speakCounted) { s.speakCounted = 1; S.totals.speakN++; S.totals.speakSum += r.score; }
        else if (r.score > (s.best || 0)) { S.totals.speakSum += (r.score - (s.best || 0)); }
        if (r.score > (s.best || 0)) s.best = r.score;
        save();
        gradeOnce(!!r.pass);
        reveal();
        showScore(r, text, it);
      }, function (err) {
        mic.classList.remove('rec');
        var ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
        if (err === 'not-allowed' || err === 'service-not-allowed') {
          state.textContent = ios ? 'المايك مقفول. من إعدادات الآيفون: الإعدادات ← سفاري ← المايكروفون ← اسمح، وبعدين جرب تاني.'
            : 'المايك مقفول. من إعدادات المتصفح: الموقع ده ← المايك ← السماح، وبعدين جرب تاني.';
        } else if (err === 'no-speech') {
          state.textContent = 'مسمعتش حاجة. جرب تاني وقولها أوضح.';
        } else if (err === 'audio-capture') {
          state.textContent = 'مفيش مايك متاح على الجهاز ده.';
        } else if (err === 'network') {
          state.textContent = 'التعرف على الكلام محتاج نت، والنت وقع.';
        } else if (err === 'unsupported') {
          state.textContent = 'المتصفح ده مش بيدعم التعرف على الكلام.';
        } else {
          state.textContent = err === 'timeout' ? 'مسمعتش حاجة في الوقت، جرب تاني.' : 'حصلت مشكلة في المايك.';
        }
        var fb = document.getElementById('fb');
        if (fb && !fb.innerHTML) {
          fb.innerHTML = '<div class="card"><div class="muted" style="font-size:13px">الخطوة دي مش هتتحسب غلط. تقدر تجرب المايك تاني، أو تقولها بصوت عالي وتحسبها لنفسك.</div>' +
            '<div class="row mt"><button class="btn small ghost" id="retryMic">جرب المايك تاني</button>' +
            '<button class="btn small primary" id="saidLoud">قلتها بصوت عالي</button></div></div>';
          var rm = document.getElementById('retryMic');
          if (rm) rm.onclick = function () { fb.innerHTML = ''; mic.click(); };
          var sl = document.getElementById('saidLoud');
          if (sl) sl.onclick = function () { fb.innerHTML = ''; reveal(); next(); };
        }
      });
    };
  }

  var produceRetry = null;
  function showScore(r, said, it, mode) {
    var typed = mode === 'typed';
    var cls = r.pass ? 'good' : r.score >= 55 ? 'mid' : 'bad';
    var t = words(it.en);
    var chips = t.map(function (w, i) {
      return '<span style="display:inline-block;margin:3px;padding:3px 8px;border-radius:8px;font-size:13px;direction:ltr;' +
        (r.hits[i] ? 'background:rgba(52,211,153,.18);color:#a7f3d0' : 'background:rgba(248,113,113,.16);color:#fecaca') + '">' + esc(w) + '</span> ';
    }).join('');
    var fb = document.getElementById('fb');
    fb.innerHTML = '<div class="card center">' +
      ((r.pass && r.typos && r.typos.length)
        ? '<div class="score ' + cls + '" style="font-size:22px">صح</div>'
        : '<div class="score ' + cls + '">' + r.score + '<span style="font-size:16px;color:var(--muted)">٪</span></div>') +
      '<div class="muted" style="font-size:12.5px">' + (r.pass
        ? (typed ? ((r.typos && r.typos.length) ? 'صح مع غلطة حرف' : 'كتبتها صح، تمام') : 'نطق واضح، تمام')
        : r.negFlip ? 'المعنى اتقلب: فيه نفي زيادة أو ناقص'
        : r.score >= 55 ? (typed ? 'قريبة، بس فيه كلمات ناقصة أو في ترتيب غلط' : 'قريب، بس فيه كلمات ضاعت')
        : 'لسه محتاج تمرين على الجملة دي') + '</div>' +
      (r.missing.length ? '<div class="pill gold mt" style="font-size:12px">ضاعت منك: <span class="en" dir="ltr" style="display:inline">' + esc(r.missing.join(', ')) + '</span></div>' : '') +
      ((r.typos && r.typos.length) ? '<div class="pill gold mt" style="font-size:12px">غلطة حرف: <span class="en" dir="ltr" style="display:inline">' + r.typos.map(function (t2) { return esc(t2.said) + ' ← ' + esc(t2.right); }).join(' · ') + '</span></div>' : '') +
      (r.negFlip ? '<div class="pill gold mt" style="font-size:12px">الجملة اتقلبت معناها: انت كتبت نفي أو شلت نفي.</div>' : '') +
      (said ? '<div class="muted mt" style="font-size:12px" dir="ltr">' + (typed ? 'You wrote: ' : 'You said: ') + '<span class="en">' + esc(said) + '</span></div>' : '') +
      '<div class="mt" dir="ltr">' + chips + '</div>' +
      '<div class="row mt" style="justify-content:center"><button class="btn small ghost" id="againBtn">جرّب تاني</button>' +
      '<button class="btn small primary" id="nextBtn">كمّل</button></div></div>';
    fb.scrollIntoView({ behavior: 'smooth', block: 'center' });
    document.getElementById('nextBtn').onclick = next;
    document.getElementById('againBtn').onclick = function () {
      fb.innerHTML = '';
      var m = document.getElementById('micBtn');
      if (m) { produceRetry = null; m.click(); return; }
      if (produceRetry) { var fn = produceRetry; produceRetry = null; fn(); }
    };
  }

  function feedback(ok, it, prefix) {
    var fb = document.getElementById('fb');
    fb.innerHTML = '<div class="card ' + (ok ? '' : '') + '" style="border-color:' + (ok ? 'rgba(52,211,153,.5)' : 'rgba(248,113,113,.45)') + '">' +
      '<div class="row" style="gap:8px"><div style="font-size:20px">' + (ok ? ICO.check : ICO.cross) + '</div>' +
      '<div style="font-weight:600">' + (ok ? 'صح' : 'لأ، مش كده') + '</div></div>' +
      (ok ? '' : '<div class="muted mt" style="font-size:12.5px">' + esc(prefix) + '</div><div class="en" style="font-size:16px;margin-top:4px">' + esc(it.en) + '</div><div class="muted">' + esc(it.ar) + '</div>') +
      '<div class="row mt"><button class="btn small ghost" id="sayBtn2">' + ICO.say + ' اسمع</button>' +
      '<button class="btn primary" id="nextBtn" style="flex:1">كمّل</button></div></div>';
    document.getElementById('sayBtn2').onclick = function () { speak(it.en); };
    var nb = document.getElementById('nextBtn');
    nb.onclick = function () { nb.disabled = true; next(); };
    nb.focus();
  }

  function briefCard(step) {
    var br = (window.BRIEFS || [])[step.brief];
    if (!step.border) step.border = br.qs.map(function (q) { return shuffle(q.opts.map(function (_, i) { return i; })); });
    var html = '<div class="card"><div class="muted mb">بريف من عميل: اقراه وحدد المطلوب</div>' +
      '<div class="en" style="font-size:15px;line-height:1.7">' + tappable(br.text) + '</div></div>';
    br.qs.forEach(function (q, qi) {
      html += '<div class="card tight" data-q="' + qi + '"><div style="font-weight:600;margin-bottom:8px">' + esc(q.q) + '</div>';
      (step.border[qi] || q.opts.map(function (_, i) { return i; })).forEach(function (oi) {
        var o = q.opts[oi];
        html += '<button class="opt" data-q="' + qi + '" data-i="' + oi + '" style="font-size:14px">' + esc(o) + '</button>';
      });
      html += '<div class="row mt"><button class="btn small ghost" data-check="' + qi + '">تحقق</button>' +
        '<div class="muted" id="qnote' + qi + '" style="font-size:12.5px;align-self:center"></div></div>' +
        '<div class="muted" id="qwhy' + qi + '" style="font-size:12px;margin-top:6px"></div></div>';
    });
    html += '<div id="fb"></div>';
    return html;
  }

  function bindBrief(step) {
    var br = (window.BRIEFS || [])[step.brief];
    if (!step.bstate) step.bstate = { picks: {}, tries: {}, locked: {}, right: 0, wrongPick: {} };
    var stt = step.bstate;
    var picks = stt.picks, tries = stt.tries, locked = stt.locked, right = stt.right || 0;
    var wrongPick = stt.wrongPick || (stt.wrongPick = {});
    function persist() { if (typeof saveInflight === 'function') saveInflight(); }
    function tally(ok, qi) {
      if (sess) {
        if (!sess.tally) sess.tally = { answers: 0, ok: 0, first: { answers: 0, ok: 0 }, by: {} };
        if (!sess.tally.first) sess.tally.first = { answers: 0, ok: 0 };
        if (!sess.tally.by) sess.tally.by = {};
        sess.tally.answers++; if (ok) sess.tally.ok++;
        var bt = sess.tally.by.brief || (sess.tally.by.brief = { answers: 0, ok: 0 });
        bt.answers++; if (ok) bt.ok++;
        tries[qi] = tries[qi] || 0;
        if (tries[qi] === 0) { sess.tally.first.answers++; if (ok) sess.tally.first.ok++; }
        tries[qi] = tries[qi] + 1;
        if (ok) sess.right++; else sess.wrong++;
      }
    }
    function allDone() { return br.qs.every(function (q, i) { return !!locked[i]; }); }
    function finish() {
      var fb = document.getElementById('fb');
      fb.innerHTML = '<div class="card"><div class="row"><div style="font-size:20px">' + (right === br.qs.length ? ICO.check : ICO.bulb) + '</div>' +
        '<div style="font-weight:600">' + right + ' من ' + br.qs.length + ' صح</div></div>' +
        '<div class="muted mt" style="font-size:12.5px">اللي بيقرا البريف صح بيسأل عن الحاجة الغايبة قبل ما يبدأ، مش بعد ما يخلص.</div>' +
        '<button class="btn primary mt" id="nextBtn">كمّل</button></div>';
      var n = document.getElementById('nextBtn');
      n.onclick = function () { n.disabled = true; next(); };
    }
    Array.prototype.forEach.call(document.querySelectorAll('#view .opt[data-q]'), function (b) {
      b.onclick = function () {
        var qi = +b.getAttribute('data-q');
        if (locked[qi]) return;
        picks[qi] = +b.getAttribute('data-i');
        Array.prototype.forEach.call(document.querySelectorAll('#view .opt[data-q="' + qi + '"]'), function (x) {
          x.style.borderColor = (x === b) ? 'rgba(96,165,250,.7)' : '';
        });
        persist();
      };
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-check]'), function (cb) {
      cb.onclick = function () {
        var qi = +cb.getAttribute('data-check');
        if (locked[qi]) return;
        if (picks[qi] === undefined) { toast('اختار إجابة الأول'); return; }
        var ok = picks[qi] === br.qs[qi].a;
        var note = document.getElementById('qnote' + qi);
        tally(ok, qi);
        if (!ok) wrongPick[qi] = picks[qi];
        persist();
        if (ok) {
          right++; locked[qi] = true;
          Array.prototype.forEach.call(document.querySelectorAll('#view .opt[data-q="' + qi + '"]'), function (x) {
            x.disabled = true;
            if (+x.getAttribute('data-i') === br.qs[qi].a) x.classList.add('correct');
          });
          cb.disabled = true; if (note) note.textContent = 'صح';
          var why1 = document.getElementById('qwhy' + qi);
          if (why1 && br.qs[qi].why) why1.textContent = br.qs[qi].why;
          stt.right = right; persist();
          if (allDone()) setTimeout(finish, 250);
        } else if (!locked[qi] && (tries[qi] || 0) < 2) {
          Array.prototype.forEach.call(document.querySelectorAll('#view .opt[data-q="' + qi + '"]'), function (x) {
            if (+x.getAttribute('data-i') === picks[qi]) x.classList.add('wrong');
            x.style.borderColor = '';
          });
          picks[qi] = undefined;
          if (note) note.textContent = 'غلط، جرّب تاني مرة واحدة';
          persist();
        } else {
          locked[qi] = true;
          Array.prototype.forEach.call(document.querySelectorAll('#view .opt[data-q="' + qi + '"]'), function (x) {
            x.disabled = true;
            if (+x.getAttribute('data-i') === br.qs[qi].a) x.classList.add('correct');
            if (+x.getAttribute('data-i') === picks[qi]) x.classList.add('wrong');
          });
          cb.disabled = true;
          if (note) note.textContent = 'الإجابة الصح متعلمة بالأخضر';
          var why2 = document.getElementById('qwhy' + qi);
          if (why2 && br.qs[qi].why) why2.textContent = br.qs[qi].why;
          persist();
          if (allDone()) setTimeout(finish, 250);
        }
      };
    });
    // restore whatever he already answered before leaving the session
    br.qs.forEach(function (q, qi) {
      if (!locked[qi]) return;
      var note = document.getElementById('qnote' + qi);
      var cb = document.querySelector('[data-check="' + qi + '"]');
      if (cb) cb.disabled = true;
      Array.prototype.forEach.call(document.querySelectorAll('#view .opt[data-q="' + qi + '"]'), function (x) {
        x.disabled = true;
        if (+x.getAttribute('data-i') === q.a) x.classList.add('correct');
        else if (+x.getAttribute('data-i') === wrongPick[qi]) x.classList.add('wrong');
      });
      if (note) note.textContent = (wrongPick[qi] !== undefined && wrongPick[qi] !== q.a) ? 'الإجابة الصح متعلمة بالأخضر' : 'صح';
      var why3 = document.getElementById('qwhy' + qi);
      if (why3 && q.why) why3.textContent = q.why;
    });
    if (allDone()) setTimeout(finish, 200);
  }

  /* ================= فحص رد العميل ================= */
  var SPELL = {
    teh: 'the', hte: 'the', thsi: 'this', tihs: 'this', thier: 'their',
    recieve: 'receive', recieved: 'received', recieving: 'receiving',
    beleive: 'believe', belive: 'believe', beleived: 'believed', acheive: 'achieve',
    adress: 'address', alot: 'a lot',
    becuase: 'because', becasue: 'because', becouse: 'because', beacuse: 'because', becoz: 'because',
    wich: 'which', wierd: 'weird', definately: 'definitely', defintely: 'definitely',
    seperate: 'separate', seperated: 'separated', untill: 'until',
    wendsday: 'Wednesday', wednsday: 'Wednesday',
    yesteday: 'yesterday', yestarday: 'yesterday',
    tomorow: 'tomorrow', tommorow: 'tomorrow', tommorrow: 'tomorrow',
    begining: 'beginning', buisness: 'business',
    succesful: 'successful', sucessful: 'successful', succesfully: 'successfully',
    occured: 'occurred', ocurred: 'occurred',
    freind: 'friend', freinds: 'friends', freindly: 'friendly',
    writting: 'writing', writen: 'written', editng: 'editing',
    vidio: 'video', vidoe: 'video', vedio: 'video',
    proffesional: 'professional', proffessional: 'professional',
    experiance: 'experience', excercise: 'exercise', excersize: 'exercise',
    enviroment: 'environment', goverment: 'government', grammer: 'grammar', gramar: 'grammar',
    imediately: 'immediately', immediatly: 'immediately',
    neccessary: 'necessary', necesary: 'necessary',
    occassion: 'occasion', ocasion: 'occasion',
    oppurtunity: 'opportunity', oppurtunities: 'opportunities',
    prefered: 'preferred', refered: 'referred', refering: 'referring',
    remeber: 'remember', resturant: 'restaurant', restaraunt: 'restaurant',
    rythm: 'rhythm', similiar: 'similar', sincerly: 'sincerely', speach: 'speech',
    strenght: 'strength', suprise: 'surprise', suprised: 'surprised', supprise: 'surprise', surprize: 'surprise',
    thourough: 'thorough', truely: 'truly', unfortunatly: 'unfortunately',
    usualy: 'usually', usally: 'usually', vaccum: 'vacuum',
    wether: 'whether', wheather: 'weather',
    whith: 'with', wih: 'with', wiht: 'with', whithout: 'without', wothout: 'without',
    agian: 'again', agianst: 'against', allways: 'always', allready: 'already', allmost: 'almost',
    answere: 'answer', awnser: 'answer', awsome: 'awesome', beautifull: 'beautiful',
    benifit: 'benefit', bougth: 'bought', buyed: 'bought', calender: 'calendar',
    cammera: 'camera', carefull: 'careful', carrer: 'career', cheif: 'chief',
    childs: 'children', choise: 'choice',
    cliant: 'client', cleint: 'client', clints: 'clients', cleints: 'clients',
    collegue: 'colleague', comming: 'coming', commited: 'committed', commitee: 'committee',
    comunicate: 'communicate', comunication: 'communication', continous: 'continuous',
    couse: 'course', cuorse: 'course', cource: 'course',
    decison: 'decision', decission: 'decision', desicion: 'decision',
    delevary: 'delivery', delivary: 'delivery', delivry: 'delivery',
    describtion: 'description', developement: 'development',
    diffrent: 'different', diferent: 'different', diffrence: 'difference', difrence: 'difference',
    dissapoint: 'disappoint', dissapointed: 'disappointed',
    eigth: 'eighth', embarass: 'embarrass', equiptment: 'equipment', especialy: 'especially',
    exapmle: 'example', exampel: 'example', exellent: 'excellent', excelent: 'excellent',
    explaination: 'explanation', familar: 'familiar', febuary: 'February', finaly: 'finally',
    foriegn: 'foreign', forigen: 'foreign', fourty: 'forty', futher: 'further',
    garantee: 'guarantee', gaurantee: 'guarantee', generaly: 'generally', gratefull: 'grateful',
    happend: 'happened', hapened: 'happened', happines: 'happiness', hight: 'height',
    hopefull: 'hopeful', hunderd: 'hundred', hundered: 'hundred',
    imporant: 'important', importent: 'important', increse: 'increase',
    intresting: 'interesting', interessting: 'interesting', interveiw: 'interview',
    jorney: 'journey', knowlege: 'knowledge', knwo: 'know',
    langauge: 'language', languge: 'language', lenght: 'length', libary: 'library',
    lisence: 'license', lisen: 'listen', listin: 'listen', losed: 'lost', mabye: 'maybe',
    maintanance: 'maintenance', managment: 'management', mesage: 'message', messsage: 'message',
    ninty: 'ninety', noticable: 'noticeable', nowdays: 'nowadays', offcourse: 'of course',
    oppinion: 'opinion', oposite: 'opposite', orignal: 'original', payed: 'paid', peice: 'piece',
    peopel: 'people', peopl: 'people', poeple: 'people', persue: 'pursue', plesae: 'please',
    posible: 'possible', possable: 'possible', preperation: 'preparation', presenation: 'presentation',
    probaly: 'probably', probally: 'probably', propably: 'probably', proffesion: 'profession',
    promiss: 'promise', pronounciation: 'pronunciation', publically: 'publicly', quater: 'quarter',
    questionaire: 'questionnaire', realy: 'really', reccomend: 'recommend', recomend: 'recommend',
    reguardless: 'regardless', relevent: 'relevant', replyed: 'replied', responce: 'response',
    scedule: 'schedule', schedual: 'schedule', shedule: 'schedule',
    sentance: 'sentence', sentenses: 'sentences', servise: 'service', shure: 'sure',
    somthing: 'something', somethink: 'something', spesific: 'specific', teached: 'taught',
    thankyou: 'thank you', theres: "there's", thnik: 'think', thnk: 'think',
    tonigth: 'tonight', tonite: 'tonight', tryed: 'tried', usefull: 'useful', verry: 'very',
    wating: 'waiting', welcom: 'welcome', wieght: 'weight', wil: 'will', wnat: 'want',
    woudl: 'would', woud: 'would',
    informations: 'information', advices: 'advice', feedbacks: 'feedback',
    equipments: 'equipment', softwares: 'software', homeworks: 'homework',
    knowledges: 'knowledge', peoples: 'people', staffs: 'staff'
  };
  var APOS = {
    dont: "don't", doesnt: "doesn't", didnt: "didn't", cant: "can't", wont: "won't",
    isnt: "isn't", arent: "aren't", wasnt: "wasn't", werent: "weren't",
    havent: "haven't", hasnt: "hasn't", hadnt: "hadn't", couldnt: "couldn't",
    wouldnt: "wouldn't", shouldnt: "shouldn't", thats: "that's", youre: "you're",
    theyre: "they're", weve: "we've", youve: "you've", theyve: "they've",
    whats: "what's", heres: "here's", im: "I'm", ive: "I've"
  };
  var CONCEPT = {
    yes: ['yes', 'sure', 'ok', 'okay', 'of course', 'no problem', 'i will', "i'll", 'i can', 'can do',
      'definitely', 'absolutely', 'yep', 'yeah', 'done', 'will do', 'no worries', 'fine', 'sounds good'],
    time: ['tomorrow', 'today', 'tonight', 'morning', 'afternoon', 'evening', 'night', 'noon', 'midnight',
      'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday', 'by', 'before',
      'hour', 'hours', 'minute', 'minutes', 'week', 'month', 'am', 'pm', 'ten', 'nine', 'eight',
      'seven', 'six', 'two', 'three', 'one', 'next week', 'later today', 'asap'],
    money: ['dollar', 'dollars', 'usd', 'egp', 'pound', 'price', 'cost', 'charge', 'pay', 'paid',
      'payment', 'instapay', 'vodafone', 'cash', 'bank', 'transfer', 'paypal', 'fee', 'budget',
      'ten', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'hundred', 'half'],
    action: ['trim', 'cut', 'shorten', 'shorter', 'remove', 'reduce', 'fix', 'change', 'redo',
      'send', 'make', 'add', 'bring', 'lower', 'adjust', 'export', 'render', 'deliver', 'split',
      'version', 'reels', 'vertical', 'resize', 're-edit', 'edit', 'turn down'],
    detail: ['which', 'what', 'where', 'part', 'parts', 'detail', 'details', 'scene', 'shot',
      'timestamp', 'minute', 'fix', 'check', 'show me', 'point', 'explain', 'tell me', 'specify'],
    commit: ['yes', 'sure', 'ok', 'okay', 'i can', 'i will', "i'll", 'can do', 'no problem', 'if',
      'tight', 'that works', 'works for me', 'confirm', 'on time', 'in time'],
    close: ['thanks', 'thank you', 'no problem', 'ok', 'okay', 'next time', 'keep me in mind',
      'good luck', 'all the best', 'understand', 'appreciate', 'no worries', 'take care', 'of course']
  };
  var ASKLABEL = {
    yes: 'موافقة واضحة', agree: 'موافقة أو خطوة محددة', time: 'ميعاد',
    money: 'سعر أو طريقة دفع', action: 'حل عملي', detail: 'تفاصيل المشكلة',
    commit: 'تأكيد إنك هتسلّم', close: 'قفل محترم للكلام'
  };
  var PUSHY = ['or nothing', 'you made a mistake', 'you are wrong', 'you were wrong', 'not my problem',
    'your problem', 'impossible', 'i told you', 'as i said', 'you must', 'pay now', 'cash only',
    'you should have', "i don't care", 'i do not care', 'not my job', 'no way', 'are you serious',
    'read the brief', 'look at the brief', 'you did not read', 'that is your fault'];
  var SOFT = ['sorry sorry', 'so sorry', 'really sorry', 'very sorry', 'for free', 'free of charge',
    'i will try', "i'll try", 'do my best', 'no problem at all', 'any price', 'as you like',
    'i hope i can', 'maybe i can', 'i am not sure', "i'm not sure", 'i apologize for everything'];
  var VAGUE = ['whatever you prefer', 'whatever you want', 'we will see', 'soon', 'later', 'asap',
    'i think', 'somehow', 'something like that', 'some time', 'i will see', "i'll see"];

  function hasWord(low, w) {
    if (w.indexOf(' ') >= 0) return low.indexOf(' ' + w) >= 0 || low.indexOf(w) >= 0;
    return new RegExp('(^|[^a-z])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z]|$)').test(low);
  }
  function hasAny(low, arr) {
    for (var i = 0; i < arr.length; i++) if (hasWord(low, arr[i])) return true;
    return false;
  }
  function lowOf(s) {
    return ' ' + String(s || '').toLowerCase().replace(/[\u2019]/g, "'").replace(/\s+/g, ' ').trim() + ' ';
  }
  function langCheck(raw) {
    var errs = [], seen = {};
    function add(said, right, why) {
      var k = String(said).toLowerCase() + '>' + right;
      if (seen[k]) return;
      seen[k] = 1;
      errs.push({ said: said, right: right, why: why || '' });
    }
    var txt = String(raw || '').replace(/[\u2019]/g, "'");
    var toks = txt.split(/\s+/), prev = '';
    toks.forEach(function (t) {
      var clean = t.toLowerCase().replace(/^[^a-z']+/, '').replace(/[^a-z']+$/, '');
      var rawTok = t.replace(/^[^A-Za-z']+/, '').replace(/[^A-Za-z']+$/, '');
      if (!clean) return;
      if (rawTok === 'i') add('i', 'I', 'الضمير I دايمًا capital');
      else if (/^i'(m|ve|ll|d)$/.test(rawTok)) add(rawTok, 'I' + rawTok.slice(1), 'الضمير I دايمًا capital');
      if (SPELL[clean]) add(clean, SPELL[clean], 'إملاء');
      else if (APOS[clean]) add(clean, APOS[clean], 'ناقصها apostrophe');
      if (prev && prev === clean && clean.length > 1) add(clean + ' ' + clean, clean, 'الكلمة اتكررت');
      prev = clean;
    });
    var m;
    var vowelRe = /\b(a)\s+([aeiou][a-z']+)/gi;
    var exc = { university: 1, user: 1, unique: 1, unit: 1, union: 1, uniform: 1, us: 1, uk: 1, usa: 1, one: 1, european: 1, usual: 1, useful: 1, ux: 1, url: 1 };
    while ((m = vowelRe.exec(txt))) {
      if (!exc[m[2].toLowerCase()]) add(m[1] + ' ' + m[2], 'an ' + m[2], 'قبل حرف متحرك بنقول an');
    }
    var consRe = /\b(an)\s+([bcdfgjklmnpqrstvwxyz][a-z']+)/gi;
    var exc2 = { hour: 1, honest: 1, honor: 1, honour: 1, heir: 1, html: 1, mba: 1, mp: 1, sms: 1, fps: 1 };
    while ((m = consRe.exec(txt))) {
      if (!exc2[m[2].toLowerCase()]) add(m[1] + ' ' + m[2], 'a ' + m[2], 'قبل حرف ساكن بنقول a');
    }
    var irregular = { went: 'go', saw: 'see', had: 'have', made: 'make', took: 'take', gave: 'give', came: 'come', knew: 'know', got: 'get', said: 'say', found: 'find', thought: 'think', bought: 'buy', brought: 'bring', sent: 'send', told: 'tell', wrote: 'write', spoke: 'speak', ate: 'eat', ran: 'run', slept: 'sleep', paid: 'pay', met: 'meet' };
    var dnRe = /\b(did not|didn't|does not|doesn't|do not|don't)\s+([a-z]+)/gi;
    while ((m = dnRe.exec(txt))) {
      var v = m[2].toLowerCase();
      if (irregular[v]) add(m[1] + ' ' + m[2], m[1] + ' ' + irregular[v], "بعد didn't الفعل بيرجع للمصدر");
    }
    var mtRe = /\b(can|will|would|should|could|must|may|might)\s+to\s+([a-z]+)/gi;
    while ((m = mtRe.exec(txt))) add(m[1] + ' to ' + m[2], m[1] + ' ' + m[2], 'مفيش to بعد الفعل المساعد');
    if (/\bmore better\b/i.test(txt)) add('more better', 'better', 'better مش بتيجي مع more');
    return errs;
  }
  function toneCheck(low) {
    if (hasAny(low, PUSHY)) return 'pushy';
    if (hasAny(low, SOFT)) return 'soft';
    if (hasAny(low, VAGUE)) return 'vague';
    return 'calm';
  }
  function checkReply(sc, text) {
    var low = lowOf(text);
    var ask = sc.ask || 'yes';
    var grp = CONCEPT[ask] || CONCEPT.yes;
    var answered = hasAny(low, grp);
    var tone = toneCheck(low);
    var errs = langCheck(text);
    var words2 = low.trim() ? low.trim().split(' ').length : 0;
    var praise;
    if (answered && tone === 'calm' && !errs.length) praise = 'رد كامل. مفيش حاجة تتعدل في الرد ده.';
    else if (answered && tone === 'calm') praise = 'فهمت المطلوب وجاوبت عليه بهدوء. باقي شوية تحسينات صغيرة تحت.';
    else if (answered) praise = 'جاوبت على السؤال. تحت في حاجتين تحسّنهم.';
    else if (!errs.length) praise = 'إنجليزيتك سليمة. ناقص بس إنك تجاوب على اللي اتسأل.';
    else praise = 'حاولت ترد، وده أهم خطوة. تحت اللي محتاج تعديل.';
    return { answered: answered, ask: ask, tone: tone, errs: errs, praise: praise, words: words2 };
  }

  function scenarioCard(step) {
    var sc = SCEN[step.scen];
    var order = sc.opts.map(function (o, i) { return i; });
    shuffle(order);
    var canSay = !!(voices.length && typeof speechSynthesis !== 'undefined');
    return '<div class="card"><div class="muted mb">العميل بيقول:</div>' +
      '<div class="en" style="font-size:18px;font-weight:600;direction:ltr;text-align:left">"' + esc(sc.msg) + '"</div>' +
      (canSay ? '<div class="row mt"><button class="btn small ghost" id="sayClient">' + ICO.say + ' اسمع العميل</button>' +
        '<button class="btn small ghost" id="sayClientSlow">أبطأ</button></div>' : '') +
      '</div>' +
      '<div class="muted mb">ترد إزاي؟</div>' +
      '<div id="opts">' + order.map(function (i) {
        return '<button class="opt en" data-i="' + i + '">' + esc(sc.opts[i].t) + '</button>';
      }).join('') + '</div><div id="fb"></div>';
  }

  function bindScenario(step) {
    var sc = SCEN[step.scen];
    var toneLabel = { pushy: 'نبرة ضاغطة أو متسرّعة', soft: 'متنازل زيادة', vague: 'غامض' };
    var right = null;
    right = sc.opts.filter(function (o) { return o.ok; })[0] || sc.opts[0];
    var sayBtn = document.getElementById('sayClient');
    function playClient(rate) {
      speak(sc.msg, null, { rate: rate || S.settings.rate || 0.9 });
      if (sayBtn) sayBtn.innerHTML = ICO.say + ' اسمع تاني';
    }
    if (sayBtn) {
      sayBtn.onclick = function () { playClient(); };
      var slowBtn = document.getElementById('sayClientSlow');
      if (slowBtn) slowBtn.onclick = function () { playClient(0.6); };
      if (S.settings.autoPlay) setTimeout(function () { playClient(); }, 380);
    }
    Array.prototype.forEach.call(document.querySelectorAll('#opts .opt'), function (b) {
      b.onclick = function () {
        var i = +b.getAttribute('data-i');
        var chosen = sc.opts[i];
        var ok = !!chosen.ok;
        Array.prototype.forEach.call(document.querySelectorAll('#opts .opt'), function (x) {
          x.disabled = true;
          if (sc.opts[+x.getAttribute('data-i')].ok) x.classList.add('correct');
          else if (x === b) x.classList.add('wrong');
        });
        var fb = document.getElementById('fb');
        fb.innerHTML = '<div class="card"><div class="row"><div style="font-size:20px">' + (ok ? ICO.check : ICO.bulb) + '</div>' +
          '<div style="font-weight:600">' + (ok ? 'أحسنت' : 'الرد ده ' + (toneLabel[chosen.tone] || 'مش مناسب')) + '</div></div>' +
          '<div class="muted mt">' + esc(chosen.why) + '</div>' +
          (sc.note === 'extra' ? '<div class="muted" style="font-size:12px;margin-top:6px">طلب فلوس لشغل زيادة عن المتفق عليه مش غلط. الغلط في النبرة: قول السعر بهدوء وسبب واضح.</div>' : '') +
          (sc.note === 'price' ? '<div class="muted" style="font-size:12px;margin-top:6px">لما تتفاوض على السعر: قول رقمك وسبب قصير. متبدأش بخصم قبل ما تفهم الشغل.</div>' : '') +
          (sc.note === 'pay' ? '<div class="muted" style="font-size:12px;margin-top:6px">قول طريقة الدفع بوضوح مرة واحدة، وسيب الباب مفتوح لبديل.</div>' : '') +
          (ok && chosen.model !== true && sc.opts.some(function (o) { return o.ok && o.model; })
            ? '<div class="divider"></div><div class="muted" style="font-size:12.5px">الأفضل كان:</div>' +
              '<div class="en mt" style="font-size:15px;direction:ltr;text-align:left">' + esc(sc.opts.filter(function (o) { return o.ok && o.model; })[0].t) + '</div>' +
              '<div class="muted" style="font-size:12px">' + esc(sc.opts.filter(function (o) { return o.ok && o.model; })[0].why || '') + '</div>'
            : '') +
          (ok ? '' : '<div class="divider"></div><div class="muted" style="font-size:12.5px">الأفضل كان:</div>' +
            '<div class="en mt" style="font-size:15px;direction:ltr;text-align:left">' + esc(right.t) + '</div>' +
            '<div class="muted">' + esc(right.why) + '</div>') +
          '<div class="divider"></div>' +
          '<div class="muted" style="font-size:12.5px">دورك: رد على العميل بكلماتك. اكتب أو اتكلم.</div>' +
          '<textarea id="replyBox" dir="ltr" placeholder="Type your reply in English" style="width:100%;height:96px;margin-top:6px;border-radius:12px;background:var(--card2);color:var(--text);border:1px solid var(--line);padding:12px;font-size:16px;font-family:inherit"></textarea>' +
          '<div class="row mt" style="flex-wrap:wrap">' +
          (SR ? '<button class="btn small ghost" id="micReply" aria-label="قول ردك بالمايك">' + micSvg() + ' قول ردك</button>' : '') +
          '<button class="btn small ghost" id="modelBtn">شوف رد نموذجي</button></div>' +
          '<div class="muted hidden" id="micNote" style="font-size:12px;margin-top:6px"></div>' +
          '<div class="hidden" id="model" style="margin-top:8px"><div class="en" style="font-size:14px;direction:ltr;text-align:left">' + esc(right.t) + '</div>' +
          '<div class="muted" style="font-size:12px">' + esc(right.why) + '</div></div>' +
          '<div id="checkOut" class="mt"></div>' +
          '<div class="mt"><button class="btn primary" id="nextBtn">كمّل</button></div></div>';
        var mb = document.getElementById('modelBtn');
        if (mb) mb.onclick = function () { document.getElementById('model').classList.remove('hidden'); };
        var box = document.getElementById('replyBox');
        var nb2 = document.getElementById('nextBtn');
        box.addEventListener('input', function () {
          nb2.textContent = box.value.trim() ? 'افحص ردك' : 'كمّل';
        });
        var mic = document.getElementById('micReply');
        if (mic) mic.onclick = function () {
          if (recBusy) return;
          var html0 = mic.innerHTML;
          mic.innerHTML = 'بتسمعك...';
          var note = document.getElementById('micNote');
          startRec.target = right.t;
          startRec(function (text) {
            mic.innerHTML = html0;
            if (!text) { if (note) { note.classList.remove('hidden'); note.textContent = 'مسمعتش حاجة. جرب تاني أو اكتب.'; } return; }
            box.value = text;
            nb2.textContent = 'افحص ردك';
            if (note) { note.classList.remove('hidden'); note.textContent = 'ده اللي سمعته. عدّله لو محتاج، وبعدين دوس افحص ردك.'; }
          }, function (err) {
            mic.innerHTML = html0;
            if (!note) return;
            note.classList.remove('hidden');
            note.textContent = (err === 'not-allowed' || err === 'service-not-allowed')
              ? 'المايك مقفول. من إعدادات المتصفح: الموقع ده ← المايك ← السماح.'
              : err === 'unsupported' ? 'المتصفح ده مش بيدعم المايك. اكتب ردك عادي.'
              : 'مسمعتش حاجة، جرب تاني. أو اكتب ردك.';
          });
        };
        nb2.onclick = function () {
          var txt = ((box && box.value) || '').trim();
          if (!txt) { nb2.disabled = true; next(); return; }
          S.replies = S.replies || [];
          S.replies.unshift({ d: today(), q: sc.msg, t: txt });
          S.replies = S.replies.slice(0, 50);
          save();
          var chk = checkReply(sc, txt);
          S.replies[0].chk = { answered: chk.answered, tone: chk.tone, errs: chk.errs.length };
          save();
          var askAr = ASKLABEL[chk.ask] || 'اللي اتسأل';
          var toneLine = chk.tone === 'pushy' ? 'نبرتك حادة شوية. قول نفس الكلام بهدوء من غير تهديد أو لوم.'
            : chk.tone === 'soft' ? 'نبرتك متنازلة زيادة: اعتذار كتير أو وعد من غير رقم.'
            : chk.tone === 'vague' ? 'نبرتك مش محددة: مفيش ميعاد ولا رقم ولا خطوة واضحة.'
            : 'نبرتك هادية وواضحة.';
          var langHTML;
          if (!chk.errs.length) langHTML = '<div class="muted" style="font-size:13px">مفيش أخطاء إملائية واضحة.</div>';
          else {
            langHTML = chk.errs.slice(0, 4).map(function (e) {
              return '<div style="margin-top:6px"><div class="en" dir="ltr" style="font-size:13px;text-align:left">' +
                '<span style="color:var(--red)">' + esc(e.said) + '</span>' +
                '<span class="muted"> → </span>' +
                '<span style="color:var(--accent);font-weight:600">' + esc(e.right) + '</span></div>' +
                (e.why ? '<div class="muted" style="font-size:11.5px">' + esc(e.why) + '</div>' : '') + '</div>';
            }).join('');
            if (chk.errs.length > 4) langHTML += '<div class="muted" style="font-size:12px;margin-top:6px">و' + (chk.errs.length - 4) + ' كمان.</div>';
          }
          var co = document.getElementById('checkOut');
          co.innerHTML = '<div class="card"><div class="row"><div style="font-size:20px">' + (chk.answered && chk.tone === 'calm' && !chk.errs.length ? ICO.check : ICO.bulb) + '</div>' +
            '<div style="font-weight:600">فحص ردك</div></div>' +
            '<div class="mt" style="font-size:13.5px">' + esc(chk.praise) + '</div>' +
            '<div class="divider"></div>' +
            '<div style="font-size:13px">' + (chk.answered
              ? '<span class="muted">جاوبت على السؤال (' + esc(askAr) + ').</span>'
              : '<span class="muted">السؤال كان بيسأل عن ' + esc(askAr) + '، ومردتش بحاجة من نوع ' + esc(askAr) + '. زوّدها في ردك.</span>') + '</div>' +
            '<div style="font-size:13px;margin-top:6px">' + esc(toneLine) + '</div>' +
            '<div style="margin-top:8px"><div class="muted" style="font-size:12.5px">الإملاء والجرامر:</div>' + langHTML + '</div>' +
            '<div class="divider"></div><div class="muted" style="font-size:12.5px">الرد النموذجي:</div>' +
            '<div class="en" style="font-size:14px;margin-top:4px;direction:ltr;text-align:left">' + esc(right.t) + '</div>' +
            '<div class="muted" style="font-size:12px;margin-top:4px">' + esc(right.why || '') + '</div>' +
            '<div class="muted" style="font-size:11.5px;margin-top:10px">الفحص ده قواعد ثابتة جوه التطبيق، مش تصحيح بشري. لو ردك جديد ومختلف، خده كإشارة مش حكم.</div>' +
            '</div>';
          nb2.disabled = true;
          co.scrollIntoView({ block: 'nearest' });
          var fbx = document.getElementById('fb');
          if (fbx) {
            fbx.insertAdjacentHTML('beforeend', '<div class="mt"><button class="btn primary" id="nextBtn2b">كمّل</button></div>');
            var nb3 = document.getElementById('nextBtn2b');
            if (nb3) nb3.onclick = function () { nb3.disabled = true; next(); };
          }
        };
        if (sess) {
          if (!sess.tally) sess.tally = { answers: 0, ok: 0, first: { answers: 0, ok: 0 }, by: {} };
          if (!sess.tally.first) sess.tally.first = { answers: 0, ok: 0 };
          if (!sess.tally.by) sess.tally.by = {};
          sess.tally.answers++; if (ok) sess.tally.ok++;
          sess.tally.first.answers++; if (ok) sess.tally.first.ok++;
          var bt2 = sess.tally.by.scenario || (sess.tally.by.scenario = { answers: 0, ok: 0 });
          bt2.answers++; if (ok) bt2.ok++;
          if (ok) sess.right++; else sess.wrong++;
        }
      };
    });
  }

  var nextLock = false;
  function next() {
    if (nextLock) return;
    nextLock = true;
    setTimeout(function () { nextLock = false; }, 400);
    if (!sess) return;
    sess.i++;
    saveInflight();
    if (sess.i >= sess.steps.length) sessionDone();
    else render();
  }

  function sessionDone() {
    var t = today();
    if (sess && sess.kind === 'zero') {
      S.zero.sessions = (S.zero.sessions || 0) + 1;
      var tz = today();
      var prevZ = S.days[tz] || { items: 0, answers: 0, ok: 0, secs: 0, keys: [], firstN: 0, firstOk: 0 };
      var zAnswers = (sess.tally && sess.tally.answers) || 0;
      var zOk = (sess.tally && sess.tally.ok) || 0;
      var zKeys = {};
      (prevZ.keys || []).forEach(function (k) { zKeys[k] = 1; });
      (sess.items || []).forEach(function (k) { zKeys[k] = 1; });
      S.days[tz] = {
        sentence: !!prevZ.sentence, zero: true,
        items: Math.max(prevZ.items || 0, (sess.items || []).length),
        answers: (prevZ.answers || 0) + zAnswers,
        ok: (prevZ.ok || 0) + zOk,
        firstN: (prevZ.firstN || 0) + zAnswers,
        firstOk: (prevZ.firstOk || 0) + zOk,
        keys: Object.keys(zKeys),
        secs: (prevZ.secs || 0) + Math.round((Date.now() - sess.start) / 1000)
      };
      if (S.streak.last !== tz) {
        var gapZ = S.streak.last ? daysBetween(S.streak.last, tz) : -1;
        if (gapZ === 1) S.streak.n = S.streak.n + 1;
        else if (gapZ === 2 && S.streak.n > 0 && useFreeze()) S.streak.n = S.streak.n + 1;
        else S.streak.n = 1;
        S.streak.last = tz;
      }
      var totalZ = zItems().length, learnedZ = zLearned();
      var secsZ = Math.round((Date.now() - sess.start) / 1000);
      S.totals.sessions++;
      if (sess.lesson != null) S.zero.lesson = Math.max(S.zero.lesson || 0, sess.lesson + 1);
      var lessonJust = sess.lesson;
      save();
      view.innerHTML = '<div class="fade center" style="padding-top:26px">' +
        '<div class="hico big">' + ICO.check + '</div>' +
        '<h1>خلصت درس من الصفر</h1>' +
        '<div class="muted">' + sess.items.length + ' خطوة · ' + (secsZ < 60 ? 'أقل من دقيقة' : minsLabel(Math.round(secsZ / 60))) + '</div>' +
        '<div class="stat mt2"><div><div class="n">' + learnedZ + '</div><div class="l">حرف وكلمة عرفتهم</div></div>' +
        '<div><div class="n">' + totalZ + '</div><div class="l">إجمالي الحروف والكلمات</div></div></div>' +
        '<div class="card" style="text-align:right"><div class="muted">الدرس ده اتحسب في يومك وفي الستريك، وجلسة الجمل لسه مستنياك لوحدها.</div></div>' +
        (lessonJust != null && lessonJust + 1 >= zLs.length && !zUnlocked()
          ? '<div style="text-align:right">' + paywallCard() + '</div>'
          : '<button class="btn primary" id="homeBtn">تمام، ارجع للرئيسية</button>') + '</div>';
      sess = null; route = { name: 'done', arg: null };
      save(); updateHeader();
      var hb0 = document.getElementById('homeBtn');
      if (hb0) hb0.onclick = function () { go('home'); };
      bindPaywall();
      nav.classList.remove('hidden');
      return;
    }
    if (sess && sess.kind === 'drill') {
      var secsD = Math.round((Date.now() - sess.start) / 1000);
      if (sess.results) {
        Object.keys(sess.results).forEach(function (k) {
          var it = st(k), ok = sess.results[k], base2 = (sess.base && sess.base[k]) || { ivl: 0 };
          it.seen++;
          if (ok) {
            it.correct++; it.ivl = nextIvl(base2.ivl || 0); it.due = addDays(today(), it.ivl);
            it.cdays = it.cdays || [];
            if (it.cdays.indexOf(today()) < 0) it.cdays.push(today());
          } else { it.wrong++; it.ivl = 1; it.due = addDays(today(), 1); }
        });
      }
      S.totals.sessions++;
      save();
      view.innerHTML = '<div class="fade center" style="padding-top:26px">' +
        '<div class="hico big">' + ICO.check + '</div>' +
        '<h1>خلصت تمرين جملاتي</h1>' +
        '<div class="muted">' + (sess.items.length === 1 ? 'جملة واحدة من كلامك' : sess.items.length + ' جمل من كلامك انت') + ' · ' + (secsD < 60 ? 'أقل من دقيقة' : minsLabel(Math.round(secsD / 60))) + '</div>' +
        '<div class="card" style="text-align:right;margin-top:14px"><div class="muted">التمرين ده مش بيحسب جلسة النهاردة. جلسة النهاردة لسه مستنياك في الرئيسية.</div></div>' +
        '<button class="btn primary" id="homeBtn">تمام، ارجع للرئيسية</button></div>';
      sess = null;
      route = { name: 'done', arg: null };
      save(); updateHeader();
      document.getElementById('homeBtn').onclick = function () { go('home'); };
      nav.classList.remove('hidden');
      return;
    }
    var secs = sess ? Math.round((Date.now() - sess.start) / 1000) : 0;
    var answers = sess ? sess.steps.length : 0;
    var okCount = 0;
    if (sess) {
      okCount = sess.right;
    }
    var prev = S.days[t] || { items: 0, answers: 0, ok: 0, secs: 0 };
    if (sess && sess.freeSession) S.free.session = true;
    var newItems = (sess && sess.items) ? sess.items.length : 6;
    var gradedN = 0, gradedOk = 0;
    if (sess && sess.tally) { gradedN = sess.tally.answers; gradedOk = sess.tally.ok; }
    else if (sess && sess.results) {
      Object.keys(sess.results).forEach(function (k) { gradedN++; if (sess.results[k]) gradedOk++; });
    }
    var firstN = 0, firstOk = 0;
    if (sess && sess.tally && sess.tally.first) { firstN = sess.tally.first.answers; firstOk = sess.tally.first.ok; }
    else { firstN = gradedN; firstOk = gradedOk; }
    S.days[t] = {
      sentence: true,
      items: Math.max(prev.items, newItems),
      answers: (prev.answers || 0) + gradedN,
      ok: (prev.ok || 0) + gradedOk,
      firstN: (prev.firstN || 0) + firstN,
      firstOk: (prev.firstOk || 0) + firstOk,
      keys: (function () {
        var set = {};
        (prev.keys || []).forEach(function (k) { set[k] = 1; });
        (sess && sess.items ? sess.items : []).forEach(function (k) { set[k] = 1; });
        return Object.keys(set);
      })(),
      secs: (prev.secs || 0) + secs
    };
    if (sess && sess.tally && sess.tally.byFirst) {
      S.byTypeFirst = S.byTypeFirst || {};
      Object.keys(sess.tally.byFirst).forEach(function (k) {
        var a = S.byTypeFirst[k] || (S.byTypeFirst[k] = { answers: 0, ok: 0 });
        a.answers += sess.tally.byFirst[k].answers; a.ok += sess.tally.byFirst[k].ok;
      });
    }
    if (sess && sess.tally && sess.tally.by) {
      S.byType = S.byType || {};
      Object.keys(sess.tally.by).forEach(function (k) {
        var a = S.byType[k] || (S.byType[k] = { answers: 0, ok: 0 });
        a.answers += sess.tally.by[k].answers; a.ok += sess.tally.by[k].ok;
      });
    }
    var usedFreeze = false;
    if (S.streak.last !== t) {
      var gap = S.streak.last ? daysBetween(S.streak.last, t) : -1;
      if (gap === 1) { S.streak.n = S.streak.n + 1; }
      else if (gap === 2 && S.streak.n > 0 && useFreeze()) { S.streak.n = S.streak.n + 1; usedFreeze = true; }
      else { S.streak.n = 1; }
      S.streak.last = t;
    }
    if (sess && sess.results) {
      Object.keys(sess.results).forEach(function (k) {
        var it = st(k), ok = sess.results[k], base = (sess.base && sess.base[k]) || { ivl: 0 };
        it.seen++;
        if (ok) {
          it.correct++; it.ivl = nextIvl(base.ivl || 0); it.due = addDays(t, it.ivl);
          it.cdays = it.cdays || [];
          if (it.cdays.indexOf(t) < 0) it.cdays.push(t);
        }
        else { it.wrong++; it.ivl = 1; it.due = addDays(t, 1); }
      });
    }
    S.totals.sessions++;
    save();
    var due = dueList().length;
    view.innerHTML = '<div class="fade center" style="padding-top:26px">' +
      '<div class="hico big">' + ICO.check + '</div>' +
      '<h1>خلصت جلسة النهاردة</h1>' +
      '<div class="muted">' + newItems + ' جمل · ' + (secs < 60 ? 'أقل من دقيقة' : minsLabel(Math.round(secs / 60))) + ' · ' + S.streak.n + ' يوم ورا يوم</div>' +
      '<div class="stat mt2">' +
      '<div><div class="n">' + S.streak.n + '</div><div class="l">يوم ورا يوم</div></div>' +
      '<div><div class="n">' + due + '</div><div class="l">مستنية النهاردة</div></div>' +
      '<div><div class="n">' + ITEMS.filter(function (i) { return mastered(i.key); }).length + '</div><div class="l">متقن</div></div>' +
      '</div>' +
      (usedFreeze ? '<div class="card" style="text-align:right;border-color:rgba(52,211,153,.45)"><div class="muted">غبت يوم، فالفريز حفظلك الستريك. فاضلك ' + S.freeze.n + ' فريز الشهر ده.</div></div>' : '') +
      '<div class="card" style="text-align:right"><div class="muted">' + (sess && sess.wrong > 0
        ? 'بكرة الصبح هتلاقي جلسة جديدة جاهزة، وفيها مراجعة للجمل اللي ضاعت منك.'
        : 'بكرة الصبح هتلاقي جلسة جديدة جاهزة.') + '</div></div>' +
      '<button class="btn primary" id="homeBtn">تمام، ارجع للرئيسية</button>' +
      '</div>';
    delete S.inflight;
    sess = null;
    route = { name: 'done', arg: null };
    save();
    updateHeader();
    document.getElementById('homeBtn').onclick = function () { go('home'); };
    nav.classList.remove('hidden');
  }

  /* ---------- المكتبة ---------- */
  function viewLibrary() {
    var unitCount = (window.UNITS || []).length + ((S.custom || []).length ? 1 : 0) + (zItems().length ? 1 : 0);
    var itemCount = ITEMS.length + zItems().length;
    var html = '<h1>المكتبة</h1><div class="muted mb">' + unitCount + ' وحدات · ' + itemCount + ' عنصر</div>';
    html += '<button class="btn primary mb" id="addBtn">+ ضيف جملة من رسالة عميل</button>';
    if ((S.custom || []).length) {
      var mine = S.custom.length;
      html += '<div class="card tight"><div class="unitrow" role="button" tabindex="0" data-unit="mine" style="border:0;padding:0">' +
        '<div class="ico">' + ICO.chat + '</div>' +
        '<div class="txt"><div class="nm">جملاتي</div><div class="sub">الجمل اللي ضفتها انت</div></div>' +
        '<div class="pill">' + mine + '</div></div></div>';
    }
    var zT = zItems().length, zD = zLearned();
    if (zT) {
      html += '<div class="card tight" style="border-color:rgba(96,165,250,.45)"><div class="unitrow" role="button" tabindex="0" data-unit="zero" style="border:0;padding:0">' +
        '<div class="ico">' + ICO.bulb + '</div>' +
        '<div class="txt"><div class="nm">من الصفر</div><div class="sub">الحروف والأصوات · مفيش إنجليزي مكتوب</div></div>' +
        '<div style="text-align:center"><div class="pill ' + (zD === zT ? 'green' : '') + '">' + zD + '/' + zT + '</div></div></div>' +
        '<div class="bar" style="margin-top:10px"><i style="width:' + Math.round(100 * zD / zT) + '%"></i></div></div>';
    }
    (window.UNITS || []).forEach(function (u) {
      var keys = u.items.map(function (_, i) { return u.id + ':' + i; });
      var done = keys.filter(learned).length;
      var lvl = Math.min(4, 1 + Math.floor(4 * done / keys.length));
      var uLocked = !zUnlocked() && (window.UNITS[0] || {}).id !== u.id;
      html += '<div class="card tight' + (uLocked ? ' locked' : '') + '"><div class="unitrow" role="button" tabindex="0" data-unit="' + u.id + '" style="border:0;padding:0">' +
        '<div class="ico">' + iconFor(u.id) + '</div>' +
        '<div class="txt"><div class="nm">' + esc(u.title) + '</div><div class="sub">' + esc(u.sub) + '</div></div>' +
        '<div style="text-align:center"><div class="pill ' + (done === keys.length ? 'green' : '') + '">مستوى ' + lvl + '</div>' +
        '<div class="muted" style="font-size:11px;margin-top:4px">' + done + '/' + keys.length + '</div></div></div>' +
        '<div class="bar" style="margin-top:10px"><i style="width:' + Math.round(100 * done / keys.length) + '%"></i></div></div>';
    });
    view.innerHTML = '<div class="fade">' + html + '</div>';
    document.getElementById('addBtn').onclick = function () { go('add'); };
    Array.prototype.forEach.call(document.querySelectorAll('[data-unit]'), function (r) {
      var openUnit = function () {
        var u = r.getAttribute('data-unit');
        if (u === 'zero') { go('zero'); return; }
        go('unit', u);
      };
      r.onclick = openUnit;
      r.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openUnit(); } };
    });
  }

  var ICO = {
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5 21 21"/></svg>',
    flame: '<svg viewBox="0 0 24 24"><path d="M12 2.5s5.2 4.6 5.2 9.3a5.2 5.2 0 0 1-10.4 0c0-1.8.8-3.2 1.7-4.3"/><path d="M12 21.5a3.1 3.1 0 0 0 3.1-3.1c0-2.1-3.1-4.3-3.1-4.3s-3.1 2.2-3.1 4.3a3.1 3.1 0 0 0 3.1 3.1z"/></svg>',
    say: '<svg viewBox="0 0 24 24"><path d="M4 9.5h3.2L12 5.4v13.2L7.2 14.5H4z"/><path d="M15.5 8.6a4.6 4.6 0 0 1 0 6.8"/><path d="M18 6a8 8 0 0 1 0 12"/></svg>',
    check: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.2"/><path d="M8 12.4l2.7 2.7L16.2 9.6"/></svg>',
    cross: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.2"/><path d="M9 9l6 6M15 9l-6 6"/></svg>',
    bulb: '<svg viewBox="0 0 24 24"><path d="M9.5 18h5"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9V15h7v-1.1A6 6 0 0 0 12 3z"/></svg>',
    party: '<svg viewBox="0 0 24 24"><path d="M3 21l5.5-13 7.5 7.5z"/><path d="M15 3.5v2M19.5 8h-2M17.6 4.9l-1.4 1.4M20.5 12.4l-1.6.9"/></svg>',
    phones: '<svg viewBox="0 0 24 24"><path d="M4 13.5v-1a8 8 0 0 1 16 0v1"/><rect x="2.6" y="13" width="4" height="6.5" rx="1.6"/><rect x="17.4" y="13" width="4" height="6.5" rx="1.6"/><path d="M20 19.5c0 1.6-1.8 2.4-4 2.4"/></svg>',
    film: '<svg viewBox="0 0 24 24"><rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M8 4.5v15M16 4.5v15M3 9.5h5M3 14.5h5M16 9.5h5M16 14.5h5"/></svg>',
    chat: '<svg viewBox="0 0 24 24"><path d="M4 5.5h16v11H9l-5 4z"/></svg>',
    call: '<svg viewBox="0 0 24 24"><path d="M6.5 3.5h3l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A17 17 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2z"/></svg>',
    cup: '<svg viewBox="0 0 24 24"><path d="M4 8h13v6.5a4.5 4.5 0 0 1-4.5 4.5H8.5A4.5 4.5 0 0 1 4 14.5z"/><path d="M17 9.5h1.8a2.6 2.6 0 0 1 0 5.2H17"/><path d="M6 21h11"/></svg>',
    sound: '<svg viewBox="0 0 24 24"><path d="M3 10v4"/><path d="M7 7.5v9"/><path d="M11 4.5v15"/><path d="M15 8v8"/><path d="M19 10.5v3"/></svg>',
    bag: '<svg viewBox="0 0 24 24"><rect x="3.5" y="7.5" width="17" height="12.5" rx="2.5"/><path d="M9 7.5V6a3 3 0 0 1 6 0v1.5"/></svg>'
  };

  function iconFor(id) {
    return { edit: ICO.film, client: ICO.chat, call: ICO.call, daily: ICO.cup, sounds: ICO.sound, work: ICO.bag }[id] || ICO.bag;
  }

  function viewAdd(editId) {
    var edit = editId ? (S.custom || []).filter(function (x) { return x.id === editId; })[0] : null;
    var eEn = edit ? edit.en : '', eAr = edit ? edit.ar : '';
    var eN = (edit && edit.near) || [], eA = (edit && edit.nearAr) || [];
    var html = '<button class="btn small ghost" id="backBtn" style="margin-bottom:12px">→ رجوع</button>' +
      '<h1>' + (edit ? 'عدّل الجملة' : 'ضيف جملة') + '</h1>' +
      '<div class="muted mb">خد جملة من رسالة عميل حقيقية، وحطها هنا. هتدخل جلساتك زي أي جملة.</div>' +
      '<div class="card">' +
      '<div class="muted" style="font-size:12.5px">الجملة بالإنجليزي</div>' +
      '<input id="addEn" dir="ltr" value="' + esc(eEn) + '" placeholder="e.g. Could you send the logo as a PNG?" style="width:100%;margin-top:6px;padding:12px;border-radius:12px;background:var(--card2);border:1px solid var(--line);color:var(--text);font-size:15px;font-family:inherit">' +
      '<div class="muted mt" style="font-size:12.5px">معناها بالمصري</div>' +
      '<input id="addAr" value="' + esc(eAr) + '" placeholder="مثال: ممكن تبعت اللوجو PNG؟" style="width:100%;margin-top:6px;padding:12px;border-radius:12px;background:var(--card2);border:1px solid var(--line);color:var(--text);font-size:15px;font-family:inherit">' +
      '<div class="divider"></div>' +
      '<div class="muted" style="font-size:12.5px">اختياري: شكلين قريبين من الجملة بالإنجليزي</div>' +
      '<div class="muted" style="font-size:11.5px;margin-top:3px">لو كتبتهم، الاختيارات في الجلسة تبقى قريبة من جملتك بدل ما تتجاب من جمل تانية.</div>' +
      '<input id="nearEn1" dir="ltr" value="' + esc(eN[0] || '') + '" placeholder="e.g. Could you send the logo as a JPG?" style="width:100%;margin-top:8px;padding:11px;border-radius:12px;background:var(--card2);border:1px solid var(--line);color:var(--text);font-size:14px;font-family:inherit">' +
      '<input id="nearEn2" dir="ltr" value="' + esc(eN[1] || '') + '" placeholder="e.g. Can you resend the logo file?" style="width:100%;margin-top:8px;padding:11px;border-radius:12px;background:var(--card2);border:1px solid var(--line);color:var(--text);font-size:14px;font-family:inherit">' +
      '<div class="muted mt" style="font-size:12.5px">اختياري: شكلين قريبين من المعنى بالمصري</div>' +
      '<input id="nearAr1" value="' + esc(eA[0] || '') + '" placeholder="مثال: ممكن تبعت اللوجو JPG؟" style="width:100%;margin-top:8px;padding:11px;border-radius:12px;background:var(--card2);border:1px solid var(--line);color:var(--text);font-size:14px;font-family:inherit">' +
      '<input id="nearAr2" value="' + esc(eA[1] || '') + '" placeholder="مثال: ابعتلي اللوجو تاني" style="width:100%;margin-top:8px;padding:11px;border-radius:12px;background:var(--card2);border:1px solid var(--line);color:var(--text);font-size:14px;font-family:inherit">' +
      '<button class="btn primary mt" id="saveBtn">' + (edit ? 'احفظ التعديل' : 'حفظ الجملة') + '</button>' +
      '</div>';
    view.innerHTML = '<div class="fade">' + html + '</div>';
    document.getElementById('backBtn').onclick = function () { go(edit ? 'unit' : 'library', edit ? 'mine' : null); };
    document.getElementById('saveBtn').onclick = function () {
      var en = (document.getElementById('addEn').value || '').trim();
      var ar = (document.getElementById('addAr').value || '').trim();
      if (en.length < 4 || ar.length < 2) { toast('اكتب الجملة ومعناها'); return; }
      if (!/[A-Za-z]/.test(en) || /[\u0600-\u06FF]/.test(en)) { toast('الجملة الإنجليزية تتكتب بحروف إنجليزي'); return; }
      if (!/[\u0600-\u06FF]/.test(ar)) { toast('المعنى يتكتب بالمصري (حروف عربي)'); return; }
      var dup = (S.custom || []).filter(function (x) { return !edit && x.en.toLowerCase().trim() === en.toLowerCase(); })[0];
      if (dup) { toast('الجملة دي موجودة عندك بالفعل'); return; }
      var pick = function (id) { return ((document.getElementById(id) || {}).value || '').trim(); };
      var dedupe = function (arr, target) {
        var out = [];
        arr.forEach(function (x) {
          if (!x) return;
          if (x.toLowerCase() === (target || '').toLowerCase()) return;
          if (out.some(function (y) { return y.toLowerCase() === x.toLowerCase(); })) return;
          out.push(x);
        });
        return out;
      };
      var near = dedupe([pick('nearEn1'), pick('nearEn2')], en);
      var nearAr = dedupe([pick('nearAr1'), pick('nearAr2')], ar);
      S.custom = S.custom || [];
      if (edit) {
        edit.en = en; edit.ar = ar; edit.near = near.slice(0, 2); edit.nearAr = nearAr.slice(0, 2);
        var o = BYKEY['mine:' + edit.id];
        if (o) { o.en = en; o.ar = ar; o.near = edit.near; o.nearAr = edit.nearAr; }
        save(); toast('اتعدلت'); go('unit', 'mine'); return;
      }
      S.custom.push({ id: Date.now().toString(36), en: en, ar: ar, near: near.slice(0, 2), nearAr: nearAr.slice(0, 2) });
      save();
      registerCustom();
      toast('اتضافت · هتظهرلك في الجلسة الجاية');
      go('library');
    };
  }

  function viewUnit(uid) {
    if (uid === 'mine') return viewMine();
    var u = (window.UNITS || []).filter(function (x) { return x.id === uid; })[0];
    if (!u) { go('library'); return; }
    var u0 = (window.UNITS && window.UNITS[0]) ? window.UNITS[0].id : null;
    if (!zUnlocked() && uid !== u0) {
      view.innerHTML = '<div class="fade">' +
        '<button class="btn small ghost" id="backBtn" style="margin-bottom:12px">→ رجوع</button>' +
        '<h1>' + esc(u.title) + '</h1><div class="muted mb">' + esc(u.sub) + '</div>' +
        paywallCard('الوحدة دي مع الاشتراك', 'الوحدة الأولى مفتوحة كعينة، وباقي وحدات جمل الشغل بتفتح مع الاشتراك.') + '</div>';
      document.getElementById('backBtn').onclick = function () { go('library'); };
      bindPaywall();
      return;
    }
    var html = '<button class="btn small ghost" id="backBtn" style="margin-bottom:12px">→ رجوع</button>' +
      '<h1>' + esc(u.title) + '</h1><div class="muted mb">' + esc(u.sub) + '</div><div class="card">';
    u.items.forEach(function (it, i) {
      var key = u.id + ':' + i, s = S.items[key];
      var cls = !s || !s.seen ? 'new' : (s.ivl >= 8 ? 'mastered' : 'learning');
      html += '<div class="itemrow"><div class="dot ' + cls + '"></div>' +
        '<div style="flex:1;min-width:0"><div class="en" style="font-size:14.5px">' + esc(it.en) + '</div>' +
        '<div class="muted" style="font-size:12px">' + esc(it.ar) + '</div></div>' +
        '<button class="btn small ghost" data-say="' + i + '">' + ICO.say + '</button></div>';
    });
    html += '</div>';
    view.innerHTML = '<div class="fade">' + html + '</div>';
    document.getElementById('backBtn').onclick = function () { go('library'); };
    Array.prototype.forEach.call(document.querySelectorAll('[data-say]'), function (b) {
      b.onclick = function () { speak(u.items[+b.getAttribute('data-say')].en); };
    });
  }

  /* ---------- التقدم ---------- */
  function viewZero() {
    var zLs = window.ZLESSONS || [];
    var li = zLessonIdx(), free = zFreeN();
    var html = '<button class="btn small ghost" id="backBtn" style="margin-bottom:12px">→ رجوع</button>' +
      '<h1>من الصفر</h1><div class="muted mb">كل حرف بتسمعه، وتشوف صورته، وتختار شكله. مفيش إنجليزي مطلوب منك تقراها عشان تكمل. كله مجاني.</div>';
    zLs.forEach(function (L, i) {
      var keys = zLessonKeys(L);
      var done = keys.filter(function (k) { var x = S.zero.items[k]; return x && x.correct >= 1; }).length;
      var open = zCanOpen(i);
      var current = (i === li);
      html += '<div class="card' + (open ? '' : ' locked') + '" style="' + (current && open ? 'border-color:rgba(52,211,153,.45)' : '') + '">' +
        '<div class="row" style="justify-content:space-between"><div style="flex:1;min-width:0"><div style="font-weight:700">' + esc(L.title) + (open ? '' : ' 🔒') + '</div>' +
        '<div class="muted" style="font-size:12.5px">' + esc(L.sub) + '</div></div>' +
        '<div class="pill ' + (done === keys.length ? 'green' : '') + '">' + done + '/' + keys.length + '</div></div>' +
        '<div class="bar mt"><i style="width:' + Math.round(100 * done / Math.max(1, keys.length)) + '%"></i></div>' +
        (open ? '<button class="btn small primary mt" data-lesson="' + i + '">' + (done ? 'راجع الدرس' : 'ابدأ الدرس') + '</button>'
              : '<div class="muted" style="font-size:12px;margin-top:8px">بيتفتح مع الاشتراك</div>') +
        '</div>';
    });
    if (!zUnlocked()) html += paywallCard();
    view.innerHTML = '<div class="fade">' + html + '</div>';
    document.getElementById('backBtn').onclick = function () { go('library'); };
    Array.prototype.forEach.call(document.querySelectorAll('[data-lesson]'), function (b) {
      b.onclick = function () { startZero(+b.getAttribute('data-lesson')); };
    });
    bindPaywall();
  }

  function viewMine() {
    var list = S.custom || [];
    var html = '<button class="btn small ghost" id="backBtn" style="margin-bottom:12px">→ رجوع</button>' +
      '<h1>جملاتي</h1><div class="muted mb">' + list.length + ' جملة ضفتها انت</div>' +
      '<div class="row" style="gap:8px;margin-bottom:12px">' +
      (list.length ? '<button class="btn primary" id="minePractice" style="flex:1">اتمرن على جملاتي (' + Math.min(4, list.length) + ')</button>' : '') +
      '<button class="btn" id="mineAdd" style="flex:0 0 auto">+ ضيف جملة</button></div>' +
      '<div class="card">';
    if (!list.length) html += '<div class="muted">لسه مفيش. اضغط "+ ضيف جملة" فوق واكتب جملة من رسالة عميل.</div>';
    list.forEach(function (c) {
      var s = S.items['mine:' + c.id];
      var cls = !s || !s.seen ? 'new' : (mastered('mine:' + c.id) ? 'mastered' : 'learning');
      html += '<div class="itemrow" data-row="' + esc(c.id) + '" style="flex-wrap:wrap">' +
        '<div class="dot ' + cls + '"></div>' +
        '<div style="flex:1 1 100%;min-width:0"><div class="en" style="font-size:14.5px">' + esc(c.en) + '</div>' +
        '<div class="muted" style="font-size:12px">' + esc(c.ar) + '</div>' +
        (((c.near && c.near.length) || (c.nearAr && c.nearAr.length)) ? '<div class="pill green" style="font-size:11px;margin-top:6px">فيه بدائل قريبة</div>' : '') + '</div>' +
        '<div class="row" style="gap:8px;margin-top:6px">' +
        '<button class="btn small ghost" data-say="' + esc(c.id) + '" aria-label="اسمع الجملة">' + ICO.say + ' اسمع</button>' +
        '<button class="btn small ghost" data-edit="' + esc(c.id) + '" aria-label="عدّل الجملة">✎ عدّل</button>' +
        '<button class="btn small ghost" data-del="' + esc(c.id) + '" aria-label="امسح الجملة">✕ امسح</button></div></div>';
    });
    html += '</div>';
    view.innerHTML = '<div class="fade">' + html + '</div>';
    document.getElementById('backBtn').onclick = function () { go('library'); };
    var ma = document.getElementById('mineAdd');
    if (ma) ma.onclick = function () { go('add'); };
    var mp = document.getElementById('minePractice');
    if (mp) mp.onclick = function () { startSession(Math.min(4, (S.custom || []).length), false, { only: 'mine' }); };
    Array.prototype.forEach.call(document.querySelectorAll('[data-edit]'), function (b) {
      b.onclick = function (e) { e.stopPropagation(); go('add', b.getAttribute('data-edit')); };
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-row]'), function (r) {
      r.onclick = function (e) { if (e.target.closest('button')) return; };
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-say]'), function (b) {
      b.onclick = function (e) { e.stopPropagation(); var c = (S.custom || []).filter(function (x) { return x.id === b.getAttribute('data-say'); })[0]; if (c) speak(c.en); };
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-del]'), function (b) {
      b.onclick = function (e) {
        e.stopPropagation();
        var id = b.getAttribute('data-del');
        if (!confirm('تمسح الجملة دي؟')) return;
        S.custom = (S.custom || []).filter(function (x) { return x.id !== id; });
        var k = 'mine:' + id;
        delete S.items[k]; delete BYKEY[k];
        ITEMS = ITEMS.filter(function (x) { return x.key !== k; });
        save(); render(); toast('اتمسحت');
      };
    });
  }

  function viewStats() {
    var t = today();
    var days = Object.keys(S.days);
    var answers = S.totals.answers || 0;
    var fN = 0, fOk = 0;
    Object.keys(S.days).forEach(function (k) {
      var d = S.days[k];
      if (d && d.firstN) { fN += d.firstN; fOk += (d.firstOk || 0); }
    });
    var acc = fN ? Math.round(100 * fOk / fN) : (answers ? Math.round(100 * (S.totals.correct || 0) / answers) : 0);
    var speakAvg = S.totals.speakN ? Math.round(S.totals.speakSum / S.totals.speakN) : 0;
    var seenN = ITEMS.filter(function (i) { var x = S.items[i.key]; return !!(x && x.seen); }).length;
    var masteredN = ITEMS.filter(function (i) { return mastered(i.key); }).length;
    var learningN = seenN - masteredN;

    var week = [];
    for (var i = 6; i >= 0; i--) { var k = addDays(t, -i); week.push({ k: k, on: !!S.days[k] }); }
    var maxA = Math.max.apply(null, week.map(function (w) { return (S.days[w.k] && S.days[w.k].secs) || 0; }).concat([1]));

    var sv = streakView();
    var streakLive = sv.n;
    var html = '<h1>التقدم</h1>';
    if (sv.freeze) {
      html += '<div class="card" style="border-color:rgba(52,211,153,.45)"><div class="muted">غبت يوم، بس الفريز شغال: الستريك (' + S.streak.n + ' يوم) لسه محفوظ. أول ما تخلص جلسة النهاردة هيتخصم فريز، وفاضلك ' + (freezeLeft() - 1) + ' بعده.</div></div>';
    } else if (!streakLive && S.streak.n) {
      var missed = S.streak.last ? daysBetween(S.streak.last, t) - 1 : 0;
      html += '<div class="card" style="border-color:rgba(248,113,113,.4)"><div class="muted">الستريك (' + S.streak.n + ' يوم) وقف لأن مفيش جلسة ' + (missed === 1 ? 'امبارح' : 'من ' + missed + ' يوم') + '. جلسة النهاردة بتبدأ واحد جديد.</div></div>';
    }
    html += '<div class="stat"><div><div class="n">' + streakLive + '</div><div class="l">يوم ورا يوم</div></div>' +
      '<div><div class="n">' + days.length + '</div><div class="l">يوم اتدربت</div></div>' +
      '<div><div class="n">' + acc + '٪</div><div class="l">من أول محاولة</div></div></div>';

    html += '<div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:10px"><div><div style="font-weight:700">فريز الستريك: ' + freezeLeft() + ' من 2</div><div class="muted" style="font-size:12.5px;margin-top:3px">لو غبت يوم واحد، الفريز بيحافظ على الستريك بدل ما يرجع صفر. بيتجدد أول كل شهر.</div></div></div>';
    html += '<div class="card"><h2>الأسبوع ده</h2><div class="week">' +
      week.map(function (w) {
        var dd = S.days[w.k] || {};
        var a = dd.secs || 0;
        var hgt = Math.max(6, Math.round(72 * a / maxA));
        var zOnly = !!(w.on && dd.zero && !dd.sentence);
        return '<div class="' + (w.on ? 'on' : '') + (zOnly ? ' zday' : '') + '" style="height:' + hgt + 'px"' +
          ' title="' + (zOnly ? 'يوم حروف من الصفر' : '') + '">' + (zOnly ? '<b>أ</b>' : '') + '</div>';
      }).join('') + '</div><div class="weeklabels">' +
      week.map(function (w) { return '<div>' + dayShort(w.k) + '</div>'; }).join('') + '</div>' +
      (week.some(function (w) { var dd = S.days[w.k] || {}; return w.on && dd.zero && !dd.sentence; })
        ? '<div class="muted" style="font-size:11.5px;margin-top:6px">الأصفر بحرف أ = يوم حروف من الصفر، من غير جلسة جمل.</div>' : '') + '</div>';

    html += '<div class="card"><h2>النطق</h2>' +
      '<div class="row" style="justify-content:space-between"><div class="muted">متوسط آخر محاولاتك</div><div style="font-weight:700">' + (speakAvg ? speakAvg + '٪' : 'لسه مفيش') + '</div></div>' +
      '<div class="bar mt"><i style="width:' + speakAvg + '%"></i></div></div>';

    html += '<div class="card"><h2>حالة الجمل</h2>' +
      '<div class="muted mb" style="font-size:12px">اتعلمتها = جاوبتها صح في يومين مختلفين. متقنة = صح 3 مرات.</div>' +
      '<div class="row" style="justify-content:space-between"><div class="muted">اتعلمتها</div><div>' + ITEMS.filter(function (i) { return learned(i.key); }).length + '</div></div>' +
      '<div class="row" style="justify-content:space-between;margin-top:6px"><div class="muted">متقنة</div><div>' + masteredN + '</div></div>' +
      '<div class="row" style="justify-content:space-between;margin-top:6px"><div class="muted">بتتعلمها</div><div>' + learningN + '</div></div>' +
      '<div class="row" style="justify-content:space-between;margin-top:6px"><div class="muted">لسه مفتوحتش</div><div>' + (ITEMS.length - seenN) + '</div></div></div>';

    var weak = ITEMS.filter(function (i) { var s = S.items[i.key]; return s && s.wrong > 0 && s.due <= t; })
      .sort(function (a, b) { return S.items[b.key].wrong - S.items[a.key].wrong; }).slice(0, 4);
    if (weak.length) {
      html += '<div class="card"><h2>محتاجة شغل</h2>';
      weak.forEach(function (it) {
        html += '<div class="itemrow"><div style="flex:1"><div class="en" style="font-size:14px">' + esc(it.en) + '</div>' +
          '<div class="muted" style="font-size:12px">' + esc(it.ar) + '</div></div>' +
          '<button class="btn small ghost" data-say="' + esc(it.key) + '">' + ICO.say + '</button></div>';
      });
      html += '</div>';
    }
    var BT = (S.byTypeFirst && Object.keys(S.byTypeFirst).length) ? S.byTypeFirst : (S.byType || {});
    var btLabels = [['listen', 'استماع'], ['reading', 'قراءة (مفيش صوت)'], ['meaning', 'معنى'], ['build', 'ترتيب'], ['speak', 'نطق'], ['produce', 'كتابة'], ['brief', 'بريف'], ['scenario', 'رد على عميل']];
    var btRows = btLabels.filter(function (x) { return BT[x[0]] && BT[x[0]].answers; });
    if (zItems().length) {
      var zT2 = zItems().length, zD2 = zLearned();
      html += '<div class="card"><h2>من الصفر</h2>' +
        '<div class="row" style="justify-content:space-between"><div class="muted">حروف وأصوات عرفتها</div><div style="font-weight:700">' + zD2 + ' من ' + zT2 + '</div></div>' +
        '<div class="bar mt"><i style="width:' + Math.round(100 * zD2 / zT2) + '%"></i></div></div>';
    }
    if (btRows.length) {
    html += '<div class="card"><h2>الصح حسب النوع</h2><div class="muted mb" style="font-size:12px">من أول محاولة، زي الرقم اللي فوق.</div>';
      btRows.forEach(function (x) {
        var v = BT[x[0]];
        var pct = Math.round(100 * v.ok / Math.max(1, v.answers));
        html += '<div class="row" style="justify-content:space-between;margin-top:6px"><div class="muted">' + x[1] + ' <span style="font-size:11px">(' + v.answers + ' سؤال)</span></div><div style="font-weight:700">' + pct + '٪</div></div>' +
          '<div class="bar" style="margin-top:4px"><i style="width:' + pct + '%"></i></div>';
      });
      html += '</div>';
    }
    var dl = dueList();
    if (dl.length) {
      html += '<div class="card"><h2>مستنية مراجعة النهاردة (' + dl.length + ')</h2>';
      dl.slice(0, 6).forEach(function (it) {
        html += '<div class="itemrow"><div style="flex:1;min-width:0"><div class="en" style="font-size:13.5px">' + esc(it.en) + '</div>' +
          '<div class="muted" style="font-size:12px">' + esc(it.ar) + '</div></div></div>';
      });
      if (dl.length > 6) html += '<div class="muted" style="font-size:12px;margin-top:6px">و' + (dl.length - 6) + ' كمان</div>';
      html += '<button class="btn primary mt" id="revBtn">ابدأ مراجعة (' + Math.min(8, dl.length) + ')</button></div>';
    }
    if ((S.replies || []).length) {
      html += '<div class="card"><h2>ردودك على العملاء</h2>';
      (S.replies || []).slice(0, 3).forEach(function (r) {
        html += '<div class="itemrow" style="display:block"><div class="muted" style="font-size:11.5px;direction:ltr;text-align:left">' + esc(r.d) + '</div>' +
          '<div class="muted" style="font-size:12px;direction:ltr;text-align:left;margin-top:2px">' + esc((r.q || '').slice(0, 60)) + '…</div>' +
          '<div class="en" style="font-size:13.5px;margin-top:4px">' + esc(r.t) + '</div></div>';
      });
      html += '</div>';
    }
    html += '<div class="card"><h2>تمرين سريع</h2><div class="muted mb">4 جمل من غير انتظار</div>' +
      '<button class="btn" id="quickBtn">ابدأ 4 جمل</button></div>';
    view.innerHTML = '<div class="fade">' + html + '</div>';
    Array.prototype.forEach.call(document.querySelectorAll('[data-say]'), function (b) {
      b.onclick = function () { speak(BYKEY[b.getAttribute('data-say')].en); };
    });
    document.getElementById('quickBtn').onclick = function () { startSession(4); };
    var rv = document.getElementById('revBtn');
    if (rv) rv.onclick = function () { startSession(Math.min(8, dueList().length), false, { dueOnly: true }); };
  }

  /* ---------- الإعدادات ---------- */
  /* ================= القاموس ================= */
  var DICT = window.DICT || [];
  var DICT_CATS = window.DICT_CATS || [];
  function arNorm(s) {
    return String(s || '')
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[پ]/g, 'ب').replace(/[ڤ]/g, 'ف').replace(/[چ]/g, 'ج').replace(/[گ]/g, 'ك').replace(/[ژ]/g, 'ز')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[^\u0621-\u064Aa-z0-9 ]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function arSkel(s) { return arNorm(s).replace(/[اويىه ]/g, ''); }
  function enNorm(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim(); }
  var DIDX = null;
  function dictIdx() {
    if (DIDX) return DIDX;
    DIDX = DICT.map(function (e) {
      return { e: e, nw: enNorm(e.w), nar: arNorm(e.ar), nsay: arNorm(e.say), nex: enNorm(e.ex || ''), nexar: arNorm(e.exAr || '') };
    });
    return DIDX;
  }
  function dictSearch(q) {
    var raw = String(q || '').trim();
    if (!raw) return [];
    var nq = enNorm(raw), aq = arNorm(raw);
    var out = [];
    dictIdx().forEach(function (r) {
      var sc = 0, why = '';
      if (nq && r.nw === nq) { sc = 100; why = 'w'; }
      else if (nq && r.nw.indexOf(nq) === 0) { sc = 92 - Math.min(12, r.nw.length - nq.length); why = 'w'; }
      else if (aq && r.nsay.indexOf(aq) === 0) { sc = 90; why = 'say'; }
      else if (aq.length >= 2 && r.nar.indexOf(aq) === 0) { sc = 86; why = 'ar'; }
      else if (aq.length >= 3 && r.nsay.indexOf(aq) > 0) { sc = 82; why = 'say'; }
      else if (aq.length >= 3 && r.nar.indexOf(aq) > 0) { sc = 78; why = 'ar'; }
      else if (nq.length >= 3 && r.nw.indexOf(nq) > 0) { sc = 74; why = 'w'; }
      else if (nq.length > 3 && editDist(r.nw, nq) <= 2) { sc = 66 - editDist(r.nw, nq) * 8; why = 'near'; }
      else if (aq.length > 2 && r.nar.indexOf(aq) >= 0) { sc = 60; why = 'ar'; }
      else if (aq.length >= 3 && arSkel(aq).length >= 3 && arSkel(r.nsay).indexOf(arSkel(aq)) === 0) { sc = 58; why = 'say'; }
      else if (nq.length > 2 && r.nex.indexOf(' ' + nq) >= 0) { sc = 44; why = 'ex'; }
      else if (aq.length > 2 && r.nexar.indexOf(aq) >= 0) { sc = 40; why = 'ex'; }
      if (sc > 0) out.push({ e: r.e, score: sc, why: why });
    });
    out.sort(function (a, b) { return b.score - a.score; });
    return out.slice(0, 24);
  }
  function catTitle(id) {
    var c = DICT_CATS.filter(function (x) { return x.id === id; })[0];
    return c ? c.title : '';
  }
  function dictEntry(word) {
    var n = enNorm(word);
    var hit = dictIdx().filter(function (r) { return r.nw === n; })[0];
    if (hit) return hit.e;
    var s = dictSearch(word);
    return s.length && s[0].why !== 'ex' ? s[0].e : null;
  }
  function dictCard(e, back) {
    return '<div class="card dcard">' +
      '<div class="row" style="justify-content:space-between;align-items:flex-start">' +
      '<div style="flex:1;min-width:0"><div class="en dword" dir="ltr">' + esc(e.w) + '</div>' +
      '<div class="dsay">«' + esc(e.say) + '»</div></div>' +
      '<div class="pill" style="font-size:11px">' + esc(catTitle(e.cat)) + '</div></div>' +
      '<div class="dmean">' + esc(e.ar) + '</div>' +
      '<div class="dsep"></div>' +
      '<div class="muted" style="font-size:11.5px">مثال من الشغل</div>' +
      '<div class="en" dir="ltr" style="font-size:14.5px;margin-top:2px;line-height:1.6">' + esc(e.ex) + '</div>' +
      '<div class="muted" style="font-size:13px;margin-top:4px">' + esc(e.exAr) + '</div>' +
      (e.tip ? '<div class="pill green mt" dir="rtl" style="font-size:12.5px;line-height:1.75">' + esc(e.tip) + '</div>' : '') +
      '<div class="row mt" style="gap:8px">' +
      '<button class="btn small ghost" data-saydict="' + esc(e.w) + '">' + ICO.say + ' اسمع</button>' +
      '<button class="btn small ' + (zUnlocked() ? 'primary' : 'ghost') + '" data-saveword="' + esc(e.w) + '">' + (zUnlocked() ? '+ ضيف لكلماتي' : '+ ضيف لكلماتي (بالاشتراك)') + '</button>' +
      '</div>' +
      (back ? '<button class="btn small ghost mt" id="dictBack">→ رجوع للنتايج</button>' : '') +
      '</div>';
  }
  function bindDictCard() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-saydict]'), function (b) {
      b.onclick = function () { speak(b.getAttribute('data-saydict'), null, { lang: 'en-US' }); };
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-saveword]'), function (b) {
      b.onclick = function () {
        if (!zUnlocked()) { toast('حفظ الكلمات والتمرين عليها مع الاشتراك. البحث مجاني.'); return; }
        var w = b.getAttribute('data-saveword');
        S.words = S.words || [];
        if (S.words.filter(function (x) { return x.w === w; }).length) { toast('الكلمة محفوظة عندك بالفعل.'); return; }
        S.words.unshift({ w: w, d: today() });
        S.words = S.words.slice(0, 200);
        save();
        b.textContent = '✓ محفوظة';
        b.disabled = true;
        toast('اتحفظت في كلماتي.');
      };
    });
    var bk = document.getElementById('dictBack');
    if (bk) bk.onclick = function () { var r = document.getElementById('dictResults'); if (r) r.classList.remove('hidden'); var d = document.getElementById('dictOne'); if (d) d.innerHTML = ''; };
  }
  function dictResultsHTML(list) {
    if (!list.length) return '<div class="card center"><div class="muted">مفيش الكلمة دي في القاموس لسه.</div>' +
      '<div class="muted" style="font-size:12.5px;margin-top:6px">جرّب تكتبها زي ما سمعتها بالعربي، أو اكتب معناها.</div></div>';
    return list.map(function (r) {
      return '<button class="opt drow" data-dict="' + esc(r.e.w) + '">' +
        '<span class="drow-w en" dir="ltr">' + esc(r.e.w) + '</span>' +
        '<span class="drow-say">«' + esc(r.e.say) + '»</span>' +
        '<span class="drow-ar">' + esc(r.e.ar) + '</span></button>';
    }).join('');
  }
  function bindDictRows(container) {
    Array.prototype.forEach.call(container.querySelectorAll('[data-dict]'), function (b) {
      b.onclick = function () {
        var e = dictEntry(b.getAttribute('data-dict'));
        var one = document.getElementById('dictOne');
        var res = document.getElementById('dictResults');
        if (!e || !one) return;
        one.innerHTML = dictCard(e, true);
        bindDictCard();
        if (res) res.classList.add('hidden');
        try { one.scrollIntoView({ block: 'nearest' }); } catch (err) {}
      };
    });
  }
  function viewDict(q0) {
    var q = q0 || '';
    var html = '<h1>القاموس</h1>' +
      '<div class="card" style="border-color:rgba(251,191,36,.4);padding:12px 14px"><div style="font-size:13.5px">سمعت كلمة في مكالمة ومش عارف تكتبها؟ <b>اكتبها زي ما سمعتها بالعربي</b>، زي «ديدلاين»، وهتلاقيها.</div></div>' +
      '<div class="dsearch"><input id="dictQ" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search" placeholder="deadline · ديدلاين · تأخير" value="' + esc(q) + '">' +
      '<span class="dico">' + ICO.search + '</span></div>' +
      '<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px">' +
      '<button class="pill dchip" data-q="ديدلاين">«ديدلاين»</button>' +
      '<button class="pill dchip" data-q="تأخير">تأخير</button>' +
      '<button class="pill dchip" data-q="invoice">invoice</button>' +
      '</div>' +
      '<div class="muted" id="dictHint" style="font-size:12px;margin-top:10px">' + DICT.length + ' كلمة وعبارة من الشغل. البحث شغال من غير نت.</div>' +
      '<div class="dgrid">' + DICT_CATS.map(function (c) {
        return { c: c, n: DICT.filter(function (e) { return e.cat === c.id; }).length };
      }).sort(function (x, y) { return y.n - x.n; }).map(function (r) {
        return '<button class="dcat" data-cat="' + r.c.id + '"><span class="dcat-t">' + esc(r.c.title) + '</span><span class="dcat-n">' + r.n + ' كلمة</span></button>';
      }).join('') + '</div>' +
      '<div id="dictOne"></div>' +
      '<div id="dictResults" class="mt"></div>';
    view.innerHTML = '<div class="fade">' + html + '</div>';
    var inp = document.getElementById('dictQ');
    var res = document.getElementById('dictResults');
    function run() {
      var v = inp.value.trim();
      var list = v ? dictSearch(v) : [];
      res.innerHTML = v ? dictResultsHTML(list) : '';
      bindDictRows(res);
      var grid = document.querySelector('.dgrid');
      if (grid) grid.classList.toggle('hidden', !!v);
      var hint = document.getElementById('dictHint');
      if (hint) hint.textContent = v ? (list.length ? list.length + ' نتيجة' : 'مفيش نتيجة') : DICT.length + ' كلمة وعبارة من الشغل. البحث شغال من غير نت.';
    }
    inp.addEventListener('input', run);
    Array.prototype.forEach.call(document.querySelectorAll('.dchip'), function (b) {
      b.onclick = function () { inp.value = b.getAttribute('data-q'); run(); inp.focus(); };
    });
    Array.prototype.forEach.call(document.querySelectorAll('.dcat'), function (b) {
      b.onclick = function () { go('dictcat', b.getAttribute('data-cat')); };
    });
    run();
    if (q) setTimeout(function () { try { inp.focus(); } catch (e) {} }, 200);
  }

  function viewDictCat(cat) {
    var c = DICT_CATS.filter(function (x) { return x.id === cat; })[0];
    if (!c) { go('dict'); return; }
    var list = DICT.filter(function (e) { return e.cat === cat; });
    var html = '<button class="btn small ghost" id="dictHome" style="margin-bottom:12px">→ القاموس</button>' +
      '<h1>' + esc(c.title) + '</h1><div class="muted mb">' + list.length + ' كلمة وعبارة · دوس على أي واحدة تفتح بطاقتها</div>' +
      '<div id="dictResults">' + list.map(function (e) {
        return '<button class="opt drow" data-dict="' + esc(e.w) + '">' +
          '<span class="drow-w en" dir="ltr">' + esc(e.w) + '</span>' +
          '<span class="drow-say">«' + esc(e.say) + '»</span>' +
          '<span class="drow-ar">' + esc(e.ar) + '</span></button>';
      }).join('') + '</div>' +
      '<div id="dictOne"></div>';
    view.innerHTML = '<div class="fade">' + html + '</div>';
    document.getElementById('dictHome').onclick = function () { go('dict'); };
    bindDictRows(document.getElementById('dictResults'));
  }

  /* بطاقة القاموس جوه الدرس: أي كلمة في الجملة تتفتح في مكانها */
  var SHEET_WORD = '';
  function openDictSheet(word) {
    SHEET_WORD = word;
    var e = dictEntry(word);
    var host = document.getElementById('dictSheet');
    if (!host) return;
    if (!e) {
      var near = dictSearch(word).slice(0, 3);
      host.innerHTML = '<div class="sheet"><div class="sheet-in">' +
        '<button class="sheet-x" id="sheetClose">✕</button>' +
        '<div class="en dword" dir="ltr" style="font-size:20px">' + esc(word) + '</div>' +
        '<div class="muted mt">مفيش الكلمة دي في القاموس لسه.</div>' +
        (near.length ? '<div class="muted" style="font-size:12.5px;margin-top:8px">يمكن تقصد:</div>' +
          near.map(function (r) { return '<button class="opt drow" data-sheet-word="' + esc(r.e.w) + '"><span class="drow-w en" dir="ltr">' + esc(r.e.w) + '</span><span class="drow-ar">' + esc(r.e.ar) + '</span></button>'; }).join('') : '') +
        '<button class="btn small ghost mt" id="sheetFull">افتح القاموس</button>' +
        '</div></div>';
    } else {
      host.innerHTML = '<div class="sheet"><div class="sheet-in">' +
        '<button class="sheet-x" id="sheetClose">✕</button>' + dictCard(e, false) +
        '<button class="btn small ghost mt" id="sheetFull">افتح القاموس كله</button>' +
        '</div></div>';
    }
    host.classList.remove('hidden');
    bindDictCard();
    document.getElementById('sheetClose').onclick = closeDictSheet;
    var sf = document.getElementById('sheetFull');
    if (sf) sf.onclick = function () { closeDictSheet(); go('dict', word); };
    Array.prototype.forEach.call(host.querySelectorAll('[data-sheet-word]'), function (b) {
      b.onclick = function () { openDictSheet(b.getAttribute('data-sheet-word')); };
    });
  }
  function closeDictSheet() {
    var host = document.getElementById('dictSheet');
    if (host) { host.classList.add('hidden'); host.innerHTML = ''; }
  }
  function tappable(en) {
    return String(en || '').split(/\s+/).map(function (w) {
      var clean = w.replace(/^[^A-Za-z']+/, '').replace(/[^A-Za-z']+$/, '');
      if (!clean) return esc(w);
      var pre = w.slice(0, w.indexOf(clean)), post = w.slice(w.indexOf(clean) + clean.length);
      return esc(pre) + '<span class="dw" data-w="' + esc(clean) + '">' + esc(clean) + '</span>' + esc(post);
    }).join(' ');
  }
  document.addEventListener('click', function (ev) {
    var t = ev.target.closest ? ev.target.closest('.dw') : null;
    if (!t) return;
    ev.preventDefault();
    openDictSheet(t.getAttribute('data-w'));
  });

  function viewSettings() {
    var payHTML = '';
    if (zUnlocked()) {
      payHTML = '<div class="card"><h2>اشتراكك</h2><div class="muted" style="font-size:13px">مفتوح بكود: <span class="en" dir="ltr" style="font-weight:700">EN7-' + esc((S.pay && S.pay.code) || '') + '</span></div>' +
        '<div class="muted" style="font-size:12px;margin-top:6px">اتفعّل في ' + esc((S.pay && (S.pay.first || S.pay.at)) || '') + ' · اتفتح بيه التطبيق ' + ((S.pay && S.pay.uses) || 1) + ' مرة على الجهاز ده.</div>' +
        '<div class="muted" style="font-size:12px;margin-top:6px">لو محتاج تجدد أو عندك مشكلة، ابعت الكود ده.</div>' +
        '<div class="mt" style="font-size:13px"><a href="landing.html" style="color:var(--blue)">الأسعار والشروط والاسترداد</a></div></div>';
    } else {
      payHTML = '<div class="card"><h2>الاشتراك</h2><div class="muted" style="font-size:13px">من الصفر كله مجاني، ومعاه جلسة جمل كاملة. الاشتراك بيفتح جمل الشغل والبريفات ومواقف العملاء: 199 ج.م في الشهر (149 ج.م أول دفعة).</div>' +
        '<div class="mt" style="font-size:13px"><a href="landing.html" style="color:var(--blue)">الأسعار والشروط والاسترداد</a></div></div>';
    }
    var html = '<h1>الإعدادات</h1>';
    html += '<div class="card"><h2>سرعة الكلام</h2>' +
      '<input type="range" id="rate" min="0.5" max="1.2" step="0.05" value="' + (S.settings.rate || 0.9) + '">' +
      '<div class="row" style="justify-content:space-between"><span class="muted" style="font-size:12px">أبطأ</span><span class="muted" style="font-size:12px">أسرع</span></div>' +
      '<button class="btn small ghost mt" id="testVoice">' + ICO.say + ' جرّب الصوت</button></div>';

    var opts = voices.map(function (v) { return '<option value="' + esc(v.name) + '"' + (S.settings.voice === v.name ? ' selected' : '') + '>' + esc(v.name) + ' (' + v.lang + ')</option>'; }).join('');
    html += '<div class="card"><h2>الصوت</h2>' +
      (voices.length ? '<select id="voiceSel"><option value="">تلقائي</option>' + opts + '</select>' :
        '<div class="muted">مفيش أصوات إنجليزي متاحة في المتصفح ده.</div>') +
      '<div class="row mt" style="justify-content:space-between"><div><div style="font-weight:600">تشغيل تلقائي</div><div class="muted" style="font-size:12px">يشغّل الصوت لوحده في تمرين السماع</div></div>' +
      '<div class="switch ' + (S.settings.autoPlay ? 'on' : '') + '" id="autoSw"><i></i></div></div></div>';

    html += '<div class="card"><h2>ثبّته على الشاشة الرئيسية</h2>' +
      (installed() ? '<div class="pill green">متثبت خلاص على الجهاز ده</div>' : '') +
      '<div class="muted" style="font-size:13px;margin-top:6px"><b>آيفون (Safari):</b> دوس على زر المشاركة (المربع اللي فيه سهم لفوق) → "إضافة إلى الشاشة الرئيسية" → إضافة.</div>' +
      '<div class="muted" style="font-size:13px;margin-top:6px"><b>أندرويد (Chrome):</b> دوس على التلات نقط ⋮ فوق → "تثبيت التطبيق" أو "إضافة إلى الشاشة الرئيسية".</div>' +
      '<div class="muted" style="font-size:13px;margin-top:8px">بعد التثبيت بيفتح بضغطة، وشغال من غير نت بعد أول فتحة.</div>' +
      '<div class="muted" style="font-size:12.5px;margin-top:8px">التذكير اليومي مش جاي من التطبيق: المتصفح مبيسمحش لتطبيق ويب يبعت تنبيه وهو مقفول. المساعد هو اللي هيبعتلك التذكير.</div></div>';

    html += '<div class="card"><h2>البيانات</h2>' +
      '<div class="muted mb" style="font-size:13px">تقدمك محفوظ على الجهاز ده بس.</div>' +
      '<button class="btn ghost" id="resetBtn" style="color:var(--red)">امسح التقدم كله</button>' +
      '<div class="divider"></div>' +
      '<div class="muted mb" style="font-size:13px">نسخة احتياطية: خد نص، واحفظه في مكان آمن. لو غيّرت الموبايل الصقه هنا وارجعه. النص طويل ومش محتاج تقراه.</div>' +
      '<button class="btn small ghost" id="showBackupBtn">اعرض نص النسخة</button>' +
      '<div class="hidden" id="backupWrap"><textarea id="backupBox" dir="ltr" style="width:100%;height:88px;border-radius:12px;background:var(--card2);color:var(--text);border:1px solid var(--line);padding:10px;font-size:11px;font-family:monospace"></textarea></div>' +
      '<div class="row mt"><button class="btn small ghost" id="copyBtn">انسخ</button>' +
      '<button class="btn small" id="restoreBtn">استرجع من النص</button></div></div>';

    html = payHTML + html;
    html += '<div class="card"><div class="muted" style="font-size:12.5px">English كل يوم · ' + APP_V + ' · ' + ITEMS.length + ' جملة و' + SCEN.length + ' موقف شغل</div></div>';
    view.innerHTML = '<div class="fade">' + html + '</div>';

    var rate = document.getElementById('rate');
    rate.oninput = function () { S.settings.rate = parseFloat(rate.value); save(); };
    document.getElementById('testVoice').onclick = function () { speak('This is how I will read the sentences.'); };
    var vs = document.getElementById('voiceSel');
    if (vs) vs.onchange = function () { S.settings.voice = vs.value; save(); speak('Okay, this is my voice.'); };
    var sw = document.getElementById('autoSw');
    sw.onclick = function () { S.settings.autoPlay = !S.settings.autoPlay; sw.classList.toggle('on', S.settings.autoPlay); save(); };
    var sbBtn = document.getElementById('showBackupBtn');
    if (sbBtn) sbBtn.onclick = function () {
      var w = document.getElementById('backupWrap');
      if (w) w.classList.toggle('hidden');
      sbBtn.textContent = w && w.classList.contains('hidden') ? 'اعرض نص النسخة' : 'اخفي النص';
    };
    var box = document.getElementById('backupBox');
    if (box) box.value = JSON.stringify(S);
    document.getElementById('copyBtn').onclick = function () {
      box.value = JSON.stringify(S);
      box.select();
      try { document.execCommand('copy'); toast('اتنسخت'); } catch (e) { toast('انسخها بإيدك'); }
    };
    document.getElementById('restoreBtn').onclick = function () {
      try {
        var raw = String(box.value || '')
          .replace(/[\u200b-\u200f\u202a-\u202e\ufeff]/g, '')
          .replace(/^\s+|\s+$/g, '');
        var incoming = JSON.parse(raw);
        if (!incoming || typeof incoming !== 'object' || !incoming.v) throw new Error('bad');
        var hasContent = (incoming.streak && incoming.streak.n) || (incoming.days && Object.keys(incoming.days).length)
          || (incoming.items && Object.keys(incoming.items).length) || (incoming.custom && incoming.custom.length);
        if (!hasContent) { toast('النسخة دي فاضية، مش هتستبدل تقدمك'); return; }
        var days = incoming.days && typeof incoming.days === 'object' ? Object.keys(incoming.days).length : 0;
        var cust = incoming.custom && incoming.custom.length ? incoming.custom.length : 0;
        var sessions = incoming.totals && typeof incoming.totals.sessions === 'number' ? incoming.totals.sessions : 0;
        var streak = incoming.streak && typeof incoming.streak.n === 'number' ? incoming.streak.n : 0;
        if (!confirm('النسخة دي فيها: ستريك ' + streak + ' · ' + days + ' يوم · ' + sessions + ' جلسة · ' + cust + ' جملة من جملاتك.\nهتستبدل اللي على الجهاز دلوقتي. نكمل؟')) return;
        if (!incoming.settings) incoming.settings = S.settings;
        S = normalize(incoming);
        registerCustom();
        save(); toast('رجعت'); render();
      } catch (e) { toast('النص ده مش نسخة صحيحة'); }
    };
    document.getElementById('resetBtn').onclick = function () {
      if (confirm('هتمسح كل التقدم واليوم ورا يوم. متأكد؟')) {
        var keepSet = clone(S.settings || {});
        S = clone(DEFAULT);
        S.settings = keepSet;
        save(); toast('اتمسح'); render();
      }
    };
  }

  /* ---------- التنقل ---------- */
  nav.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-go]');
    if (!b) return;
    var n = b.getAttribute('data-go');
    if (route.name === 'session' && !confirm('تخرج من الجلسة؟')) return;
    sess = null;
    go(n);
  });

  /* ---------- تشغيل ---------- */
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
  document.addEventListener('click', function () {
    /* فك قفل الصوت على iOS: أول لمسة بتفتح speechSynthesis */
    if (ttsOk && !window.__ttsUnlocked) {
      window.__ttsUnlocked = true;
      try { var u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) {}
    }
  }, { once: true });

  (function codeTrail() {
    if (S.pay && S.pay.unlocked) {
      S.pay.uses = (S.pay.uses || 0) + 1;
      if (!S.pay.first) S.pay.first = S.pay.at || today();
      save();
    }
  })();
  (function codeFromUrl() {
    try {
      var m = (location.search || '').match(/[?&]code=([^&]+)/);
      if (!m || zUnlocked()) return;
      var c = decodeURIComponent(m[1]);
      codeValid(c).then(function (ok) {
        if (!ok) return;
        unlockWith(c);
        toast('الاشتراك اتفعّل. أهلاً بيك.');
        render();
      });
    } catch (e) {}
  })();
  render();
})();
