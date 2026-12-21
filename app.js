const $ = id => document.getElementById(id);
const questions = QUESTIONS;
const byId = Object.fromEntries(questions.map(q => [q.id, q]));
const KEY = 'tarixlab_mistakes_v1', SKEY = 'tarixlab_stats_v1';
const LABELS = { exam: 'REAL IMTIHON — 50 TA SAVOL', all: 'BARCHA SAVOLLAR', mistakes: 'XATOLAR USTIDA ISHLASH' };
const TITLES = { exam: 'Imtihon yakunlandi', all: 'Test yakunlandi', mistakes: 'Xatolar ustida ishlash yakunlandi' };
let session = [], index = 0, mode = 'all', answers = {};

function load(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d } catch (e) { return d } }
function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} }
let mistakes = load(KEY, {}), stats = load(SKEY, { answered: 0, correct: 0 });

function shuffle(a) { let b = [...a]; for (let i = b.length - 1; i > 0; i--) { let j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }
function prepare(q) { let opts = shuffle(q.options); return { ...q, shown: opts, correctIndex: opts.indexOf(q.correct) } }
function el(tag, cls, text) { let e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e }

function show(view) {
  ['home', 'menu', 'quiz', 'result', 'mistakes'].forEach(id => $(id).classList.add('hidden'));
  (view === 'home' ? ['home', 'menu'] : [view]).forEach(id => $(id).classList.remove('hidden'));
  window.scrollTo(0, 0);
}

function start(which) {
  let pool = which === 'mistakes' ? questions.filter(q => mistakes[q.id]) : questions;
  if (!pool.length) return;
  mode = which;
  let n = which === 'exam' ? Math.min(50, pool.length) : pool.length;
  session = shuffle(pool).slice(0, n).map(prepare);
  index = 0; answers = {};
  $('modeLabel').textContent = LABELS[which];
  show('quiz'); render();
}

function render() {
  let q = session[index];
  $('progressText').textContent = `${index + 1} / ${session.length}`;
  $('qNumber').textContent = String(index + 1).padStart(2, '0');
  $('questionText').textContent = q.question;
  $('progressBar').style.width = ((index + 1) / session.length * 100) + '%';
  $('prevBtn').disabled = index === 0;
  $('nextBtn').textContent = index === session.length - 1 ? (mode === 'exam' ? 'Natijani ko‘rish' : 'Yakunlash') : 'Keyingi →';
  $('options').innerHTML = '';
  $('feedback').className = 'feedback hidden';
  q.shown.forEach((o, i) => {
    let b = el('button', 'option');
    b.append(el('span', 'letter', 'ABCD'[i]), el('span', '', o));
    b.onclick = () => choose(i);
    $('options').appendChild(b);
  });
  if (answers[index] !== undefined) showAnswer();
  renderMap();
}

function record(q, ok, pickedText) {
  stats.answered++; if (ok) stats.correct++;
  if (!ok) {
    let m = mistakes[q.id] || (mistakes[q.id] = { id: q.id, count: 0 });
    m.count++; m.wrong = pickedText; m.last = Date.now();
  } else if (mode === 'mistakes') delete mistakes[q.id]; // xato ustida ishlab to‘g‘ri javob berilsa, ro‘yxatdan chiqadi
  save(KEY, mistakes); save(SKEY, stats); updateBadge();
}

function choose(i) {
  if (answers[index] !== undefined) return;
  let q = session[index];
  answers[index] = i;
  record(q, i === q.correctIndex, q.shown[i]);
  showAnswer(); renderMap();
}

function showAnswer() {
  let q = session[index], picked = answers[index], correct = picked === q.correctIndex;
  [...$('options').children].forEach((b, i) => {
    b.disabled = true;
    if (i === q.correctIndex) b.classList.add('correct');
    if (i === picked && !correct) b.classList.add('incorrect');
  });
  let f = $('feedback');
  f.className = 'feedback ' + (correct ? 'good' : 'bad');
  f.textContent = correct ? '✓ To‘g‘ri javob!' : '✕ Noto‘g‘ri. To‘g‘ri javob: ' + q.shown[q.correctIndex];
}

function renderMap() {
  $('mapCount').textContent = session.length + ' ta';
  $('questionMap').innerHTML = '';
  session.forEach((q, i) => {
    let b = el('button', 'map-cell', i + 1);
    if (i === index) b.classList.add('current');
    if (answers[i] !== undefined) { b.classList.add('done'); b.classList.add(answers[i] === q.correctIndex ? 'right' : 'wrong') }
    b.onclick = () => { index = i; render() };
    $('questionMap').appendChild(b);
  });
}

function finish() {
  let correct = session.reduce((n, q, i) => n + (answers[i] === q.correctIndex ? 1 : 0), 0);
  show('result');
  $('resultTitle').textContent = TITLES[mode];
  $('score').textContent = Math.round(correct / session.length * 100) + '%';
  $('resultText').textContent = `${session.length} ta savoldan ${correct} tasiga to‘g‘ri javob berdingiz. Javob berilmagan savollar: ${session.length - Object.keys(answers).length}.`;
  $('resMistakesBtn').classList.toggle('hidden', !Object.keys(mistakes).length);
}

/* ---------- Xatolarim ---------- */
function updateBadge() { $('mistakeBadge').textContent = Object.keys(mistakes).length }
function fmt(ts) { return ts ? new Date(ts).toLocaleDateString('en-GB') : '' }

function renderMistakes() {
  let items = Object.values(mistakes).filter(m => byId[m.id]).sort((a, b) => b.count - a.count || b.last - a.last);
  $('mCount').textContent = items.length;
  $('mRepeat').textContent = items.filter(m => m.count >= 2).length;
  $('mAcc').textContent = stats.answered ? Math.round(stats.correct / stats.answered * 100) + '%' : '—';
  $('mRetryBtn').disabled = !items.length;
  $('mClearBtn').disabled = !items.length;
  let list = $('mList'); list.innerHTML = '';
  if (!items.length) {
    list.appendChild(el('div', 'm-empty', 'Hozircha xato yo‘q. Test ishlang — noto‘g‘ri javoblaringiz shu yerda saqlanadi.'));
    return;
  }
  items.forEach(m => {
    let q = byId[m.id], d = el('article', 'm-item'), meta = el('div', 'm-meta');
    meta.append(el('span', '', `Savol № ${q.id} • ${fmt(m.last)}`), el('span', 'm-times', `${m.count} marta xato`));
    d.append(meta, el('h3', '', q.question), el('p', 'm-wrong', '✕ Sizning javobingiz: ' + m.wrong), el('p', 'm-right', '✓ To‘g‘ri javob: ' + q.correct));
    list.appendChild(d);
  });
}
function openMistakes() { renderMistakes(); show('mistakes') }

$('allBtn').onclick = () => start('all');
$('examBtn').onclick = () => start('exam');
$('mistakeCard').onclick = $('topMistakes').onclick = $('resMistakesBtn').onclick = openMistakes;
$('mRetryBtn').onclick = () => start('mistakes');
$('mBackBtn').onclick = $('backBtn').onclick = $('homeBtn').onclick = () => show('home');
$('mClearBtn').onclick = () => {
  if (confirm('Saqlangan barcha xatolar o‘chirilsinmi?')) { mistakes = {}; save(KEY, mistakes); updateBadge(); renderMistakes() }
};
$('prevBtn').onclick = () => { if (index > 0) { index--; render() } };
$('nextBtn').onclick = () => { if (index < session.length - 1) { index++; render() } else finish() };
$('againBtn').onclick = () => { if (mode === 'mistakes' && !Object.keys(mistakes).length) show('home'); else start(mode) };

$('totalCount').textContent = questions.length.toLocaleString('uz-UZ');
updateBadge();
