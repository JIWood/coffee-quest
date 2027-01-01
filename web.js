// Start screen, invite link, backup and restore. Only in the web version.
{
const box = document.getElementById('start'), tools = document.getElementById('webtools');
const save = c => { localStorage.setItem(CHOICE_KEY, JSON.stringify(c)); location.hash = ''; location.reload(); };
const clean = s => String(s || '').trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
const invited = clean((location.hash.match(/^#join-([\w-]+)$/) || [])[1]);

function startScreen(message) {
  const party = Store.hasParty();
  box.hidden = false;
  box.innerHTML = `<div><div class="lineup">${['rogue', 'paladin', 'druid'].map(h => `<img src="img/${h}.png" alt="">`).join('')}</div><h1>The Coffee Quest</h1>
    <p id="startmsg" role="alert">${message || (invited ? 'You have been summoned to a party.' : 'Every coffee shop in Manchester. One party. No refunds.')}</p>
    <form id="join"><label class="field">Party code<input id="code" maxlength="60" autocomplete="off" autocapitalize="none" spellcheck="false" ${party ? '' : 'disabled'}></label>
    <button class="btn main" ${party ? '' : 'disabled'}>Join the party</button></form>
    ${party ? '' : '<p class="small">Shared parties are not set up yet.</p>'}
    <button class="btn" id="solo">Play alone</button>${choice ? '<button class="btn quiet" id="stay">Go back</button>' : ''}</div>`;
  const code = box.querySelector('#code');
  code.value = invited || (choice?.code || '');
  box.querySelector('#join').onsubmit = e => {
    e.preventDefault();
    const c = clean(code.value);
    if (c.length < 8) { box.querySelector('#startmsg').textContent = 'That party code is too short. Ask your party for the full code.'; return; }
    save({ mode: 'party', code: c });
  };
  box.querySelector('#solo').onclick = () => save({ mode: 'solo' });
  if (choice) box.querySelector('#stay').onclick = () => { box.hidden = true; };
}

const say = t => { tools.querySelector('#webmsg').textContent = t; };
async function backup() {
  const out = { game: 'coffee-quest', version: 1, saved: new Date().toISOString(), data: structuredClone(Store.data), photos: {} };
  if (Store.mode === 'cloud') for (const v of Object.values(out.data.visits)) if (v.photo) { try { out.photos[v.photo] = await Store.getPhoto(v.photo); } catch (e) {} }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(out)], { type: 'application/json' }));
  a.download = 'coffee-quest-backup.json'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
async function restore(file) {
  let b;
  try { b = JSON.parse(await file.text()); } catch (e) {}
  if (b?.game !== 'coffee-quest' || !b.data) return say('That file is not a Coffee Quest backup.');
  say('Restoring\u2026');
  try {
    for (const name of Object.keys(Store.data)) for (const [id, doc] of Object.entries(b.data[name] || {})) {
      if (Store.data[name][id]) continue;                 // never replace what is already in this game
      const copy = { ...doc };
      if (name === 'visits' && copy.photo) {
        const image = b.photos?.[copy.photo] || (/^data:/.test(copy.photo) ? copy.photo : '');
        copy.photo = image ? await Store.uploadPhoto(image) : '';
      }
      await Store.set(name, id, copy);
    }
    say('The backup is restored. Nothing that was already here was replaced.');
  } catch (e) { say(e.message || 'The backup did not restore fully. Try again.'); }
}
function drawTools() {
  const party = choice?.mode === 'party';
  tools.innerHTML = `<h2>${party ? 'Shared party' : 'Playing alone'}</h2>
    ${party ? '<p>Send the invite link only to your friends. Anyone with it can change the game.</p><button class="btn" id="invite">Copy the invite link</button>' : ''}
    <button class="btn quiet" id="save">Download a backup</button><label class="btn quiet" for="load">Restore a backup</label><input type="file" id="load" accept=".json,application/json">
    <button class="btn quiet" id="switch">${party ? 'Leave or change party' : 'Join a party'}</button><p id="webmsg" role="status"></p>`;
  if (party) tools.querySelector('#invite').onclick = async () => {
    const url = location.href.split('#')[0] + '#join-' + choice.code;
    try { await navigator.clipboard.writeText(url); say('The invite link is copied.'); } catch (e) { say(url); }
  };
  tools.querySelector('#save').onclick = () => backup().catch(() => say('The backup did not work. Try again.'));
  tools.querySelector('#load').onchange = e => { if (e.target.files[0]) restore(e.target.files[0]); e.target.value = ''; };
  tools.querySelector('#switch').onclick = () => startScreen();
}
drawTools();
if (!choice || (invited && invited !== choice.code)) startScreen();
}
