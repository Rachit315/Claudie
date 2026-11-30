(() => {
  const ALL = window.STICKERS || [];
  const $ = (s) => document.querySelector(s);
  const grid = $('#grid'), q = $('#q'), moodsEl = $('#moods'), toast = $('#toast');
  const colorSel = $('#color'), sourceSel = $('#source'), sizeSel = $('#size');

  // Search synonyms: what people type -> tags we have
  const SYN = {
    tired: 'sleepy', sleep: 'sleepy', nap: 'sleepy', exhausted: 'dead', lol: 'laughing', haha: 'laughing', lmao: 'laughing',
    mad: 'angry', furious: 'rage', upset: 'sad', depressed: 'sad', cry: 'crying', tears: 'crying',
    wow: 'shocked', omg: 'shocked', surprised: 'shocked', heart: 'love', cute: 'love', crush: 'love',
    thanks: 'thank', ty: 'thank', grateful: 'thank', apologize: 'sorry', oops: 'sorry',
    hi: 'hello', hey: 'hello', bye: 'wave', yay: 'excited', hype: 'excited', celebrate: 'party',
    work: 'coding', code: 'coding', dev: 'coding', programming: 'coding', ship: 'launch', deploy: 'launch',
    food: 'hungry', eat: 'hungry', snack: 'cookie', idea: 'idea', think: 'thinking', hmm: 'thinking',
    anxious: 'nervous', scared: 'nervous', ill: 'sick', money: 'rich', win: 'winner', sus: 'suspicious',
    chill: 'cool', relax: 'chill', night: 'goodnight', morning: 'coffee', bug: 'debugging', error: 'debugging',
  };
  const MOODS = ['all', 'happy', 'love', 'sad', 'crying', 'angry', 'sleepy', 'coffee', 'coding', 'excited', 'party',
    'shocked', 'confused', 'thinking', 'cool', 'nervous', 'sorry', 'thank you', 'hello', 'lol', 'hungry', 'music',
    'done', 'launch', 'sick', 'bored', 'smug', 'shy', 'halloween', 'christmas'];

  // First screen: one of each mood (classic pose + Pinterest pins), then the other poses / colors
  const RANK = { 'classic-stand': 0, 'classic-': 0, 'classic-wave': 1, 'classic-jump': 2, 'coral-stand': 3, 'blueberry-stand': 4, 'matcha-stand': 5 };
  ALL.sort((a, b) => (RANK[`${a.color}-${a.pose}`] - RANK[`${b.color}-${b.pose}`]) || a.mood.localeCompare(b.mood));
  ALL.forEach((s) => {
    s._hay = [s.name, s.mood, s.color, s.pose, s.source, ...s.tags].join(' ').toLowerCase();
  });
  $('#total').textContent = ALL.length;

  let mood = 'all';
  moodsEl.innerHTML = MOODS.map((m) =>
    `<button class="chip" data-mood="${m}" aria-pressed="${m === 'all'}">${m === 'all' ? 'All' : m}</button>`).join('');
  moodsEl.addEventListener('click', (e) => {
    const b = e.target.closest('.chip'); if (!b) return;
    mood = b.dataset.mood;
    moodsEl.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', c === b));
    render();
  });

  const tokMatch = (hay, t) => {
    if (hay.includes(t)) return true;
    const syn = SYN[t];
    return !!syn && hay.includes(syn);
  };

  function filtered() {
    const toks = q.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const moodToks = mood === 'all' ? [] : [mood];
    return ALL.filter((s) =>
      (!colorSel.value || s.color === colorSel.value) &&
      (!sourceSel.value || s.source === sourceSel.value) &&
      moodToks.every((t) => s._hay.includes(t)) &&
      toks.every((t) => tokMatch(s._hay, t)));
  }

  const dlIcon = '<svg viewBox="0 0 24 24"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/></svg>';
  function card(s) {
    const meta = s.source === 'pinterest' ? 'Pinterest' : `${s.color} · ${s.pose}`;
    return `<div class="card" role="button" tabindex="0" data-id="${s.id}" title="Click to copy · ${s.tags.join(', ')}">
      ${s.source === 'pinterest' ? '<span class="badge">PIN</span>' : ''}
      <button class="dl" data-dl="${s.id}" aria-label="Download ${s.name}">${dlIcon}</button>
      <img src="${s.src}" alt="${s.name} sticker" loading="lazy" draggable="true">
      <span class="name">${s.name}</span><span class="meta">${meta}</span></div>`;
  }

  function render() {
    const list = filtered();
    grid.innerHTML = list.map(card).join('');
    $('#count').textContent = `${list.length} sticker${list.length === 1 ? '' : 's'}`;
    $('#empty').hidden = list.length > 0;
  }

  const byId = Object.fromEntries(ALL.map((s) => [s.id, s]));

  async function pngAtSize(s) {
    const img = new Image(); img.src = s.src; await img.decode();
    const max = +sizeSel.value, k = max / Math.max(img.width, img.height);
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = s.source === 'pinterest'; // keep originals pixel-crisp
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return new Promise((r) => c.toBlob(r, 'image/png'));
  }

  function showToast(html) {
    toast.innerHTML = html; toast.classList.add('show');
    clearTimeout(showToast.t); showToast.t = setTimeout(() => toast.classList.remove('show'), 1600);
  }

  async function copy(id, el) {
    const s = byId[id];
    try {
      if (!navigator.clipboard || !window.ClipboardItem) throw new Error('no clipboard');
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngAtSize(s) })]);
      showToast(`<img src="${s.src}" alt="">Copied “${s.name}” — paste anywhere`);
      if (el) { el.classList.add('copied'); setTimeout(() => el.classList.remove('copied'), 900); }
      remember(id);
    } catch (e) {
      showToast('This browser blocked clipboard access — downloaded the PNG instead');
      download(id);
    }
  }

  async function download(id) {
    const s = byId[id];
    const blob = await pngAtSize(s);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `claude-stick-${s.id}.png`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  // Recently copied (per-browser convenience)
  const RKEY = 'claude-stick-recent';
  const loadRecent = () => { try { return JSON.parse(localStorage.getItem(RKEY)) || []; } catch { return []; } };
  function remember(id) {
    const r = [id, ...loadRecent().filter((x) => x !== id)].slice(0, 12);
    try { localStorage.setItem(RKEY, JSON.stringify(r)); } catch {}
    renderRecent();
  }
  function renderRecent() {
    const r = loadRecent().filter((id) => byId[id]);
    $('#recent-wrap').hidden = !r.length;
    $('#recent').innerHTML = r.map((id) =>
      `<button data-id="${id}" title="Copy ${byId[id].name}"><img src="${byId[id].src}" alt="${byId[id].name}"></button>`).join('');
  }
  $('#recent').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) copy(b.dataset.id); });

  grid.addEventListener('click', (e) => {
    const dl = e.target.closest('[data-dl]');
    if (dl) { e.stopPropagation(); download(dl.dataset.dl); return; }
    const c = e.target.closest('.card'); if (c) copy(c.dataset.id, c);
  });
  grid.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('card')) { e.preventDefault(); copy(e.target.dataset.id, e.target); }
  });

  let t; q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(render, 80); });
  [colorSel, sourceSel].forEach((s) => s.addEventListener('change', render));
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement !== q) { e.preventDefault(); q.focus(); }
    if (e.key === 'Escape' && document.activeElement === q) { q.value = ''; render(); }
  });

  render(); renderRecent();
})();
