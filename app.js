/* Papo Reto — app do jovem + painel do líder (Supabase) */
(() => {
'use strict';
const CFG = window.PAPO_RETO_CONFIG || {};
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons = () => { try { lucide.createIcons(); } catch (e) {} };
const pad = n => String(n).padStart(2, '0');
const dstr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => dstr(new Date());
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dstr(d); };
const dayNum = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
const fmtDate = s => s ? s.slice(0, 10).split('-').reverse().join('/') : '—';
const fmtDateTime = s => { const d = new Date(s); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} às ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const ago = s => { if (!s) return 'nunca'; const n = dayNum(today()) - dayNum(s.slice(0, 10)); return n <= 0 ? 'hoje' : n === 1 ? 'ontem' : `há ${n} dias`; };
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

let sb = null, user = null, perfil = null, E = null, turma = null, recovering = false;
const V = { tab: 'home', step: 0, week: 1, scen: 0, ptab: 'jovens', busca: '' };
const DIAS = 28, DILEMAS = PR.scenarios.length;

// ---------- utilidades de interface ----------
let toastT;
function toast(msg) {
  $('toast-t').textContent = msg; $('toast').classList.remove('hidden');
  clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.add('hidden'), 2600);
}
function sheet(html) { $('sheet-box').innerHTML = html; $('sheet').classList.remove('hidden'); icons(); }
function closeSheet() { $('sheet').classList.add('hidden'); $('sheet-box').innerHTML = ''; }
$('sheet').addEventListener('click', e => { if (e.target.id === 'sheet' || e.target.closest('[data-close]')) closeSheet(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
const setSync = t => { $('sync').textContent = t; };
const show = id => ['boot', 'auth', 'app'].forEach(x => $(x).classList.toggle('hidden', x !== id));
const bar = (pct, cls = 'from-indigo-500 to-purple-500') =>
  `<div class="w-full bg-slate-800 h-2 rounded-full overflow-hidden"><div class="bg-gradient-to-r ${cls} h-full transition-all duration-500" style="width:${Math.max(0, Math.min(100, pct))}%"></div></div>`;

// ---------- estado do jovem ----------
function normalize(e) {
  e = (e && typeof e === 'object') ? e : {};
  const o = k => (e[k] && typeof e[k] === 'object' && !Array.isArray(e[k])) ? e[k] : {};
  const ans = o('answers');
  if (ans.riscos && !Array.isArray(ans.riscos)) ans.riscos = [ans.riscos];
  if (Array.isArray(ans.riscos) && !ans.riscos.length) delete ans.riscos;
  return {
    v: 2, answers: ans, notes: o('notes'), raiox: o('raiox'),
    done: Array.isArray(e.done) ? e.done.filter(n => Number.isInteger(n) && n >= 1 && n <= DIAS) : [],
    dayNotes: o('dayNotes'), weekNotes: o('weekNotes'), missao: o('missao'), sim: o('sim'),
    check: Object.assign({ c1: false, c2: false, sign: '', end: '' }, o('check')),
    seq: e.seq || 0, melhorSeq: e.melhorSeq || 0, ultimo: e.ultimo || '', inicio: e.inicio || today(),
    lider: e.lider || '', selos: o('selos')
  };
}
// perguntas em que dá para marcar mais de uma opção
const MULTI = { riscos: true };
const escolhas = id => { const v = E.answers[id]; return Array.isArray(v) ? v : v ? [v] : []; };
function legacyImport() {
  // traz o progresso salvo pela primeira versão (só neste aparelho)
  const done = lsGet('pr_completed_days', []);
  const answers = lsGet('pr_papo_reto_answers', {});
  if (!done.length && !Object.keys(answers).length) return false;
  const map = n => { const w = Math.ceil(n / 5), d = ((n - 1) % 5) + 1; return (w - 1) * 7 + d; };
  E.done = [...new Set(done.filter(n => n >= 1 && n <= 20).map(map))];
  E.answers = answers; E.notes = lsGet('pr_estudo_notes', {}); E.raiox = lsGet('pr_raiox', {});
  E.weekNotes = lsGet('pr_weekly_notes', {}); E.sim = lsGet('pr_sim_answers', {});
  const dn = lsGet('pr_day_notes', {}); E.dayNotes = {};
  Object.keys(dn).forEach(n => { if (+n <= 20) E.dayNotes[map(+n)] = dn[n]; });
  E.check = Object.assign(E.check, lsGet('pr_checkpoint', {}));
  try { E.inicio = localStorage.getItem('pr_start_date') || E.inicio; E.lider = localStorage.getItem('pr_leader') || ''; } catch (e) {}
  return true;
}

let saveT = null, saving = false, pending = false;
function save(now) {
  lsSet('pr2_cache_' + user.id, E);
  setSync('Salvando...');
  clearTimeout(saveT);
  saveT = setTimeout(flush, now ? 0 : 800);
}
async function flush() {
  if (saving) { pending = true; return; }
  saving = true;
  const { error } = await sb.from('pr_progresso').upsert({ user_id: user.id, estado: E, atualizado_em: new Date().toISOString() });
  saving = false;
  if (error) { setSync('Sem conexão — salvo no aparelho'); clearTimeout(saveT); saveT = setTimeout(flush, 8000); return; }
  setSync('Tudo salvo');
  if (pending) { pending = false; flush(); }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && saveT && user) { clearTimeout(saveT); flush(); } });

// ---------- contagens, sequência e selos ----------
const estudoParts = () => PR.estudo.filter(q => escolhas(q.id).length).length + (PR.raiox.every((_, i) => E.raiox[i]) ? 1 : 0);
const wid = (w, d) => (w - 1) * 7 + d;
const weekCount = w => [1, 2, 3, 4, 5, 6, 7].filter(d => E.done.includes(wid(w, d))).length;
const weekDone = w => weekCount(w) === 7;
const weekOpen = w => w === 1 || weekDone(w - 1);
const seqNow = () => (E.ultimo === today() || E.ultimo === yesterday()) ? E.seq : 0;

function registerActivity() {
  const t = today();
  if (E.ultimo === t) return;
  E.seq = E.ultimo === yesterday() ? (E.seq || 0) + 1 : 1;
  E.ultimo = t;
  E.melhorSeq = Math.max(E.melhorSeq || 0, E.seq);
}
function checkSelos() {
  const got = {
    estudo: estudoParts() === 5, sem1: weekDone(1), sem2: weekDone(2), sem3: weekDone(3), sem4: weekDone(4),
    seq7: (E.melhorSeq || 0) >= 7, dilemas: Object.keys(E.sim).length >= DILEMAS, checkpoint: E.check.c1 && E.check.c2
  };
  const novos = PR.selos.filter(s => got[s[0]] && !E.selos[s[0]]);
  novos.forEach(s => { E.selos[s[0]] = today(); });
  if (novos.length) celebrate(novos[0]);
}
function celebrate(s) {
  const w = /^sem(\d)$/.exec(s[0]);
  sheet(`<div class="text-center space-y-4 py-2">
    <div class="pop w-24 h-24 mx-auto rounded-full bg-gradient-to-tr from-amber-400 via-pink-500 to-indigo-500 p-1"><div class="w-full h-full rounded-full bg-slate-900 flex items-center justify-center"><i data-lucide="${s[3]}" class="w-10 h-10 text-amber-300"></i></div></div>
    <p class="text-xs font-bold text-amber-300">Novo selo conquistado!</p>
    <h3 class="text-2xl font-extrabold">${s[1]}</h3>
    <p class="text-sm text-slate-300">${s[2]}.</p>
    ${w ? `<button data-card="${w[1]}" class="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 text-white text-sm font-bold flex items-center justify-center gap-2"><i data-lucide="image" class="w-4 h-4"></i>Gerar cartão para os stories</button>` : ''}
    <button data-close class="w-full py-3 rounded-xl bg-slate-800 text-slate-200 text-sm font-semibold">Continuar</button></div>`);
}

// ---------- áudio (voz do navegador, a mais humana disponível) ----------
const canSpeak = 'speechSynthesis' in window;
let speakingBtn = null, vozes = [];
const VOZ = Object.assign({ nome: '', rate: 1 }, lsGet('pr2_voz', {}));
const FEM = ['francisca', 'thalita', 'leila', 'yara', 'manuela', 'giovanna', 'elza', 'brenda', 'leticia', 'luciana', 'fernanda', 'vitoria', 'raquel', 'camila', 'joana', 'maria', 'helena', 'female', 'feminina', 'mulher', 'google português do brasil', 'x-afs', 'x-pte'];
const MASC = ['antonio', 'antônio', 'daniel', 'donato', 'fabio', 'fábio', 'humberto', 'julio', 'júlio', 'nicolau', 'valerio', 'valério', 'felipe', 'ricardo', 'male', 'masculin', 'x-ptd', 'x-ptc'];
function notaVoz(v) {
  const n = (v.name + ' ' + v.voiceURI).toLowerCase(); let s;
  if (/pt[-_]br/i.test(v.lang)) s = 100; else if (/^pt/i.test(v.lang)) s = 30; else return -1;
  if (/natural|neural|online|enhanced|premium|aprimorad|network|wavenet/.test(n)) s += 60;
  if (FEM.some(f => n.includes(f))) s += 35;
  if (MASC.some(m => n.includes(m))) s -= 80;
  if (/google/.test(n)) s += 15;
  if (/francisca/.test(n)) s += 10;
  if (/compact|eloquence|espeak/.test(n)) s -= 40;
  return s;
}
function carregarVozes() {
  if (!canSpeak) return;
  vozes = speechSynthesis.getVoices().map(v => ({ v, n: notaVoz(v) })).filter(x => x.n >= 0).sort((a, b) => b.n - a.n).map(x => x.v);
}
if (canSpeak) { carregarVozes(); speechSynthesis.addEventListener('voiceschanged', carregarVozes); }
const vozAtual = () => vozes.find(v => v.name === VOZ.nome) || vozes[0] || null;
function pararFala() {
  if (!canSpeak) return;
  speechSynthesis.cancel();
  if (speakingBtn) speakingBtn.classList.remove('text-indigo-300');
  speakingBtn = null;
}
// fala em frases curtas: soa mais natural (pausas) e evita o corte do Chrome em textos longos
function falar(text, btn, onEnd) {
  const frases = String(text).replace(/\s+/g, ' ').split(/(?<=[.!?;:]["”']?)\s+/).filter(Boolean);
  const voz = vozAtual();
  frases.forEach((f, i) => {
    const t = f.trim(); if (!t) return;
    const u = new SpeechSynthesisUtterance(t);
    u.lang = voz ? voz.lang : 'pt-BR'; if (voz) u.voice = voz;
    u.rate = VOZ.rate; u.pitch = 1.04; u.volume = 1;
    if (i === frases.length - 1) u.onend = u.onerror = () => { if (speakingBtn === btn) pararFala(); if (onEnd) onEnd(); };
    speechSynthesis.speak(u);
  });
  // alguns Android pausam a fila sozinhos; este empurrão mantém a fala andando
  const keep = setInterval(() => { if (!speechSynthesis.speaking) return clearInterval(keep); if (speechSynthesis.paused) speechSynthesis.resume(); }, 4000);
}
// áudios gravados com a voz "Dora" (iguais em qualquer aparelho); a voz do aparelho só entra se o áudio falhar
const AUDIO_V = 1;
const FALAS = PR.falas();
let player = null;
function pararTudo() { if (player) { player.pause(); player = null; } pararFala(); }
function speak(id, btn) {
  const was = speakingBtn === btn;
  pararTudo();
  if (was) return;
  speakingBtn = btn; btn.classList.add('text-indigo-300');
  const fim = () => { if (speakingBtn === btn) { btn.classList.remove('text-indigo-300'); speakingBtn = null; } player = null; };
  const a = new Audio(`audio/${id}.mp3?v=${AUDIO_V}`);
  a.playbackRate = VOZ.rate; a.preservesPitch = true;
  a.onended = fim;
  let caiu = false;
  const reserva = () => {
    if (caiu) return; caiu = true; player = null;
    if (canSpeak && FALAS[id]) { if (!vozes.length) carregarVozes(); falar(FALAS[id], btn); } else fim();
  };
  a.onerror = reserva;
  player = a;
  a.play().catch(err => { if (err && err.name === 'NotAllowedError') fim(); else reserva(); });
}
const ouvirBtn = (id, label = 'Ouvir') => FALAS[id]
  ? `<button data-speak="${esc(id)}" aria-label="Ouvir em voz alta" class="min-h-[40px] px-3 rounded-lg bg-slate-800/80 text-slate-300 text-xs font-semibold inline-flex items-center gap-1.5"><i data-lucide="volume-2" class="w-4 h-4"></i>${label}</button>` : '';

// ---------- cartão para stories ----------
function wrapLines(ctx, text, max) {
  const words = text.split(' '), lines = []; let line = '';
  words.forEach(w => { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > max && line) { lines.push(line); line = w; } else line = t; });
  if (line) lines.push(line); return lines;
}
async function makeCard(w) {
  const wk = PR.weeks[w - 1];
  const verse = { 1: PR.weeks[0].days[3], 2: PR.weeks[1].days[0], 3: PR.weeks[2].days[1], 4: PR.weeks[3].days[4] }[w];
  try { await document.fonts.ready; } catch (e) {}
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 1080, 1920);
  g.addColorStop(0, '#1e1b4b'); g.addColorStop(.55, '#3b0764'); g.addColorStop(1, '#0f172a');
  x.fillStyle = g; x.fillRect(0, 0, 1080, 1920);
  x.fillStyle = 'rgba(129,140,248,.18)'; x.beginPath(); x.arc(900, 320, 300, 0, 7); x.fill();
  x.fillStyle = 'rgba(236,72,153,.14)'; x.beginPath(); x.arc(140, 1600, 260, 0, 7); x.fill();
  x.fillStyle = '#c7d2fe'; x.font = '700 44px "Plus Jakarta Sans", sans-serif'; x.fillText('DESAFIO 28 DIAS', 100, 260);
  x.fillStyle = '#ffffff'; x.font = '800 104px "Plus Jakarta Sans", sans-serif';
  x.fillText(`Semana ${w}`, 100, 400); x.fillText('concluída!', 100, 520);
  x.fillStyle = '#e9d5ff'; x.font = '600 52px "Plus Jakarta Sans", sans-serif';
  wrapLines(x, wk.title, 880).forEach((l, i) => x.fillText(l, 100, 640 + i * 66));
  x.fillStyle = '#f8fafc'; x.font = 'italic 500 60px "Plus Jakarta Sans", sans-serif';
  const vl = wrapLines(x, `"${verse[1]}"`, 880);
  vl.forEach((l, i) => x.fillText(l, 100, 960 + i * 84));
  x.fillStyle = '#a5b4fc'; x.font = '700 44px "Plus Jakarta Sans", sans-serif';
  x.fillText('— ' + verse[0], 100, 960 + vl.length * 84 + 50);
  x.fillStyle = '#ffffff'; x.font = '800 56px "Plus Jakarta Sans", sans-serif'; x.fillText('Papo Reto', 100, 1780);
  x.fillStyle = '#94a3b8'; x.font = '500 36px "Plus Jakarta Sans", sans-serif'; x.fillText('Coração preparado, propósito firmado', 100, 1835);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  const file = new File([blob], `papo-reto-semana-${w}.png`, { type: 'image/png' });
  const url = URL.createObjectURL(blob);
  const canShare = navigator.canShare && navigator.canShare({ files: [file] });
  sheet(`<div class="space-y-4">
    <h3 class="font-bold text-lg">Seu cartão da Semana ${w}</h3>
    <img src="${url}" alt="Cartão da Semana ${w} concluída" class="w-full max-w-[260px] mx-auto rounded-xl border border-slate-700">
    <div class="flex gap-2">
      ${canShare ? `<button id="card-share" class="flex-1 py-3 rounded-xl bg-indigo-600 text-white text-sm font-bold">Compartilhar</button>` : ''}
      <a href="${url}" download="papo-reto-semana-${w}.png" class="flex-1 py-3 rounded-xl bg-slate-800 text-slate-200 text-sm font-semibold text-center">Baixar imagem</a>
    </div>
    <button data-close class="w-full py-3 rounded-xl text-slate-400 text-sm">Fechar</button></div>`);
  const b = $('card-share');
  if (b) b.addEventListener('click', async () => { try { await navigator.share({ files: [file], title: 'Papo Reto' }); } catch (e) {} });
}

// ---------- navegação ----------
function tabsList() {
  const t = [['home', 'home', 'Início'], ['estudo', 'heart-pulse', 'Estudo'], ['trilha', 'calendar', 'Trilha'], ['dilemas', 'gamepad-2', 'Dilemas'], ['resumo', 'clipboard-check', 'Resumo']];
  if (perfil && perfil.papel === 'lider') t.push(['painel', 'layout-dashboard', 'Painel']);
  return t;
}
function buildNav() {
  const t = tabsList();
  $('nav').style.gridTemplateColumns = `repeat(${t.length},minmax(0,1fr))`;
  $('nav').innerHTML = t.map(([id, ic, l]) =>
    `<button data-go="${id}" class="flex flex-col items-center justify-center min-h-[48px] text-slate-400 transition-colors"><i data-lucide="${ic}" class="w-5 h-5"></i><span class="text-[11px] font-medium mt-0.5">${l}</span></button>`).join('');
}
function go(id) {
  if (!tabsList().some(t => t[0] === id)) id = 'home';
  V.tab = id;
  pararTudo();
  document.querySelectorAll('#nav [data-go]').forEach(b => {
    const on = b.dataset.go === id;
    b.classList.toggle('text-indigo-400', on); b.classList.toggle('text-slate-400', !on);
  });
  render();
  if (location.hash.slice(1) !== id) { try { history.replaceState(null, '', '#' + id); } catch (e) {} }
  window.scrollTo({ top: 0 });
}
function render() {
  const s = seqNow(), chip = $('streak-chip');
  chip.classList.toggle('hidden', !s); chip.classList.toggle('flex', !!s);
  chip.querySelector('span').textContent = s;
  ({ home: renderHome, estudo: renderEstudo, trilha: renderTrilha, dilemas: renderDilemas, resumo: renderResumo, painel: renderPainel })[V.tab]();
  icons();
}
const head = (ic, cor, t, sub) => `<div class="border-b border-slate-800 pb-3 mb-4"><h2 class="font-bold text-lg text-slate-100 flex items-center gap-2"><i data-lucide="${ic}" class="w-5 h-5 ${cor}"></i>${t}</h2><p class="text-xs text-slate-400">${sub}</p></div>`;

// ---------- INÍCIO ----------
function renderHome() {
  const st = estudoParts(), tr = E.done.length, nome = (perfil.nome || '').split(' ')[0];
  const nextWeek = [1, 2, 3, 4].find(w => !weekDone(w));
  const tj = turma && turma.jovens ? turma : null;
  $('main').innerHTML = `<div class="space-y-5 fade">
    <div class="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-900/40 via-purple-900/30 to-slate-900 p-6 border border-indigo-500/20 shadow-xl">
      <div class="absolute -right-10 -bottom-10 w-36 h-36 bg-indigo-500/10 rounded-full blur-2xl"></div>
      <div class="relative space-y-3">
        <span class="px-3 py-1 text-xs font-semibold rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 inline-block">Sem sermão • 100% sincero</span>
        <h1 class="text-2xl font-bold tracking-tight text-white">${nome ? esc(nome) + ', bora' : 'Bora'} conversar antes de namorar?</h1>
        <p class="text-sm text-slate-300 leading-relaxed">Um guia leve, sem pressão e direto ao ponto para você trocar uma ideia com Deus sobre o seu coração.</p>
        <div class="pt-2 flex flex-wrap gap-2">
          <button data-go="estudo" class="flex-1 min-w-[130px] bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-semibold py-3 px-4 rounded-xl text-sm flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/25 active:scale-95 transition"><i data-lucide="compass" class="w-4 h-4"></i>${st ? 'Continuar estudo' : 'Começar estudo'}</button>
          <button data-go="trilha" class="flex-1 min-w-[130px] bg-slate-800 text-slate-200 font-semibold py-3 px-4 rounded-xl text-sm flex items-center justify-center gap-2 border border-slate-700 active:scale-95 transition"><i data-lucide="calendar" class="w-4 h-4"></i>${nextWeek ? `Semana ${nextWeek}` : 'Desafio feito!'}</button>
        </div>
      </div>
    </div>

    <div class="bg-slate-900/90 rounded-2xl p-5 border border-slate-800 space-y-4">
      <div class="flex items-center justify-between">
        <h2 class="font-bold text-sm text-slate-200 flex items-center gap-2"><i data-lucide="trophy" class="w-5 h-5 text-amber-400"></i>Seu progresso</h2>
        <span class="text-xs font-bold text-orange-300 flex items-center gap-1"><i data-lucide="flame" class="w-4 h-4"></i>${seqNow()} ${seqNow() === 1 ? 'dia seguido' : 'dias seguidos'}</span>
      </div>
      <div><div class="flex justify-between text-xs text-slate-400 mb-1.5"><span>Estudo Papo Reto</span><span>${st} de 5 partes</span></div>${bar(st / 5 * 100, 'from-sky-400 to-indigo-500')}</div>
      <div><div class="flex justify-between text-xs text-slate-400 mb-1.5"><span>Desafio 28 dias</span><span>${tr} de 28 dias</span></div>${bar(tr / 28 * 100)}</div>
      <div><div class="flex justify-between text-xs text-slate-400 mb-1.5"><span>Dilemas</span><span>${Object.keys(E.sim).length} de ${DILEMAS}</span></div>${bar(Object.keys(E.sim).length / DILEMAS * 100, 'from-pink-500 to-rose-500')}</div>
    </div>

    ${tj ? `<div class="rounded-2xl p-5 border border-emerald-500/20 bg-gradient-to-br from-emerald-950/30 to-slate-900 space-y-3">
      <h2 class="font-bold text-sm text-emerald-200 flex items-center gap-2"><i data-lucide="users" class="w-4 h-4"></i>A turma junta</h2>
      <p class="text-3xl font-extrabold text-white">${tj.dias} <span class="text-base font-semibold text-slate-300">dias do desafio já feitos</span></p>
      ${bar(tj.dias / (tj.jovens * 28) * 100, 'from-emerald-400 to-teal-500')}
      <p class="text-xs text-slate-400">${tj.jovens} ${tj.jovens === 1 ? 'jovem' : 'jovens'} na jornada. Ninguém aparece por nome.</p>
    </div>` : ''}

    <div class="bg-slate-900/90 rounded-2xl p-5 border border-slate-800 space-y-3">
      <h2 class="font-bold text-sm text-slate-200 flex items-center gap-2"><i data-lucide="award" class="w-4 h-4 text-amber-400"></i>Seus selos <span class="text-xs text-slate-500 font-medium">${Object.keys(E.selos).length} de ${PR.selos.length}</span></h2>
      <div class="grid grid-cols-4 gap-2">${PR.selos.map(s => { const on = E.selos[s[0]]; return `
        <button data-selo="${s[0]}" class="flex flex-col items-center gap-1.5 p-2 rounded-xl ${on ? 'bg-amber-500/10' : 'bg-slate-950'} border ${on ? 'border-amber-500/30' : 'border-slate-800'}">
          <span class="w-10 h-10 rounded-full flex items-center justify-center ${on ? 'bg-gradient-to-tr from-amber-400 to-pink-500 text-white' : 'bg-slate-800 text-slate-600'}"><i data-lucide="${on ? s[3] : 'lock'}" class="w-5 h-5"></i></span>
          <span class="text-[11px] leading-tight text-center ${on ? 'text-amber-100' : 'text-slate-500'}">${s[1]}</span></button>`; }).join('')}</div>
    </div>

    <div class="rounded-2xl p-5 border border-amber-500/20 bg-amber-950/10 space-y-3">
      <h2 class="font-bold text-sm text-amber-200 flex items-center gap-2"><i data-lucide="handshake" class="w-4 h-4"></i>Combinado</h2>
      <p class="text-sm text-slate-300 leading-relaxed"><strong class="text-slate-100">Zero pressão e zero medo.</strong> Ninguém aqui quer te julgar, dar sermão ou proibir você de gostar de alguém. Ter sentimentos e querer namorar é super normal e foi criado por Deus!</p>
      <p class="text-sm text-slate-300 leading-relaxed"><strong class="text-slate-100">Faça sozinho(a) e seja 100% sincero(a).</strong> Não combine respostas com ninguém. Não escreva o que você acha que o líder ou seus pais querem ler. Deus já conhece você por inteiro (Salmos 139:1-2).</p>
      <p class="text-sm text-slate-300 leading-relaxed"><strong class="text-slate-100">Suas respostas são suas.</strong> Os líderes veem só quanto você avançou. O que você escreve só chega até eles se você tocar em "Enviar para meu líder".</p>
    </div>

    <figure class="p-5 rounded-2xl bg-gradient-to-r from-slate-900 to-indigo-950/40 border border-slate-800 text-center space-y-2">
      <i data-lucide="quote" class="w-6 h-6 text-indigo-400 mx-auto opacity-60"></i>
      <blockquote class="text-sm text-slate-300 italic leading-relaxed">"Acima de tudo, guarde o seu coração, pois dele depende toda a sua vida."</blockquote>
      <figcaption class="text-xs font-semibold text-indigo-400">— Provérbios 4:23</figcaption>
    </figure></div>`;
}

// ---------- ESTUDO ----------
const stepNames = ['Motivação', 'Tempo', 'Riscos', 'Terreno', 'Raio-X', 'Oração'];
const verseBox = v => `<blockquote class="p-3 bg-slate-950 rounded-xl border border-slate-800/80 text-sm text-indigo-200 italic leading-relaxed">"${v[0]}" <span class="not-italic text-xs font-semibold text-indigo-400 whitespace-nowrap">— ${v[1]}</span></blockquote>`;
function estudoNav(label) {
  return `<div class="flex items-center justify-between pt-4 border-t border-slate-800">
    ${V.step > 0 ? `<button data-step="${V.step - 1}" class="px-4 py-3 rounded-xl bg-slate-800 text-slate-300 text-sm font-medium">Voltar</button>` : '<span></span>'}
    <button data-step="${V.step + 1}" class="px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold shadow-lg shadow-indigo-600/30">${label}</button></div>`;
}
function diagnose() {
  const a = E.answers, r = E.raiox;
  const nao = PR.raiox.filter((_, i) => r[i] === 'nao').length, pensar = PR.raiox.filter((_, i) => r[i] === 'pensar').length;
  let d = { title: 'Coração em amadurecimento', desc: 'Você demonstra desejo de acertar, mas ainda precisa cuidar de algumas áreas e dar tempo para o crescimento diário.', color: 'text-indigo-300 bg-indigo-500/10 border-indigo-500/30' };
  if (a.motivacao === 'carencia' || a.tempo === 'ansioso' || nao >= 2)
    d = { title: 'Alerta de vazio & pressa', desc: 'Atenção com a tendência de buscar no namoro a aprovação ou a paz que só Deus pode dar. Fortaleça primeiro a sua fé e o diálogo em casa.', color: 'text-amber-300 bg-amber-500/10 border-amber-500/30' };
  else if (a.motivacao === 'proposito' && a.tempo === 'paz' && nao === 0 && pensar <= 1)
    d = { title: 'Coração firme & tranquilo', desc: 'Você busca um relacionamento com base sólida em Deus, sem pressa e focado no propósito real. Continue guardando o coração e andando na luz.', color: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30' };
  const tips = [];
  const rt = { fe: 'Proteja seu tempo com Deus: oração e Bíblia antes do celular.', limites: 'Defina limites claros agora — a Semana 3 do desafio te ajuda nisso.', isolamento: 'Abra o jogo com seus pais ou líder; nada escondido (Semana 4).', foco: 'Mantenha estudos, sonhos e dons no lugar deles.', feridas: 'Trabalhe ciúmes e inseguranças com a Palavra (Semana 2).' };
  escolhas('riscos').forEach(r => { if (rt[r]) tips.push(rt[r]); });
  if (r[1] && r[1] !== 'sim') tips.push('Treine uma conversa franca com seus pais ou líder — a aba Resumo traz um jeito simples de começar.');
  if (r[2] && r[2] !== 'sim') tips.push('Anote na Semana 3 os limites que você quer estabelecer desde já.');
  if (a.terreno === 'precisa_cuidar') tips.push('Comece preparando o terreno: fé, caráter, estudos e relação com seus pais.');
  tips.push('Faça o Desafio de 28 dias orando antes de abrir a Bíblia.');
  d.tips = tips; return d;
}
function renderEstudo() {
  const steps = `<div class="flex gap-1.5 mb-4">${stepNames.map((n, i) => `<button data-step="${i}" aria-label="Parte ${i + 1}: ${n}" class="flex-1 min-h-[44px] flex flex-col justify-center gap-1">
      <span class="block h-1.5 rounded-full ${i < V.step ? 'bg-indigo-500' : i === V.step ? 'bg-indigo-300' : 'bg-slate-800'}"></span>
      <span class="text-[11px] ${i === V.step ? 'text-indigo-300 font-semibold' : 'text-slate-500'}">${n}</span></button>`).join('')}</div>`;
  let h = '';
  if (V.step < 4) {
    const q = PR.estudo[V.step], sels = escolhas(q.id), multi = !!MULTI[q.id];
    h = `<article class="bg-slate-900 rounded-2xl p-5 border border-slate-800 space-y-4 fade">
      <div class="flex items-center justify-between"><p class="text-xs text-slate-400 font-semibold">Parte ${V.step + 1} de 5</p>${ouvirBtn('estudo-' + (V.step + 1))}</div>
      <h3 class="font-bold text-xl text-slate-100 leading-tight">${q.title}</h3>
      ${q.verses.map(verseBox).join('')}
      <p class="text-sm text-slate-300 leading-relaxed">${q.text}</p>
      ${q.risks ? `<ul class="space-y-2">${q.risks.map(r => `<li class="p-3 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-300 leading-relaxed"><strong class="text-slate-100">${r[0]}:</strong> ${r[1]}</li>`).join('')}</ul>` : ''}
      <p class="text-sm text-slate-100 font-semibold pt-1">${q.ask}</p>
      ${multi ? '<p class="text-xs text-indigo-300 -mt-2">Pode marcar mais de uma opção.</p>' : ''}
      <div class="space-y-2" role="${multi ? 'group' : 'radiogroup'}">${q.options.map(([t, l]) => { const on = sels.includes(t); return `<button role="${multi ? 'checkbox' : 'radio'}" aria-checked="${on}" data-pick="${q.id}|${t}" class="w-full text-left p-3.5 rounded-xl border text-sm transition flex items-center justify-between gap-3 ${on ? 'bg-indigo-600/20 border-indigo-500 text-indigo-100' : 'bg-slate-950 hover:bg-slate-800/50 border-slate-800 text-slate-300'}">
          <span>${l}</span>${on ? `<i data-lucide="${multi ? 'square-check' : 'check-circle-2'}" class="w-5 h-5 text-indigo-400 shrink-0"></i>` : `<span class="w-5 h-5 ${multi ? 'rounded-md' : 'rounded-full'} border border-slate-700 shrink-0"></span>`}</button>`; }).join('')}</div>
      <label class="block text-xs text-slate-400">Escreva com suas palavras (só você vê)
        <textarea data-field="notes|${q.id}" rows="4" placeholder="Seja sincero(a)..." class="inp mt-1 resize-y">${esc(E.notes[q.id])}</textarea></label>
      ${estudoNav('Próximo')}</article>`;
  } else if (V.step === 4) {
    h = `<article class="bg-slate-900 rounded-2xl p-5 border border-slate-800 space-y-4 fade">
      <p class="text-xs text-slate-400 font-semibold">Parte 5 de 5</p>
      <div class="flex items-center justify-between gap-2"><h3 class="font-bold text-xl text-slate-100 leading-tight">Raio-X da sinceridade</h3>${ouvirBtn('raiox')}</div>
      <p class="text-sm text-slate-300">Responda diante de Deus.</p>
      ${PR.raiox.map((q, i) => `<div class="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
        <p class="text-sm text-slate-200 leading-relaxed">${q}</p>
        <div class="grid grid-cols-3 gap-1.5">${PR.raioxOpts.map(([v, l]) => `<button data-rx="${i}|${v}" aria-pressed="${E.raiox[i] === v}" class="min-h-[44px] px-2 rounded-lg text-xs font-semibold border transition ${E.raiox[i] === v ? (v === 'sim' ? 'bg-emerald-600/25 border-emerald-500 text-emerald-200' : v === 'nao' ? 'bg-rose-600/20 border-rose-500 text-rose-200' : 'bg-amber-500/20 border-amber-500 text-amber-200') : 'bg-slate-900 border-slate-800 text-slate-400'}">${l}</button>`).join('')}</div></div>`).join('')}
      ${estudoNav('Ver meu resultado')}</article>`;
  } else {
    const d = diagnose();
    h = `<article class="bg-slate-900 rounded-2xl p-6 border border-indigo-500/30 space-y-5 fade">
      <div class="text-center space-y-2">
        <span class="w-14 h-14 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center mx-auto border border-indigo-500/40"><i data-lucide="sparkles" class="w-7 h-7"></i></span>
        <span class="inline-block px-3 py-1 rounded-full text-xs font-bold border ${d.color}">Resultado do estudo</span>
        <h3 class="text-xl font-extrabold text-slate-100">${d.title}</h3>
        <p class="text-sm text-slate-300 leading-relaxed">${d.desc}</p>
      </div>
      <div class="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
        <h4 class="font-bold text-sm text-slate-200 flex items-center gap-1.5"><i data-lucide="compass" class="w-4 h-4 text-indigo-400"></i>Próximos passos</h4>
        <ul class="space-y-1.5 text-sm text-slate-300 list-disc pl-5">${d.tips.map(t => `<li>${t}</li>`).join('')}</ul></div>
      <div class="p-4 rounded-xl bg-gradient-to-br from-slate-950 to-indigo-950/40 border border-indigo-500/20 space-y-2">
        <div class="flex items-center justify-between gap-2"><h4 class="font-bold text-sm text-indigo-200 flex items-center gap-1.5"><i data-lucide="hand-heart" class="w-4 h-4"></i>Oração final</h4>${ouvirBtn('oracao-estudo')}</div>
        <p class="text-xs text-slate-400">Faça do seu jeito, com sinceridade.</p>
        <p class="text-sm text-slate-300 italic leading-relaxed">"${PR.oracaoEstudo}"</p></div>
      <div class="flex flex-col gap-2">
        <button data-go="trilha" class="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 text-white text-sm font-bold shadow-lg shadow-indigo-500/25">Ir para o Desafio de 28 dias</button>
        <button data-step="0" class="w-full py-3 rounded-xl bg-slate-800 text-slate-300 text-sm font-semibold">Rever minhas respostas</button>
      </div></article>`;
  }
  $('main').innerHTML = head('heart-pulse', 'text-indigo-400', 'Estudo Papo Reto', 'Conversa franca, sem pressão. Só você vê suas respostas.') + steps + h;
}

// ---------- TRILHA ----------
function renderTrilha() {
  const w = PR.weeks[V.week - 1], open = weekOpen(V.week);
  const tabs = `<div class="grid grid-cols-4 gap-1.5 bg-slate-900 p-1.5 rounded-2xl border border-slate-800 mb-4">${PR.weeks.map(x => {
    const on = x.id === V.week, lock = !weekOpen(x.id);
    return `<button data-week="${x.id}" class="min-h-[48px] rounded-xl text-sm font-semibold transition ${on ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400'}">
      <span class="flex items-center justify-center gap-1">${lock ? '<i data-lucide="lock" class="w-3.5 h-3.5"></i>' : weekDone(x.id) ? '<i data-lucide="check" class="w-3.5 h-3.5"></i>' : ''}Sem ${x.id}</span>
      <span class="block text-[11px] font-medium ${on ? 'text-indigo-100' : 'text-slate-500'}">${weekCount(x.id)}/7</span></button>`; }).join('')}</div>`;
  const intro = `<div class="bg-gradient-to-br from-slate-900 to-indigo-950/50 p-5 rounded-2xl border border-indigo-500/20 space-y-3">
    <div class="flex items-center justify-between gap-2"><p class="text-xs font-bold text-indigo-300">Semana ${w.id} • 7 dias</p>${ouvirBtn('semana-' + w.id)}</div>
    <h3 class="text-xl font-bold text-slate-100 leading-tight">${w.title}</h3>
    <p class="text-sm text-slate-400 -mt-1">${w.sub}</p>
    <p class="text-sm text-slate-300 leading-relaxed"><strong class="text-slate-100">Ideia central:</strong> ${w.idea}</p>
    <div class="pt-3 border-t border-slate-800 flex gap-2 text-sm text-indigo-200 leading-relaxed">
      <i data-lucide="target" class="w-5 h-5 text-indigo-400 shrink-0 mt-0.5"></i><p><strong>Missão prática:</strong> ${w.mission}</p></div></div>`;
  if (!open) {
    $('main').innerHTML = head('calendar', 'text-purple-400', 'Desafio 28 dias', 'Leituras curtas e missões práticas para ouvir a voz de Deus.') + tabs + `<div class="space-y-4 fade">${intro}
      <div class="p-6 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-3">
        <i data-lucide="lock" class="w-8 h-8 text-slate-500 mx-auto"></i>
        <p class="text-sm text-slate-300">Esta semana libera quando você concluir os 7 dias da Semana ${w.id - 1}.</p>
        <button data-week="${w.id - 1}" class="px-5 py-3 rounded-xl bg-indigo-600 text-white text-sm font-bold">Ir para a Semana ${w.id - 1}</button></div></div>`;
    return;
  }
  const dayCard = (d, titulo, corpo, note, ph, extra = '') => {
    const id = wid(w.id, d), ok = E.done.includes(id);
    return `<div class="rounded-2xl p-4 border space-y-3 transition ${ok ? 'border-emerald-500/30 bg-emerald-950/10' : 'bg-slate-900 border-slate-800/80'}">
      <label class="flex items-center gap-3 cursor-pointer min-h-[44px]">
        <input type="checkbox" data-day="${id}" ${ok ? 'checked' : ''} class="w-6 h-6 rounded-md shrink-0">
        <span class="flex-1 font-bold text-sm ${ok ? 'line-through text-slate-400' : 'text-slate-200'}">${titulo}</span>
        ${ok ? '<span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">Feito</span>' : ''}</label>
      ${corpo}
      <textarea data-field="${note}" rows="${d >= 6 ? 4 : 2}" placeholder="${ph}" class="inp resize-y">${esc(note.split('|').reduce((o, k) => (o || {})[k], E))}</textarea>${extra}</div>`;
  };
  const days = w.days.map(([ref, v], i) => dayCard(i + 1, `Dia ${i + 1}: ${ref}`,
    `<div class="flex items-start gap-2"><p class="flex-1 text-sm text-slate-400 italic bg-slate-950/50 p-3 rounded-xl border border-slate-800/50">"${v}"</p>${ouvirBtn(`dia-${w.id}-${i + 1}`, '')}</div>
     <p class="text-xs text-slate-500">Leia o trecho inteiro na sua Bíblia: ${ref}.</p>`,
    `dayNotes|${wid(w.id, i + 1)}`, 'O que Deus falou com você nesta leitura?')).join('');
  const missao = dayCard(6, 'Dia 6: Missão prática', `<div class="flex items-start gap-2"><p class="flex-1 text-sm text-indigo-200 leading-relaxed">${w.mission}</p>${ouvirBtn('missao-' + w.id, '')}</div>`, `missao|${w.id}`, 'Como foi cumprir a missão?');
  const reflexao = dayCard(7, 'Dia 7: Reflexão da semana', `<div class="flex items-start gap-2"><p class="flex-1 text-sm text-purple-200 font-semibold leading-relaxed">${w.q}</p>${ouvirBtn('reflexao-' + w.id, '')}</div>`, `weekNotes|week_${w.id}`, 'Escreva com sinceridade...',
    weekDone(w.id) ? `<button data-card="${w.id}" class="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 text-white text-sm font-bold flex items-center justify-center gap-2"><i data-lucide="image" class="w-4 h-4"></i>Gerar cartão para os stories</button>` : '');
  $('main').innerHTML = head('calendar', 'text-purple-400', 'Desafio 28 dias', 'Leituras curtas e missões práticas para ouvir a voz de Deus.') + tabs +
    `<div class="space-y-4 fade">${intro}${days}${missao}${reflexao}
    ${w.id < 4 ? `<button data-week="${w.id + 1}" class="w-full py-3 rounded-xl bg-slate-800 text-slate-200 text-sm font-semibold">Ir para a Semana ${w.id + 1}</button>`
      : `<button data-go="resumo" class="w-full py-3 rounded-xl bg-emerald-600 text-white text-sm font-bold">Ir para o Checkpoint final</button>`}</div>`;
}
function toggleDay(id, el) {
  const d = ((id - 1) % 7) + 1, w = Math.ceil(id / 7);
  const i = E.done.indexOf(id);
  if (i > -1) { E.done.splice(i, 1); save(); render(); return; }
  if (d === 7 && !(E.weekNotes['week_' + w] || '').trim()) { el.checked = false; toast('Escreva sua reflexão antes de concluir o dia 7.'); return; }
  E.done.push(id); registerActivity(); checkSelos(); save(); render();
}

// ---------- DILEMAS ----------
function renderDilemas() {
  const sc = PR.scenarios[V.scen], chosen = E.sim[sc.id];
  const col = { success: 'bg-emerald-950/40 border-emerald-500/30 text-emerald-200', warning: 'bg-amber-950/40 border-amber-500/30 text-amber-200', danger: 'bg-rose-950/40 border-rose-500/30 text-rose-200' };
  const t = turma && turma.dilemas && turma.dilemas[sc.id];
  const tot = t ? Object.values(t).reduce((a, b) => a + b, 0) : 0;
  const dots = `<div class="flex gap-1.5 justify-center mb-4">${PR.scenarios.map((s, i) => `<button data-scen="${i}" aria-label="Dilema ${i + 1}" class="w-8 h-8 rounded-full text-xs font-bold border ${i === V.scen ? 'bg-pink-600 border-pink-500 text-white' : E.sim[s.id] !== undefined ? 'bg-pink-500/15 border-pink-500/40 text-pink-200' : 'bg-slate-900 border-slate-800 text-slate-500'}">${i + 1}</button>`).join('')}</div>`;
  $('main').innerHTML = head('gamepad-2', 'text-pink-400', 'E se fosse com você?', 'Simule escolhas reais e veja o que a Bíblia diz.') + dots + `
    <article class="bg-slate-900 rounded-2xl p-5 border border-slate-800 space-y-4 fade">
      <div class="flex items-center justify-between text-xs text-slate-400 font-semibold"><span>Dilema ${V.scen + 1} de ${DILEMAS}</span><span class="text-pink-400">Situação real</span></div>
      <div class="flex items-center justify-between gap-2"><h3 class="font-bold text-xl text-slate-100">${sc.title}</h3>${ouvirBtn('dilema-' + sc.id)}</div>
      <p class="p-3.5 bg-slate-950 rounded-xl border border-slate-800 text-sm text-slate-300 leading-relaxed">${sc.situation}</p>
      <p class="text-sm font-bold text-slate-300">O que você faria?</p>
      <div class="space-y-2">${sc.choices.map((c, i) => {
        const pct = tot ? Math.round((t[i] || 0) / tot * 100) : null;
        return `<button data-choose="${sc.id}|${i}" class="relative overflow-hidden w-full text-left p-3.5 rounded-xl border text-sm transition ${chosen === i ? 'bg-pink-600/20 border-pink-500 text-pink-100' : 'bg-slate-950 hover:bg-slate-800/50 border-slate-800 text-slate-300'}">
          ${chosen !== undefined && pct !== null ? `<span class="absolute inset-y-0 left-0 bg-white/5" style="width:${pct}%"></span>` : ''}
          <span class="relative flex justify-between gap-3"><span>${c[0]}</span>${chosen !== undefined && pct !== null ? `<span class="font-bold text-xs whitespace-nowrap">${pct}%</span>` : ''}</span></button>`; }).join('')}</div>
      ${chosen !== undefined ? `<div class="p-4 rounded-xl border text-sm leading-relaxed space-y-1.5 ${col[sc.choices[chosen][2]]}">
        <div class="flex items-center justify-between gap-2"><p class="font-bold flex items-center gap-1.5"><i data-lucide="${sc.choices[chosen][2] === 'success' ? 'check-circle' : 'alert-triangle'}" class="w-4 h-4"></i>Feedback bíblico</p>${ouvirBtn(`dilema-${sc.id}-${chosen}`, '')}</div>
        <p>${sc.choices[chosen][1]}</p></div>
        <p class="text-xs text-slate-500">${tot ? `As porcentagens mostram o que a turma escolheu (${tot} respostas, sem nomes).` : 'Quando 3 ou mais jovens responderem, você vê o que a turma escolheu.'}</p>` : ''}
      <div class="flex items-center justify-between pt-3 border-t border-slate-800">
        <button data-scen="${V.scen - 1}" ${V.scen === 0 ? 'disabled' : ''} class="px-4 py-3 rounded-xl bg-slate-800 text-slate-300 text-sm font-medium disabled:opacity-40">Anterior</button>
        ${V.scen < DILEMAS - 1 ? `<button data-scen="${V.scen + 1}" class="px-5 py-3 rounded-xl bg-pink-600 hover:bg-pink-500 text-white text-sm font-bold">Próximo dilema</button>`
          : `<button data-go="resumo" class="px-5 py-3 rounded-xl bg-emerald-600 text-white text-sm font-bold">Ir para o resumo</button>`}
      </div></article>`;
}

// ---------- RESUMO / ENVIO AO LÍDER ----------
const optLabel = (q, t) => { const ts = Array.isArray(t) ? t : t ? [t] : []; const ls = ts.map(x => (q.options.find(o => o[0] === x) || [])[1]).filter(Boolean); return ls.length ? ls.join('; ') : '—'; };
const partes = [
  ['progresso', 'Meu progresso', true], ['escolhas', 'Minhas escolhas no estudo', true], ['palavras', 'O que escrevi no estudo', false],
  ['raiox', 'Raio-X da sinceridade', true], ['semanas', 'Minhas reflexões das semanas', false], ['checkpoint', 'Checkpoint final', true]
];
function buildText(sel, msg) {
  const L = [`PAPO RETO — ${perfil.nome || ''}`.trim()];
  if (msg) L.push('', 'Mensagem:', msg);
  if (sel.progresso) L.push('', 'PROGRESSO', `Estudo: ${estudoParts()} de 5 partes`, `Desafio: ${E.done.length} de 28 dias`, `Dilemas: ${Object.keys(E.sim).length} de ${DILEMAS}`, `Sequência atual: ${seqNow()} ${seqNow() === 1 ? 'dia' : 'dias'} (melhor: ${E.melhorSeq || 0})`);
  if (sel.escolhas) { L.push('', 'ESCOLHAS NO ESTUDO'); PR.estudo.forEach((q, i) => L.push(`${i + 1}. ${q.title}: ${optLabel(q, E.answers[q.id])}`)); }
  if (sel.palavras) { L.push('', 'O QUE ESCREVI NO ESTUDO'); PR.estudo.forEach((q, i) => { const t = (E.notes[q.id] || '').trim(); if (t) L.push(`${i + 1}. ${q.title}`, `   ${t}`); }); }
  if (sel.raiox) { L.push('', 'RAIO-X DA SINCERIDADE'); PR.raiox.forEach((q, i) => L.push(`- ${q} ${(PR.raioxOpts.find(o => o[0] === E.raiox[i]) || [, '—'])[1]}`)); }
  if (sel.semanas) { L.push('', 'REFLEXÕES DAS SEMANAS'); PR.weeks.forEach(w => { const t = (E.weekNotes['week_' + w.id] || '').trim(); const m = (E.missao[w.id] || '').trim(); if (t || m) { L.push(`Semana ${w.id} — ${w.title}`); if (m) L.push(`   Missão: ${m}`); if (t) L.push(`   ${w.q} ${t}`); } }); }
  if (sel.checkpoint) L.push('', 'CHECKPOINT FINAL', `[${E.check.c1 ? 'x' : ' '}] Concluí todas as leituras com sinceridade diante de Deus.`, `[${E.check.c2 ? 'x' : ' '}] Estou disposto(a) a ouvir o conselho dos meus pais e líderes, mesmo que a resposta seja "espere mais um pouco".`, `Assinatura: ${E.check.sign || '—'} • Conclusão: ${fmtDate(E.check.end)}`);
  return L.join('\n');
}
let meusEnvios = null;
async function loadMeusEnvios() {
  const { data } = await sb.from('pr_envios').select('id,conteudo,lido,criado_em').eq('user_id', user.id).order('criado_em', { ascending: false }).limit(20);
  meusEnvios = data || [];
  if (V.tab === 'resumo') render();
}
function renderResumo() {
  const done = E.done.length;
  if (meusEnvios === null) loadMeusEnvios();
  $('main').innerHTML = head('clipboard-check', 'text-emerald-400', 'Checkpoint & resumo', 'Para preencher ao concluir os 28 dias.') + `<div class="space-y-4 fade">
    ${done < 28 ? `<div class="p-4 rounded-xl bg-indigo-950/40 border border-indigo-500/30 text-sm text-indigo-200 flex gap-2"><i data-lucide="info" class="w-5 h-5 shrink-0"></i><p>Você está com ${done} de 28 dias. Dá para ir preenchendo, mas o checkpoint é para o fim do desafio.</p></div>` : ''}
    <div class="bg-slate-900 rounded-2xl p-5 border border-slate-800 space-y-4">
      <div class="flex items-center gap-3">
        <span class="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center"><i data-lucide="shield-check" class="w-5 h-5"></i></span>
        <div><h3 class="font-bold text-sm text-slate-100">Checkpoint final</h3><p class="text-xs text-slate-400">Marque diante de Deus antes de concluir.</p></div></div>
      <label class="flex items-start gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800/80 cursor-pointer">
        <input type="checkbox" data-chk="c1" ${E.check.c1 ? 'checked' : ''} class="mt-0.5 w-5 h-5 shrink-0"><span class="text-sm text-slate-300">Concluí todas as leituras com sinceridade diante de Deus.</span></label>
      <label class="flex items-start gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800/80 cursor-pointer">
        <input type="checkbox" data-chk="c2" ${E.check.c2 ? 'checked' : ''} class="mt-0.5 w-5 h-5 shrink-0"><span class="text-sm text-slate-300">Estou disposto(a) a ouvir o conselho dos meus pais e líderes, mesmo que a resposta seja "espere mais um pouco".</span></label>
      <div class="grid grid-cols-2 gap-3">
        <label class="block text-xs text-slate-400">Assinatura<input data-field="check|sign" type="text" value="${esc(E.check.sign)}" placeholder="${esc(perfil.nome)}" class="inp mt-1"></label>
        <label class="block text-xs text-slate-400">Data de conclusão<input data-field="check|end" type="date" value="${esc(E.check.end)}" class="inp mt-1 [color-scheme:dark]"></label></div>
    </div>

    <div class="p-4 rounded-2xl bg-gradient-to-br from-slate-900 to-emerald-950/30 border border-emerald-500/20 space-y-2">
      <h4 class="font-bold text-sm text-emerald-300 flex items-center gap-1.5"><i data-lucide="message-circle" class="w-4 h-4"></i>Como conversar com seus pais ou líder</h4>
      <p class="text-sm text-slate-300 leading-relaxed">Diga: <em>"Eu fiz um estudo bíblico de 4 semanas sobre namoro e queria te contar o que aprendi sobre mim e sobre meus limites."</em> Isso demonstra uma maturidade gigante!</p></div>

    <div class="bg-slate-900 rounded-2xl p-5 border border-indigo-500/30 space-y-3">
      <h4 class="font-bold text-sm text-indigo-200 flex items-center gap-1.5"><i data-lucide="send" class="w-4 h-4"></i>Enviar para meu líder</h4>
      <p class="text-xs text-slate-400">Você escolhe o que mandar. Só os líderes do app vão ver.</p>
      <div class="space-y-1.5">${partes.map(p => `<label class="flex items-center gap-3 min-h-[40px] cursor-pointer"><input type="checkbox" data-part="${p[0]}" ${p[2] ? 'checked' : ''} class="w-5 h-5"><span class="text-sm text-slate-300">${p[1]}</span></label>`).join('')}</div>
      <textarea id="env-msg" rows="3" placeholder="Quer dizer algo ao seu líder? (opcional)" class="inp resize-y"></textarea>
      <div class="flex gap-2">
        <button id="env-ver" class="flex-1 py-3 rounded-xl bg-slate-800 text-slate-200 text-sm font-semibold">Ver antes</button>
        <button id="env-go" class="flex-1 py-3 rounded-xl bg-indigo-600 text-white text-sm font-bold">Enviar</button></div>
      ${meusEnvios && meusEnvios.length ? `<div class="pt-3 border-t border-slate-800 space-y-2"><p class="text-xs font-semibold text-slate-400">Já enviados</p>
        ${meusEnvios.map(v => `<div class="flex items-center justify-between text-xs text-slate-400"><span>${fmtDateTime(v.criado_em)}</span><span class="${v.lido ? 'text-emerald-300' : 'text-slate-500'}">${v.lido ? 'Visto pelo líder' : 'Ainda não visto'}</span></div>`).join('')}</div>` : ''}
    </div>

    <div class="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
      <div class="flex items-center justify-between gap-2"><h4 class="font-bold text-sm text-slate-200">Oração do coração preparado</h4>${ouvirBtn('oracao-final')}</div>
      <p class="text-sm text-slate-400 italic leading-relaxed">"${PR.oracaoFinal}"</p></div>
    <figure class="p-5 rounded-2xl bg-gradient-to-r from-slate-900 to-indigo-950/40 border border-slate-800 text-center space-y-2">
      <blockquote class="text-sm text-slate-300 italic">"Lâmpada para os meus pés é a tua palavra, e luz para o meu caminho."</blockquote>
      <figcaption class="text-xs font-semibold text-indigo-400">— Salmos 119:105</figcaption></figure></div>`;
  const pick = () => { const s = {}; document.querySelectorAll('[data-part]').forEach(c => s[c.dataset.part] = c.checked); return s; };
  $('env-ver').addEventListener('click', () => sheet(`<div class="space-y-4"><h3 class="font-bold text-lg">O que o líder vai ver</h3>
    <pre class="whitespace-pre-wrap text-sm text-slate-300 bg-slate-950 border border-slate-800 rounded-xl p-4 font-sans">${esc(buildText(pick(), $('env-msg').value.trim()))}</pre>
    <button data-close class="w-full py-3 rounded-xl bg-slate-800 text-slate-200 text-sm font-semibold">Fechar</button></div>`));
  $('env-go').addEventListener('click', async e => {
    const s = pick(), msg = $('env-msg').value.trim();
    if (!Object.values(s).some(Boolean) && !msg) { toast('Escolha pelo menos uma parte para enviar.'); return; }
    e.target.disabled = true; e.target.textContent = 'Enviando...';
    const { error } = await sb.from('pr_envios').insert({ user_id: user.id, conteudo: buildText(s, msg).slice(0, 20000) });
    e.target.disabled = false; e.target.textContent = 'Enviar';
    if (error) { toast('Não foi possível enviar. Verifique sua conexão.'); return; }
    toast('Enviado para os líderes!'); $('env-msg').value = ''; loadMeusEnvios();
  });
}

// ---------- PAINEL DO LÍDER ----------
let painel = null, stats = null;
async function loadPainel() {
  const [a, b] = await Promise.all([sb.rpc('pr_painel_jovens'), sb.rpc('pr_estatisticas_turma')]);
  if (a.error) { painel = { erro: a.error.message }; } else { painel = a.data || []; }
  stats = b.data || [];
  loadTurma();
  if (V.tab === 'painel') render();
}
function renderPainel() {
  const top = head('layout-dashboard', 'text-sky-400', 'Painel dos líderes', 'Progresso de todos os jovens. Respostas só quando eles enviam.');
  const sub = `<div class="grid grid-cols-3 gap-1.5 bg-slate-900 p-1.5 rounded-2xl border border-slate-800 mb-4">${[['jovens', 'Jovens'], ['turma', 'Turma'], ['lideres', 'Líderes']].map(([k, l]) =>
    `<button data-ptab="${k}" class="min-h-[44px] rounded-xl text-sm font-semibold ${V.ptab === k ? 'bg-sky-600 text-white' : 'text-slate-400'}">${l}</button>`).join('')}</div>`;
  if (!painel) { loadPainel(); $('main').innerHTML = top + sub + '<p class="text-sm text-slate-400 text-center py-10">Carregando...</p>'; return; }
  if (painel.erro) { $('main').innerHTML = top + `<p class="text-sm text-rose-300">Não foi possível abrir o painel: ${esc(painel.erro)}</p>`; return; }
  const jov = painel.filter(p => p.papel === 'jovem');
  let body = '';
  if (V.ptab === 'jovens') {
    const parado = p => p.desafio < 28 && (!p.ultima_atividade || dayNum(today()) - dayNum(p.ultima_atividade) > 3);
    const media = jov.length ? Math.round(jov.reduce((s, p) => s + p.desafio, 0) / jov.length / 28 * 100) : 0;
    const novos = jov.reduce((s, p) => s + p.envios_nao_lidos, 0);
    const q = V.busca.toLowerCase();
    const lista = jov.filter(p => !q || (p.nome || '').toLowerCase().includes(q))
      .sort((a, b) => (b.envios_nao_lidos - a.envios_nao_lidos) || (a.nome || '').localeCompare(b.nome || ''));
    const kpi = (n, l, c) => `<div class="p-3 rounded-xl bg-slate-900 border border-slate-800"><p class="text-2xl font-extrabold ${c}">${n}</p><p class="text-[11px] text-slate-400 leading-tight">${l}</p></div>`;
    body = `<div class="grid grid-cols-2 gap-2 mb-4">
      ${kpi(jov.length, 'jovens cadastrados', 'text-white')}${kpi(media + '%', 'média do desafio', 'text-purple-300')}
      ${kpi(jov.filter(parado).length, 'parados há mais de 3 dias', 'text-amber-300')}${kpi(novos, 'envios novos', 'text-sky-300')}</div>
      <input id="busca" type="search" value="${esc(V.busca)}" placeholder="Buscar jovem pelo nome" class="inp mb-3">
      <div class="space-y-2">${lista.length ? lista.map(p => `
        <button data-jovem="${p.id}" class="w-full text-left p-4 rounded-2xl bg-slate-900 border ${p.envios_nao_lidos ? 'border-sky-500/40' : 'border-slate-800'} space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <span class="font-bold text-sm text-slate-100 truncate">${esc(p.nome)}</span>
            <span class="flex items-center gap-2 shrink-0">
              ${p.sequencia ? `<span class="text-xs font-bold text-orange-300 flex items-center gap-0.5"><i data-lucide="flame" class="w-3.5 h-3.5"></i>${p.sequencia}</span>` : ''}
              ${p.envios_nao_lidos ? `<span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-200">${p.envios_nao_lidos} novo${p.envios_nao_lidos > 1 ? 's' : ''}</span>` : ''}
              ${p.checkpoint ? '<i data-lucide="badge-check" class="w-4 h-4 text-emerald-400"></i>' : ''}</span></div>
          <div class="grid grid-cols-3 gap-2 text-[11px] text-slate-400">
            <div>Estudo ${p.estudo}/5${bar(p.estudo / 5 * 100, 'from-sky-400 to-indigo-500')}</div>
            <div>Desafio ${p.desafio}/28${bar(p.desafio / 28 * 100)}</div>
            <div>Dilemas ${p.dilemas}/${DILEMAS}${bar(p.dilemas / DILEMAS * 100, 'from-pink-500 to-rose-500')}</div></div>
          <p class="text-xs ${parado(p) ? 'text-amber-300' : 'text-slate-500'}">Última leitura: ${ago(p.ultima_atividade)}</p>
        </button>`).join('') : `<p class="text-sm text-slate-400 text-center py-8">${jov.length ? 'Ninguém com esse nome.' : 'Nenhum jovem cadastrado ainda. Envie o link do app para a turma.'}</p>`}</div>`;
  } else if (V.ptab === 'turma') {
    const g = {}, pes = {}; stats.forEach(s => { (g[s.grupo] = g[s.grupo] || {})[s.opcao] = s.total; if (s.pessoas) pes[s.grupo] = s.pessoas; });
    const bloco = (titulo, opts, data, pessoas) => { const tot = pessoas || Object.values(data).reduce((a, b) => a + b, 0);
      return `<div class="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3"><p class="text-sm font-semibold text-slate-200">${titulo}</p>
        ${opts.map(([k, l]) => { const n = data[k] || 0, pc = Math.round(n / tot * 100); return `<div><div class="flex justify-between gap-3 text-xs text-slate-400 mb-1"><span>${l}</span><span class="font-bold text-slate-200 whitespace-nowrap">${n} • ${pc}%</span></div>${bar(pc, 'from-sky-400 to-indigo-500')}</div>`; }).join('')}
        <p class="text-[11px] text-slate-500">${tot} ${pessoas ? 'pessoas responderam' : 'respostas'}${pessoas && Object.values(data).reduce((a, b) => a + b, 0) > pessoas ? ' (cada uma pôde marcar mais de uma opção)' : ''}</p></div>`; };
    const blocos = [
      ...PR.estudo.filter(q => g['estudo:' + q.id]).map(q => bloco(q.title, q.options, g['estudo:' + q.id], pes['estudo:' + q.id])),
      ...PR.raiox.map((q, i) => g['raiox:' + i] ? bloco('Raio-X: ' + q, PR.raioxOpts, g['raiox:' + i]) : '').filter(Boolean),
      ...PR.scenarios.filter(s => turma && turma.dilemas && turma.dilemas[s.id]).map(s => bloco('Dilema: ' + s.title, s.choices.map((c, i) => [String(i), c[0]]), turma.dilemas[s.id]))
    ];
    body = `<p class="text-xs text-slate-400 mb-3">Respostas somadas, sem nomes. Cada pergunta só aparece quando 3 ou mais pessoas responderam, para ninguém ser identificado. Use para preparar o encontro do grupo.</p>
      <div class="space-y-3">${blocos.length ? blocos.join('') : '<p class="text-sm text-slate-400 text-center py-8">Ainda não há respostas suficientes.</p>'}</div>`;
  } else {
    body = `<p class="text-xs text-slate-400 mb-3">Para alguém virar líder, a pessoa cria a conta no app e você toca em "Tornar líder" aqui. Líderes veem o painel; o progresso deles não entra nas contas da turma.</p>
      <div class="space-y-2">${painel.map(p => `<div class="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-900 border border-slate-800">
        <div class="min-w-0"><p class="text-sm font-semibold text-slate-100 truncate">${esc(p.nome)}${p.id === user.id ? ' (você)' : ''}</p><p class="text-xs ${p.papel === 'lider' ? 'text-sky-300' : 'text-slate-500'}">${p.papel === 'lider' ? 'Líder' : 'Jovem'} • desde ${fmtDate(p.criado_em)}</p></div>
        ${p.id === user.id ? '' : `<button data-papel="${p.id}|${p.papel === 'lider' ? 'jovem' : 'lider'}" class="min-h-[40px] px-3 rounded-lg text-xs font-semibold ${p.papel === 'lider' ? 'bg-slate-800 text-slate-300' : 'bg-sky-600 text-white'}">${p.papel === 'lider' ? 'Remover líder' : 'Tornar líder'}</button>`}</div>`).join('')}</div>`;
  }
  $('main').innerHTML = top + sub + `<div class="fade">${body}</div>
    <button id="painel-reload" class="mt-4 w-full py-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 text-sm font-semibold flex items-center justify-center gap-2"><i data-lucide="refresh-cw" class="w-4 h-4"></i>Atualizar</button>`;
  const b = $('busca');
  if (b) b.addEventListener('input', () => { V.busca = b.value; const pos = b.selectionStart; render(); const nb = $('busca'); nb.focus(); try { nb.setSelectionRange(pos, pos); } catch (e) {} });
  $('painel-reload').addEventListener('click', () => { painel = null; render(); });
}
async function openJovem(id) {
  const p = painel.find(x => x.id === id); if (!p) return;
  sheet('<p class="text-sm text-slate-400 py-6 text-center">Carregando...</p>');
  const { data, error } = await sb.from('pr_envios').select('id,conteudo,lido,criado_em').eq('user_id', id).order('criado_em', { ascending: false });
  const envs = data || [];
  sheet(`<div class="space-y-4">
    <div class="flex items-start justify-between gap-3"><div><h3 class="font-bold text-lg">${esc(p.nome)}</h3><p class="text-xs text-slate-400">No app desde ${fmtDate(p.criado_em)} • última leitura ${ago(p.ultima_atividade)}</p></div>
      <button data-close aria-label="Fechar" class="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center shrink-0"><i data-lucide="x" class="w-5 h-5"></i></button></div>
    <div class="space-y-3">
      <div><div class="flex justify-between text-xs text-slate-400 mb-1"><span>Estudo</span><span>${p.estudo} de 5</span></div>${bar(p.estudo / 5 * 100, 'from-sky-400 to-indigo-500')}</div>
      <div><div class="flex justify-between text-xs text-slate-400 mb-1"><span>Desafio</span><span>${p.desafio} de 28 dias</span></div>${bar(p.desafio / 28 * 100)}</div>
      <div><div class="flex justify-between text-xs text-slate-400 mb-1"><span>Dilemas</span><span>${p.dilemas} de ${DILEMAS}</span></div>${bar(p.dilemas / DILEMAS * 100, 'from-pink-500 to-rose-500')}</div>
      <p class="text-xs text-slate-400">Sequência atual: ${p.sequencia} dias • Checkpoint final: ${p.checkpoint ? 'feito' : 'pendente'}</p></div>
    <div class="pt-3 border-t border-slate-800 space-y-3">
      <h4 class="font-bold text-sm">O que ${esc((p.nome || '').split(' ')[0])} enviou</h4>
      ${error ? '<p class="text-sm text-rose-300">Não foi possível carregar.</p>' : envs.length ? envs.map(v => `<div class="rounded-xl bg-slate-950 border ${v.lido ? 'border-slate-800' : 'border-sky-500/40'} p-3 space-y-2">
        <div class="flex items-center justify-between gap-2 text-xs"><span class="text-slate-400">${fmtDateTime(v.criado_em)}</span>
          ${v.lido ? '<span class="text-emerald-300">Lido</span>' : `<button data-lido="${v.id}|${id}" class="min-h-[36px] px-3 rounded-lg bg-sky-600 text-white font-semibold">Marcar como lido</button>`}</div>
        <pre class="whitespace-pre-wrap text-sm text-slate-300 font-sans">${esc(v.conteudo)}</pre></div>`).join('')
        : '<p class="text-sm text-slate-400">Ainda não enviou nada. As respostas ficam privadas até o jovem decidir enviar.</p>'}
    </div></div>`);
}

// ---------- conta ----------
function openConta() {
  sheet(`<div class="space-y-4">
    <div class="flex items-center justify-between"><h3 class="font-bold text-lg">Sua conta</h3><button data-close aria-label="Fechar" class="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center"><i data-lucide="x" class="w-5 h-5"></i></button></div>
    <p class="text-xs text-slate-400">${esc(user.email)} • ${perfil.papel === 'lider' ? 'Líder' : 'Jovem'}</p>
    <label class="block text-xs text-slate-400">Seu nome<input id="c-nome" type="text" value="${esc(perfil.nome)}" class="inp mt-1"></label>
    <label class="block text-xs text-slate-400">Seu líder / mentor(a)<input id="c-lider" type="text" value="${esc(E.lider)}" class="inp mt-1"></label>
    <label class="block text-xs text-slate-400">Data de início<input id="c-inicio" type="date" value="${esc(E.inicio)}" class="inp mt-1 [color-scheme:dark]"></label>
    <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
      <p class="text-sm font-semibold text-slate-200 flex items-center gap-2"><i data-lucide="volume-2" class="w-4 h-4 text-indigo-400"></i>Leitura em voz alta</p>
      <label class="block text-xs text-slate-400">Velocidade: <span id="c-rate-t">${VOZ.rate.toFixed(2).replace('.', ',')}x</span><input id="c-rate" type="range" min="0.8" max="1.3" step="0.05" value="${VOZ.rate}" class="w-full mt-2 accent-indigo-500"></label>
      <button id="c-testar" type="button" class="w-full py-2.5 rounded-lg bg-slate-800 text-slate-200 text-sm font-semibold">Ouvir exemplo</button>
    </div>
    <button id="c-salvar" class="w-full py-3 rounded-xl bg-indigo-600 text-white text-sm font-bold">Salvar</button>
    <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-400 leading-relaxed"><strong class="text-slate-200">Instalar no celular:</strong> no Android, toque nos três pontinhos do navegador e em "Instalar app". No iPhone, toque em Compartilhar e em "Adicionar à Tela de Início".</div>
    <button id="c-sair" class="w-full py-3 rounded-xl bg-slate-800 text-slate-200 text-sm font-semibold flex items-center justify-center gap-2"><i data-lucide="log-out" class="w-4 h-4"></i>Sair</button>
    <button id="c-zerar" class="w-full py-3 rounded-xl text-rose-300 text-sm font-semibold">Recomeçar do zero</button></div>`);
  $('c-rate').addEventListener('input', () => { VOZ.rate = +$('c-rate').value; lsSet('pr2_voz', VOZ); $('c-rate-t').textContent = VOZ.rate.toFixed(2).replace('.', ',') + 'x'; if (player) player.playbackRate = VOZ.rate; });
  $('c-testar').addEventListener('click', e => speak('exemplo', e.target));
  $('c-salvar').addEventListener('click', async () => {
    const nome = $('c-nome').value.trim().slice(0, 80);
    E.lider = $('c-lider').value.trim().slice(0, 80); E.inicio = $('c-inicio').value || E.inicio; save();
    if (nome && nome !== perfil.nome) {
      const { error } = await sb.from('pr_perfis').update({ nome }).eq('id', user.id);
      if (error) { toast('Não foi possível salvar o nome.'); return; }
      perfil.nome = nome;
    }
    closeSheet(); toast('Salvo!'); render();
  });
  $('c-sair').addEventListener('click', async () => { await flush(); await sb.auth.signOut(); location.hash = ''; location.reload(); });
  $('c-zerar').addEventListener('click', () => {
    sheet(`<div class="space-y-4"><h3 class="font-bold text-lg">Recomeçar do zero?</h3>
    <p class="text-sm text-slate-300">Apaga suas respostas, dias marcados, anotações e selos. O que você já enviou aos líderes continua com eles. Não dá para desfazer.</p>
    <div class="flex gap-2"><button data-close class="flex-1 py-3 rounded-xl bg-slate-800 text-slate-200 text-sm font-semibold">Cancelar</button>
    <button id="z-ok" class="flex-1 py-3 rounded-xl bg-rose-600 text-white text-sm font-bold">Apagar tudo</button></div></div>`);
    $('z-ok').addEventListener('click', () => { E = normalize({}); save(true); closeSheet(); V.step = 0; V.week = 1; V.scen = 0; go('home'); toast('Pronto, tudo zerado.'); });
  });
}

// ---------- eventos (delegação) ----------
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-go],[data-step],[data-pick],[data-rx],[data-week],[data-scen],[data-choose],[data-speak],[data-card],[data-selo],[data-ptab],[data-jovem],[data-papel],[data-lido]');
  if (!t || !E) return;
  const d = t.dataset;
  if (d.go) { closeSheet(); go(d.go); }
  else if (d.step !== undefined) { V.step = Math.max(0, Math.min(5, +d.step)); render(); window.scrollTo({ top: 0 }); }
  else if (d.pick) {
    const [id, v] = d.pick.split('|');
    if (MULTI[id]) { const l = escolhas(id), i = l.indexOf(v); if (i > -1) l.splice(i, 1); else l.push(v); if (l.length) E.answers[id] = l; else delete E.answers[id]; }
    else E.answers[id] = v;
    checkSelos(); save(); render();
  }
  else if (d.rx) { const [i, v] = d.rx.split('|'); E.raiox[i] = v; checkSelos(); save(); render(); }
  else if (d.week) { V.week = +d.week; render(); window.scrollTo({ top: 0 }); }
  else if (d.scen !== undefined) { V.scen = Math.max(0, Math.min(DILEMAS - 1, +d.scen)); render(); }
  else if (d.choose) {
    const [id, i] = d.choose.split('|').map(Number); const first = E.sim[id] === undefined; E.sim[id] = i;
    checkSelos(); save(true); render(); if (first) setTimeout(() => loadTurma(true), 1500);
  }
  else if (d.speak !== undefined) speak(d.speak, t);
  else if (d.card) { closeSheet(); makeCard(+d.card); }
  else if (d.selo) { const s = PR.selos.find(x => x[0] === d.selo); toast(E.selos[s[0]] ? `${s[1]}: conquistado em ${fmtDate(E.selos[s[0]])}` : `${s[1]}: ${s[2].toLowerCase()} para liberar.`); }
  else if (d.ptab) { V.ptab = d.ptab; render(); }
  else if (d.jovem) openJovem(d.jovem);
  else if (d.papel) {
    const [id, novo] = d.papel.split('|');
    const { error } = await sb.rpc('pr_definir_papel', { alvo: id, novo });
    if (error) toast('Não foi possível alterar: ' + error.message); else { toast(novo === 'lider' ? 'Agora é líder.' : 'Voltou a ser jovem.'); painel = null; render(); }
  }
  else if (d.lido) {
    const [id, jid] = d.lido.split('|');
    const { error } = await sb.from('pr_envios').update({ lido: true }).eq('id', +id);
    if (error) { toast('Não foi possível marcar.'); return; }
    const p = painel.find(x => x.id === jid); if (p && p.envios_nao_lidos) p.envios_nao_lidos--;
    openJovem(jid); if (V.tab === 'painel') render();
  }
});
document.addEventListener('change', e => {
  const t = e.target; if (!E) return;
  if (t.dataset.day) toggleDay(+t.dataset.day, t);
  else if (t.dataset.chk) { E.check[t.dataset.chk] = t.checked; checkSelos(); save(); }
  else if (t.dataset.field && t.type === 'date') setField(t);
});
document.addEventListener('input', e => { const t = e.target; if (E && t.dataset.field && t.type !== 'date') setField(t); });
function setField(t) {
  const [a, b] = t.dataset.field.split('|');
  if (!E[a] || typeof E[a] !== 'object') E[a] = {};
  E[a][b] = t.value.slice(0, 5000); save();
}
$('btn-menu').addEventListener('click', () => E && openConta());
window.addEventListener('hashchange', () => { if (E && !/access_token|error/.test(location.hash)) go(location.hash.slice(1)); });

// ---------- turma ----------
async function loadTurma(rerender) {
  const { data } = await sb.rpc('pr_turma_resumo');
  if (data) turma = data;
  if (rerender && (V.tab === 'dilemas' || V.tab === 'home')) render();
}

// ---------- login / cadastro ----------
const erroPt = m => {
  m = String(m || '');
  if (/Invalid login/i.test(m)) return 'E-mail ou senha incorretos.';
  if (/already registered|already been registered/i.test(m)) return 'Este e-mail já tem conta. Tente entrar.';
  if (/not confirmed/i.test(m)) return 'Confirme seu e-mail pelo link que enviamos antes de entrar.';
  if (/rate limit|too many|security purposes/i.test(m)) return 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.';
  if (/at least 6|Password should/i.test(m)) return 'A senha precisa ter pelo menos 6 caracteres.';
  if (/valid email|invalid format/i.test(m)) return 'Digite um e-mail válido.';
  if (/fetch|network/i.test(m)) return 'Sem conexão com a internet.';
  return 'Algo deu errado: ' + m;
};
function authView(mode, msg) {
  show('auth');
  const back = '<button type="button" data-auth="entrar" class="w-full text-sm text-slate-400 py-2">Voltar para o login</button>';
  const err = msg ? `<p class="text-sm ${msg.ok ? 'text-emerald-300' : 'text-rose-300'}" role="alert">${esc(msg.t)}</p>` : '';
  const forms = {
    entrar: `<h2 class="font-bold text-lg">Entrar</h2>
      <label class="block text-xs text-slate-400">E-mail<input name="email" type="email" autocomplete="email" required class="inp mt-1"></label>
      <label class="block text-xs text-slate-400">Senha<input name="senha" type="password" autocomplete="current-password" required class="inp mt-1"></label>
      ${err}<button class="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 text-white text-sm font-bold">Entrar</button>
      <div class="flex justify-between text-sm"><button type="button" data-auth="criar" class="text-indigo-300 font-semibold py-2">Criar conta</button><button type="button" data-auth="esqueci" class="text-slate-400 py-2">Esqueci a senha</button></div>`,
    criar: `<h2 class="font-bold text-lg">Criar conta</h2>
      <label class="block text-xs text-slate-400">Seu nome<input name="nome" type="text" autocomplete="name" required maxlength="80" class="inp mt-1"></label>
      <label class="block text-xs text-slate-400">E-mail<input name="email" type="email" autocomplete="email" required class="inp mt-1"></label>
      <label class="block text-xs text-slate-400">Senha (mínimo 6 caracteres)<input name="senha" type="password" autocomplete="new-password" minlength="6" required class="inp mt-1"></label>
      <label class="flex items-start gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer"><input name="ok" type="checkbox" required class="mt-0.5 w-5 h-5 shrink-0">
        <span class="text-xs text-slate-300 leading-relaxed">Entendi: os líderes veem quanto eu avancei. O que eu escrevo só chega até eles se eu escolher enviar. Se tenho menos de 18 anos, meus pais ou responsáveis sabem que estou usando o app.</span></label>
      ${err}<button class="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 text-white text-sm font-bold">Criar conta</button>${back}`,
    esqueci: `<h2 class="font-bold text-lg">Esqueci a senha</h2><p class="text-sm text-slate-400">Enviamos um link para você criar uma senha nova.</p>
      <label class="block text-xs text-slate-400">E-mail<input name="email" type="email" autocomplete="email" required class="inp mt-1"></label>
      ${err}<button class="w-full py-3 rounded-xl bg-indigo-600 text-white text-sm font-bold">Enviar link</button>${back}`,
    nova: `<h2 class="font-bold text-lg">Criar nova senha</h2>
      <label class="block text-xs text-slate-400">Nova senha<input name="senha" type="password" autocomplete="new-password" minlength="6" required class="inp mt-1"></label>
      ${err}<button class="w-full py-3 rounded-xl bg-indigo-600 text-white text-sm font-bold">Salvar senha</button>`,
    aviso: `${err}${back}`
  };
  $('auth-box').innerHTML = `<form id="auth-form" data-mode="${mode}" class="space-y-4" novalidate>${forms[mode]}</form>`;
  const f = $('auth-form');
  f.querySelectorAll('[data-auth]').forEach(b => b.addEventListener('click', () => authView(b.dataset.auth)));
  f.addEventListener('submit', async ev => {
    ev.preventDefault();
    if (!f.reportValidity()) return;
    const v = Object.fromEntries(new FormData(f)), btn = f.querySelector('button:not([type=button]):not([data-auth])');
    btn.disabled = true; const old = btn.textContent; btn.textContent = 'Aguarde...';
    const redirect = location.origin + location.pathname;
    try {
      if (mode === 'entrar') {
        const { data, error } = await sb.auth.signInWithPassword({ email: v.email.trim(), password: v.senha });
        if (error) throw error; await enter(data.user);
      } else if (mode === 'criar') {
        const { data, error } = await sb.auth.signUp({ email: v.email.trim(), password: v.senha, options: { data: { nome: v.nome.trim() }, emailRedirectTo: redirect } });
        if (error) throw error;
        if (data.session) await enter(data.user);
        else {
          const r = await sb.auth.signInWithPassword({ email: v.email.trim(), password: v.senha });
          if (r.data && r.data.session) await enter(r.data.user);
          else authView('aviso', { ok: true, t: `Conta criada! Enviamos um link de confirmação para ${v.email.trim()}. Abra o e-mail, toque no link e depois entre.` });
        }
      } else if (mode === 'esqueci') {
        const { error } = await sb.auth.resetPasswordForEmail(v.email.trim(), { redirectTo: redirect });
        if (error) throw error;
        authView('aviso', { ok: true, t: 'Se este e-mail tiver conta, você vai receber um link em instantes. Veja também a caixa de spam.' });
      } else if (mode === 'nova') {
        const { data, error } = await sb.auth.updateUser({ password: v.senha });
        if (error) throw error; recovering = false; toast('Senha alterada!'); await enter(data.user);
      }
    } catch (err) {
      btn.disabled = false; btn.textContent = old;
      authView(mode, { t: erroPt(err.message) });
      const em = $('auth-form').querySelector('[name=email]'); if (em && v.email) em.value = v.email;
      const nm = $('auth-form').querySelector('[name=nome]'); if (nm && v.nome) nm.value = v.nome;
    }
  });
}

// ---------- entrar no app ----------
async function enter(u) {
  user = u; show('boot');
  const [p, g] = await Promise.all([
    sb.rpc('pr_entrar', { p_nome: (u.user_metadata || {}).nome || null }),
    sb.from('pr_progresso').select('estado').eq('user_id', u.id).maybeSingle()
  ]);
  if (p.error && g.error) {
    // sem conexão: usa o que ficou salvo neste aparelho
    const cache = lsGet('pr2_cache_' + u.id, null);
    if (!cache) { authView('entrar', { t: 'Sem conexão com a internet. Tente de novo.' }); return; }
    perfil = { id: u.id, nome: (u.user_metadata || {}).nome || '', papel: 'jovem' }; E = normalize(cache); setSync('Sem conexão — salvo no aparelho');
  } else {
    perfil = p.data || { id: u.id, nome: (u.user_metadata || {}).nome || '', papel: 'jovem' };
    const server = g.data ? g.data.estado : null;
    const cache = lsGet('pr2_cache_' + u.id, null);
    E = normalize(server && Object.keys(server).length ? server : cache);
    if (!E.done.length && !Object.keys(E.answers).length && legacyImport()) toast('Trouxemos seu progresso da versão anterior.');
    if (!g.data || !server || !Object.keys(server).length) save(true); else setSync('Tudo salvo');
  }
  buildNav(); show('app');
  V.week = [1, 2, 3, 4].find(w => !weekDone(w)) || 4;
  const h = location.hash.slice(1);
  go(/access_token|error|type=/.test(h) ? 'home' : (h || 'home'));
  loadTurma(true);
}

// ---------- início ----------
async function boot() {
  if (!window.supabase || !CFG.SUPABASE_URL || /COLE_AQUI/.test(CFG.SUPABASE_URL)) {
    show('auth'); $('auth-box').innerHTML = '<p class="text-sm text-amber-200">O app ainda não está ligado ao banco de dados. Preencha o arquivo config.js com a URL e a chave do Supabase.</p>'; return;
  }
  recovering = /type=recovery/.test(location.hash);
  sb = supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  sb.auth.onAuthStateChange(ev => {
    if (ev === 'PASSWORD_RECOVERY') { recovering = true; authView('nova'); }
  });
  const { data } = await sb.auth.getSession();
  const errHash = /error_description=([^&]+)/.exec(location.hash);
  if (recovering && data.session) { authView('nova'); return; }
  if (data.session) { await enter(data.session.user); return; }
  authView('entrar', errHash ? { t: 'O link expirou ou já foi usado. Peça um novo.' } : null);
}
boot();
})();
