// The game: map, quests, cards and party. Content is in data.js. Saving is in store.js.
{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
const band = v => v < 2.5 ? 'low' : v < 4 ? 'mid' : 'high';
const hash = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const pick = (list, seed) => list[hash(seed) % list.length];
const newId = p => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const CATS = ['vibe', 'seating', 'food', 'coffee'];
const CAT_NAMES = { vibe: 'Vibe', seating: 'Seating', food: 'Food', coffee: 'Coffee' };
const RARITY = ['Cursed', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];

/* ---------- Derived data ---------- */
const areaAt = (x, y) => {
  for (const [id, a] of Object.entries(AREAS)) {
    let inside = false;
    for (let i = 0, j = a.poly.length - 1; i < a.poly.length; j = i++) {
      const [xi, yi] = a.poly[i], [xj, yj] = a.poly[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
    }
    if (inside) return id;
  }
  return 'town';
};
let shops = [], byId = {}, visits = [], party = [];
const visitsOf = id => visits.filter(v => v.shopId === id);
const found = s => visitsOf(s.id).length > 0;
const isChain = s => s.type === 'chain';
const open = s => !s.status;

function derive() {
  const saved = Store.data.shops;
  byId = {};
  for (const [id, name, area, x, y, kind, title, story, tip] of SHOPS)
    byId[id] = { id, name, area, x, y, kind, title, story, tip, type: 'indie', base: true };
  for (const [id, patch] of Object.entries(saved)) byId[id] = { ...(byId[id] || {}), ...patch, id };
  shops = Object.values(byId).filter(s => s.name && Number.isFinite(s.x) && Number.isFinite(s.y));
  for (const s of shops) if (!AREAS[s.area]) s.area = areaAt(s.x, s.y);
  visits = Object.entries(Store.data.visits).map(([id, v]) => ({ ...v, id, crew: Array.isArray(v.crew) ? v.crew : [] })).sort((a, b) => a.at - b.at);
  party = Object.keys(HEROES).filter(h => Store.data.party[h]?.name).map(h => ({ hero: h, name: Store.data.party[h].name }));
}
const clearedAreas = () => new Set(shops.filter(s => !isChain(s) && found(s)).map(s => s.area));
const areaCount = a => {
  const live = shops.filter(s => s.area === a && !isChain(s) && open(s));
  return [live.filter(found).length, live.length];
};
const catAvg = (vs, c) => avg(vs.flatMap(v => v.crew.map(m => m[c]).filter(n => n > 0)));
const overall = vs => avg(CATS.map(c => catAvg(vs, c)).filter(n => n > 0));
const rarity = s => {
  if (isChain(s)) return 0;
  const v = overall(visitsOf(s.id));
  return v >= 4.6 ? 5 : v >= 4 ? 4 : v >= 3.3 ? 3 : v >= 2.5 ? 2 : 1;
};
const typeOf = s => { const v = visitsOf(s.id); return v.length ? v[v.length - 1].type : null; };
const pinImg = s => 'img/' + (isChain(s) ? (found(s) ? 'chain' : 'chain-unknown') : TYPES[typeOf(s)] ? typeOf(s) : 'unknown') + '.png';
const visitXp = (v, firstInArea) => {
  const s = byId[v.shopId];
  return s && isChain(s) ? 5 : 50 + 10 * v.crew.length + (firstInArea ? 50 : 0);
};
function totalXp() {
  const seen = new Set();
  return visits.reduce((sum, v) => {
    const s = byId[v.shopId], first = s && !isChain(s) && !seen.has(s.area);
    if (first) seen.add(s.area);
    return sum + visitXp(v, first);
  }, Object.keys(Store.data.battles).length * BATTLE_XP);
}
const level = xp => Math.floor(xp / XP_PER_LEVEL) + 1;
const rankOf = lv => RANKS.filter(([from]) => lv >= from).pop()[1];
const boonAt = lv => BOONS[(lv - 2) % BOONS.length];

/* ---------- Costumes ---------- */
// Costumes unlock when the party beats the villain of an area. The unlock is saved, so a shop that you add later does not take it away.
const unlocked = a => !!COSTUMES[a] && !!Store.data.battles[a];
const look = h => { const c = Store.data.party[h]?.costume; return c && unlocked(c) ? c : ''; };
const heroImg = (h, costume = look(h)) => `img/${costume ? costume + '/' : ''}${h}.png`;
const areaDone = a => { const [n, all] = areaCount(a); return all > 0 && n === all; };
const canFight = a => areaDone(a) && !Store.data.battles[a];
const isChampion = s => Object.values(Store.data.battles).some(b => b.champion === s.id);

/* ---------- Fog ---------- */
const fogCtx = $('fog').getContext('2d'), FW = 144, FH = 192, CELL = MAP_W / FW;
const noise = (x, y) => { const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return n - Math.floor(n); };
const soft = (x, y) => {
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, m = (a, b, t) => a + (b - a) * t;
  return m(m(noise(x0, y0), noise(x0 + 1, y0), fx), m(noise(x0, y0 + 1), noise(x0 + 1, y0 + 1), fx), fy);
};
const fogArea = [];
for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
  const wx = (soft(x / 6, y / 6) - .5) * 46, wy = (soft(x / 6 + 40, y / 6) - .5) * 46;
  fogArea.push(areaAt(Math.min(MAP_W - 1, Math.max(1, x * CELL + 3 + wx)), Math.min(MAP_H - 1, Math.max(1, y * CELL + 3 + wy))));
}
let fogKey = null;
function drawFog() {
  const clear = clearedAreas(), key = [...clear].sort().join();
  if (key === fogKey) return;
  fogKey = key;
  const img = fogCtx.createImageData(FW, FH), tones = [[13, 30, 42], [24, 46, 60], [41, 67, 82], [66, 93, 106]];
  fogArea.forEach((a, i) => {
    if (clear.has(a)) return;
    const x = i % FW, y = (i / FW) | 0;
    const n = soft(x / 13, y / 7) * .65 + soft(x / 4, y / 3) * .35 + ((x + y) % 2 ? .035 : -.035);
    const t = n < .38 ? 0 : n < .53 ? 1 : n < .68 ? 2 : 3;
    img.data.set([...tones[t], [186, 172, 158, 146][t]], i * 4);
  });
  fogCtx.putImageData(img, 0, 0);
}

/* ---------- Map movement ---------- */
const map = $('map'), cam = { s: 1, x: 0, y: 0, min: 1 };
let started = false;
function clampCam() {
  const w = map.clientWidth, h = map.clientHeight;
  cam.s = Math.min(cam.min * 5, Math.max(cam.min, cam.s));
  cam.x = Math.min(0, Math.max(w - MAP_W * cam.s, cam.x));
  cam.y = Math.min(0, Math.max(h - 78 - MAP_H * cam.s, cam.y));
}
function place(el, x, y, size, below) {
  el.style.transform = `translate(${cam.x + x * cam.s - size / 2}px,${cam.y + y * cam.s - (below ? 0 : size * 1.12)}px)`;
}
let pinEls = [], walkersAt = null;
function drawMap() {
  clampCam();
  $('world').style.transform = `translate(${cam.x}px,${cam.y}px) scale(${cam.s})`;
  const z = cam.s / cam.min, size = Math.min(62, 38 * Math.sqrt(z));
  $('pins').classList.toggle('named', z > 2.1);
  for (const [el, s] of pinEls) {
    const own = isChain(s) ? size * 1.15 : size, at = placing && placing.id === s.id ? placing : s;
    el.style.width = own + 'px';
    place(el, at.x, at.y, own);
  }
  if (walkersAt) place($('walkers'), walkersAt.x, walkersAt.y, 56, true);
}
function zoomAt(px, py, f) {
  const old = cam.s;
  cam.s = Math.min(cam.min * 5, Math.max(cam.min, cam.s * f));
  const k = cam.s / old;
  cam.x = px - (px - cam.x) * k; cam.y = py - (py - cam.y) * k;
  drawMap();
}
function focusOn(x, y, z) {
  cam.s = cam.min * z;
  cam.x = map.clientWidth / 2 - x * cam.s; cam.y = map.clientHeight * .45 - y * cam.s;
  drawMap();
}
function sizeMap() {
  if (!map.clientWidth) return;
  const z = started ? cam.s / cam.min : 1;
  const cx = (map.clientWidth / 2 - cam.x) / cam.s, cy = (map.clientHeight / 2 - cam.y) / cam.s;
  cam.min = Math.max(map.clientWidth / MAP_W, map.clientHeight / MAP_H);
  cam.s = cam.min * z;
  const tx = started ? cx : MAP_W / 2, ty = started ? cy : MAP_H / 2;
  cam.x = map.clientWidth / 2 - tx * cam.s; cam.y = map.clientHeight / 2 - ty * cam.s;
  started = true;
  drawMap();
}
const mapSize = new ResizeObserver(sizeMap);
mapSize.observe(map);

const touches = new Map();
let moved = false, downAt = null;
map.addEventListener('pointerdown', e => {
  if (e.target.closest('#zoom,#mapbar,#placebar')) return;
  if (!touches.size) { moved = false; downAt = [e.clientX, e.clientY]; }
  touches.set(e.pointerId, [e.clientX, e.clientY]);
});
addEventListener('pointermove', e => {
  const old = touches.get(e.pointerId);
  if (!old) return;
  const now = [e.clientX, e.clientY], box = map.getBoundingClientRect();
  if (touches.size === 1) {
    if (!moved && Math.hypot(now[0] - downAt[0], now[1] - downAt[1]) < 7) return;
    moved = true;
    cam.x += now[0] - old[0]; cam.y += now[1] - old[1];
    touches.set(e.pointerId, now);
    drawMap();
  } else if (touches.size === 2) {
    moved = true;
    const other = [...touches.entries()].find(([id]) => id !== e.pointerId)[1];
    const d0 = Math.hypot(old[0] - other[0], old[1] - other[1]), d1 = Math.hypot(now[0] - other[0], now[1] - other[1]);
    touches.set(e.pointerId, now);
    cam.x += (now[0] - old[0]) / 2; cam.y += (now[1] - old[1]) / 2;
    zoomAt((now[0] + other[0]) / 2 - box.left, (now[1] + other[1]) / 2 - box.top, d0 ? d1 / d0 : 1);
  }
});
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => touches.delete(e.pointerId));
map.addEventListener('wheel', e => {
  e.preventDefault();
  const b = map.getBoundingClientRect();
  zoomAt(e.clientX - b.left, e.clientY - b.top, Math.exp(-e.deltaY * .0015));
}, { passive: false });
$('zin').onclick = () => zoomAt(map.clientWidth / 2, map.clientHeight / 2, 1.5);
$('zout').onclick = () => zoomAt(map.clientWidth / 2, map.clientHeight / 2, 1 / 1.5);
map.addEventListener('click', e => {
  if (moved && e.detail) { moved = false; return; }
  if (e.target.closest('#zoom,#mapbar,#placebar')) return;
  if (placing) {
    const b = map.getBoundingClientRect();
    placing.x = Math.round(Math.min(MAP_W - 5, Math.max(5, (e.clientX - b.left - cam.x) / cam.s)));
    placing.y = Math.round(Math.min(MAP_H - 5, Math.max(40, (e.clientY - b.top - cam.y) / cam.s)));
    placing.area = areaAt(placing.x, placing.y);
    renderPins(); placeText();
    return;
  }
  const pin = e.target.closest('.pin');
  if (pin) openShop(pin.dataset.id);
});

/* ---------- Views ---------- */
let tab = 'map', filter = 'all';
function showTab(t) {
  tab = t;
  for (const v of ['map', 'cards', 'party']) $(v).hidden = v !== t;
  $('areas').hidden = t !== 'map';
  document.querySelectorAll('#tabs button').forEach(b => b.dataset.tab === t ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
}
document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => { if (placing) stopPlacing(); showTab(b.dataset.tab); });

function renderPins() {
  const list = shops.filter(open);
  if (placing && !byId[placing.id] && placing.x != null) list.push({ ...placing });
  list.sort((a, b) => a.y - b.y);
  const focused = document.activeElement?.dataset?.id;
  $('pins').innerHTML = list.map(s => `<button class="pin${isChampion(s) ? ' champ' : ''}" data-id="${esc(s.id)}" aria-label="${esc(s.name)}${found(s) ? ', found' : ', not found yet'}"><img src="${pinImg(s)}" alt="" draggable="false"><span>${esc(s.name.replace(/ \(.*\)$/, ''))}</span></button>`).join('');
  pinEls = list.map((s, i) => [$('pins').children[i], s]);
  const last = [...visits].reverse().find(v => byId[v.shopId] && open(byId[v.shopId]));
  walkersAt = last ? byId[last.shopId] : null;
  $('walkers').innerHTML = last ? last.crew.slice(0, 3).filter(m => HEROES[m.hero]).map(m => `<img src="${heroImg(m.hero)}" alt="">`).join('') : '';
  if (focused) pinEls.find(([, s]) => s.id === focused)?.[0].focus({ preventScroll: true });
  drawMap();
}
function renderHead() {
  const xp = totalXp(), live = shops.filter(s => !isChain(s) && open(s));
  $('level').innerHTML = `<b>Level ${level(xp)}</b> &middot; ${xp} XP<br>${live.filter(found).length} of ${live.length} found`;
  $('areas').innerHTML = Object.entries(AREAS).map(([id, a]) => {
    const [n, all] = areaCount(id);
    return `<button data-area="${id}" class="${all && n === all ? 'done' : ''}">${a.name}<b>${n}/${all}</b></button>`;
  }).join('');
}
$('areas').onclick = e => {
  const id = e.target.closest('button')?.dataset.area;
  if (!id) return;
  const list = shops.filter(s => s.area === id && open(s));
  if (!list.length) return;
  const xs = list.map(s => s.x), ys = list.map(s => s.y);
  focusOn((Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2, 2.15);
};
function cardHtml(s) {
  const f = found(s), r = rarity(s), v = overall(visitsOf(s.id));
  const cls = f ? `${isChampion(s) ? 'champ ' : ''}r${r}${isChain(s) ? ' evil' : ''}${s.status ? ' fallen' : ''}` : 'hiddenshop';
  const label = isChampion(s) ? `Champion ${v.toFixed(1)}` : s.status && f ? 'Fallen tavern' : f ? (isChain(s) ? `Corrupted &times;${visitsOf(s.id).length}` : `${RARITY[r]} ${v.toFixed(1)}`) : 'Not found';
  return `<button class="card ${cls}" data-id="${esc(s.id)}"><img src="${pinImg(s)}" alt=""><strong>${esc(s.name)}</strong><em>${label}</em></button>`;
}
function renderCards() {
  const show = s => (open(s) || found(s)) && (filter === 'all' || (filter === 'found') === found(s));
  const fallen = shops.filter(s => s.status && found(s)).length, got = shops.filter(s => found(s)).length;
  $('cardsum').textContent = got ? `You have ${got} ${got === 1 ? 'card' : 'cards'}.${fallen ? ` ${fallen} ${fallen === 1 ? 'is a fallen tavern' : 'are fallen taverns'}.` : ''}` : 'You have no cards yet. Finish a quest to unlock the first one.';
  $('filters').innerHTML = [['all', 'All'], ['found', 'Found'], ['todo', 'Not found']].map(([k, n]) => `<button data-f="${k}" aria-pressed="${filter === k}">${n}</button>`).join('');
  const block = (title, list, count, recap) => list.length ? `<div class="areahead"><h3>${title}</h3><span>${recap && canFight(recap) ? `<button class="link" data-fight="${recap}">Face ${VILLAINS[recap].name}</button>&ensp;` : recap ? `<button class="link" data-recap="${recap}">Play recap</button>&ensp;` : ''}${count}</span></div><div class="grid">${list.map(cardHtml).join('')}</div>` : '';
  const sorted = l => l.sort((a, b) => found(b) - found(a) || a.name.localeCompare(b.name));
  const chains = shops.filter(s => isChain(s) && show(s));
  $('cardlist').innerHTML = (Object.entries(AREAS).map(([id, a]) => {
    const [n, all] = areaCount(id);
    return block(a.name, sorted(shops.filter(s => s.area === id && !isChain(s) && show(s))), `${n} of ${all}`, recapVisits(id).length ? id : '');
  }).join('') + block('The Franchise', sorted(chains), 'Evil')) || '<p style="margin-top:20px">Nothing to show here yet.</p>';
}
$('filters').onclick = e => { const f = e.target.closest('button')?.dataset.f; if (f) { filter = f; renderCards(); } };
$('cardlist').onclick = e => { const r = e.target.closest('[data-recap]'); if (r) return playRecap(r.dataset.recap); const f = e.target.closest('[data-fight]'); if (f) return startBattle(f.dataset.fight); const id = e.target.closest('.card')?.dataset.id; if (id) openShop(id); };

function renderParty() {
  if (document.activeElement?.matches('#heroes input')) {          // keep a name that is being typed
    for (const el of $('heroes').querySelectorAll('input')) if (el !== document.activeElement || el.value === el.defaultValue) {
      el.value = el.defaultValue = Store.data.party[el.dataset.hero]?.name || '';
      el.closest('.hero').classList.toggle('on', !!el.value);
    }
    return;
  }
  const sets = Object.keys(COSTUMES).filter(unlocked);
  $('heroes').innerHTML = Object.entries(HEROES).map(([h, d]) => {
    const name = Store.data.party[h]?.name || '', trips = visits.filter(v => v.crew.some(m => m.hero === h));
    const scores = trips.flatMap(v => v.crew.filter(m => m.hero === h).flatMap(m => CATS.map(c => m[c]).filter(n => n > 0)));
    return `<div class="hero ${name ? 'on' : ''}"><img src="${heroImg(h)}" alt=""><h3>${d.title}</h3><input id="hero-${h}" data-hero="${h}" maxlength="24" value="${esc(name)}" placeholder="Name" aria-label="Name of the ${d.title}" autocomplete="off">${trips.length ? `<p class="small">${trips.length} ${trips.length === 1 ? 'quest' : 'quests'}, average score ${avg(scores).toFixed(1)}</p>` : ''}${name && sets.length ? `<div class="wear" role="group" aria-label="Costume for ${esc(name)}">${['', ...sets].map(c => `<button data-wear="${c}" data-h="${h}" aria-pressed="${look(h) === c}">${c ? COSTUMES[c].name : 'Everyday clothes'}</button>`).join('')}</div>${look(h) ? `<p class="look"><b>${LOOKS[look(h)][h][0]}</b>${LOOKS[look(h)][h][1]}</p>` : ''}` : ''}</div>`;
  }).join('');
}
$('heroes').addEventListener('change', async e => {
  const h = e.target.dataset.hero, name = e.target.value.trim();
  if (!h) return;
  try {
    if (name) await Store.set('party', h, { ...(Store.data.party[h] || {}), name }); else await Store.del('party', h);
    e.target.closest('.hero').classList.toggle('on', !!name);
  } catch (err) { notice(err.message || 'That did not save. Try again.', true); }
});

function renderRewards() {
  const xp = totalXp(), lv = level(xp), into = xp % XP_PER_LEVEL;
  $('rank').innerHTML = `<div class="rank"><p>Level ${lv}</p><h3>${rankOf(lv)}</h3><div class="xp"><i style="width:${into / XP_PER_LEVEL * 100}%"></i></div><p class="small" style="color:#fff">${XP_PER_LEVEL - into} XP until the next boon</p></div>`;
  const list = [];
  for (let l = lv; l >= 2; l--) list.push([l, boonAt(l), Store.data.boons['level-' + l]]);
  const html = ([l, [name, text], used]) => `<div class="boon ${used ? 'used' : ''}"><h3>${name}</h3><p>${text}</p>${used
    ? `<p class="small">Used on ${new Date(used.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}. <button class="link small" data-boon="${l}" data-undo="1">Undo</button></p>`
    : `<button class="btn" data-boon="${l}">Use this boon</button>`}</div>`;
  $('rewards').innerHTML = `<h2>Boons</h2><p>You earn one boon with each level. Use them on real quests. They have no power over the law.</p>${list.length
    ? list.filter(b => !b[2]).concat(list.filter(b => b[2])).map(html).join('') : '<p><strong>No boons yet.</strong> Reach level 2 to earn the first one.</p>'}`;
}
$('rewards').onclick = async e => {
  const b = e.target.closest('[data-boon]');
  if (!b) return;
  try { b.dataset.undo ? await Store.del('boons', 'level-' + b.dataset.boon) : await Store.set('boons', 'level-' + b.dataset.boon, { at: Date.now() }); }
  catch (err) { b.textContent = 'That did not save. Try again.'; }
};

$('heroes').addEventListener('click', async e => {
  const b = e.target.closest('[data-wear]');
  if (!b) return;
  const { wear, h } = b.dataset;
  try {
    await Store.set('party', h, { name: Store.data.party[h].name, costume: wear });
    $('heroes').querySelector(`[data-h="${h}"][data-wear="${wear}"]`)?.focus({ preventScroll: true });
  } catch (err) { b.textContent = 'That did not save'; }
});
function renderWardrobe() {
  $('wardrobe').innerHTML = `<h2>Wardrobe</h2><p>Complete an area and beat its villain to unlock its costumes.</p>${Object.entries(COSTUMES).map(([a, c]) => {
    const on = unlocked(a), [n, all] = areaCount(a);
    return `<div class="set ${on ? 'on' : ''}"><div>${Object.keys(HEROES).map(h => `<img src="${heroImg(h, a)}" alt="">`).join('')}</div><h3>${on ? c.name : 'A mystery'}</h3>${on ? `<p class="small">${AREAS[a].name}</p><p>${c.about}</p><p><em>${c.line}</em></p>` : `<p>${AREAS[a].name}: ${n} of ${all} shops found.</p>`}</div>`;
  }).join('')}`;
}

let noticeTimer;
function notice(text, temp) {
  const el = $('notice');
  clearTimeout(noticeTimer);
  el.textContent = text || ''; el.hidden = !text;
  if (temp) noticeTimer = setTimeout(() => notice(''), 6000);
}

/* ---------- Sheets ---------- */
const sheet = $('sheet');
let current = null, backTo = null;
function showSheet({ top, steps, body, foot, evil }) {
  if (sheet.hidden) backTo = document.activeElement;
  sheet.className = evil ? 'evil' : '';
  const bar = steps ? `<div class="steps">${Array.from({ length: steps[1] }, (_, i) => `<i class="${i < steps[0] ? 'on' : ''}"></i>`).join('')}</div>` : '';
  sheet.innerHTML = `<div class="top"><div>${top}${bar}</div><button data-do="close" aria-label="Close">&times;</button></div><div class="body">${body}</div><div class="foot"><div id="err" role="alert"></div>${foot || ''}</div>`;
  sheet.hidden = false;
  sheet.querySelector('.body').scrollTop = 0;
}
function closeSheet() { sheet.hidden = true; sheet.innerHTML = ''; current = null; backTo?.isConnected && backTo.focus(); }
function fail(text) { const e = $('err'); if (e) e.innerHTML = text ? `<div class="msg">${esc(text)}</div>` : ''; }
addEventListener('keydown', e => { if (e.key === 'Escape' && !sheet.hidden) closeSheet(); });
const busy = async (btn, work) => {
  if (btn.dataset.busy) return;
  btn.dataset.busy = 1; const t = btn.textContent; btn.textContent = 'Saving\u2026';
  try { await work(); } catch (err) { fail(err.message || 'That did not save. Try again.'); }
  delete btn.dataset.busy; if (btn.isConnected) btn.textContent = t;
};

function openShop(id) {
  const s = byId[id];
  if (!s) return;
  current = { kind: 'shop', id };
  if (found(s)) return showCard(s);
  if (draft && draft.shopId === id) return showQuest();
  showBriefing(s);
}
function storyFor(s) {
  const fill = t => t.replaceAll('{s}', s.name);
  if (found(s)) { const [title, story] = pick(RETURN_QUESTS, s.id + visitsOf(s.id).length); return { title, story: fill(story), kind: s.kind || 'mystery', label: isChain(s) ? 'The Franchise' : 'Return quest' }; }
  if (isChain(s)) { const [title, story] = /starbucks/i.test(s.name) ? CHAIN_QUESTS[0] : pick(CHAIN_QUESTS, s.name); return { title, story: fill(story), kind: 'chain', label: 'The Franchise' }; }
  if (s.story) return { title: s.title, story: s.story, kind: s.kind, label: KINDS[s.kind] };
  const [kind, title, story] = pick(NEW_QUESTS, s.id);
  return { title, story: fill(story), kind, label: KINDS[kind] };
}
const mapsLink = s => `<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.name.replace(/[()]/g, ' ') + ' coffee Manchester')}" target="_blank" rel="noopener">Directions</a>`;
function showBriefing(s) {
  const q = storyFor(s);
  current = { kind: 'shop', id: s.id };
  showSheet({
    top: 'New quest', evil: isChain(s),
    body: `${q.kind === 'bandits' ? bandits('ready') : `<div class="art"><img src="${pinImg(s)}" alt=""></div>`}<p class="kind">${q.label}</p><h2>${esc(q.title)}</h2><p class="story">${esc(q.story)}</p>
      <div class="place"><div><strong>${esc(s.name)}</strong><br>${AREAS[s.area].name}</div>${mapsLink(s)}</div>
      ${s.tip ? `<p class="small">${esc(s.tip)}</p>` : ''}<button class="link small" data-do="edit">Edit this shop</button>`,
    foot: '<button class="btn main" data-do="accept">Accept the quest</button>'
  });
}
function showCard(s) {
  const vs = visitsOf(s.id), r = rarity(s), photo = [...vs].reverse().map(v => Store.photoUrl(v.photo)).find(Boolean), v = overall(vs);
  current = { kind: 'shop', id: s.id };
  const rep = s.replacedBy && byId[s.replacedBy];
  showSheet({
    top: s.status ? 'Fallen tavern' : isChain(s) ? 'The Franchise' : RARITY[r] + ' card', evil: isChain(s),
    body: `<div class="art ${photo ? 'photo' : ''}"><img src="${photo || pinImg(s)}" alt="${photo ? 'Your photo of ' + esc(s.name) : ''}"></div>
      <h2>${esc(s.name)}</h2><p>${AREAS[s.area].name}${TYPES[typeOf(s)] ? ' &middot; ' + TYPES[typeOf(s)].name : ''}${s.status ? '<br>This tavern has fallen. Its card stays with you.' : ''}${rep ? '<br>Replaced by ' + esc(rep.name) + '.' : ''}</p>
      <div class="big"><b>${v.toFixed(1)}</b>out of 5${isChain(s) ? `<br>Times corrupted: ${vs.length}` : ''}</div><br>
      <div class="scores">${CATS.map(c => `<div>${CAT_NAMES[c]}<b>${catAvg(vs, c) ? catAvg(vs, c).toFixed(1) : '&ndash;'}</b></div>`).join('')}</div>
      ${[...vs].reverse().map(visitHtml).join('')}<button class="link small" data-do="edit">Edit this shop</button>`,
    foot: s.status ? '' : '<button class="btn main" data-do="accept">Return to this shop</button>'
  });
}
const visitHtml = v => `<div class="visit"><strong>${new Date(v.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</strong>${v.title ? `<br>${esc(v.title)}` : ''}
  <ul>${v.crew.map(m => `<li><strong>${esc(m.name)}</strong>: ${esc(m.order || 'no order')}, ${avg(CATS.map(c => m[c]).filter(n => n > 0)).toFixed(1)}${m.note ? `<br>${esc(m.note)}` : ''}</li>`).join('')}</ul>
  <button class="link small" data-do="delvisit" data-id="${esc(v.id)}">Delete this visit</button></div>`;

/* ---------- Bandits: The Franchise's rogue vending machines ---------- */
// mood: 'ready' (briefing), 'low', 'mid' or 'high' (after the coffee score)
const bandits = mood => `<div class="art bandits ${mood}">${['sneak', 'leader', 'brute'].map(b => `<img src="img/bandit-${b}.png" alt="">`).join('')}</div>`;

/* ---------- Quest flow ---------- */
const DRAFT_KEY = 'coffee-quest-draft' + (Store.draftKey || ''), STEPS = ['arrive', 'orders', 'vibe', 'seating', 'food', 'coffee', 'record'];
let draft = null;
const keepDraft = () => { try { draft ? localStorage.setItem(DRAFT_KEY, JSON.stringify(draft)) : localStorage.removeItem(DRAFT_KEY); } catch (e) {} };
window.claude?.hot?.snapshot?.(() => ({ draft }));

function startQuest(s) {
  const q = storyFor(s);
  draft = { id: newId('v'), shopId: s.id, step: 0, title: q.title, kind: isChain(s) ? 'chain' : q.kind, crew: party.map(p => p.hero), entries: {}, type: '', photo: '', noFood: false };
  keepDraft(); showQuest();
}
const crewNow = () => party.filter(p => draft.crew.includes(p.hero));
const entry = h => draft.entries[h] ||= {};
const catDone = c => (c === 'food' && draft.noFood) || crewNow().every(m => entry(m.hero)[c] > 0);
function clueHtml(c) {
  if (!catDone(c)) return '';
  let text;
  if (c === 'food' && draft.noFood) text = CLUES.food.none[0];
  else {
    const b = band(avg(crewNow().map(m => entry(m.hero)[c])));
    text = c === 'coffee' ? ENDINGS[draft.kind][b] : pick(CLUES[c][b], draft.id + c);
  }
  return c === 'coffee' ? '<div class="clue"><p>Every rating is in. The party puts down its cups, and the room goes quiet.</p></div>' : `<div class="clue"><p>${esc(text)}</p></div>`;
}
const heroRow = (m, inner) => `<div class="row"><img src="${heroImg(m.hero)}" alt=""><div><b>${esc(m.name)}</b>${inner}</div></div>`;
function showQuest() {
  const s = byId[draft.shopId];
  if (!s) { draft = null; keepDraft(); return closeSheet(); }
  current = { kind: 'quest' };
  const step = STEPS[draft.step], evil = isChain(s);
  let body, next = 'Continue';
  if (step === 'arrive') {
    next = 'We have arrived';
    body = `<h2>Travel to ${esc(s.name)}</h2><p>${AREAS[s.area].name}. ${mapsLink(s)}</p>${s.tip ? `<p class="small">${esc(s.tip)}</p>` : ''}
      <p>Who is on this quest?</p>${party.length ? `<div class="pick">${party.map(p => `<button data-do="crew" data-v="${p.hero}" aria-pressed="${draft.crew.includes(p.hero)}"><img src="${heroImg(p.hero)}" alt="">${esc(p.name)}</button>`).join('')}</div>` : '<p><strong>Your party is empty.</strong> Recruit at least one hero first.</p>'}`;
    if (!party.length) next = 'Recruit the party';
  } else if (step === 'orders') {
    body = `<h2>Gather supplies</h2><p>What did each hero order?</p>${crewNow().map(m => heroRow(m, `<div class="field" style="margin:0"><input id="order-${m.hero}" data-order="${m.hero}" maxlength="60" value="${esc(entry(m.hero).order)}" placeholder="Flat white" aria-label="Order for ${esc(m.name)}" autocomplete="off"></div>`)).join('')}`;
  } else if (step === 'record') {
    next = evil ? 'Flee the fortress' : 'Complete the quest';
    body = `<h2>Write the record</h2>${evil ? '' : `<p>What type of place is this?</p><div class="pick types">${Object.entries(TYPES).map(([k, t]) => `<button data-do="type" data-v="${k}" aria-pressed="${draft.type === k}"><img src="img/${k}.png" alt=""><strong>${t.name}</strong><small>${t.note}</small></button>`).join('')}</div><br>`}
      <p>Last words from the party <span class="small">(optional)</span></p>${crewNow().map(m => heroRow(m, `<div class="field" style="margin:0"><input id="note-${m.hero}" data-note="${m.hero}" maxlength="140" value="${esc(entry(m.hero).note)}" placeholder="One-line review" aria-label="Review from ${esc(m.name)}" autocomplete="off"></div>`)).join('')}
      <label class="field">Photo <span class="small">(optional)</span><input type="file" id="photo" accept="image/*"></label><div id="preview">${draft.photo ? `<div class="art photo"><img src="${Store.photoUrl(draft.photo)}" alt="Your photo"></div>` : ''}</div>`;
  } else {
    const c = CLUES[step];
    const lines = step === 'vibe' ? `<div class="clue" style="margin-bottom:18px">${crewNow().filter(m => entry(m.hero).order).map(m => `<p>${esc(pick(HEROES[m.hero].order, draft.id + m.hero).replaceAll('{n}', m.name).replaceAll('{o}', entry(m.hero).order))}</p>`).join('') || '<p>The party orders nothing. The bar staff remain professional.</p>'}</div>` : '';
    body = `${lines}${step === 'coffee' && draft.kind === 'bandits' ? bandits('ready') : ''}<h2>${c.title}</h2><p>${c.ask} 1 is grim. 5 is glorious.</p>
      ${step === 'food' ? `<div class="seg"><button data-do="nofood" data-v="" aria-pressed="${!draft.noFood}">We ate</button><button data-do="nofood" data-v="1" aria-pressed="${draft.noFood}">No food</button></div>` : ''}
      <div id="rows" ${step === 'food' && draft.noFood ? 'hidden' : ''}>${crewNow().map(m => heroRow(m, `<div class="rate" role="group" aria-label="${CAT_NAMES[step]} score from ${esc(m.name)}">${[1, 2, 3, 4, 5].map(n => `<button data-do="rate" data-h="${m.hero}" data-v="${n}" class="${n <= (entry(m.hero)[step] || 0) ? 'on' : ''}" aria-pressed="${entry(m.hero)[step] === n}">${n}</button>`).join('')}</div>`)).join('')}</div>
      <div id="clue" aria-live="polite">${clueHtml(step)}</div>`;
  }
  showSheet({
    top: `${esc(draft.title)}`, steps: [draft.step + 1, STEPS.length], evil, body,
    foot: `<button class="btn main" data-do="next">${next}</button>${draft.step ? '<button class="btn quiet" data-do="back">Back</button>' : '<button class="btn quiet" data-do="abandon">Abandon the quest</button>'}`
  });
}
async function finishQuest() {
  const s = byId[draft.shopId], crew = crewNow();
  const before = totalXp(), newArea = !isChain(s) && !clearedAreas().has(s.area);
  const visit = { shopId: s.id, at: Date.now(), title: draft.title, type: isChain(s) ? '' : draft.type, photo: '',
    crew: crew.map(m => { const e = entry(m.hero), o = { hero: m.hero, name: m.name, order: (e.order || '').trim(), note: (e.note || '').trim() };
      for (const c of CATS) if (e[c] > 0 && !(c === 'food' && draft.noFood)) o[c] = e[c];
      return o; }) };
  let photoLost = false;
  if (draft.photo) { try { visit.photo = await Store.uploadPhoto(draft.photo); } catch (e) { photoLost = true; } }
  await Store.set('visits', draft.id, visit);
  const kind = draft.kind, result = band(avg(crew.map(m => entry(m.hero).coffee))), ending = ENDINGS[kind][result], title = draft.title;
  draft = null; keepDraft();
  const xp = totalXp(), r = rarity(s), [n, all] = areaCount(s.area), evil = isChain(s), fight = !evil && canFight(s.area);
  current = { kind: 'done', id: s.id };
  showSheet({
    top: evil ? 'You survived' : 'Quest complete', evil,
    body: `<div class="art crew">${crew.map(m => `<img src="${heroImg(m.hero)}" alt="${esc(m.name)}">`).join('')}</div>
      ${kind === 'bandits' ? bandits(result) : ''}<p class="kind">${esc(title)}</p><p class="story">${esc(ending)}</p>
      <div class="big"><b>+${xp - before} XP</b>Level ${level(xp)}: ${rankOf(level(xp))}</div><br>
      ${level(xp) > level(before) ? `<div class="boon"><p class="kind">Level up. New boon</p><h3>${boonAt(level(xp))[0]}</h3><p>${boonAt(level(xp))[1]}</p></div><br>` : ''}
      <div class="grid" style="grid-template-columns:minmax(0,210px);justify-content:center">${cardHtml(s)}</div><br>
      ${newArea ? `<p class="clue">The fog lifts over ${AREAS[s.area].name}. It smells of rain and espresso.</p>` : ''}
      ${!evil && n === all ? `<p class="clue">${AREAS[s.area].name} is complete.${fight ? ` ${VILLAINS[s.area].name} has noticed.` : ''}</p>` : ''}
      ${photoLost ? '<p><strong>The photo did not save.</strong> The rest of the visit is safe.</p>' : ''}`,
    foot: (fight ? `<button class="btn main" data-do="fight" data-v="${s.area}">Face ${VILLAINS[s.area].name}</button>` : !evil && n === all ? `<button class="btn main" data-do="recap" data-v="${s.area}">Play the area recap</button>` : '') + `<button class="btn ${!evil && n === all ? 'quiet' : 'main'}" data-do="tomap">Back to the map</button>`
  });
}

/* ---------- Boss battle ---------- */
let battle = null;
const villainImg = a => VILLAINS[a].art ? `img/villains/${a}.png` : 'img/chain.png';
function startBattle(a) {
  const ids = [...new Set(recapVisits(a).map(v => v.shopId))].filter(id => open(byId[id]));
  const top = ids.map(id => [id, overall(visitsOf(id))]).sort((x, y) => y[1] - x[1]).slice(0, 2).map(x => x[0]);
  if (!party.length) { closeSheet(); return showTab('party'); }
  battle = { a, top, heroes: party.map(p => ({ ...p })), votes: [], line: '' };
  drawBattle();
}
function drawBattle() {
  const { a, top, heroes, votes, line } = battle, v = VILLAINS[a], i = votes.length, turn = heroes[i];
  current = { kind: 'battle' };
  const left = (heroes.length - i) / heroes.length * 100;
  showSheet({
    top: 'Boss battle', evil: true,
    body: `<div class="art foe ${i ? 'hit' : ''}"><img src="${villainImg(a)}" alt=""></div>
      <div class="hp"><strong>${v.name}</strong><div><i style="width:${left}%"></i></div></div>
      <p aria-live="polite">${i ? esc(line) : v.intro}</p>
      <div class="turn"><img src="${heroImg(turn.hero)}" alt=""><p><strong>${esc(turn.name)}</strong>, which shop is your champion?</p></div>
      <div class="pick champs">${top.map(id => `<button data-do="vote" data-v="${esc(id)}"><img src="${pinImg(byId[id])}" alt=""><strong>${esc(byId[id].name)}</strong><small>Your score: ${overall(visitsOf(id)).toFixed(1)}</small></button>`).join('')}</div>`,
    foot: ''
  });
}
async function winBattle() {
  const { a, top, votes } = battle, v = VILLAINS[a], count = id => votes.filter(x => x === id).length;
  const tie = top.length > 1 && count(top[0]) === count(top[1]), champion = top.length > 1 && count(top[1]) > count(top[0]) ? top[1] : top[0];
  const before = totalXp();
  await Store.set('battles', a, { at: Date.now(), champion });
  const s = byId[champion], xp = totalXp(), up = level(xp) > level(before), c = COSTUMES[a], heroes = battle.heroes;
  battle = null; current = { kind: 'done', id: champion };
  showSheet({
    top: 'Victory',
    body: `<div class="art foe dead"><img src="${villainImg(a)}" alt=""></div><p class="kind">${v.name} is defeated</p>
      <p class="story">${v.defeat.replaceAll('{w}', esc(s.name))}</p>
      ${tie ? '<p>The vote was a tie, so the higher score wins.</p>' : ''}
      <div class="big"><b>+${BATTLE_XP} XP</b>Level ${level(xp)}: ${rankOf(level(xp))}</div><br>
      ${up ? `<div class="boon"><p class="kind">Level up. New boon</p><h3>${boonAt(level(xp))[0]}</h3><p>${boonAt(level(xp))[1]}</p></div><br>` : ''}
      <p><strong>Champion of ${AREAS[a].name}</strong></p><div class="grid" style="grid-template-columns:minmax(0,210px);justify-content:center">${cardHtml(s)}</div><br>
      ${c ? `<div class="set on"><div>${heroes.map(m => `<img src="${heroImg(m.hero, a)}" alt="">`).join('')}</div><p class="kind">New costumes</p><h3>${c.name}</h3><p>${c.about}</p><p><em>${c.line}</em></p></div><ul class="looks">${heroes.map(m => `<li><img src="${heroImg(m.hero, a)}" alt=""><p class="look"><b>${LOOKS[a][m.hero][0]}</b>${LOOKS[a][m.hero][1]}</p></li>`).join('')}</ul><p>Put them on in Party.</p>` : ''}`,
    foot: `<button class="btn main" data-do="recap" data-v="${a}">Play the area recap</button><button class="btn quiet" data-do="tomap">Back to the map</button>`
  });
}

/* ---------- Area recap ---------- */
const recapVisits = a => visits.filter(v => byId[v.shopId]?.area === a && !isChain(byId[v.shopId]));
const SLIDE_MS = 6000, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let show = null;
// A close-up of the map, used when a visit has no photo.
function mapCrop(s) {
  const c = Object.assign(document.createElement('canvas'), { width: 360, height: 640 }), m = $('world').querySelector('img'), g = c.getContext('2d');
  const w = 200, h = w * 640 / 360, x = Math.min(MAP_W - w, Math.max(0, s.x - w / 2)), y = Math.min(MAP_H - h, Math.max(0, s.y - h * .34));
  try { g.drawImage(m, x, y, w, h, 0, 0, 360, 640); return c.toDataURL('image/jpeg', .85); } catch (e) { return 'img/map.jpg'; }
}
const visitScore = v => avg(CATS.map(c => catAvg([v], c)).filter(n => n > 0));
function recapSlides(a) {
  const vs = recapVisits(a), [n, all] = areaCount(a), done = all && n === all, [title, line] = RECAPS[a];
  const cast = [...new Set(vs.flatMap(v => v.crew.map(m => m.hero)))].filter(h => HEROES[h]);
  const castHtml = `<div class="cast">${cast.map(h => `<img src="${heroImg(h)}" alt="">`).join('')}</div>`;
  const ids = [...new Set(vs.map(v => v.shopId))], best = (f) => ids.map(id => [byId[id], f(visitsOf(id))]).filter(x => x[1] > 0).sort((x, y) => y[1] - x[1])[0];
  const people = {};
  for (const v of vs) for (const m of v.crew) { const p = people[m.hero] ||= { name: m.name, s: [] }; p.name = m.name; p.s.push(...CATS.map(c => m[c]).filter(x => x > 0)); }
  const judges = Object.values(people).filter(p => p.s.length).sort((x, y) => avg(x.s) - avg(y.s));
  const top = best(overall), cup = best(x => catAvg(x, 'coffee')), vibe = best(x => catAvg(x, 'vibe')), food = best(x => catAvg(x, 'food'));
  const award = (k, x) => x ? `<div><dt>${k}</dt><dd>${esc(x[0].name)}, ${x[1].toFixed(1)}</dd></div>` : '';
  const mid = vs.length ? byId[vs[0].shopId] : { x: 400, y: 500 };
  return [
    { bg: mapCrop(mid), html: `<div class="mid"><h2>${title}</h2><p>${done ? 'The area is complete.' : `The story so far: ${n} of ${all} shops.`}</p>${castHtml}</div>` },
    ...vs.map(v => {
      const s = byId[v.shopId], quotes = v.crew.filter(m => m.note), q = quotes.length ? pick(quotes, v.id) : null, photo = Store.photoUrl(v.photo);
      return { bg: mapCrop(s), photo, html: `${photo ? `<div class="shot"><img src="${photo}" alt="Photo from ${esc(s.name)}"></div>` : ''}<div class="text"><h2>${esc(s.name)}</h2><p>${new Date(v.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })} &middot; ${visitScore(v).toFixed(1)} out of 5</p>${q ? `<p class="quote">&ldquo;${esc(q.note)}&rdquo; ${esc(q.name)}</p>` : v.title ? `<p class="quote">${esc(v.title)}</p>` : ''}</div>` };
    }),
    { bg: mapCrop(mid), html: `<div class="mid"><h2>The awards</h2><dl>${award('Best of the area', top)}${award('Best coffee', cup)}${award('Best vibe', vibe)}${award('Best food', food)}${judges.length > 1 ? `<div><dt>Harshest critic</dt><dd>${esc(judges[0].name)}, ${avg(judges[0].s).toFixed(1)}</dd></div><div><dt>Easiest to please</dt><dd>${esc(judges[judges.length - 1].name)}, ${avg(judges[judges.length - 1].s).toFixed(1)}</dd></div>` : ''}</dl></div>` },
    { bg: mapCrop(mid), html: `<div class="mid"><h2>${done ? AREAS[a].name + ' is yours' : 'To be continued'}</h2><p>${done ? line + (byId[Store.data.battles[a]?.champion] ? ` Champion: ${esc(byId[Store.data.battles[a].champion].name)}.` : '') : `${all - n} ${all - n === 1 ? 'shop waits' : 'shops wait'} in the fog. So does something else.`}</p>${castHtml}</div>` }
  ];
}
function playRecap(a) {
  show = { slides: recapSlides(a), i: 0, play: !calm, back: document.activeElement };
  $('show').hidden = false;
  drawSlide();
}
function drawSlide() {
  clearTimeout(show.timer);
  const { slides, i } = show, el = $('show'), last = i === slides.length - 1;
  el.innerHTML = `<div class="bg"></div>${slides[i].html}<div class="bars">${slides.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div>
    <div class="ctl"><button data-s="prev">Back</button><button data-s="play">${show.play ? 'Pause' : 'Play'}</button><button data-s="next">${last ? 'Again' : 'Next'}</button><button data-s="close">Close</button></div>`;
  el.querySelector('.bg').style.backgroundImage = `url("${slides[i].bg}")`;
  const shot = el.querySelector('.shot img');
  if (shot) shot.onerror = () => shot.parentNode.remove();   // the map close-up behind it stays
  if (slides[i + 1]?.photo) new Image().src = slides[i + 1].photo;
  el.querySelector(`[data-s=${show.focus || 'next'}]`).focus({ preventScroll: true });
  if (show.play && !last) show.timer = setTimeout(() => { show.i++; drawSlide(); }, SLIDE_MS);
}
function closeShow() { clearTimeout(show.timer); $('show').hidden = true; $('show').innerHTML = ''; if (show.back?.isConnected) show.back.focus(); show = null; }
function stepShow(d) { const n = show.slides.length; show.i = d > 0 && show.i === n - 1 ? 0 : Math.min(n - 1, Math.max(0, show.i + d)); drawSlide(); }
$('show').addEventListener('click', e => {
  const k = e.target.closest('[data-s]')?.dataset.s;
  if (k === 'close') return closeShow();
  if (k) show.focus = k;
  if (k === 'play') { show.play = !show.play; return drawSlide(); }
  stepShow(k === 'prev' || (!k && e.clientX < innerWidth * .3) ? -1 : 1);
});
addEventListener('keydown', e => {
  if (!show) return;
  if (e.key === 'Escape') closeShow();
  if (e.key === 'ArrowRight') stepShow(1);
  if (e.key === 'ArrowLeft') stepShow(-1);
});

/* ---------- Add and edit shops ---------- */
let form = null, placing = null;
function showForm(s) {
  form = s ? { id: s.id, name: s.name, type: s.type, x: s.x, y: s.y, old: s } : { id: newId('shop'), name: '', type: 'indie' };
  drawForm();
}
function drawForm(mode) {
  current = { kind: 'form' };
  const s = form.old, evil = form.type === 'chain';
  showSheet({
    top: s ? 'Edit shop' : 'Add a shop', evil,
    body: mode === 'replace'
      ? `<h2>Replace ${esc(s.name)}</h2><p>The new shop takes the same place on the map and gets a new quest. ${found(s) ? 'The old card stays in your collection.' : ''}</p><label class="field">Name of the new shop<input id="newname" maxlength="60" autocomplete="off"></label>`
      : `<div class="art"><img src="img/${evil ? 'chain' : 'unknown'}.png" alt=""></div><label class="field">Shop name<input id="shopname" maxlength="60" value="${esc(form.name)}" autocomplete="off"></label>
        <p><strong>What is it?</strong></p><div class="seg"><button data-do="ftype" data-v="indie" aria-pressed="${!evil}">Independent</button><button data-do="ftype" data-v="chain" aria-pressed="${evil}">Chain</button></div>
        <p class="small">${evil ? 'Chains belong to The Franchise. They never count towards an area.' : 'Independents count towards completing their area.'}</p>
        ${s ? `<br><button class="btn quiet" data-do="move">Move the pin</button><br>${s.status ? '<button class="btn quiet" data-do="reopen">Mark as open again</button>' : '<button class="btn quiet" data-do="shut">Mark as closed</button><br><button class="btn quiet" data-do="replace">Replaced by a new shop</button>'}${!s.base && !found(s) ? '<br><button class="btn quiet" data-do="delshop">Delete this shop</button>' : ''}` : ''}`,
    foot: mode === 'replace' ? '<button class="btn main" data-do="doreplace">Replace the shop</button>' : s ? '<button class="btn main" data-do="saveshop">Save changes</button>' : '<button class="btn main" data-do="toplace">Choose its place on the map</button>'
  });
}
function readName() {
  const el = $('shopname');
  if (el) form.name = el.value.trim();
  if (!form.name) { fail('Type a shop name first.'); el?.focus(); return false; }
  return true;
}
const patchShop = async (s, patch) => {
  const was = { ...(Store.data.shops[s.id] || {}) };
  await Store.set('shops', s.id, { ...was, ...patch });
};
function startPlacing() {
  placing = { id: form.id, name: form.name, type: form.type, x: form.x ?? null, y: form.y ?? null, area: form.old?.area, old: form.old };
  closeSheet(); showTab('map');
  $('mapbar').hidden = true; $('placebar').hidden = false;
  if (placing.x != null) focusOn(placing.x, placing.y, 2);
  renderPins(); placeText();
}
const placeText = () => { $('placetext').textContent = placing.x == null ? `Tap the map where ${placing.name} belongs.` : `${placing.name} is in ${AREAS[placing.area].name}. Tap again to move it.`; };
function stopPlacing() { placing = null; $('mapbar').hidden = false; $('placebar').hidden = true; renderPins(); }
$('placeno').onclick = stopPlacing;
$('placeok').onclick = async () => {
  const p = placing;
  if (p.x == null) { $('placetext').textContent = 'Tap the map first, then save.'; return; }
  try {
    const patch = { x: p.x, y: p.y, area: p.area };
    if (p.old) await patchShop(p.old, patch); else await Store.set('shops', p.id, { name: p.name, type: p.type, ...patch });
    stopPlacing(); openShop(p.id);
  } catch (err) { $('placetext').textContent = err.message || 'That did not save. Try again.'; }
};
$('add').onclick = () => showForm(null);
$('random').onclick = () => {
  const list = shops.filter(s => open(s) && !isChain(s) && !found(s));
  if (!list.length) return notice('You have found every shop. There is nothing left to fear.', true);
  const s = list[Math.floor(Math.random() * list.length)];
  focusOn(s.x, s.y, 2.2); showBriefing(s);
};

/* ---------- Actions inside sheets ---------- */
const actions = {
  close: closeSheet,
  accept() {
    const s = byId[current.id];
    if (draft && draft.shopId !== s.id) {
      const other = byId[draft.shopId];
      if (other && !current.sure) { current.sure = true; return fail(`You have an unfinished quest at ${other.name}. Tap again to abandon it and start this one.`); }
    }
    if (draft && draft.shopId === s.id) return showQuest();
    startQuest(s);
  },
  abandon() { draft = null; keepDraft(); closeSheet(); },
  back() { draft.step--; keepDraft(); showQuest(); },
  next(btn) {
    const step = STEPS[draft.step];
    if (step === 'arrive') {
      if (!party.length) { closeSheet(); showTab('party'); return; }
      if (!crewNow().length) return fail('Choose at least one hero.');
    } else if (step === 'record') {
      if (!isChain(byId[draft.shopId]) && !draft.type) return fail('Choose a type for this place.');
      return busy(btn, finishQuest);
    } else if (step !== 'orders' && !catDone(step)) return fail('Every hero on the quest must give a score.');
    draft.step++; keepDraft(); showQuest();
  },
  crew(b) {
    const h = b.dataset.v, on = !draft.crew.includes(h);
    draft.crew = on ? [...draft.crew, h] : draft.crew.filter(x => x !== h);
    b.setAttribute('aria-pressed', on); fail(''); keepDraft();
  },
  rate(b) {
    const c = STEPS[draft.step], v = +b.dataset.v, had = catDone(c);
    entry(b.dataset.h)[c] = v;
    b.parentNode.querySelectorAll('button').forEach((x, i) => { x.classList.toggle('on', i < v); x.setAttribute('aria-pressed', i + 1 === v); });
    fail(''); $('clue').innerHTML = clueHtml(c); keepDraft();
    if (!had && catDone(c)) $('clue').scrollIntoView({ block: 'end', behavior: 'smooth' });
  },
  nofood(b) { draft.noFood = !!b.dataset.v; keepDraft(); showQuest(); },
  type(b) {
    draft.type = b.dataset.v; fail(''); keepDraft();
    b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
  },
  fight(b) { startBattle(b.dataset.v); },
  async vote(b) {
    if (battle.busy) return;
    const h = battle.heroes[battle.votes.length], id = b.dataset.v;
    battle.votes.push(id);
    battle.line = pick(ATTACKS[h.hero], battle.a + h.hero).replaceAll('{n}', h.name).replaceAll('{s}', byId[id].name);
    if (battle.votes.length < battle.heroes.length) return drawBattle();
    battle.busy = true;
    try { await winBattle(); } catch (err) { battle.votes.pop(); battle.busy = false; fail(err.message || 'That did not save. Try again.'); }
  },
  recap(b) { const a = b.dataset.v; closeSheet(); showTab('cards'); playRecap(a); },
  tomap() { const s = byId[current.id]; closeSheet(); showTab('map'); if (s) focusOn(s.x, s.y, 1.6); },
  edit() { showForm(byId[current.id]); },
  ftype(b) { form.name = $('shopname').value.trim(); form.type = b.dataset.v; drawForm(); },
  toplace() { if (readName()) startPlacing(); },
  move() { if (readName()) startPlacing(); },
  saveshop(b) { if (readName()) busy(b, async () => { await patchShop(form.old, { name: form.name, type: form.type }); openShop(form.id); }); },
  shut(b) { busy(b, async () => { await patchShop(form.old, { status: 'closed' }); closeSheet(); notice(`${form.old.name} is marked as closed.`, true); }); },
  reopen(b) { busy(b, async () => { await patchShop(form.old, { status: '', replacedBy: '' }); openShop(form.id); }); },
  replace() { drawForm('replace'); },
  doreplace(b) {
    const name = $('newname').value.trim(), s = form.old;
    if (!name) return fail('Type the name of the new shop first.');
    form.newId ||= newId('shop');
    busy(b, async () => {
      await Store.set('shops', form.newId, { name, type: s.type, x: s.x, y: s.y, area: s.area });
      await patchShop(s, { status: 'closed', replacedBy: form.newId });
      openShop(form.newId);
    });
  },
  delshop(b) {
    if (!form.sure) { form.sure = true; return fail('Tap again to delete this shop. You cannot undo this.'); }
    busy(b, async () => { await Store.del('shops', form.id); closeSheet(); });
  },
  delvisit(b) {
    if (current.sure !== b.dataset.id) { current.sure = b.dataset.id; return fail('Tap "Delete this visit" again to delete it. You cannot undo this.'); }
    const id = current.id;
    busy(b, async () => { const gone = visits.find(v => v.id === b.dataset.id); await Store.del('visits', b.dataset.id); if (gone?.photo && Store.deletePhoto) Store.deletePhoto(gone.photo); closeSheet(); if (byId[id] && found(byId[id])) openShop(id); });
  }
};
sheet.addEventListener('click', e => {
  const b = e.target.closest('[data-do]');
  if (b) return actions[b.dataset.do](b);
  const card = e.target.closest('.card');
  if (card) openShop(card.dataset.id);
});
// A photo that cannot load falls back to the shop's pin.
sheet.addEventListener('error', e => {
  const box = e.target.closest?.('.art.photo'), s = byId[current?.id];
  if (box && s) { box.classList.remove('photo'); e.target.src = pinImg(s); }
}, true);
sheet.addEventListener('input', e => {
  const d = e.target.dataset;
  if (d.order) { entry(d.order).order = e.target.value; keepDraft(); }
  if (d.note) { entry(d.note).note = e.target.value; keepDraft(); }
});
sheet.addEventListener('change', async e => {
  if (e.target.id !== 'photo' || !e.target.files[0]) return;
  const d = draft;
  try {
    const bmp = await createImageBitmap(e.target.files[0]), max = Store.mode === 'cloud' ? 1200 : 520, k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    d.photo = c.toDataURL('image/jpeg', .8);
    if (draft === d && $('preview')) $('preview').innerHTML = `<div class="art photo"><img src="${Store.photoUrl(d.photo)}" alt="Your photo"></div>`;
    fail(''); keepDraft();
  } catch (err) { fail('That photo could not be opened. Try a JPEG or PNG.'); }
});

/* ---------- Start ---------- */
function refresh() { derive(); drawFog(); renderHead(); renderPins(); renderCards(); renderParty(); renderWardrobe(); renderRewards(); }
refresh(); showTab('map');
const MODE_TEXT = { cloud: 'Progress is saved to this page, so it is safe if you change phone.', local: 'Progress is saved only in this browser.' };
let welcomed = false;
function boot(saved) {
  try { draft = saved?.draft || JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null'); } catch (e) {}
  if (Store.mode === 'loading') notice('Loading your saves\u2026');
  Store.init(refresh, mode => {
    if (mode === 'slow') return notice('Your saves are slow to load. Check your connection.');
    if (mode === 'error') return notice(Store.errorText || 'Your saves did not load. Close the page and open it again.');
    notice(''); $('savemode').textContent = Store.modeText || MODE_TEXT[mode]; refresh();
    if (welcomed) return;
    welcomed = true;
    if (draft && byId[draft.shopId]) showQuest();
    else if (!party.length) showTab('party');
  });
}
if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data);
}
