// Interfaz: vistas, acciones del usuario, partido en directo y guardado.
{
  const N = window.PM;
  let st = null, live = null;
  const ui = { sort: { k: 'ovr', d: -1 }, speed: 1800, feedAll: true, timer: null, tab: 'feed', lgC: null, lgD: 1, lgMd: null, cupC: null, euro: 'UCL', ncomp: null, nconf: '', clubC: null, clubId: null, natView: null,
    srch: { pos: '', age: 40, ovr: 0, val: 0, nat: '', ctry: '', free: false }, newMode: 'fict', newC: 'ESP', newD: 1, newTeam: null, newNat: '', statC: null, histC: 'UCL', lastView: null, schedT: 'club' };
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const M = N.money;
  const P = id => N.P(st, id);
  const PX = id => N.PX(st, id);
  const T = tid => N.team(st, tid);
  const SL = s => N.seasonLabel(s);
  const nm = p => esc(N.name(p));
  const plink = p => p ? `<a href="#" class="pl" data-a="player" data-id="${p.id}">${nm(p)}</a>` : '<span class="mute">Retirado</span>';
  const ovrB = o => `<span class="ovr ${o >= 82 ? 'e' : o >= 72 ? 'g' : o >= 60 ? 'm' : ''}">${o}</span>`;
  const tcol = tid => { const t = T(tid); return t ? `hsl(${t.col} ${N.isNat(tid) ? 45 : 55}% ${t.col2 ? 30 : 36}%)` : '#444'; };
  const cb = tid => `<span class="cb" style="background:${tcol(tid)}">${esc(N.tshort(st, tid))}</span>`;
  const tl = tid => tid == null || !T(tid) ? '<span class="mute">—</span>' : `<a href="#" class="tl" data-a="team" data-t="${tid}">${esc(T(tid).n)}</a>`;
  const tfull = tid => tid == null ? '—' : `${cb(tid)} ${tl(tid)}`;
  const flag = c => `<span class="flag" title="${esc(N.natName(c))}">${esc(c)}</span>`;
  const D = (d, y) => N.dateShort(y ?? st.season, d);
  const DW = (d, y) => N.dateStr(y ?? st.season, d, true);
  const BASEN = { FRIENDLY: 'Amistoso', WC: 'Mundial', EURO: 'Eurocopa', COPA: 'Copa América', AFCON: 'Copa África', ASIA: 'Copa de Asia', GOLD: 'Copa Oro', OFC: 'Copa de Oceanía', NLA: 'Liga de Naciones A', NLB: 'Liga de Naciones B', NLC: 'Liga de Naciones C', NLD: 'Liga de Naciones D', UCL: 'Liga de Campeones', UEL: 'Liga Europa', UECL: 'Liga Conferencia', USC: 'Supercopa de Europa' };
  // temporada que se consulta en Competiciones y Torneos: la actual o una pasada (ui.hy)
  const cx = () => ui.hy == null ? st : N.pastSeason(st, ui.hy);
  const seasonSel = () => { const l = N.pastSeasons(st); return l.length ? sel('hy', ui.hy ?? '', [['', SL(st.season) + ' (actual)']].concat(l.map(y => [y, SL(y)])), 'aria-label="Temporada"') : ''; };
  const champCard = C => C.champ == null ? '' : `<div class="card"><h3>Campeón</h3><p style="font:700 24px 'Barlow Condensed',sans-serif">🏆 ${tfull(C.champ)}</p>${C.sub != null ? `<p class="small">Subcampeón: ${tfull(C.sub)}</p>` : ''}</div>`;
  const PARTIAL = '<p class="small mute">Esta temporada terminó antes de que el juego guardara los resultados, así que solo constan los puestos, los campeones y los goleadores.</p>';
  const compName = id => st.comps[id] ? st.comps[id].n : ui.hy != null && (cx().comps[id] || {}).n ? cx().comps[id].n : BASEN[id] || (/^[LC]-/.test(id) ? (id[0] === 'C' ? 'Copa de ' + N.natName(id.slice(2)) : N.natName(id.slice(2, 5)) + ' ' + id.slice(-1) + 'ª') : id);
  const fxRes = f => !f.r ? '' : f.r[0] + '-' + f.r[1] + (f.pen ? ` <span class="mute small">(pen. ${f.pen[0]}-${f.pen[1]})</span>` : f.et ? ' <span class="mute small">(pró.)</span>' : '');
  const uTids = () => N.userTids(st);
  const isMe = tid => uTids().includes(tid);
  const ICO = {
    home: '<path d="M3 10.5 12 4l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    squad: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c1.9.7 3.1 2.4 3.5 5.2"/>',
    live: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l6-3.5z"/>',
    comp: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8"/>',
    nat: '<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>',
    market: '<path d="M4 8h15l-3.5-3.5M20 16H5l3.5 3.5"/>',
    cash: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>',
    ball: '<circle cx="12" cy="12" r="9"/><path d="m12 7 4 3-1.5 5h-5L8 10z"/><path d="M12 3v4M21 10l-5 0M3 10h5M7.5 19l2-4M16.5 19l-2-4"/>',
    save: '<path d="M5 3h11l3 3v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M7 3v5h8V3M7 21v-7h10v7"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    next: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    fast: '<path d="M4 6l7 6-7 6zM13 6l7 6-7 6z"/>'
  };
  const ico = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICO[k]}</svg>`;
  const stars = v => { const x = N.clamp((v - 40) / 10, 0.5, 5); const f = Math.floor(x); return '★'.repeat(f) + (x - f >= 0.5 ? '½' : ''); };
  const sel = (a, cur, opts, extra) => `<select data-a="${a}" ${extra || ''}>${opts.map(o => `<option value="${esc(o[0])}" ${String(cur) === String(o[0]) ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select>`;
  const ctryOpts = () => N.uefaRank(st).map(c => [c.c, c.n]);

  // ---------- guardado ----------
  const S = window.PitchStore;
  const SKIP = new Set(['pmap', 'byTeam', 'fxDay', 'fxById']);
  const replacer = (k, v) => SKIP.has(k) ? undefined : (v === 0 && (k === 'inj' || k === 'sus' || k === 'yc')) || (k === 'cond' && v === 100) ? undefined
    : (k === 's' && v && typeof v === 'object' && 'pj' in v) ? Object.fromEntries(Object.entries(v).filter(e => e[1])) : v;
  const userName = s => s.user.club >= 0 ? s.clubs[s.user.club].n : s.user.nat ? N.natName(s.user.nat) : 'Sin equipo';
  const defName = s => userName(s) + ' · ' + SL(s.season);
  function metaOf(id, s) {
    const c = s.clubs[s.user.club];
    return { id, name: s.saveName || defName(s), team: userName(s), abbr: c ? c.s : s.user.nat || '', col: c ? c.col : 0, season: s.season, day: s.day, mode: s.mode, clubMode: s.clubMode || 'fict', created: s.created || Date.now(), updated: Date.now() };
  }
  const saver = { dirty: false, run: null };
  function persist() {
    if (!st || !ui.slot) return;
    if (ui.stale) { toast('Esta pestaña no guarda: la partida se ha abierto en otra pestaña.'); return; }
    saver.dirty = true;
    if (!saver.run) saver.run = flush().finally(() => { saver.run = null; });
  }
  async function flush() {
    while (saver.dirty && st && ui.slot && !ui.stale) {
      saver.dirty = false;
      await new Promise(r => setTimeout(r, 30));
      const id = ui.slot, json = JSON.stringify(st, replacer), meta = metaOf(id, st);
      try {
        await S.save(meta, json);
        meta.size = json.length; ui.saveErr = null; upsertMeta(meta);
        chan?.postMessage({ saved: id, by: TAB });
        if (!ui.askedPersist) { ui.askedPersist = true; S.persist(); }
      } catch (e) {
        ui.saveErr = e && e.name === 'QuotaExceededError' ? 'No queda espacio en el navegador. Borra o descarga partidas antiguas.' : (e && e.message) || 'Error desconocido';
        toast('No se ha podido guardar la partida: ' + ui.saveErr);
        return;
      }
    }
  }
  const idle = () => saver.run || Promise.resolve();
  function upsertMeta(m) { ui.saves = (ui.saves || []).filter(x => x.id !== m.id); ui.saves.unshift(m); }
  async function refreshSaves() { try { ui.saves = await S.list(); } catch (e) { ui.saves = ui.saves || []; } }
  function useState(s) {
    st = s; ui.hy = null;
    for (const p of st.players) { if (p.cond == null) p.cond = 100; if (p.inj == null) p.inj = 0; if (p.sus == null) p.sus = 0; p.s = Object.assign(N.emptyStats(), p.s); }
    st.retired = st.retired || {}; st.history.scorers = st.history.scorers || {};
    N.buildIndex(st); N.indexFx(st);
  }
  function openGame(s, id) { useState(s); ui.slot = id; live = null; ui.stale = false; ui.saveErr = null; pref('last', id); }
  async function loadSlot(id) {
    await idle();
    busy('Cargando partida…');
    let s = null;
    try { s = await S.load(id); } catch (e) { /* abajo */ }
    busy(false);
    if (!s || !s.clubs) { toast('No se ha podido abrir esa partida.'); await refreshSaves(); render(); return; }
    closeModal(); openGame(s, id); render();
  }
  async function newSlot(s, name) { await idle(); s.saveName = name || s.saveName || defName(s); s.created = Date.now(); openGame(s, S.newId()); }
  async function toMenu() { await idle(); st = null; live = null; ui.slot = null; pref('last', ''); closeModal(); await refreshSaves(); render(); }
  function download(data, name, type, ext) {
    const slug = String(name || 'partida').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: type || 'application/json' }));
    a.download = (ext ? slug : 'pitch-' + slug) + (ext || '.json');
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  async function importSave(txt) {
    let s; try { s = JSON.parse(txt); } catch (e) { s = null; }
    if (!s || !s.clubs || !s.players || !s.user) { toast('Ese archivo no es una partida válida.'); return; }
    await newSlot(s, (s.saveName || defName(s)) + ' (importada)');
    closeModal(); after(); toast('Partida importada como nueva ranura.');
  }
  const TAB = Math.random().toString(36).slice(2);
  const chan = window.BroadcastChannel ? new BroadcastChannel('pitchmgr') : null;
  if (chan) chan.onmessage = e => {
    const d = e.data || {}; if (d.by === TAB) return;
    if (d.saved && d.saved === ui.slot && !ui.stale) {
      ui.stale = true;
      modal(`<h2>Partida abierta en otra pestaña</h2><p>Esta partida se acaba de guardar desde otra pestaña. Para no sobrescribir esos cambios, esta pestaña ha dejado de guardar.</p><div class="row"><button class="btn or" data-a="loadslot" data-id="${esc(d.saved)}">Cargar la versión más reciente</button><button class="btn" data-a="menu">Ir al menú de partidas</button></div>`, true);
    }
    if (d.saved || d.removed) refreshSaves().then(() => { if (!st) render(); });
  };

  // ---------- utilidades de interfaz ----------
  function toast(t) { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => el.hidden = true, 3800); }
  function modal(html, narrow) { const m = $('#modal'); m.innerHTML = `<div class="dlg ${narrow ? 'narrow' : ''}" role="dialog" aria-modal="true"><button class="close" data-a="close" aria-label="Cerrar">×</button>${html}</div>`; m.hidden = false; }
  function closeModal() { $('#modal').hidden = true; $('#modal').innerHTML = ''; ui.neg = null; }
  function busy(t) { const b = $('#busy'); if (t) { b.textContent = t; b.hidden = false; } else b.hidden = true; }
  // cede el control al navegador; en pestañas ocultas setTimeout se ralentiza, así que se usa MessageChannel
  const frame = () => new Promise(r => { if (!document.hidden) return setTimeout(r, 0); const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
  function go(v) { st.view = v; render(); const m = $('#main'); if (m) m.scrollTop = 0; }
  const pref = (k, v) => { try { if (v === undefined) return localStorage.getItem('pitchmgr.' + k); localStorage.setItem('pitchmgr.' + k, v); } catch (e) { return null; } };
  ui.mini = pref('nav') === 'mini';
  ui.feedAll = pref('feed') !== 'key';
  ui.clubMode = pref('clubs') === 'fict' ? 'fict' : pref('clubs') === 'real' ? 'real' : 'fict';
  function after() { persist(); render(); }

  // ---------- menú ----------
  const GROUPS = [
    { id: 'home', label: 'Despacho', ico: 'home', views: [['home', 'Despacho']] },
    { id: 'squad', label: 'Plantilla', ico: 'squad', views: [['squad', 'Jugadores'], ['tactics', 'Tácticas y alineación']] },
    { id: 'match', label: 'Partido en directo', ico: 'live', views: [['match', 'Partido en directo']] },
    '-',
    { id: 'comp', label: 'Competiciones', ico: 'comp', views: [['schedule', 'Calendario'], ['league', 'Ligas'], ['cups', 'Copas'], ['europe', 'Europa'], ['stats', 'Goleadores']] },
    { id: 'nat', label: 'Selecciones', ico: 'nat', views: [['mynat', 'Mi selección'], ['natcomp', 'Torneos'], ['ranking', 'Ranking FIFA']] },
    { id: 'market', label: 'Mercado', ico: 'market', views: [['search', 'Buscar jugadores'], ['offers', 'Ofertas y lista'], ['transfers', 'Fichajes del mundo']] },
    { id: 'money', label: 'Finanzas', ico: 'cash', views: [['finances', 'Finanzas']] },
    '-',
    { id: 'world', label: 'Mundo', ico: 'ball', views: [['clubview', 'Clubes'], ['natview', 'Selecciones'], ['countries', 'Ranking UEFA'], ['history', 'Palmarés']] }
  ];
  ui.groupLast = {};
  const viewOk = v => !((v === 'match' && !live) || (v === 'mynat' && !st.user.nat) || (['squad', 'tactics', 'finances', 'offers'].includes(v) && st.user.club < 0));
  const groupOf = v => GROUPS.find(g => g !== '-' && g.views.some(x => x[0] === v));
  function headInfo() {
    const c = st.clubs[st.user.club];
    if (!c) return { tid: st.user.natId, title: N.natName(st.user.nat), sub: 'Seleccionador' };
    const L = N.leagueOf(st, c.id); const pos = L ? N.sortTab(st, L.tab, L.teams).indexOf(c.id) + 1 : 0;
    const row = L && L.tab[c.id];
    return { tid: c.id, title: c.n, sub: (L ? pos + 'º en ' + L.n : '') + (row ? ' · ' + row[1] + 'V ' + row[2] + 'E ' + row[3] + 'D' : '') + (st.user.nat ? ' · Seleccionador de ' + N.natName(st.user.nat) : '') };
  }
  function contLabel() {
    if (live) return live.game.over ? 'Terminar partido' : 'Volver al partido';
    if (st.fired) return 'Buscar club';
    return N.userFxToday(st) ? 'Jugar partido' : 'Continuar';
  }
  function render() {
    clearTimeout(ui.timer);
    const root = $('#root');
    if (!st) { root.innerHTML = startView(); return; }
    const prevMain = $('#main'); const keep = prevMain && ui.lastView === st.view ? prevMain.scrollTop : 0;
    if (!viewOk(st.view)) st.view = 'home';
    const cur = groupOf(st.view); if (cur) ui.groupLast[cur.id] = st.view;
    if (!cur || cur.id !== 'comp' && cur.id !== 'nat') ui.hy = null; // al salir de esas secciones se vuelve a la temporada actual
    const unread = st.inbox.filter(m => !m.read).length;
    const bids = st.inbox.filter(m => m.k === 'bid' && m.open).length;
    const badge = { home: unread ? `<span class="cnt">${unread}</span>` : '', match: live && !live.game.over ? '<span class="live-dot"></span>' : '', market: bids ? `<span class="cnt" title="Ofertas por tus jugadores">${bids}</span>` : '' };
    const navItem = g => {
      const vs = g.views.filter(x => viewOk(x[0])); if (!vs.length) return '';
      const tgt = vs.some(x => x[0] === ui.groupLast[g.id]) ? ui.groupLast[g.id] : vs[0][0];
      return `<a href="#" data-a="go" data-v="${tgt}" class="${cur === g ? 'on' : ''}" title="${g.label}">${ico(g.ico)}<span class="lab">${g.label}</span>${badge[g.id] || ''}</a>`;
    };
    const light = document.documentElement.dataset.theme === 'light';
    const subs = cur ? cur.views.filter(x => viewOk(x[0])) : [];
    const h = headInfo();
    const win = N.windowOpen(st);
    root.innerHTML = `<div class="app ${ui.mini ? 'mini' : ''}">
      <header class="top" style="--tc:${tcol(h.tid)}">
        <button class="ib navt" data-a="navtoggle" aria-label="Plegar o desplegar el menú">${ico('menu')}</button>
        <div class="badge">${esc(N.tshort(st, h.tid))}</div>
        <div><div class="tname">${esc(h.title)}</div><div class="tsub">${esc(h.sub)}</div></div>
        <div class="grow"></div>
        <div class="when"><b>${esc(DW(st.day))}</b>Temporada ${SL(st.season)}${win ? ' · Mercado de ' + win + ' abierto' : ''}</div>
        <details class="menu"><summary>${ico('fast')}<span class="hide-s">Simular</span></summary><div class="pop">
          <button data-a="sim" data-k="next">Hasta mi próximo partido</button><button data-a="sim" data-k="week">Una semana</button><button data-a="sim" data-k="month">Un mes</button><button data-a="sim" data-k="season">Hasta el final de la temporada</button></div></details>
        <button class="cont" data-a="continue">${contLabel()} ${ico('next')}</button>
      </header>
      <div class="shell">
        <nav class="nav" aria-label="Secciones">${GROUPS.map(g => g === '-' ? '<div class="sep"></div>' : navItem(g)).join('')}
          <div class="grow"></div><div class="sep"></div>
          <a href="#" data-a="go" data-v="save" class="${st.view === 'save' ? 'on' : ''}" title="Partidas">${ico('save')}<span class="lab">Partidas</span></a>
          <button data-a="theme" title="Cambiar de tema">${ico(light ? 'moon' : 'sun')}<span class="lab">Tema ${light ? 'oscuro' : 'claro'}</span></button>
        </nav>
        <main id="main">${subs.length > 1 ? `<nav class="subnav">${subs.map(x => `<a href="#" data-a="go" data-v="${x[0]}" class="${st.view === x[0] ? 'on' : ''}">${x[1]}</a>`).join('')}</nav>` : ''}<div class="page" id="page">${(VIEWS[st.view] || VIEWS.home)()}</div></main>
      </div></div>`;
    $('#main').scrollTop = keep;
    ui.lastView = st.view;
    if (st.view === 'match' && live && !live.game.over && !live.paused) ui.timer = setTimeout(tick, ui.speed);
  }

  // ---------- pantalla de inicio ----------
  const when = t => t ? new Date(t).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' }) : '—';
  const kb = n => !n ? '—' : n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.round(n / 1024) + ' KB';
  function savesTable(list, cur) {
    return `<div class="scroll"><table><thead><tr><th>Partida</th><th>Equipo</th><th>Temp.</th><th class="hide-s">Modo</th><th class="hide-s">Guardada</th><th class="n hide-s">Tamaño</th><th></th></tr></thead><tbody>
      ${list.map(m => `<tr class="${m.id === cur ? 'me' : ''}"><td><b>${esc(m.name)}</b>${m.id === cur ? ' <span class="tag or">Abierta</span>' : ''}</td><td class="nw"><span class="cb" style="background:hsl(${m.col || 0} 55% 34%)">${esc(m.abbr)}</span> <span class="hide-s">${esc(m.team)}</span></td><td class="nw">${SL(m.season)}</td><td class="hide-s small">Equipos ${m.clubMode === 'real' ? 'reales' : 'inventados'} · jugadores ${m.mode === 'real' ? 'reales' : 'inventados'}</td><td class="hide-s nw">${when(m.updated)}</td><td class="n hide-s">${kb(m.size)}</td>
        <td class="nw">${m.id === cur ? '' : `<button class="btn sm or" data-a="loadslot" data-id="${esc(m.id)}">Cargar</button> `}<button class="btn sm" data-a="dlslot" data-id="${esc(m.id)}">Descargar</button> <button class="btn sm danger" data-a="askdel" data-id="${esc(m.id)}">Borrar</button></td></tr>`).join('')}
    </tbody></table></div>`;
  }
  const importCard = open => `<details class="card" ${open ? 'open' : ''}><summary><b>Importar una partida guardada</b></summary>
    <p class="small mute">Desde un archivo .json descargado antes. Se añade como partida nueva.</p>
    <p><label class="btn" style="cursor:pointer">Elegir archivo…<input type="file" accept=".json,application/json" data-a="impsave" hidden></label></p></details>`;
  function startView() {
    const saves = ui.saves || [];
    const L = ui.preview;
    let body = '';
    if (!L) body = `<p class="mute">Generando el mundo: 55 países, 110 ligas y 211 selecciones…</p>`;
    else {
      const C = L.countries.find(c => c.c === ui.newC) || L.countries[0];
      const ids = (ui.newD === 1 ? C.d1 : C.d2).slice().sort((a, b) => L.clubs[b].lvl - L.clubs[a].lvl);
      const ctryList = L.countries.slice().sort((a, b) => a.rank - b.rank);
      const t = ui.newTeam != null ? L.clubs[ui.newTeam] : null;
      body = `
      <h2>Nueva partida</h2>
      <h3 style="margin:0 0 8px">Equipos</h3>
      <div class="mode">
        <button class="${ui.clubMode === 'fict' ? 'on' : ''}" data-a="clubmode" data-m="fict"><b>Equipos inventados</b><span class="small mute">Nombres de club generados en el idioma de cada país.</span></button>
        <button class="${ui.clubMode === 'real' ? 'on' : ''}" data-a="clubmode" data-m="real"><b>Equipos reales</b><span class="small mute">Los clubes de verdad de las 55 ligas (composición de las últimas temporadas).</span></button>
      </div>
      ${ui.clubMode === 'real' ? `<div class="card" style="margin-bottom:16px"><p class="small" style="margin-top:0">Incluye ${L.clubs.filter(c => c.real).length} de ${L.clubs.length} clubes; los huecos que no se conocen con seguridad (algunas segundas divisiones pequeñas) siguen con nombre inventado. Puedes corregir o completar la lista: descárgala, edítala (<code>pais;division;nombre;abreviatura</code>, del más fuerte al más débil) y cárgala.</p>
        <div class="row"><button class="btn" data-a="clubcsv">Descargar lista de clubes</button><label class="btn" style="cursor:pointer">Cargar lista propia…<input type="file" accept=".csv,.txt,.tsv,.json" data-a="impclubs" hidden></label>${ui.clubMsg ? `<span class="${ui.clubOk ? 'ok' : 'l'}">${esc(ui.clubMsg)}</span>` : ''}</div></div>` : ''}
      <h3 style="margin:0 0 8px">Jugadores</h3>
      <div class="mode">
        <button class="${ui.newMode === 'fict' ? 'on' : ''}" data-a="newmode" data-m="fict"><b>Jugadores inventados</b><span class="small mute">Futbolistas generados. Cada partida es un mundo distinto.</span></button>
        <button class="${ui.newMode === 'real' ? 'on' : ''}" data-a="newmode" data-m="real"><b>Jugadores reales</b><span class="small mute">Plantillas aproximadas de la temporada 2025/26 de las grandes ligas, o tu propio archivo.</span></button>
      </div>
      ${ui.newMode === 'real' ? `<div class="card" style="margin-bottom:16px"><h3>Base de datos de jugadores reales</h3>
        ${ui.realTxt ? `<p class="small">Se usa el archivo que has cargado en lugar de la base incluida. Elige «Jugadores inventados» y vuelve a «Jugadores reales» para volver a la base incluida.</p>` : `<p class="small" style="margin-top:0"><b>Base incluida: ${N.builtinCount().toLocaleString('es')} futbolistas.</b> Plantillas aproximadas de la temporada 2025/26 de la Premier League, LaLiga, la Serie A, la Bundesliga y la Ligue 1, los grandes de Portugal, Países Bajos, Turquía, Bélgica y Escocia, y las figuras que juegan fuera de Europa (Arabia Saudí, MLS, Brasil, Argentina, México…). Las medias son estimaciones y puede haber traspasos recientes que no estén. Los demás clubes se completan con jugadores generados.${ui.clubMode === 'fict' ? ' Con equipos inventados, los clubes de la base aparecen con su nombre real.' : ''}</p>`}
        <p class="small">También puedes cargar tu propio archivo CSV o JSON con una fila por jugador, que sustituye a la base incluida. Se reconocen directamente:</p>
        <ul class="small"><li>Las bases de datos de EA Sports FC / FIFA que circulan en CSV (columnas <code>long_name</code>, <code>player_positions</code>, <code>overall</code>, <code>potential</code>, <code>age</code>, <code>club_name</code>, <code>league_name</code>, <code>nationality_name</code>).</li>
        <li>Las exportaciones de Transfermarkt (<code>players.csv</code>): sin media, se calcula a partir del valor de mercado y la edad.</li>
        <li>La plantilla propia del juego: <code>${N.IMPORT_COLS.join(';')}</code>.</li></ul>
        <p class="small">La nacionalidad y el país de la liga pueden ir como código FIFA (ESP, ENG, ARG…) o como nombre. Las posiciones pueden ser POR, DFC, LD, LI, MCD, MC, MCO, ED, EI o DC (también GK, CB, ST, Centre-Back…). Los clubes de cada país sustituyen a los inventados por orden de nivel; lo que falte se completa con jugadores generados. Los jugadores sin club europeo juegan en ligas no simuladas y siguen disponibles para su selección.</p>
        <div class="row"><label class="btn" style="cursor:pointer">Cargar archivo…<input type="file" accept=".csv,.txt,.tsv,.json" data-a="impreal" hidden></label><button class="btn" data-a="tpl">Descargar plantilla CSV</button>${ui.realMsg ? `<span class="${ui.realOk ? 'ok' : 'l'}">${esc(ui.realMsg)}</span>` : ''}</div></div>` : ''}
      <div class="grid2"><div class="card"><h3>Elige tu club</h3>
        <div class="row" style="margin-bottom:10px">${sel('newc', ui.newC, ctryList.map(c => [c.c, c.n + ' (' + c.rank + 'º UEFA)']), 'aria-label="País"')}
          <div class="seg"><button class="${ui.newD === 1 ? 'on' : ''}" data-a="newd" data-d="1">${esc(C.n1)}</button><button class="${ui.newD === 2 ? 'on' : ''}" data-a="newd" data-d="2">${esc(C.n2)}</button></div></div>
        <div class="teams">${ids.map(id => { const c = L.clubs[id]; return `<button class="tpick ${ui.newTeam === id ? 'on' : ''}" style="--tc:hsl(${c.col} 55% 36%)" data-a="pickteam" data-t="${id}"><b>${esc(c.n)}</b><span class="small mute">Nivel ${c.lvl.toFixed(0)} · <span class="stars">${stars(c.lvl)}</span></span><br><span class="small">Presupuesto ${M(Math.round(c.bal * 0.6))}</span></button>`; }).join('')}</div></div>
        <div class="card"><h3>Empezar</h3>
          <p class="row"><label for="newnat">Seleccionador (opcional)</label>${sel('newnat', ui.newNat, [['', '— Solo club —']].concat(N.NATIONS.slice().sort((a, b) => a.n.localeCompare(b.n, 'es')).map(n => [n.c, n.n])), 'id="newnat"')}</p>
          <p class="row"><label for="newname">Nombre de la partida</label><input id="newname" type="text" maxlength="60" data-a="newname" value="${esc(ui.newName || '')}" placeholder="Se pone solo si lo dejas vacío" style="width:min(300px,70vw)"></p>
          <p class="small mute">${t ? 'Dirigirás a <b>' + esc(t.n) + '</b> (' + esc(C.n) + ').' : 'Elige un club de la lista.'}${ui.newNat ? ' Además serás seleccionador de ' + esc(N.natName(ui.newNat)) + '.' : ''} La temporada ${SL(L.season)} arranca el 1 de julio con el mercado de verano abierto.</p>
          <div class="row"><button class="btn or" data-a="newgame" ${t ? '' : 'disabled'}>${t ? 'Empezar con ' + esc(t.n) : 'Elige un club'}</button>${!ui.realTxt ? '<button class="btn" data-a="reroll">Generar otro mundo</button>' : ''}</div></div></div>`;
    }
    return `<div class="hero"><div><h1>Pitch Manager</h1><p style="max-width:68ch;margin:0">Dirige un club de cualquiera de las 55 federaciones europeas (dos divisiones por país, copa nacional y Liga de Campeones, Liga Europa, Liga Conferencia y Supercopa) y, si quieres, una de las 211 selecciones del mundo: Mundial, Eurocopa, Copa América, Copa África, Copa de Asia, Copa Oro, Copa de Oceanía, Liga de Naciones y sus clasificaciones. Los partidos se narran en texto, minuto a minuto.</p></div></div>
    <div class="start">
      ${saves.length ? `<div class="card" style="margin-bottom:22px"><h2>Tus partidas (${saves.length})</h2>${savesTable(saves, null)}</div>` : ''}
      ${body}
      <div style="margin-top:20px">${importCard(false)}</div>
    </div>`;
  }
  // mundo de la pantalla de inicio: se genera y luego se aplican equipos reales, la lista propia y los jugadores importados
  function buildWorld() {
    const w = N.newWorld({ mode: 'fict' });
    if (ui.clubMode === 'real') { N.applyRealClubs(w); if (ui.clubTxt) N.importClubs(w, ui.clubTxt); }
    else w.clubMode = 'fict';
    if (ui.newMode === 'real') N.importReal(w, ui.realTxt || N.builtinRows());
    return w;
  }
  async function rebuildPreview(msg) {
    busy(msg || 'Generando el mundo…'); await frame();
    ui.preview = buildWorld(); ui.newTeam = null;
    busy(false); render();
  }
  async function makePreview() {
    if (ui.preview || ui.genBusy) return;
    ui.genBusy = true; await frame();
    ui.preview = buildWorld();
    ui.genBusy = false; ui.newTeam = null;
    if (!st) render();
  }

  // ---------- componentes ----------
  function rosterTable(tid, opts = {}) {
    let ros = N.squad(st, tid).slice();
    const { k, d } = ui.sort;
    const val = { name: p => N.name(p), pos: p => N.POS.indexOf(p.pos), age: p => p.age, ovr: p => p.ovr, pot: p => p.pot, val: p => N.value(p), wage: p => p.wage, con: p => p.con, pj: p => p.s.pj, g: p => p.s.g, as: p => p.s.as, nt: p => p.s.pj ? p.s.nt / p.s.pj : 0, cond: p => p.cond, nat: p => p.nat };
    const f = val[k] || val.ovr;
    ros.sort((a, b) => { const x = f(a), y = f(b); return (typeof x === 'string' ? x.localeCompare(y) : x - y) * d; });
    const th = (key, lab, cls = '') => `<th class="s ${cls}" data-a="sort" data-k="${key}">${lab}${ui.sort.k === key ? (d > 0 ? ' ▲' : ' ▼') : ''}</th>`;
    const own = tid === st.user.club;
    return `<div class="scroll"><table><thead><tr>${th('name', 'Jugador')}${th('pos', 'Pos')}${th('nat', 'Nac', 'hide-s')}${th('age', 'Edad', 'n')}${th('ovr', 'Media', 'n')}${own ? th('pot', 'Pot.', 'n hide-s') : ''}${th('cond', 'Forma', 'n hide-s')}${th('pj', 'PJ', 'n')}${th('g', 'G', 'n')}${th('as', 'A', 'n hide-s')}${th('nt', 'Nota', 'n hide-s')}${th('val', 'Valor', 'n hide-s')}${th('wage', 'Sueldo/sem', 'n hide-s')}${th('con', 'Contrato', 'n hide-s')}</tr></thead><tbody>
      ${ros.map(p => `<tr class="click" data-a="player" data-id="${p.id}"><td>${plink(p)} ${statusTags(p)}</td><td>${p.pos}</td><td class="hide-s">${flag(p.nat)}</td><td class="n">${p.age}</td><td class="n">${ovrB(p.ovr)}</td>${own ? `<td class="n hide-s"><span class="stars">${stars(p.pot)}</span></td>` : ''}<td class="n hide-s">${energy(p.cond / 100)}</td><td class="n">${p.s.pj}</td><td class="n">${p.s.g}</td><td class="n hide-s">${p.s.as}</td><td class="n hide-s">${p.s.pj ? (p.s.nt / p.s.pj / 10).toFixed(2) : '-'}</td><td class="n hide-s">${M(N.value(p))}</td><td class="n hide-s">${M(p.wage)}</td><td class="n hide-s">${p.con + 1}</td></tr>`).join('')}
    </tbody></table></div>`;
  }
  const energy = e => `<span class="en" title="${Math.round(e * 100)}%"><i class="${e < 0.6 ? 'low' : e < 0.8 ? 'mid' : ''}" style="width:${Math.round(e * 100)}%"></i></span>`;
  function statusTags(p) {
    const t = [];
    if (p.inj) t.push(`<span class="tag inj">Lesión ${p.inj} d</span>`);
    if (p.sus) t.push(`<span class="tag inj">Sanción ${p.sus}</span>`);
    if (p.listed) t.push('<span class="tag or">En venta</span>');
    if (p.tid >= 0 && p.con <= st.season) t.push('<span class="tag blue">Último año</span>');
    if (st.user.nat && p.nat === st.user.nat && st.nats[st.user.natId - N.TID_NAT].call.includes(p.id)) t.push('<span class="tag">Convocado</span>');
    return t.join(' ');
  }
  function fxRow(f, me, noComp) {
    const sideMe = me != null ? (f.h === me ? 'h' : f.a === me ? 'a' : '') : '';
    const res = f.r ? (sideMe ? ((sideMe === 'h' ? f.r[0] - f.r[1] : f.r[1] - f.r[0]) > 0 || (f.win === me) ? '<span class="w">V</span> ' : (f.r[0] === f.r[1] && !f.win) ? '<span class="mute">E</span> ' : '<span class="l">D</span> ') : '') + fxRes(f) : '<span class="mute">—</span>';
    const bi = st.boxes.findIndex(b => f.id != null ? b.id === f.id : b.y === f.y && b.d === f.d && b.h === f.h && b.a === f.a);
    return `<tr class="${bi >= 0 ? 'click' : ''} ${f.d === st.day && f.y === st.season ? 'me' : ''}" ${bi >= 0 ? `data-a="box" data-i="${bi}"` : ''}><td class="nw">${D(f.d, f.y)}</td>${noComp ? '' : `<td class="hide-s small">${esc(compName(f.c))}${f.md ? ' · J' + f.md : ''}${f.tie ? ' · ' + esc(stageLab(f)) : ''}</td>`}<td class="nw">${tfull(f.h)}</td><td class="n nw">${res}</td><td class="nw">${tfull(f.a)}</td></tr>`;
  }
  const stageLab = f => { const c = cx().comps[f.c] || st.comps[f.c]; if (!c || !f.tie) return ''; const s = c.st[f.tie[0]]; return s.lab + (f.tie[2] === 1 ? ' (ida)' : f.tie[2] === 2 ? ' (vuelta)' : ''); };
  function tableHtml(tab, teams, opts = {}) {
    const ord = N.sortTab(st, tab, teams);
    return `<div class="scroll"><table><thead><tr><th>#</th><th>Equipo</th><th class="n">PJ</th><th class="n">G</th><th class="n">E</th><th class="n">P</th><th class="n hide-s">GF</th><th class="n hide-s">GC</th><th class="n">DG</th><th class="n">Pts</th>${opts.form ? '<th class="hide-s">Forma</th>' : ''}</tr></thead><tbody>
      ${ord.map((t, i) => { const r = tab[t] || [0, 0, 0, 0, 0, 0, 0]; const z = opts.zone ? opts.zone(i, ord.length) : ''; return `<tr class="${z} ${isMe(t) ? 'me' : ''}"><td class="n">${i + 1}</td><td class="nw">${tfull(t)}</td><td class="n">${r[0]}</td><td class="n">${r[1]}</td><td class="n">${r[2]}</td><td class="n">${r[3]}</td><td class="n hide-s">${r[4]}</td><td class="n hide-s">${r[5]}</td><td class="n">${r[4] - r[5] > 0 ? '+' : ''}${r[4] - r[5]}</td><td class="n"><b>${r[6]}</b></td>${opts.form ? `<td class="hide-s"><span class="form">${(T(t).fm || '').split('').map(x => `<i class="${x === 'V' ? 'v' : x === 'D' ? 'd' : ''}" style="${x === 'E' ? 'background:#8d9aac' : ''}">${x}</i>`).join('')}</span></td>` : ''}</tr>`; }).join('')}
    </tbody></table></div>`;
  }
  function tieHtml(comp, tie) {
    // los torneos de selecciones duran más de una temporada: sus partidos anteriores están en el archivo
    const find = id => { let f = cx().fxById[id]; if (!f && comp.nat) for (const y of N.pastSeasons(st)) if (y >= comp.y && (f = N.pastSeason(st, y).fxById[id])) break; return f; };
    const legs = tie.f.map(find).filter(Boolean);
    const agg = [0, 0]; let played = 0, pen = null, et = 0;
    for (const f of legs) if (f.r) { played++; agg[0] += f.h === tie.a ? f.r[0] : f.r[1]; agg[1] += f.h === tie.a ? f.r[1] : f.r[0]; if (f.pen) pen = f.h === tie.a ? f.pen : [f.pen[1], f.pen[0]]; if (f.et) et = 1; }
    const cls = t => tie.w == null ? '' : tie.w === t ? 'won' : 'lost';
    const det = legs.length > 1 ? legs.map(f => f.r ? `${N.tshort(st, f.h)} ${f.r[0]}-${f.r[1]} ${N.tshort(st, f.a)}` : D(f.d, f.y)).join(' · ') : legs[0] && !legs[0].r ? DW(legs[0].d, legs[0].y) : '';
    const bi = legs.map(f => st.boxes.findIndex(b => b.id === f.id)).find(i => i >= 0);
    return `<div class="tie ${isMe(tie.a) || isMe(tie.b) ? 'me' : ''}" ${bi != null ? `data-a="box" data-i="${bi}" style="cursor:pointer"` : ''}><div class="${cls(tie.a)}">${tl(tie.a)} ${cb(tie.a)}</div><div class="r">${played ? agg[0] + ' - ' + agg[1] : 'vs'}${pen ? ` <small>pen. ${pen[0]}-${pen[1]}</small>` : et ? ' <small>prórroga</small>' : ''}${det ? `<small>${esc(det)}</small>` : ''}</div><div class="${cls(tie.b)}">${cb(tie.b)} ${tl(tie.b)}</div></div>`;
  }
  const stageHtml = (comp, S) => S.ties.length ? `<div class="card"><h3>${esc(S.lab)}${S.d ? ' · ' + S.d.map(d => D(d, S.y)).join(' y ') : ''}</h3><div class="ties">${S.ties.map(t => tieHtml(comp, t)).join('')}</div></div>` : '';

  // ---------- vistas ----------
  const VIEWS = {};
  VIEWS.home = () => {
    const c = st.clubs[st.user.club];
    const nf = N.nextUserFx(st);
    const L = c ? N.leagueOf(st, c.id) : null;
    const pos = L ? N.sortTab(st, L.tab, L.teams).indexOf(c.id) + 1 : 0;
    const mineB = st.boxes.filter(b => uTids().includes(b.h) || uTids().includes(b.a)).slice(0, 6);
    const kpi = (lab, v, sub, cls) => `<div class="kpi ${cls || ''}"><span>${lab}</span><b>${v}</b><small>${sub || ''}</small></div>`;
    const conf = Math.round(st.board);
    let html = `<div class="head"><div><h1>Despacho</h1><p>${esc(DW(st.day))} · Temporada ${SL(st.season)}</p></div></div>
      <div class="kpis">${c ? kpi('Liga', pos + 'º', esc(L.n) + (st.expect ? ' · objetivo ' + st.expect.pos + 'º' : ''), st.expect ? (pos <= st.expect.pos ? 'good' : pos <= st.expect.pos + 3 ? 'mid' : 'bad') : '') +
        kpi('Junta', conf + '/100', conf >= 60 ? 'Confianza alta' : conf >= 35 ? 'Confianza moderada' : 'En peligro', conf >= 60 ? 'good' : conf >= 35 ? 'mid' : 'bad') +
        kpi('Saldo', M(c.bal), 'Fichajes: ' + M(c.bud || 0)) + kpi('Forma', `<span class="form">${(c.fm || '—').split('').map(x => `<i class="${x === 'V' ? 'v' : x === 'D' ? 'd' : ''}" style="${x === 'E' ? 'background:#8d9aac' : ''}">${x}</i>`).join('')}</span>`, 'Últimos partidos') : ''}
        ${st.user.nat ? kpi('Selección', '#' + (N.fifaRank(st).findIndex(n => n.c === st.user.nat) + 1), esc(N.natName(st.user.nat)) + ' en el ranking') : ''}</div>
      <div class="grid2"><div>`;
    if (nf) {
      const home = uTids().includes(nf.h); const opp = home ? nf.a : nf.h;
      html += `<div class="card"><h3>Próximo partido</h3><div class="spread"><div><div class="small mute">${esc(compName(nf.c))}${nf.md ? ' · Jornada ' + nf.md : ''}${nf.tie ? ' · ' + esc(stageLab(nf)) : ''}</div>
        <div style="font:700 22px 'Barlow Condensed',sans-serif;margin:4px 0">${tfull(nf.h)} <span class="mute">vs</span> ${tfull(nf.a)}</div><div class="small">${esc(DW(nf.d))} · ${nf.neu ? 'Campo neutral' : home ? 'En casa' : 'Fuera'} · Nivel rival ${N.teamLevel(st, opp).toFixed(0)}</div></div>
        <div class="row">${nf.d === st.day ? '<button class="btn or" data-a="continue">Jugar partido</button>' : '<button class="btn or" data-a="sim" data-k="next">Ir al partido</button>'}<button class="btn" data-a="go" data-v="${N.isNat(nf.h) ? 'mynat' : 'tactics'}">Tácticas</button></div></div></div>`;
    }
    html += `<div class="card"><div class="spread"><h3>Bandeja de entrada</h3>${st.inbox.some(m => !m.read) ? '<button class="btn sm" data-a="readall">Marcar todo leído</button>' : ''}</div>${st.inbox.slice(0, 14).map(mailHtml).join('') || '<p class="mute">Sin mensajes.</p>'}</div></div><div>`;
    if (L) {
      const ord = N.sortTab(st, L.tab, L.teams); const me = ord.indexOf(c.id);
      const from = Math.max(0, Math.min(me - 3, ord.length - 7));
      html += `<div class="card"><div class="spread"><h3>${esc(L.n)}</h3><button class="btn sm" data-a="toleague" data-c="${c.c}" data-d="${c.div}">Tabla completa</button></div><table><tbody>${ord.slice(from, from + 7).map((t, i) => { const r = L.tab[t] || [0, 0, 0, 0, 0, 0, 0]; return `<tr class="${t === c.id ? 'me' : ''}"><td class="n">${from + i + 1}</td><td>${tfull(t)}</td><td class="n">${r[0]}</td><td class="n"><b>${r[6]}</b></td></tr>`; }).join('')}</tbody></table></div>`;
    }
    html += `<div class="card"><h3>Últimos resultados</h3>${mineB.length ? `<table><tbody>${mineB.map((b, i) => `<tr class="click" data-a="box" data-i="${st.boxes.indexOf(b)}"><td class="small nw">${D(b.d, b.y)}</td><td class="nw">${cb(b.h)} ${esc(N.tshort(st, b.h))}</td><td class="n"><b>${b.r[0]}-${b.r[1]}</b>${b.pen ? ' <span class="small mute">p</span>' : ''}</td><td class="nw">${esc(N.tshort(st, b.a))} ${cb(b.a)}</td><td class="small mute hide-s">${esc(compName(b.c))}</td></tr>`).join('')}</tbody></table>` : '<p class="mute">Aún no has jugado.</p>'}</div>
      <div class="card"><h3>Noticias</h3><ul class="news">${st.news.slice(0, 12).map(n => `<li><span class="small mute">${D(n.d, n.y)}</span> ${esc(n.t)}</li>`).join('') || '<li class="mute">Sin noticias.</li>'}</ul></div></div></div>`;
    return html;
  };
  function mailHtml(m) {
    const K = { board: 'Junta directiva', bid: 'Oferta recibida', news: 'Club', med: 'Servicios médicos', nat: 'Selección' };
    let act = '';
    if (m.k === 'bid' && m.open) act = `<div class="row"><button class="btn sm or" data-a="bid-yes" data-m="${m.id}">Aceptar</button><button class="btn sm" data-a="bid-no" data-m="${m.id}">Rechazar</button><button class="btn sm" data-a="player" data-id="${m.pid}">Ver jugador</button></div>`;
    return `<div class="msg ${m.read ? '' : 'unread'}" data-a="readmsg" data-m="${m.id}"><div class="kind">${K[m.k] || 'Aviso'} · ${D(m.d, m.y)}</div><div class="t">${esc(m.t)}</div><p>${esc(m.b)}</p>${act}</div>`;
  }

  VIEWS.squad = () => {
    const c = st.clubs[st.user.club]; const sq = N.squad(st, c.id);
    return `<div class="head"><div><h1>Plantilla</h1><p>${sq.length} jugadores · masa salarial ${M(N.wageBill(st, c.id))}/sem · nivel del once ${N.teamLevel(st, c.id).toFixed(1)}</p></div><div class="row"><button class="btn" data-a="go" data-v="tactics">Alineación</button><button class="btn" data-a="go" data-v="search">Fichar</button></div></div>
      <div class="card">${rosterTable(c.id)}</div>`;
  };

  // alineación y tácticas (club o selección)
  function tacticsPanel(tid) {
    const t = T(tid); const L = N.pickXI(st, tid); const slots = N.FORMATIONS[L.form];
    const pool = N.squad(st, tid).slice().sort((a, b) => N.POS.indexOf(a.pos) - N.POS.indexOf(b.pos) || b.ovr - a.ovr);
    const auto = !t.man;
    const opt = (cur, slot) => `<option value="">—</option>` + pool.map(p => `<option value="${p.id}" ${p.id === cur ? 'selected' : ''} ${!N.available(st, p) ? 'disabled' : ''}>${esc(p.pos + ' · ' + N.short(p) + ' (' + N.ovrAt(p, slot) + ')' + (p.inj ? ' lesionado' : p.sus ? ' sancionado' : ''))}</option>`).join('');
    const r = N.lineupRatings(st, L.xi);
    return `<div class="grid2"><div class="card"><h3>Once inicial</h3>
      <div class="row" style="margin-bottom:8px"><label>Formación ${sel('form', L.form, Object.keys(N.FORMATIONS).map(f => [f, f]), `data-t="${tid}"`)}</label>
      <label class="row"><input type="checkbox" data-a="autoxi" data-t="${tid}" ${auto ? 'checked' : ''} style="width:20px;height:20px;accent-color:var(--or)"> Alineación automática</label></div>
      <div class="pitchlist">${slots.map((s, i) => { const x = L.xi[i]; const p = x && P(x.id); return `<div class="row2"><span class="pos">${s}</span><select data-a="xislot" data-t="${tid}" data-i="${i}" aria-label="${s}">${opt(x ? x.id : null, s)}</select><span>${p ? ovrB(N.ovrAt(p, s)) + ' ' + energy(p.cond / 100) : ''}</span></div>`; }).join('')}</div>
      <p class="small mute">Cambiar un puesto fija la alineación manual. Los lesionados y sancionados no se pueden alinear. El número entre paréntesis es su media en ese puesto.</p></div>
      <div><div class="card"><h3>Instrucciones</h3>
        <p class="row"><label>Mentalidad ${sel('tac', t.tac.men, N.MENTALITY, `data-k="men" data-t="${tid}"`)}</label></p>
        <p class="row"><label>Presión ${sel('tac', t.tac.press, N.PRESS, `data-k="press" data-t="${tid}"`)}</label></p>
        <p class="row"><label>Ritmo ${sel('tac', t.tac.tempo, N.TEMPO, `data-k="tempo" data-t="${tid}"`)}</label></p>
        <p class="small mute">Más mentalidad ofensiva genera más ocasiones propias y concede más. La presión alta reduce las ocasiones rivales pero cansa más. El ritmo rápido abre el partido.</p></div>
      <div class="card"><h3>Fuerza del once</h3><dl class="kv"><dt>Ataque</dt><dd>${r.att.toFixed(1)}</dd><dt>Creación</dt><dd>${r.mid.toFixed(1)}</dd><dt>Defensa</dt><dd>${r.def.toFixed(1)}</dd><dt>Portería</dt><dd>${r.gk.toFixed(1)}</dd></dl></div>
      <div class="card"><h3>Suplentes</h3><p class="small">${L.bench.map(id => { const p = P(id); return `${plink(p)} <span class="mute">${p.pos} ${p.ovr}</span>`; }).join(' · ')}</p></div></div></div>`;
  }
  VIEWS.tactics = () => `<div class="head"><div><h1>Tácticas y alineación</h1><p>${esc(T(st.user.club).n)}</p></div></div>${tacticsPanel(st.user.club)}`;

  // ---------- partido en directo ----------
  const who = (id, n) => P(id) ? `<a href="#" class="pl" data-a="player" data-id="${id}">${esc(n)}</a>` : esc(n);
  // sucesos de un equipo dentro del marcador, lo más importante primero
  function boardEvents(key, i) {
    const ic = (c, t, lab) => `<span class="${c}" role="img" aria-label="${lab}" title="${lab}">${t}</span>`;
    const rows = [
      [['goal', 'pgoal'], e => `${ic('ball', '⚽', 'Gol')} <b>${who(e[3], e[4])}</b>${e[1] === 'pgoal' ? ' (p.)' : ''}${e[5] ? ` <i title="Asistencia">(${who(e[5], e[6])})</i>` : ''}`],
      [['red', 'red2'], e => `${ic('cd r', '', e[1] === 'red2' ? 'Expulsado por doble amarilla' : 'Expulsado')} <b>${who(e[3], e[4])}</b>`],
      [['pmiss'], e => `${ic('out', '✕', 'Penalti fallado')} ${who(e[3], e[4])} <i>penalti fallado</i>`],
      [['yel'], e => `${ic('cd y', '', 'Amarilla')} ${who(e[3], e[4])}`],
      [['inj'], e => `${ic('out', '✚', 'Lesión')} ${who(e[3], e[4])}`],
      [['sub'], e => `${ic('in', '▲', 'Entra')} ${who(e[3], e[4])} ${ic('out', '▼', 'Sale')} <i>${who(e[5], e[6])}</i>`]
    ];
    return `<div class="bev e${i}" tabindex="0" role="region" aria-label="Sucesos de ${i ? 'visitante' : 'local'}">${rows.map(([ks, fmt]) => {
      const l = key.filter(e => e[2] === i && ks.includes(e[1]));
      return l.length ? `<div>${l.map(e => `<span class="be">${fmt(e)} <span class="min">${e[0]}'</span></span>`).join(' ')}</div>` : '';
    }).join('')}</div>`;
  }
  // resumen de la ficha de un partido jugado: goles, tarjetas y cambios, con los locales a la izquierda
  function keyEvents(key, full) {
    const rows = [
      ['Goles', ['goal', 'pgoal'], e => `<b>${who(e[3], e[4])}</b>${e[1] === 'pgoal' ? ' (penalti)' : ''}${e[5] ? ` <span class="mute">asist. ${who(e[5], e[6])}</span>` : ''}`, true],
      ['Penaltis fallados', ['pmiss'], e => who(e[3], e[4])],
      ['Amarillas', ['yel'], e => '<span class="cd y"></span>' + who(e[3], e[4]), full],
      ['Expulsiones', ['red', 'red2'], e => `<span class="cd r"></span><b>${who(e[3], e[4])}</b>${e[1] === 'red2' ? ' <span class="mute">doble amarilla</span>' : ''}`, full],
      ['Cambios', ['sub'], e => `<span class="in">▲</span> ${who(e[3], e[4])} <span class="out">▼</span> <span class="mute">${who(e[5], e[6])}</span>`, full],
      ['Lesiones', ['inj'], e => who(e[3], e[4])]
    ];
    return `<section class="keyev" aria-label="Resumen del partido">${rows.map(([lab, ks, fmt, always]) => {
      const l = key.filter(e => ks.includes(e[1])); if (!l.length && !always) return '';
      const col = i => `<div class="k${i}">${l.filter(e => e[2] === i).map(e => `<div><span class="min">${e[0]}'</span> ${fmt(e)}</div>`).join('') || '<span class="mute">—</span>'}</div>`;
      return `<div class="kr">${col(0)}<h4>${lab}</h4>${col(1)}</div>`;
    }).join('')}</section>`;
  }
  // milisegundos entre jugadas
  const SPEEDS = [[4000, 'Lenta'], [1800, 'Normal'], [500, 'Rápida'], [40, 'Turbo']];
  // jugadas que no salen en «Solo lo importante»
  const MINOR = { flow: 1, foul: 1, miss: 1, off: 1 };
  const pct = (s, i) => s.pas[i] ? Math.round(s.ok[i] / s.pas[i] * 100) : 0;
  VIEWS.match = () => {
    if (!live) return '<p>No hay partido en juego.</p>';
    const g = live.game, f = live.f, me = live.side;
    const H = g.S[0], A = g.S[1];
    const mm = g.pens ? 'Penaltis' : g.over ? 'Final' : g.lab() + "'";
    const res = g.result();
    const sp = SPEEDS;
    const S = g.S[me], en = g.en, rt = g.rt; // energía y nota de cada uno
    const sbar = (lab, a, b, fmt) => { const t = (+a) + (+b) || 1; return `<div class="sbar"><span>${fmt ? fmt(a) : a}</span><div><div class="lab">${lab}</div><div class="bars"><i style="width:${a / t * 100}%"></i><b style="width:${b / t * 100}%"></b></div></div><span>${fmt ? fmt(b) : b}</span></div>`; };
    const lineup = i => { const s = g.S[i]; return `<table><tbody>${s.on.map(x => { const p = P(x.id); return `<tr><td><span class="pos">${x.slot}</span></td><td>${plink(p)}${g.yc[x.id] ? ' <span class="cd y" style="display:inline-block;width:8px;height:11px;border-radius:2px;background:#facc15"></span>' : ''}</td><td class="n">${energy(en[x.id])}</td><td class="n"><span class="rt ${rt[x.id] >= 7.2 ? 'hi' : rt[x.id] < 5.8 ? 'lo' : ''}">${N.clamp(rt[x.id], 3, 10).toFixed(1)}</span></td></tr>`; }).join('')}</tbody></table><p class="small mute">Banquillo: ${s.bench.map(id => esc(N.short(P(id)))).join(', ') || '—'} · Cambios ${s.subs}/5</p>`; };
    const ev = g.ev.filter(e => ui.feedAll || !MINOR[e.k]).reverse();
    return `<div class="board live" style="--h:${tcol(H.tid)};--a:${tcol(A.tid)}">
        <div class="side h"><div class="ab">${esc(N.tshort(st, H.tid))}</div><div class="nm">${esc(T(H.tid).n)}</div></div>
        <div class="mid"><span class="small">${esc(compName(f.c))}</span><div class="sc">${g.sc[0]} - ${g.sc[1]}</div><b>${mm}</b>${g.ko && (g.ko.agg[0] || g.ko.agg[1]) ? `<div class="small">Global ${g.sc[0] + g.ko.agg[0]}-${g.sc[1] + g.ko.agg[1]}</div>` : ''}${g.pens ? `<div class="small">Penaltis ${g.pens.k[0]}-${g.pens.k[1]}</div>` : ''}</div>
        <div class="side a"><div class="ab">${esc(N.tshort(st, A.tid))}</div><div class="nm">${esc(T(A.tid).n)}</div></div>
        ${boardEvents(g.key, 0)}${boardEvents(g.key, 1)}</div>
      <div class="row" style="margin:12px 0">${g.over ? '<button class="btn or" data-a="finishlive">Terminar y continuar</button>' : sp.map(s => `<button class="btn sm ${ui.speed === s[0] && !live.paused ? 'pri' : ''}" data-a="speed" data-s="${s[0]}">${s[1]}</button>`).join('') + `<button class="btn sm ${live.paused ? 'pri' : ''}" data-a="pause">${live.paused ? 'Reanudar' : 'Pausa'}</button><button class="btn sm" data-a="tofinal">Ir al final</button>`}</div>
      <div class="grid2"><div>
        <div class="tabs"><button class="${ui.tab === 'feed' ? 'on' : ''}" data-a="tab" data-t="feed">Narración</button><button class="${ui.tab === 'stats' ? 'on' : ''}" data-a="tab" data-t="stats">Estadísticas</button><button class="${ui.tab === 'line' ? 'on' : ''}" data-a="tab" data-t="line">Alineaciones</button></div>
        ${ui.tab === 'feed' ? `<div class="row feedsel" role="group" aria-label="Qué se narra"><button class="btn sm ${ui.feedAll ? 'pri' : ''}" data-a="feedall" data-v="1">Todas las jugadas</button><button class="btn sm ${ui.feedAll ? '' : 'pri'}" data-a="feedall" data-v="">Solo lo importante</button></div><div class="feed" id="feed">${ev.map(e => `<div class="ev ${e.k} ${e.s === me ? 'mine' : ''}"><span class="c">${e.l}'</span><span class="s">${e.sc[0]}-${e.sc[1]}</span><span class="x">${e.k === 'yel' ? '<span class="cd y"></span>' : e.k === 'red' ? '<span class="cd r"></span>' : ''}${esc(e.t)}</span></div>`).join('')}</div>` :
        ui.tab === 'stats' ? `<div class="card">${sbar('Posesión %', res.stats.pos[0], res.stats.pos[1])}${sbar('Pases', res.stats.pas[0], res.stats.pas[1])}${sbar('Pases acertados %', pct(res.stats, 0), pct(res.stats, 1))}${sbar('Tiros', res.stats.sh[0], res.stats.sh[1])}${sbar('A puerta', res.stats.sot[0], res.stats.sot[1])}${sbar('Goles esperados', res.stats.xg[0], res.stats.xg[1], x => (+x).toFixed(2))}${sbar('Regates', res.stats.reg[0], res.stats.reg[1])}${sbar('Recuperaciones', res.stats.rob[0], res.stats.rob[1])}${sbar('Córners', res.stats.cor[0], res.stats.cor[1])}${sbar('Faltas', res.stats.fou[0], res.stats.fou[1])}${sbar('Amarillas', res.stats.yel[0], res.stats.yel[1])}${sbar('Rojas', res.stats.red[0], res.stats.red[1])}${sbar('Fueras de juego', res.stats.off[0], res.stats.off[1])}</div>` :
        `<div class="grid2"><div class="card"><h3>${esc(T(H.tid).n)}</h3>${lineup(0)}</div><div class="card"><h3>${esc(T(A.tid).n)}</h3>${lineup(1)}</div></div>`}
      </div><div>
        ${g.over ? '' : `<div class="card"><h3>Banquillo · ${esc(T(S.tid).n)}</h3>
          <p class="row"><label>Mentalidad ${sel('ltac', S.tac.men, N.MENTALITY, 'data-k="men"')}</label></p>
          <p class="row"><label>Presión ${sel('ltac', S.tac.press, N.PRESS, 'data-k="press"')}</label> <label>Ritmo ${sel('ltac', S.tac.tempo, N.TEMPO, 'data-k="tempo"')}</label></p>
          <h4 style="margin:12px 0 6px">Cambio (${S.subs}/5)</h4>
          <div class="row">${sel('subout', ui.subOut || '', [['', 'Sale…']].concat(S.on.map(x => [x.id, x.slot + ' ' + N.short(P(x.id)) + ' (' + Math.round(en[x.id] * 100) + '%)'])))}
          ${sel('subin', ui.subIn || '', [['', 'Entra…']].concat(S.bench.map(id => [id, P(id).pos + ' ' + N.short(P(id)) + ' (' + P(id).ovr + ')'])))}
          <button class="btn sm or" data-a="dosub" ${S.subs >= 5 ? 'disabled' : ''}>Hacer cambio</button></div>
          <label class="row" style="margin-top:10px"><input type="checkbox" data-a="autosub" ${g.autoUser ? 'checked' : ''} style="width:20px;height:20px;accent-color:var(--or)"> Cambios automáticos del asistente</label></div>`}
        <div class="card"><h3>${esc(T(S.tid).n)}</h3>${lineup(me)}</div>
      </div></div>`;
  };
  function tick() {
    clearTimeout(ui.timer);
    if (!live || live.paused || st.view !== 'match') return;
    const g = live.game, n = g.ev.length;
    // si solo se ve lo importante, avanza hasta la siguiente jugada destacada (o unos minutos, para que corra el reloj)
    let k = 0; do g.step(); while (!ui.feedAll && !g.over && ++k < 6 && g.ev.slice(n).every(e => MINOR[e.k]));
    if (g.over) return render();
    renderMatchOnly();
    if (!g.over) ui.timer = setTimeout(tick, ui.speed);
  }
  function renderMatchOnly() { const m = $('#page'); if (!m || st.view !== 'match') return; const K = ['#feed', '.bev.e0', '.bev.e1'], at = K.map(s => $(s) ? $(s).scrollTop : 0); m.innerHTML = VIEWS.match(); K.forEach((s, i) => { if ($(s)) $(s).scrollTop = at[i]; }); }
  function startLive(f) {
    closeModal();
    const side = uTids().includes(f.h) ? 0 : 1;
    live = { game: new N.Match(st, f, { log: true, user: side, autoUser: false }), f, side, paused: false };
    ui.tab = 'feed'; ui.subOut = ''; ui.subIn = '';
    go('match');
  }
  async function finishLive() {
    const g = live.game; if (!g.over) g.run();
    const f = live.f; const me = live.side;
    busy('Simulando la jornada…'); await frame(); await playDay(g); busy(false);
    live = null;
    const my = f.r[me], op = f.r[1 - me];
    toast((f.win != null ? (uTids().includes(f.win) ? 'Pasamos de ronda. ' : 'Eliminados. ') : '') + (my > op ? 'Victoria ' : my < op ? 'Derrota ' : 'Empate ') + my + '-' + op + '.');
    st.view = 'home'; after();
  }
  function matchModal(f) {
    const home = uTids().includes(f.h); const opp = home ? f.a : f.h;
    const bad = N.isNat(f.h) ? '' : N.squad(st, st.user.club).filter(p => p.inj || p.sus).map(p => N.short(p)).join(', ');
    modal(`<h2>Día de partido</h2><p class="small mute">${esc(compName(f.c))}${f.md ? ' · Jornada ' + f.md : ''}${f.tie ? ' · ' + esc(stageLab(f)) : ''}</p>
      <p style="font:700 22px 'Barlow Condensed',sans-serif">${tfull(f.h)} <span class="mute">vs</span> ${tfull(f.a)}</p>
      <p class="small">Nivel del rival: ${N.teamLevel(st, opp).toFixed(1)} · el tuyo: ${N.teamLevel(st, home ? f.h : f.a).toFixed(1)}${bad ? '<br>Bajas: ' + esc(bad) : ''}</p>
      <div class="row"><button class="btn or" data-a="live">Ver en directo</button><button class="btn" data-a="quicksim">Resultado instantáneo</button><button class="btn" data-a="go" data-v="${N.isNat(f.h) ? 'mynat' : 'tactics'}">Ajustar tácticas</button></div>`, true);
  }

  // ---------- calendario ----------
  VIEWS.schedule = () => {
    const opts = []; if (st.user.club >= 0) opts.push(['club', T(st.user.club).n]); if (st.user.nat) opts.push(['nat', N.natName(st.user.nat)]);
    if (!opts.some(o => o[0] === ui.schedT)) ui.schedT = opts[0][0];
    const me = ui.schedT === 'nat' ? st.user.natId : st.user.club;
    const X = cx(), list = X.fx.filter(f => f.h === me || f.a === me).sort((a, b) => a.d - b.d);
    const fut = X.old ? [] : st.ifx.filter(f => f.h === me || f.a === me).sort((a, b) => a.y - b.y || a.d - b.d).slice(0, 10);
    return `<div class="head"><div><h1>Calendario</h1><p>${list.length} partidos en la temporada ${SL(X.season)}</p></div><div class="row">${seasonSel()}${opts.length > 1 ? `<div class="seg">${opts.map(o => `<button class="${ui.schedT === o[0] ? 'on' : ''}" data-a="schedt" data-t="${o[0]}">${esc(o[1])}</button>`).join('')}</div>` : ''}</div></div>
      ${X.partial ? PARTIAL : ''}<div class="card"><div class="scroll"><table><thead><tr><th>Fecha</th><th class="hide-s">Competición</th><th>Local</th><th class="n">Resultado</th><th>Visitante</th></tr></thead><tbody>${list.map(f => fxRow(f, me)).join('') || (X.old ? '<tr><td colspan="5" class="mute">No hay partidos guardados de esa temporada.</td></tr>' : '<tr><td colspan="5" class="mute">Sin partidos programados todavía (los sorteos de copas y eliminatorias añaden partidos más adelante).</td></tr>')}</tbody></table></div></div>
      ${fut.length ? `<div class="card"><h3>Próximas temporadas</h3><table><tbody>${fut.map(f => `<tr><td class="nw">${D(f.d, f.y)} ${f.y > st.season ? (f.y + 1) : ''}</td><td class="small">${esc(compName(f.c))}</td><td>${tfull(f.h)}</td><td>${tfull(f.a)}</td></tr>`).join('')}</tbody></table></div>` : ''}`;
  };

  // ---------- ligas ----------
  function zoneFn(c, div) {
    const ctry = st.countries.find(x => x.c === c);
    const L = cx().comps['L-' + c + '-' + div];
    const n = L.teams.length, k = n >= 18 ? 3 : n >= 12 ? 2 : 1;
    if (div === 2) return i => i < k ? 'z-up' : i >= n - 0 ? '' : '';
    const rank = ui.hy != null ? cx().rk[c] : N.uefaRank(st).indexOf(ctry) + 1;
    if (!rank) return i => i >= n - k ? 'z-down' : '';
    const [top, , rest] = N.SLOTS(rank);
    const z = [];
    for (let j = 0; j < top.length; j += 2) z.push(top[j]);
    for (let j = 0; j < rest.length; j += 2) z.push(rest[j]);
    return i => i < z.length ? 'z-' + z[i].toLowerCase() : i >= n - k ? 'z-down' : '';
  }
  VIEWS.league = () => {
    const uc = st.clubs[st.user.club];
    if (!ui.lgC) { ui.lgC = uc ? uc.c : 'ESP'; ui.lgD = uc ? uc.div : 1; }
    const ctry = st.countries.find(c => c.c === ui.lgC); const X = cx(), L = X.comps['L-' + ui.lgC + '-' + ui.lgD];
    const pick = `<div class="row">${seasonSel()}${sel('lgc', ui.lgC, ctryOpts(), 'aria-label="País"')}<div class="seg"><button class="${ui.lgD === 1 ? 'on' : ''}" data-a="lgd" data-d="1">${esc(ctry.n1)}</button><button class="${ui.lgD === 2 ? 'on' : ''}" data-a="lgd" data-d="2">${esc(ctry.n2)}</button></div></div>`;
    if (!L || !L.tab) return `<div class="head"><div><h1>${esc(L ? L.n : ctry.n)}</h1><p>${esc(ctry.n)} · ${ui.lgD}ª división · temporada ${SL(X.season)}</p></div>${pick}</div>${PARTIAL}${L ? `<div class="grid2"><div class="card"><h3>Clasificación final</h3><table><tbody>${L.teams.map((t, i) => `<tr class="${zoneFn(ui.lgC, ui.lgD)(i)} ${isMe(t) ? 'me' : ''}"><td class="n">${i + 1}</td><td>${tfull(t)}</td></tr>`).join('')}</tbody></table></div>${leadCard('Goles', L.s.g)}</div>` : ''}`;
    const fx = X.fx.filter(f => f.c === L.id);
    const played = fx.filter(f => f.r).reduce((m, f) => Math.max(m, f.md), 0);
    const md = ui.lgMd && ui.lgMd <= L.K ? ui.lgMd : Math.max(1, played || 1);
    const rfx = fx.filter(f => f.md === md);
    return `<div class="head"><div><h1>${esc(L.n)}</h1><p>${esc(ctry.n)} · ${ui.lgD}ª división · ${L.teams.length} equipos · ${L.K} jornadas · temporada ${SL(X.season)}</p></div>
      ${pick}</div>
      <div class="grid2"><div class="card"><h3>Clasificación${X.old ? ' final' : ''}</h3>${tableHtml(L.tab, L.teams, { zone: zoneFn(ui.lgC, ui.lgD), form: !X.old })}
        <div class="zl">${ui.lgD === 1 ? '<span><i style="background:#3b82f6"></i>Liga de Campeones</span><span><i style="background:#f59e0b"></i>Liga Europa</span><span><i style="background:#22c55e"></i>Liga Conferencia</span><span><i style="background:var(--loss)"></i>Descenso</span>' : '<span><i style="background:var(--win)"></i>Ascenso</span>'}<span>Las plazas europeas dependen del ranking UEFA del país y del campeón de copa.</span></div></div>
      <div class="card"><div class="spread"><h3>Jornada ${md}</h3><div class="row"><button class="btn sm" data-a="lgmd" data-m="${Math.max(1, md - 1)}">‹</button>${sel('lgmdsel', md, Array.from({ length: L.K }, (_, i) => [i + 1, 'Jornada ' + (i + 1)]))}<button class="btn sm" data-a="lgmd" data-m="${Math.min(L.K, md + 1)}">›</button></div></div>
        <div class="scroll"><table><tbody>${rfx.map(f => fxRow(f, null, true)).join('')}</tbody></table></div></div></div>`;
  };
  VIEWS.cups = () => {
    const uc = st.clubs[st.user.club];
    if (!ui.cupC) ui.cupC = uc ? uc.c : 'ESP';
    const X = cx(), C = X.comps['C-' + ui.cupC];
    if (X.old) return `<div class="head"><div><h1>${esc(compName('C-' + ui.cupC))}</h1><p>Temporada ${SL(X.season)}</p></div><div class="row">${seasonSel()}${sel('cupc', ui.cupC, ctryOpts(), 'aria-label="País"')}</div></div>${X.partial ? PARTIAL : ''}${C ? champCard(C) + C.st.slice().reverse().map(S => stageHtml(C, S)).join('') : '<div class="card"><p class="mute">Sin datos de esa temporada.</p></div>'}`;
    const H = (st.history.comps[C.id] || [])[0];
    return `<div class="head"><div><h1>${esc(C.n)}</h1><p>${C.alive.length} equipos de 1ª y 2ª división · eliminatorias a partido único${H ? ' · Último campeón: ' + esc(T(H.w).n) + ' (' + SL(H.s) + ')' : ''}</p></div><div class="row">${seasonSel()}${sel('cupc', ui.cupC, ctryOpts(), 'aria-label="País"')}</div></div>
      ${champCard(C)}
      ${C.st.slice().reverse().map(S => stageHtml(C, S)).join('') || `<div class="card"><p class="mute">El sorteo de la primera ronda se celebra el ${esc(DW(C.st[0].d[0] - 6))}.</p></div>`}`;
  };
  VIEWS.europe = () => {
    const ids = ['UCL', 'UEL', 'UECL', 'USC'];
    const X = cx(), C = X.comps[ui.euro];
    let html = `<div class="head"><div><h1>${esc(BASEN[ui.euro])}</h1><p>Competiciones UEFA de clubes · temporada ${SL(X.season)}</p></div><div class="row">${seasonSel()}<div class="seg">${ids.map(id => `<button class="${ui.euro === id ? 'on' : ''}" data-a="euro" data-e="${id}">${esc(BASEN[id])}</button>`).join('')}</div></div></div>`;
    if (!C) return html + `<div class="card"><p class="mute">${X.old ? 'Sin datos de esa temporada.' : 'Se sortea a principios de agosto.'}</p></div>`;
    if (X.partial) html += PARTIAL;
    html += champCard(C);
    if (C.type === 'past') return html;
    if (C.type === 'super') return html + C.st.map(S => stageHtml(C, S)).join('');
    const ko = C.st.slice(4).reverse().map(S => stageHtml(C, S)).join('');
    html += ko;
    if (C.lp) {
      const lpfx = X.fx.filter(f => f.c === C.id && f.lp);
      const nmd = Math.max(0, ...lpfx.filter(f => f.r).map(f => f.lp));
      html += `<div class="grid2"><div class="card"><h3>Fase de liga · ${C.lp.teams.length} equipos</h3>${tableHtml(C.lp.tab, C.lp.teams, { zone: i => i < 8 ? 'z-up' : i < 24 ? 'z-ko' : '' })}<div class="zl"><span><i style="background:var(--win)"></i>Octavos de final</span><span><i style="background:#a78bfa"></i>Play-off de eliminatorias</span></div></div>
        <div class="card"><h3>Jornada ${Math.max(1, nmd)} de la fase de liga</h3><table><tbody>${lpfx.filter(f => f.lp === Math.max(1, nmd)).map(f => fxRow(f, null, true)).join('')}</tbody></table></div></div>`;
    } else if (!X.old) {
      const ent = C.ent; html += `<div class="card"><h3>Participantes ya clasificados para la fase de liga</h3><p class="small">${(ent.lp || []).map(t => tl(t)).join(', ') || '<span class="mute">Se asignan el 2 de julio.</span>'}</p></div>`;
    }
    html += C.st.slice(0, 4).reverse().map(S => stageHtml(C, S)).join('');
    return html;
  };
  // lista de goleadores o asistentes de una temporada pasada: [id, equipo, cuántos, nombre]
  const leadCard = (lab, l) => `<div class="card"><h3>${lab}</h3><div class="scroll"><table><tbody>${l.map(([id, t, n, name], i) => `<tr><td class="n">${i + 1}</td><td>${PX(id) ? plink(PX(id)) : esc(name)}</td><td>${cb(t)} <span class="hide-s">${esc(N.tname(st, t))}</span></td><td class="n"><b>${n}</b></td></tr>`).join('') || '<tr><td class="mute">Sin datos.</td></tr>'}</tbody></table></div></div>`;
  // goleadores a partir de los partidos de la temporada
  VIEWS.stats = () => {
    const uc = st.clubs[st.user.club];
    if (!ui.statC) ui.statC = uc ? 'L-' + uc.c + '-' + uc.div : 'L-ESP-1';
    const opts = [['UCL', 'Liga de Campeones'], ['UEL', 'Liga Europa'], ['UECL', 'Liga Conferencia']].concat(N.uefaRank(st).flatMap(c => [['L-' + c.c + '-1', c.n + ' · ' + c.n1], ['L-' + c.c + '-2', c.n + ' · ' + c.n2], ['C-' + c.c, 'Copa de ' + c.n]]));
    const X = cx(), head = `<div class="head"><div><h1>Goleadores</h1><p>${esc(compName(ui.statC))} · ${SL(X.season)}</p></div><div class="row">${seasonSel()}${sel('statc', ui.statC, opts, 'aria-label="Competición"')}</div></div>`;
    if (X.old) { const s = (X.comps[ui.statC] || {}).s || { g: [], a: [] }; return head + (X.partial ? PARTIAL : '') + `<div class="grid2">${leadCard('Goles', s.g)}${X.partial ? '' : leadCard('Asistencias', s.a)}</div>`; }
    const g = {}, a = {}, team = {};
    for (const f of st.fx) if (f.c === ui.statC && f.g) for (const [m, s, sid, aid] of f.g) { g[sid] = (g[sid] || 0) + 1; team[sid] = s ? f.a : f.h; if (aid) { a[aid] = (a[aid] || 0) + 1; team[aid] = s ? f.a : f.h; } }
    const list = (o, lab) => `<div class="card"><h3>${lab}</h3><table><tbody>${Object.entries(o).sort((x, y) => y[1] - x[1]).slice(0, 25).map(([id, n], i) => { const p = P(+id); return `<tr><td class="n">${i + 1}</td><td>${p ? plink(p) : '<span class="mute">Retirado</span>'}</td><td class="nw">${cb(team[id])} <span class="hide-s">${esc(N.tname(st, team[id]))}</span></td><td class="n"><b>${n}</b></td></tr>`; }).join('') || '<tr><td class="mute">Sin datos todavía.</td></tr>'}</tbody></table></div>`;
    return head + `<div class="grid2">${list(g, 'Goles')}${list(a, 'Asistencias')}</div>`;
  };

  // ---------- selecciones ----------
  VIEWS.mynat = () => {
    const n = st.nats[st.user.natId - N.TID_NAT];
    const pool = st.players.filter(p => p.nat === n.c && p.tid !== -9).sort((a, b) => b.ovr - a.ovr).slice(0, 80);
    const nf = st.fx.filter(f => (f.h === n.id || f.a === n.id)).sort((a, b) => a.d - b.d);
    return `<div class="head"><div><h1>${esc(n.n)}</h1><p>Ranking FIFA #${N.fifaRank(st).indexOf(n) + 1} · Elo ${n.elo} · ${esc(N.CONF_NAME[n.conf])}</p></div>
      <div class="row"><label class="row"><input type="checkbox" data-a="natmanual" ${st.user.natManual ? 'checked' : ''} style="width:20px;height:20px;accent-color:var(--or)"> Convocatoria manual</label><button class="btn" data-a="natauto">Convocatoria automática ahora</button></div></div>
      <div class="card"><h3>Partidos de la temporada</h3><table><tbody>${nf.map(f => fxRow(f, n.id)).join('') || '<tr><td class="mute">Sin partidos programados.</td></tr>'}</tbody></table></div>
      ${tacticsPanel(n.id)}
      <div class="card"><h3>Convocados (${n.call.length}/26)</h3>${natTable(n, n.call.map(P).filter(Boolean), true)}</div>
      <div class="card"><h3>Seleccionables (los 80 mejores)</h3>${natTable(n, pool.filter(p => !n.call.includes(p.id)), false)}</div>`;
  };
  const natTable = (n, list, called) => `<div class="scroll"><table><thead><tr><th>Jugador</th><th>Pos</th><th class="n">Edad</th><th class="n">Media</th><th>Club</th><th class="n hide-s">Internac.</th><th></th></tr></thead><tbody>${list.sort((a, b) => N.POS.indexOf(a.pos) - N.POS.indexOf(b.pos) || b.ovr - a.ovr).map(p => `<tr><td>${plink(p)} ${p.inj ? '<span class="tag inj">Lesión</span>' : ''}</td><td>${p.pos}</td><td class="n">${p.age}</td><td class="n">${ovrB(p.ovr)}</td><td class="nw">${clubOf(p)}</td><td class="n hide-s">${p.ni[0]} (${p.ni[1]} g)</td><td>${called ? `<button class="btn sm" data-a="uncall" data-id="${p.id}">Quitar</button>` : `<button class="btn sm or" data-a="call" data-id="${p.id}" ${n.call.length >= 26 ? 'disabled' : ''}>Convocar</button>`}</td></tr>`).join('')}</tbody></table></div>`;
  const clubOf = p => p.tid >= 0 ? tfull(p.tid) : p.tid === -1 ? '<span class="mute">Libre</span>' : `<span class="mute">${esc(p.cl || 'Liga de ' + N.natName(p.nat))}</span>`;
  VIEWS.natcomp = () => {
    const X = cx(), list = Object.values(X.comps).filter(c => c.nat || X.partial && N.isNat(c.champ)).map(c => c.n ? c : { ...c, n: compName(c.id) }).sort((a, b) => (b.y || 0) - (a.y || 0) || a.n.localeCompare(b.n));
    if (!list.some(c => c.id === ui.ncomp)) { const mine = list.find(c => c.teams && c.teams.includes(st.user.natId)); ui.ncomp = (mine || list[0] || {}).id; }
    const C = list.find(c => c.id === ui.ncomp);
    let html = `<div class="head"><div><h1>Torneos de selecciones</h1><p>${X.old ? 'Temporada ' + SL(X.season) : list.length + ' competiciones activas o recientes'}</p></div><div class="row">${seasonSel()}${list.length ? sel('ncomp', ui.ncomp || '', list.map(c => [c.id, c.n]), 'aria-label="Torneo"') : ''}</div></div>${X.partial ? PARTIAL : ''}`;
    if (!C) return html + `<div class="card"><p class="mute">${X.old ? 'Sin datos de esa temporada.' : 'Todavía no hay competiciones en marcha.'}</p></div>`;
    html += champCard(C);
    if (C.out && C.out.length) html += `<div class="card"><h3>Clasificados</h3><p class="small">${C.out.map(t => tfull(t)).join(' · ')}</p></div>`;
    html += C.st.slice().reverse().filter(S => S.lab !== 'Ronda previa').map(S => stageHtml(C, S)).join('');
    if (C.groups) {
      html += `<div class="grid3">${C.groups.map((g, gi) => { const next = X.old ? [] : (st.fx.concat(st.ifx)).filter(f => f.c === C.id && f.grp === gi && !f.r).sort((a, b) => a.y - b.y || a.d - b.d).slice(0, 2); return `<div class="card"><h3>${esc(g.n)}</h3>${tableHtml(g.tab, g.t)}${next.length ? `<p class="small mute">Próximos: ${next.map(f => esc(N.tshort(st, f.h) + '-' + N.tshort(st, f.a)) + ' (' + D(f.d, f.y) + ')').join(', ')}</p>` : ''}</div>`; }).join('')}</div>`;
    }
    const pre = C.st.find(S => S.lab === 'Ronda previa'); if (pre) html += stageHtml(C, pre);
    return html;
  };
  VIEWS.ranking = () => {
    const all = N.fifaRank(st);
    const list = all.filter(n => !ui.nconf || n.conf === ui.nconf);
    return `<div class="head"><div><h1>Ranking FIFA</h1><p>Calculado con un sistema Elo a partir de todos los partidos internacionales</p></div>${sel('nconf', ui.nconf, [['', 'Todas las confederaciones']].concat(Object.entries(N.CONF_NAME)))}</div>
      <div class="card"><div class="scroll"><table><thead><tr><th class="n">#</th><th>Selección</th><th class="hide-s">Confederación</th><th class="n">Puntos</th><th class="n hide-s">Nivel del once</th><th class="hide-s">Títulos</th></tr></thead><tbody>${list.map(n => `<tr class="${n.id === st.user.natId ? 'me' : ''}"><td class="n">${all.indexOf(n) + 1}</td><td>${tfull(n.id)}</td><td class="hide-s small">${n.conf}</td><td class="n">${n.elo}</td><td class="n hide-s">${list.length <= 60 ? N.teamLevel(st, n.id).toFixed(1) : ''}</td><td class="hide-s small">${(n.titles || []).map(t => esc(compName(t[0]) || t[0]) + ' ' + (t[1] + 1)).slice(-4).join(', ')}</td></tr>`).join('')}</tbody></table></div></div>`;
  };

  // ---------- mercado ----------
  VIEWS.search = () => {
    const s = ui.srch;
    const ctrySet = s.ctry ? new Set(st.countries.find(c => c.c === s.ctry).d1.concat(st.countries.find(c => c.c === s.ctry).d2)) : null;
    let list = st.players.filter(p => p.tid !== st.user.club && p.tid !== -9 && p.tid !== -2 &&
      (!s.pos || p.pos === s.pos) && p.age <= s.age && p.ovr >= s.ovr && (!s.nat || p.nat === s.nat) && (!s.free || p.tid === -1) && (!ctrySet || ctrySet.has(p.tid)));
    if (s.val) list = list.filter(p => N.value(p) <= s.val * 1000);
    list.sort((a, b) => b.ovr - a.ovr || a.age - b.age);
    const total = list.length; list = list.slice(0, 120);
    const c = st.clubs[st.user.club];
    return `<div class="head"><div><h1>Buscar jugadores</h1><p>${total} resultados${total > 120 ? ' (se muestran los 120 mejores)' : ''}${c ? ' · Saldo ' + M(c.bal) + ' · Presupuesto ' + M(c.bud || 0) : ''} · ${N.windowOpen(st) ? 'Mercado abierto' : 'Mercado cerrado: solo agentes libres'}</p></div></div>
      <div class="card"><div class="filters">
        <label>Posición ${sel('sf', s.pos, [['', 'Todas']].concat(N.POS.map(x => [x, N.POS_NAME[x]])), 'data-k="pos"')}</label>
        <label>Edad máx. <input type="number" min="15" max="45" value="${s.age}" data-a="sfn" data-k="age"></label>
        <label>Media mín. <input type="number" min="0" max="99" value="${s.ovr}" data-a="sfn" data-k="ovr"></label>
        <label>Valor máx. (M€) <input type="number" min="0" step="0.5" value="${s.val || ''}" placeholder="sin límite" data-a="sfn" data-k="val"></label>
        <label>Nacionalidad ${sel('sf', s.nat, [['', 'Todas']].concat(N.NATIONS.slice().sort((a, b) => a.n.localeCompare(b.n, 'es')).map(n => [n.c, n.n])), 'data-k="nat"')}</label>
        <label>Liga ${sel('sf', s.ctry, [['', 'Todas (y fuera de Europa)']].concat(ctryOpts()), 'data-k="ctry"')}</label>
        <label class="row" style="flex-direction:row;align-items:center"><input type="checkbox" data-a="sfree" ${s.free ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--or)"> Solo libres</label></div>
      <div class="scroll"><table><thead><tr><th>Jugador</th><th>Pos</th><th class="hide-s">Nac</th><th class="n">Edad</th><th class="n">Media</th><th>Club</th><th class="n">Valor</th><th class="n hide-s">Sueldo/sem</th></tr></thead><tbody>
        ${list.map(p => `<tr class="click" data-a="player" data-id="${p.id}"><td>${plink(p)} ${statusTags(p)}</td><td>${p.pos}</td><td class="hide-s">${flag(p.nat)}</td><td class="n">${p.age}</td><td class="n">${ovrB(p.ovr)}</td><td class="nw">${clubOf(p)}</td><td class="n">${p.tid === -1 ? '<span class="tag or">Libre</span>' : M(N.value(p))}</td><td class="n hide-s">${p.tid >= 0 ? M(p.wage) : '—'}</td></tr>`).join('')}
      </tbody></table></div></div>`;
  };
  VIEWS.offers = () => {
    const bids = st.inbox.filter(m => m.k === 'bid');
    const listed = N.squad(st, st.user.club).filter(p => p.listed);
    return `<div class="head"><div><h1>Ofertas y lista de transferibles</h1><p>${N.windowOpen(st) ? 'Mercado de ' + N.windowOpen(st) + ' abierto' : 'Mercado cerrado'} · Ventanas iguales para todas las ligas: verano (1 de julio – 31 de agosto) e invierno (enero). Los agentes libres se pueden fichar todo el año.</p></div></div>
      <div class="grid2"><div class="card"><h3>Ofertas recibidas</h3>${bids.map(mailHtml).join('') || '<p class="mute">Ninguna. Con el mercado abierto, otros clubes pueden pujar por tus jugadores (más a menudo si los pones a la venta).</p>'}</div>
      <div class="card"><h3>Tus transferibles</h3>${listed.length ? `<table><tbody>${listed.map(p => `<tr><td>${plink(p)}</td><td>${p.pos}</td><td class="n">${ovrB(p.ovr)}</td><td class="n">${M(N.value(p))}</td><td><button class="btn sm" data-a="unlist" data-id="${p.id}">Quitar</button></td></tr>`).join('')}</tbody></table>` : '<p class="mute">No tienes jugadores en venta. Ponlos desde su ficha.</p>'}</div></div>`;
  };
  VIEWS.transfers = () => {
    const list = (st.transfers || []).slice(0, 150);
    return `<div class="head"><div><h1>Fichajes del mundo</h1><p>Últimos movimientos</p></div></div><div class="card"><div class="scroll"><table><thead><tr><th>Fecha</th><th>Jugador</th><th>De</th><th>A</th><th class="n">Precio</th></tr></thead><tbody>
      ${list.map(t => { const p = PX(t.pid); return `<tr class="${isMe(t.to) || isMe(t.from) ? 'me' : ''}"><td class="nw small">${D(t.d, t.y)} ${t.y !== st.season ? SL(t.y) : ''}</td><td>${plink(p)}</td><td class="nw">${t.from >= 0 ? tfull(t.from) : t.from === -1 ? '<span class="mute">Libre</span>' : '<span class="mute">Fuera de Europa</span>'}</td><td class="nw">${tfull(t.to)}</td><td class="n">${t.fee ? M(t.fee) : '<span class="mute">Gratis</span>'}</td></tr>`; }).join('')}</tbody></table></div></div>`;
  };

  // ---------- finanzas ----------
  VIEWS.finances = () => {
    const c = st.clubs[st.user.club]; const F = st.seasonFin || {};
    const wb = N.wageBill(st, c.id);
    const row = (l, v, cls) => `<tr><td>${l}</td><td class="n ${cls || ''}">${M(v)}</td></tr>`;
    return `<div class="head"><div><h1>Finanzas</h1><p>${esc(c.n)} · temporada ${SL(st.season)}</p></div></div>
      <div class="kpis"><div class="kpi ${c.bal >= 0 ? 'good' : 'bad'}"><span>Saldo</span><b>${M(c.bal)}</b><small>Caja del club</small></div><div class="kpi"><span>Presupuesto de fichajes</span><b>${M(c.bud || 0)}</b><small>Lo fija la junta en verano</small></div>
        <div class="kpi"><span>Masa salarial</span><b>${M(wb)}</b><small>por semana · ${M(wb * 52)}/año</small></div><div class="kpi"><span>Ingresos estimados</span><b>${M(c.rev)}</b><small>por temporada (TV y comercial)</small></div></div>
      <div class="grid2"><div class="card"><h3>Esta temporada</h3><table><tbody>${row('Televisión y patrocinio', F.tv || 0, 'w')}${row('Taquilla', F.gate || 0, 'w')}${row('Premios UEFA', F.prize || 0, 'w')}${row('Ventas de jugadores', F.sales || 0, 'w')}${row('Sueldos', -(F.wages || 0), 'l')}${row('Fichajes', -(F.buys || 0), 'l')}</tbody></table></div>
      <div class="card"><h3>El club</h3><dl class="kv"><dt>Estadio</dt><dd>${c.stad.toLocaleString('es-ES')} espectadores</dd><dt>Prestigio</dt><dd>${c.rep}/100</dd><dt>Coeficiente UEFA</dt><dd>${N.clubCoef(c).toFixed(1)}</dd><dt>Nivel</dt><dd>${c.lvl.toFixed(1)}</dd></dl>
      <p class="small mute">Los sueldos se pagan cada semana. La taquilla entra en cada partido en casa y la televisión se reparte semanalmente. Los premios UEFA dependen de las victorias y empates.</p></div></div>`;
  };

  // ---------- mundo ----------
  // récords del club desde el inicio de la partida: suma de las trayectorias de jugadores en activo y retirados
  function clubRecords(tid) {
    const acc = new Map();
    const add = (p, pj, g) => { const e = acc.get(p.id) || { p, pj: 0, g: 0 }; e.pj += pj; e.g += g; acc.set(p.id, e); };
    const scan = p => { for (const r of p.car) if (r[1] === tid) add(p, r[2] || 0, r[3] || 0); if (p.tid === tid && p.s && p.s.pj) add(p, p.s.pj, p.s.g); };
    for (const p of N.squad(st, tid)) scan(p);
    for (const p of st.players) if (p.tid !== tid && p.car.length) scan(p);
    for (const id in st.retired) scan(st.retired[id]);
    const all = [...acc.values()];
    if (!all.length) return '';
    const top = (k, lab) => `<div class="card"><h3>${lab}</h3><table><tbody>${all.filter(e => e[k]).sort((a, b) => b[k] - a[k]).slice(0, 10).map((e, i) => `<tr><td class="n">${i + 1}</td><td>${plink(e.p)}${e.p.tid === tid ? '' : ' <span class="small mute">' + (P(e.p.id) ? 'ya no está' : 'retirado') + '</span>'}</td><td class="n"><b>${e[k]}</b></td></tr>`).join('') || '<tr><td class="mute">—</td></tr>'}</tbody></table></div>`;
    return `<div class="grid2">${top('g', 'Máximos goleadores históricos')}${top('pj', 'Más partidos jugados')}</div>`;
  }
  VIEWS.clubview = () => {
    const uc = st.clubs[st.user.club];
    if (ui.clubId == null || !st.clubs[ui.clubId]) ui.clubId = uc ? uc.id : st.countries[0].d1[0];
    const c = st.clubs[ui.clubId]; ui.clubC = c.c;
    const ctry = st.countries.find(x => x.c === c.c);
    const clubs = ctry.d1.concat(ctry.d2).map(id => st.clubs[id]);
    const titles = (c.titles || []).slice().reverse();
    return `<div class="head"><div><h1>${cb(c.id)} ${esc(c.n)}</h1><p>${esc(ctry.n)} · ${esc(c.div === 1 ? ctry.n1 : ctry.n2)} · nivel ${c.lvl.toFixed(1)} · prestigio ${c.rep}</p></div>
      <div class="row">${sel('clubc', c.c, ctryOpts())}${sel('clubsel', c.id, clubs.map(x => [x.id, x.n]))}</div></div>
      <div class="grid2"><div class="card"><h3>Ficha</h3><dl class="kv"><dt>Estadio</dt><dd>${c.stad.toLocaleString('es-ES')}</dd><dt>Saldo</dt><dd>${M(c.bal)}</dd><dt>Formación</dt><dd>${esc(c.form)}</dd><dt>Coef. UEFA</dt><dd>${N.clubCoef(c).toFixed(1)}</dd></dl></div>
      <div class="card"><h3>Palmarés e historial</h3><p class="small">${titles.length ? titles.map(t => esc(compName(t[0]) || t[0]) + ' ' + SL(t[1])).join(' · ') : '<span class="mute">Sin títulos en esta partida.</span>'}</p><p class="small mute">${(c.hist || []).slice(0, 8).map(h => `<a href="#" class="tl" data-a="topast" data-c="L-${c.c}-${h[1]}" data-y="${h[0]}">${SL(h[0])}</a>: ${h[2]}º en ${h[1]}ª`).join(' · ')}</p></div></div>
      <div class="card"><h3>Plantilla</h3>${rosterTable(c.id)}</div>${clubRecords(c.id)}`;
  };
  VIEWS.natview = () => {
    if (ui.natView == null) ui.natView = st.user.natId != null ? st.user.natId : N.fifaRank(st)[0].id;
    const n = st.nats[ui.natView - N.TID_NAT];
    const fx = st.fx.filter(f => f.h === n.id || f.a === n.id).sort((a, b) => a.d - b.d);
    return `<div class="head"><div><h1>${cb(n.id)} ${esc(n.n)}</h1><p>Ranking #${N.fifaRank(st).indexOf(n) + 1} · ${esc(N.CONF_NAME[n.conf])}${n.titles && n.titles.length ? ' · Títulos: ' + n.titles.map(t => esc(compName(t[0])) + ' ' + (t[1] + 1)).join(', ') : ''}</p></div>${sel('natsel', n.id, st.nats.slice().sort((a, b) => a.n.localeCompare(b.n, 'es')).map(x => [x.id, x.n]))}</div>
      <div class="card"><h3>Partidos de la temporada</h3><table><tbody>${fx.map(f => fxRow(f, n.id)).join('') || '<tr><td class="mute">Sin partidos.</td></tr>'}</tbody></table></div>
      <div class="card"><h3>Convocatoria (${n.call.length})</h3><div class="scroll"><table><thead><tr><th>Jugador</th><th>Pos</th><th class="n">Edad</th><th class="n">Media</th><th>Club</th><th class="n">Internac.</th></tr></thead><tbody>${n.call.map(P).filter(Boolean).sort((a, b) => N.POS.indexOf(a.pos) - N.POS.indexOf(b.pos) || b.ovr - a.ovr).map(p => `<tr><td>${plink(p)}</td><td>${p.pos}</td><td class="n">${p.age}</td><td class="n">${ovrB(p.ovr)}</td><td class="nw">${clubOf(p)}</td><td class="n">${p.ni[0]} (${p.ni[1]} g)</td></tr>`).join('')}</tbody></table></div></div>`;
  };
  VIEWS.countries = () => {
    const r = N.uefaRank(st);
    return `<div class="head"><div><h1>Ranking UEFA de federaciones</h1><p>Suma de las cinco últimas temporadas. Decide cuántos equipos de cada país juegan en Europa.</p></div></div>
      <div class="card"><div class="scroll"><table><thead><tr><th class="n">#</th><th>País</th>${[4, 3, 2, 1, 0].map(i => `<th class="n hide-s">${SL(st.season - 1 - i)}</th>`).join('')}<th class="n">Total</th><th>Plazas</th><th class="n hide-s">Clubes</th></tr></thead><tbody>
      ${r.map((c, i) => { const [top, cup, rest] = N.SLOTS(i + 1); const cnt = k => [...top, ...cup, ...rest].filter((x, j) => j % 2 === 0 && x === k).length; return `<tr class="click" data-a="toleague" data-c="${c.c}" data-d="1"><td class="n">${i + 1}</td><td><b>${esc(c.n)}</b></td>${c.coef.map(x => `<td class="n hide-s">${x.toFixed(3)}</td>`).join('')}<td class="n"><b>${N.ctryCoef(c).toFixed(3)}</b></td><td class="small nw">LC ${cnt('UCL')} · LE ${cnt('UEL')} · LConf ${cnt('UECL')}</td><td class="n hide-s">${c.d1.length + c.d2.length}</td></tr>`; }).join('')}</tbody></table></div></div>`;
  };
  VIEWS.history = () => {
    const H = st.history.comps;
    const keys = [['UCL', 'Liga de Campeones'], ['UEL', 'Liga Europa'], ['UECL', 'Liga Conferencia'], ['USC', 'Supercopa de Europa'], ['WC', 'Copa del Mundo'], ['EURO', 'Eurocopa'], ['COPA', 'Copa América'], ['AFCON', 'Copa África'], ['ASIA', 'Copa de Asia'], ['GOLD', 'Copa Oro'], ['OFC', 'Copa de Oceanía'], ['NLA', 'Liga de Naciones']]
      .concat(N.uefaRank(st).flatMap(c => [['L-' + c.c + '-1', c.n + ' · ' + c.n1], ['C-' + c.c, 'Copa de ' + c.n]]));
    const list = H[ui.histC] || [];
    return `<div class="head"><div><h1>Palmarés</h1><p>Campeones desde el inicio de esta partida</p></div>${sel('histc', ui.histC, keys)}</div>
      <div class="grid2"><div class="card"><h3>${esc((keys.find(k => k[0] === ui.histC) || [0, ui.histC])[1])}</h3><table><thead><tr><th>Temporada</th><th>Campeón</th><th>Subcampeón</th><th class="hide-s">Máximo goleador</th></tr></thead><tbody>${list.map(h => { const sc = (st.history.scorers[ui.histC] || []).find(x => x.s === h.s); return `<tr><td>${h.s < st.season && /^([LC]-|U)/.test(ui.histC) ? `<a href="#" class="tl" data-a="topast" data-c="${ui.histC}" data-y="${h.s}" title="Ver esa temporada">${SL(h.s)}</a>` : SL(h.s)}</td><td>${tfull(h.w)}</td><td>${tfull(h.l)}</td><td class="hide-s">${sc ? plink(PX(sc.id)) + ' <span class="small mute">' + sc.g + ' goles · ' + esc(N.tshort(st, sc.tid)) + '</span>' : '<span class="mute">—</span>'}</td></tr>`; }).join('') || '<tr><td colspan="4" class="mute">Aún no se ha disputado.</td></tr>'}</tbody></table></div>
      <div class="card"><h3>Premios individuales</h3><table><thead><tr><th>Temp.</th><th>Mejor jugador</th><th>Bota de Oro</th></tr></thead><tbody>${st.history.awards.map(a => `<tr><td>${SL(a.s)}</td><td>${a.best ? plink(PX(a.best.id)) + ' <span class="small mute">' + esc(N.tname(st, a.best.tid)) + '</span>' : '—'}</td><td>${a.top ? plink(PX(a.top.id)) + ' (' + a.top.g + ' goles) <span class="small mute">' + esc(N.tname(st, a.top.tid)) + '</span>' : '—'}</td></tr>`).join('') || '<tr><td colspan="3" class="mute">Al final de la primera temporada.</td></tr>'}</tbody></table></div></div>`;
  };
  VIEWS.save = () => {
    const saves = ui.saves || [];
    const us = ui.usage || {};
    if (!ui.usageAt || Date.now() - ui.usageAt > 15000) { ui.usageAt = Date.now(); S.usage().then(u => { ui.usage = u; if (st && st.view === 'save') render(); }); }
    return `<div class="head"><div><h1>Partidas</h1><p>Se guardan solas en este navegador tras cada acción.</p></div><div class="row"><button class="btn or" data-a="menu">Nueva partida o cambiar de partida</button></div></div>
      <div class="grid2"><div class="card"><h3>Partida actual</h3>
        <p class="row"><label for="savename">Nombre</label><input id="savename" type="text" maxlength="60" value="${esc(st.saveName || defName(st))}" style="flex:1"><button class="btn" data-a="rename">Renombrar</button></p>
        <p class="small mute">Modo: equipos ${st.clubMode === 'real' ? 'reales' : 'inventados'}, ${st.mode === 'real' ? 'jugadores reales importados' : 'jugadores inventados'} · ${st.players.length.toLocaleString('es-ES')} jugadores · ${st.clubs.length} clubes.</p>
        <div class="row"><button class="btn" data-a="dlslot" data-id="${esc(ui.slot)}">Descargar copia (.json)</button><button class="btn" data-a="dup">Duplicar</button><button class="btn danger" data-a="askdel" data-id="${esc(ui.slot)}">Borrar</button></div>
        ${ui.saveErr ? `<p class="l">${esc(ui.saveErr)}</p>` : ''}</div>
      <div class="card"><h3>Almacenamiento</h3><p class="small">${us.kind === 'idb' ? 'IndexedDB' : 'localStorage'}${us.used ? ' · ' + kb(us.used) + ' usados de ' + kb(us.quota) : ''}${us.persisted ? ' · persistente' : ''}</p></div></div>
      <div class="card"><h3>Todas las partidas (${saves.length})</h3>${savesTable(saves, ui.slot)}</div>${importCard(false)}`;
  };

  // ---------- ficha de jugador ----------
  // trayectoria completa: una fila por temporada y club, la temporada en curso y los totales
  const teamAt = (t, p) => t >= 0 ? tfull(t) : t === -3 ? `<span class="mute">Liga de ${esc(N.natName(p.nat))}</span>` : '<span class="mute">Sin club</span>';
  function careerHtml(p) {
    const rows = p.car.map(N.carRow);
    if (p.tid != null && p.s && (p.s.pj || p.s.np)) { const s = p.s; rows.push({ y: st.season, t: p.tid, pj: s.pj, g: s.g, as: s.as, min: s.min, ta: s.ta, tr: s.tr, nt: s.pj ? s.nt / s.pj : 0, lp: s.lp, lg: s.lg, cp: s.cp, cg: s.cg, ep: s.ep, eg: s.eg, np: s.np, ng: s.ng, cur: 1 }); }
    if (!rows.length) return '<p class="mute">Todavía no ha jugado ningún partido oficial.</p>';
    const tot = { pj: 0, g: 0, as: 0, min: 0, ta: 0, tr: 0, ntS: 0, lp: 0, lg: 0, cp: 0, cg: 0, ep: 0, eg: 0, np: 0, ng: 0 };
    for (const r of rows) { for (const k in tot) if (k !== 'ntS') tot[k] += r[k] || 0; tot.ntS += (r.nt || 0) * r.pj; }
    const pg = (a, b) => a ? a + (b ? ` <span class="mute">(${b})</span>` : '') : '<span class="mute">—</span>';
    const line = (r, lab, cls) => `<tr class="${cls || ''}"><td class="nw">${lab}</td><td class="nw">${r.t === undefined ? '' : teamAt(r.t, p)}</td><td class="n">${r.pj}</td><td class="n hide-s">${r.min ? r.min.toLocaleString('es-ES') : '—'}</td><td class="n">${r.g}</td><td class="n">${r.as}</td><td class="n hide-s">${r.ta || 0}</td><td class="n hide-s">${r.tr || 0}</td><td class="n">${r.pj && r.nt ? (r.nt / 10).toFixed(2) : '—'}</td><td class="n hide-s">${pg(r.lp, r.lg)}</td><td class="n hide-s">${pg(r.cp, r.cg)}</td><td class="n hide-s">${pg(r.ep, r.eg)}</td><td class="n">${pg(r.np, r.ng)}</td></tr>`;
    return `<div class="scroll"><table><thead><tr><th>Temp.</th><th>Equipo</th><th class="n">PJ</th><th class="n hide-s">Min</th><th class="n">G</th><th class="n">A</th><th class="n hide-s" title="Amarillas">TA</th><th class="n hide-s" title="Rojas">TR</th><th class="n">Nota</th><th class="n hide-s" title="Partidos (goles)">Liga</th><th class="n hide-s">Copa</th><th class="n hide-s">Europa</th><th class="n" title="Partidos (goles) con su selección">Selec.</th></tr></thead><tbody>
      ${rows.slice().reverse().map(r => line(r, SL(r.y) + (r.cur ? ' <span class="tag blue">En curso</span>' : ''))).join('')}
      ${line(Object.assign(tot, { nt: tot.pj ? tot.ntS / tot.pj : 0 }), '<b>Total</b>', 'me')}</tbody></table></div>
      <p class="small mute">Internacional absoluto: ${p.ni[0]} partidos y ${p.ni[1]} goles (incluye amistosos).</p>`;
  }
  const movesHtml = p => (p.mv && p.mv.length) ? `<table><tbody>${p.mv.slice().reverse().map(m => `<tr><td class="nw small">${D(Math.min(m[1], 364), m[0])} ${m[0] !== st.season ? SL(m[0]) : ''}</td><td class="nw">${teamAt(m[2], p)}</td><td>→</td><td class="nw">${teamAt(m[3], p)}</td><td class="n">${m[3] === -1 ? '<span class="mute">' + (m[1] >= 365 ? 'Fin de contrato' : 'Rescisión') + '</span>' : m[4] ? M(m[4]) : '<span class="mute">Libre</span>'}</td></tr>`).join('')}</tbody></table>` : '<p class="mute">Sin traspasos en esta partida.</p>';
  function playerModal(id) {
    const p = PX(id); if (!p) return toast('No hay datos de ese jugador.');
    if (!P(id)) return modal(`<h2 style="margin:0">${nm(p)}</h2><p class="mute">${esc(N.POS_NAME[p.pos])} · ${esc(N.natName(p.nat))} · retirado en ${SL(p.ret)} con ${p.age} años (media final ${p.ovr})</p>
      <h3>Trayectoria</h3>${careerHtml(p)}<h3>Traspasos</h3>${movesHtml(p)}`);
    const own = p.tid === st.user.club;
    const groups = { 'Técnica': ['rem', 'pas', 'tec'], 'Defensa': ['mar', 'ent'], 'Físico': ['cab', 'vel', 'res', 'fue'], 'Mental': ['dec'], 'Portería': ['por'] };
    const av = v => { const x = Math.round(v); return `<span class="av ${x >= 17 ? 'v5' : x >= 14 ? 'v4' : x >= 10 ? 'v3' : x >= 7 ? 'v2' : 'v1'}">${x}</span>`; };
    const lab = Object.fromEntries(N.ATTRS.map(a => [a[0], a[1]]));
    const acts = [];
    const win = N.windowOpen(st);
    if (own) {
      if (p.con <= st.season + 1) acts.push(`<button class="btn or" data-a="neg" data-id="${p.id}" data-m="renew">Renovar contrato</button>`);
      acts.push(p.listed ? `<button class="btn" data-a="unlist" data-id="${p.id}">Quitar de transferibles</button>` : `<button class="btn" data-a="list" data-id="${p.id}">Poner a la venta</button>`);
      acts.push(`<button class="btn danger" data-a="askrel" data-id="${p.id}">Rescindir contrato</button>`);
    } else if (st.user.club >= 0) {
      if (p.tid === -1) acts.push(`<button class="btn or" data-a="neg" data-id="${p.id}" data-m="sign">Negociar contrato</button>`);
      else if (p.tid >= 0 || p.tid === -3) acts.push(`<button class="btn or" data-a="bid" data-id="${p.id}" ${win ? '' : 'disabled title="Mercado cerrado"'}>Hacer oferta</button>`);
    }
    if (st.user.nat && p.nat === st.user.nat) { const n = st.nats[st.user.natId - N.TID_NAT]; acts.push(n.call.includes(p.id) ? `<button class="btn" data-a="uncall" data-id="${p.id}">Desconvocar</button>` : `<button class="btn" data-a="call" data-id="${p.id}">Convocar</button>`); }
    modal(`<div class="phead"><div><h2 style="margin:0">${nm(p)}</h2><p class="mute" style="margin:2px 0 0">${esc(N.POS_NAME[p.pos])} · ${p.age} años · ${esc(N.natName(p.nat))}${p.real ? ' · real' : ''}</p><p style="margin:6px 0 0">${clubOf(p)} ${statusTags(p)}</p></div>
      <div class="row"><div class="pnum"><div class="mute">Media</div>${ovrB(p.ovr)}</div><div class="pnum"><div class="mute">Potencial</div><span class="stars">${stars(own ? p.pot : Math.round((p.pot + p.ovr) / 2))}</span></div><div class="pnum"><div class="mute">Valor</div><b>${M(N.value(p))}</b></div></div></div>
      <div class="attrs">${Object.entries(groups).filter(([g]) => g !== 'Portería' || p.pos === 'POR').map(([g, ks]) => `<div><h4>${g}</h4>${ks.map(k => `<div class="at"><span>${lab[k]}</span>${av(p.a[N.AI[k]])}</div>`).join('')}</div>`).join('')}</div>
      <div class="grid2" style="margin-top:14px"><div><h3>Situación</h3><dl class="kv">${p.tid >= 0 ? `<dt>Contrato</dt><dd>${M(p.wage)}/sem hasta junio de ${p.con + 1}</dd>` : ''}<dt>Forma física</dt><dd>${Math.round(p.cond)}%</dd><dt>Internacional</dt><dd>${p.ni[0]} partidos, ${p.ni[1]} goles</dd></dl></div>
      <div><h3>Traspasos</h3>${movesHtml(p)}</div></div>
      <h3 style="margin-top:14px">Trayectoria</h3>${careerHtml(p)}
      <div class="row" style="margin-top:14px">${acts.join('')}</div>`);
  }
  // oferta por un jugador
  function bidModal(id, msg) {
    const p = P(id); const c = st.clubs[st.user.club];
    if (!ui.neg || ui.neg.pid !== id || ui.neg.m !== 'bid') ui.neg = { pid: id, m: 'bid', fee: Math.round(N.value(p) / 100) * 100 };
    modal(`<h2>Oferta por ${nm(p)}</h2><p>${clubOf(p)} · valor de mercado ${M(N.value(p))} · tu saldo ${M(c.bal)} (presupuesto ${M(c.bud || 0)})</p>
      <p class="row"><label for="bidfee">Traspaso (M€)</label><input id="bidfee" type="number" min="0" step="0.1" value="${(ui.neg.fee / 1000).toFixed(1)}" data-a="bidfee" style="width:120px"><button class="btn or" data-a="sendbid">Enviar oferta</button></p>
      ${msg ? `<p class="${msg.ok ? 'ok' : 'l'}">${esc(msg.txt)}</p>` : ''}`, true);
  }
  // contrato: sign (libre o tras aceptar traspaso) o renew
  function negModal(id, mode, msg) {
    const p = P(id); const cid = st.user.club;
    if (!ui.neg || ui.neg.pid !== id || ui.neg.m !== mode) ui.neg = { pid: id, m: mode, fee: ui.neg && ui.neg.pid === id ? ui.neg.fee : 0, wage: N.wageAsk(st, p, cid), yrs: p.age >= 31 ? 1 : 3 };
    const n = ui.neg;
    modal(`<h2>${mode === 'renew' ? 'Renovación' : 'Contrato'} · ${nm(p)}</h2>
      <p>${p.pos} · ${p.age} años · media ${p.ovr}${n.fee ? ' · traspaso acordado: ' + M(n.fee) : ''}${p.tid >= 0 ? ' · cobra ahora ' + M(p.wage) + '/sem' : ''}</p>
      <div class="row"><label for="negw">Sueldo semanal (mil €)</label><input id="negw" type="number" min="0" step="0.5" value="${n.wage}" data-a="negw" style="width:110px">
      <label for="negy">Años</label><select id="negy" data-a="negy">${[1, 2, 3, 4, 5].map(y => `<option ${y === n.yrs ? 'selected' : ''}>${y}</option>`).join('')}</select>
      <button class="btn or" data-a="sendneg">Ofrecer</button></div>
      ${msg ? `<p class="${msg.ok ? 'ok' : 'l'}">${esc(msg.txt)}</p>` : ''}<p class="small mute">Masa salarial actual: ${M(N.wageBill(st, cid))}/sem.</p>`, true);
  }
  function boxModal(i) {
    const b = st.boxes[i]; if (!b) return;
    const sides = [b.h, b.a];
    // los partidos guardados antes de existir el resumen solo tienen los goles
    const sn = id => { const p = PX(id); return p ? N.short(p) : 'Retirado'; };
    const key = b.key || b.g.map(x => [x[0], x[4] ? 'pgoal' : 'goal', x[1], x[2], sn(x[2])].concat(x[3] ? [x[3], sn(x[3])] : []));
    const lineup = tid => Object.keys(b.mins).map(Number).filter(id => { const p = P(id); return p && (p.tid === tid || (N.isNat(tid) && p.nat === T(tid).c)); }).map(id => { const p = P(id); const m = b.mins[id]; return `<tr><td>${plink(p)}</td><td class="small mute">${m[0] ? 'entra ' + m[0] + "'" : m[1] < 90 ? 'sale ' + m[1] + "'" : ''}</td><td class="n"><span class="rt ${b.rt[id] >= 7.2 ? 'hi' : b.rt[id] < 5.8 ? 'lo' : ''}">${N.clamp(b.rt[id], 3, 10).toFixed(1)}</span></td></tr>`; }).join('');
    const s = b.stats || {};
    const line = (l, k) => s[k] ? `<tr><td class="n">${s[k][0]}</td><td style="text-align:center" class="small mute">${l}</td><td>${s[k][1]}</td></tr>` : '';
    modal(`<h2>${tfull(b.h)} ${b.r[0]}-${b.r[1]} ${tfull(b.a)}</h2><p class="mute">${esc(compName(b.c))} · ${esc(DW(b.d, b.y))}${b.pen ? ' · penaltis ' + b.pen[0] + '-' + b.pen[1] : b.et ? ' · tras prórroga' : ''}</p>
      ${keyEvents(key, !!b.key)}
      <div class="grid2"><div><table><tbody>${line('Posesión %', 'pos')}${s.pas ? line('Pases', 'pas') + `<tr><td class="n">${pct(s, 0)}</td><td style="text-align:center" class="small mute">Pases acertados %</td><td>${pct(s, 1)}</td></tr>` + line('Regates', 'reg') + line('Recuperaciones', 'rob') : ''}${line('Tiros', 'sh')}${line('A puerta', 'sot')}${line('Goles esperados', 'xg')}${line('Córners', 'cor')}${line('Faltas', 'fou')}${line('Fueras de juego', 'off')}</tbody></table>
        ${b.ev ? `<h3 style="margin-top:12px">Narración</h3><div class="feed" style="height:300px">${b.ev.map(e => `<div class="ev ${e[2]}"><span class="c">${e[0]}'</span><span class="s"></span><span class="x">${e[2] === 'yel' ? '<span class="cd y"></span>' : e[2] === 'red' ? '<span class="cd r"></span>' : ''}${esc(e[1])}</span></div>`).join('')}</div>` : ''}</div>
      <div>${sides.map(t => `<h3>${esc(T(t).n)}</h3><table><tbody>${lineup(t)}</tbody></table>`).join('')}</div></div>`);
  }
  function firedModal() {
    const u = st.clubs[st.user.club];
    const offers = st.clubs.filter(c => c.id !== u.id && c.rep <= u.rep - 3 && c.rep >= u.rep - 30).sort(() => Math.random() - 0.5).slice(0, 6);
    modal(`<h2>Has sido destituido</h2><p>La junta de ${esc(u.n)} ha prescindido de ti. Estos clubes te ofrecen el banquillo:</p>
      <div class="teams">${offers.map(c => `<button class="tpick" style="--tc:${tcol(c.id)}" data-a="hire" data-t="${c.id}"><b>${esc(c.n)}</b><span class="small mute">${esc(N.natName(c.c))} · ${c.div}ª · nivel ${c.lvl.toFixed(0)}</span></button>`).join('')}</div>
      <p class="small mute" style="margin-top:12px">O ignora a la junta y sigue:</p><button class="btn" data-a="hire" data-t="${u.id}">Seguir en ${esc(u.n)}</button>`);
  }

  // ---------- simulación ----------
  // juega el día entero cediendo la pantalla cada poco
  async function playDay(game) {
    const day = N.dateStr(st.season, st.day);
    N.dayEvents(st);
    const l0 = (st.fxDay[st.day] || []).filter(f => !f.r && !N.isMine(st, f));
    const done = await N.poolPlay(st, l0, n => busy('Simulando… ' + day + ' · ' + n + ' de ' + l0.length + ' partidos'));
    while (!N.playDay(st, game, 120, done)) { const l = st.fxDay[st.day]; busy('Simulando… ' + day + ' · ' + l.filter(f => f.r).length + ' de ' + l.length + ' partidos'); await frame(); }
    N.dayEnd(st);
    if (Date.now() - (ui.lastFrame || 0) > 120) { busy('Simulando… ' + day); await frame(); ui.lastFrame = Date.now(); }
  }
  async function simUntil(kind) {
    document.querySelectorAll('details.menu').forEach(d => d.open = false);
    if (live) return go('match');
    const startDay = st.day, startSeason = st.season;
    const bids0 = st.inbox.filter(m => m.k === 'bid' && m.open).length;
    const limit = { next: 400, week: 7, month: 30, season: 400 }[kind] || 1;
    let n = 0;
    busy('Simulando…');
    await frame();
    while (n < limit) {
      if (kind === 'season' && st.season !== startSeason) break;
      N.dayEvents(st);
      const f = N.userFxToday(st);
      if (f && kind !== 'season') { if (n > 0 || kind === 'next') break; }
      if (st.fired) break;
      await playDay();
      n++;
      if (kind === 'next' && st.inbox.filter(m => m.k === 'bid' && m.open).length > bids0) break;
    }
    busy(false);
    const f = N.userFxToday(st);
    after();
    if (st.fired) return firedModal();
    if (f && kind === 'next') matchModal(f);
    if (st.season !== startSeason) toast('¡Nueva temporada ' + SL(st.season) + '!');
    else if (st.inbox.filter(m => m.k === 'bid' && m.open).length > bids0) toast('Has recibido una oferta por uno de tus jugadores. Míralo en el Despacho.');
    else if (n) toast('Avanzados ' + n + ' días.');
  }
  async function doContinue() {
    if (st.fired) return firedModal();
    if (live) return live.game.over ? finishLive() : go('match');
    N.dayEvents(st);
    const f = N.userFxToday(st);
    if (f) { render(); return matchModal(f); }
    await simUntil('next');
  }

  // ---------- acciones ----------
  const userNat = () => st.nats[st.user.natId - N.TID_NAT];
  const ACT = {
    go: el => { closeModal(); go(el.dataset.v); },
    close: () => closeModal(),
    navtoggle: () => { ui.mini = !ui.mini; pref('nav', ui.mini ? 'mini' : 'full'); render(); },
    theme: () => { const r = document.documentElement; const n = r.dataset.theme === 'light' ? 'dark' : 'light'; r.dataset.theme = n; pref('theme', n); render(); },
    continue: () => doContinue(),
    sim: el => simUntil(el.dataset.k),
    newmode: el => { if (ui.newMode === el.dataset.m) return; ui.newMode = el.dataset.m; ui.realTxt = null; ui.realMsg = null; rebuildPreview(ui.newMode === 'real' ? 'Cargando los jugadores reales…' : 'Generando jugadores…'); },
    clubmode: el => { if (ui.clubMode === el.dataset.m) return; ui.clubMode = el.dataset.m; pref('clubs', ui.clubMode); rebuildPreview(ui.clubMode === 'real' ? 'Cargando los clubes reales…' : 'Generando clubes inventados…'); },
    clubcsv: () => download(N.realClubsCSV(), 'clubes-reales', 'text/csv', '.csv'),
    newd: el => { ui.newD = +el.dataset.d; ui.newTeam = null; render(); },
    pickteam: el => { ui.newTeam = +el.dataset.t; render(); },
    reroll: async () => { ui.preview = null; ui.newTeam = null; render(); await makePreview(); },
    tpl: () => download(N.IMPORT_TEMPLATE, 'plantilla-jugadores', 'text/csv', '.csv'),
    newgame: async () => {
      const L = ui.preview; if (!L || ui.newTeam == null) return;
      const nb = $('#newname'); if (nb) ui.newName = nb.value;
      busy('Preparando la temporada…'); await frame();
      L.user.club = ui.newTeam;
      if (ui.newNat) { L.user.nat = ui.newNat; L.user.natId = L.nats.find(n => n.c === ui.newNat).id; }
      N.buildSeason(L);
      await newSlot(L, (ui.newName || '').trim()); ui.preview = null; ui.newName = ''; ui.newTeam = null;
      const c = st.clubs[st.user.club];
      N.mail(st, { k: 'board', t: 'Bienvenido a ' + c.n, b: 'La junta te da el control deportivo del club. Revisa la plantilla y el mercado (abierto hasta el 31 de agosto). Pulsa Continuar para avanzar hasta el próximo partido.' });
      if (st.user.nat) N.mail(st, { k: 'nat', t: 'Seleccionador de ' + N.natName(st.user.nat), b: 'La federación te confía la selección. La convocatoria es automática salvo que marques «Convocatoria manual» en Selecciones › Mi selección.' });
      busy(false); st.view = 'home'; after();
      makePreview();
    },
    loadslot: el => loadSlot(el.dataset.id),
    menu: () => {
      if (live && !live.game.over) return modal(`<h2>¿Salir del partido?</h2><p>Hay un partido en directo sin terminar; se perderá (lo demás está guardado).</p><div class="row"><button class="btn danger" data-a="menu-yes">Salir igualmente</button><button class="btn" data-a="close">Volver</button></div>`, true);
      toMenu();
    },
    'menu-yes': () => toMenu(),
    dlslot: async el => {
      const id = el.dataset.id;
      if (id === ui.slot && st) return download(JSON.stringify(st, replacer), st.saveName || defName(st));
      try { const raw = await S.loadRaw(id); const m = (ui.saves || []).find(x => x.id === id); if (!raw) throw 0; download(raw, m ? m.name : 'partida'); } catch (e) { toast('No se ha podido leer esa partida.'); }
    },
    askdel: el => {
      const id = el.dataset.id, m = (ui.saves || []).find(x => x.id === id);
      modal(`<h2>¿Borrar «${esc(m ? m.name : 'esta partida')}»?</h2><p>Se borrará de este navegador y <b>no se puede deshacer</b>. Si quieres conservarla, descárgala antes.</p>
        <div class="row"><button class="btn" data-a="dlslot" data-id="${esc(id)}">Descargar antes</button><button class="btn danger" data-a="delslot" data-id="${esc(id)}">Borrar definitivamente</button><button class="btn" data-a="close">Cancelar</button></div>`, true);
    },
    delslot: async el => {
      const id = el.dataset.id; await idle();
      try { await S.remove(id); } catch (e) { toast('No se ha podido borrar.'); return; }
      chan?.postMessage({ removed: id, by: TAB });
      if (id === ui.slot) { st = null; live = null; ui.slot = null; pref('last', ''); }
      await refreshSaves(); closeModal(); render(); toast('Partida borrada.');
    },
    dup: async () => {
      await idle();
      const json0 = JSON.stringify(st, replacer); const copy = JSON.parse(json0);
      copy.saveName = (st.saveName || defName(st)) + ' (copia)'; copy.created = Date.now();
      const json = JSON.stringify(copy), m = metaOf(S.newId(), copy);
      try { await S.save(m, json); await refreshSaves(); render(); toast('Copia guardada. Sigues en la partida original.'); } catch (e) { toast('No se ha podido guardar la copia.'); }
    },
    rename: () => { const v = ($('#savename').value || '').trim().slice(0, 60); st.saveName = v || defName(st); after(); toast('Partida renombrada.'); },
    player: el => playerModal(+el.dataset.id),
    team: el => { const t = +el.dataset.t; closeModal(); if (N.isNat(t)) { ui.natView = t; go('natview'); } else { ui.clubId = t; go('clubview'); } },
    sort: el => { const k = el.dataset.k; ui.sort = { k, d: ui.sort.k === k ? -ui.sort.d : (k === 'name' || k === 'pos' || k === 'nat' ? 1 : -1) }; render(); },
    readall: () => { st.inbox.forEach(m => m.read = true); after(); },
    readmsg: el => { const m = st.inbox.find(x => x.id === +el.dataset.m); if (m && !m.read) { m.read = true; persist(); el.classList.remove('unread'); } },
    live: () => { const f = N.userFxToday(st); if (f) startLive(f); },
    quicksim: async () => {
      closeModal(); const f = N.userFxToday(st); if (!f) return;
      busy('Simulando la jornada…'); await frame(); await playDay(); busy(false);
      const me = uTids().includes(f.h) ? 0 : 1; const my = f.r[me], op = f.r[1 - me];
      toast((my > op ? 'Victoria ' : my < op ? 'Derrota ' : 'Empate ') + my + '-' + op + ' contra ' + T(me ? f.h : f.a).n + '.');
      after(); const bi = st.boxes.findIndex(b => b.id === f.id); if (bi >= 0) boxModal(bi);
    },
    box: el => boxModal(+el.dataset.i),
    speed: el => { ui.speed = +el.dataset.s; live.paused = false; renderMatchOnly(); tick(); },
    feedall: el => { ui.feedAll = !!el.dataset.v; pref('feed', ui.feedAll ? 'all' : 'key'); renderMatchOnly(); },
    pause: () => { live.paused = !live.paused; renderMatchOnly(); if (!live.paused) tick(); },
    tofinal: () => { live.game.run(); render(); },
    finishlive: () => finishLive(),
    tab: el => { ui.tab = el.dataset.t; renderMatchOnly(); },
    dosub: () => {
      const o = +ui.subOut, i = +ui.subIn; if (!o || !i) return toast('Elige quién sale y quién entra.');
      if (live.game.doSub(live.side, o, i)) { ui.subOut = ''; ui.subIn = ''; } else toast('No se puede hacer ese cambio.');
      renderMatchOnly();
    },
    schedt: el => { ui.schedT = el.dataset.t; render(); },
    lgd: el => { ui.lgD = +el.dataset.d; ui.lgMd = null; render(); },
    lgmd: el => { ui.lgMd = +el.dataset.m; render(); },
    topast: el => {
      const c = el.dataset.c; ui.hy = +el.dataset.y; if (ui.hy >= st.season) ui.hy = null;
      if (c[0] === 'L') { ui.lgC = c.slice(2, 5); ui.lgD = +c.slice(-1); ui.lgMd = null; go('league'); } else if (c[0] === 'C') { ui.cupC = c.slice(2); go('cups'); } else { ui.euro = c; go('europe'); }
    },
    toleague: el => { ui.lgC = el.dataset.c; ui.lgD = +el.dataset.d; ui.lgMd = null; go('league'); },
    euro: el => { ui.euro = el.dataset.e; render(); },
    'bid-yes': el => {
      const m = st.inbox.find(x => x.id === +el.dataset.m); if (!m || !m.open) return;
      const p = P(m.pid); m.open = false; m.read = true;
      if (!p || p.tid !== st.user.club) { toast('La oferta ya no es válida.'); return after(); }
      if (!N.windowOpen(st)) { toast('El mercado ya está cerrado.'); return after(); }
      N.doTransfer(st, p, m.from, m.fee, null, null, false);
      toast(N.name(p) + ' vendido a ' + st.clubs[m.from].n + ' por ' + M(m.fee) + '.'); after();
    },
    'bid-no': el => { const m = st.inbox.find(x => x.id === +el.dataset.m); if (m) { m.open = false; m.read = true; } after(); },
    list: el => { const p = P(+el.dataset.id); p.listed = 1; closeModal(); toast(N.name(p) + ' está en la lista de transferibles.'); after(); },
    unlist: el => { const p = P(+el.dataset.id); p.listed = 0; closeModal(); after(); },
    askrel: el => {
      const p = P(+el.dataset.id); const weeks = Math.max(0, (p.con - st.season + 1) * 52 - Math.floor(st.day / 7)); const cost = Math.round(p.wage * weeks * 0.5);
      modal(`<h2>¿Rescindir a ${nm(p)}?</h2><p>Le quedan unas ${weeks} semanas de contrato. La indemnización (la mitad de lo que le queda) es de <b>${M(cost)}</b>. Quedará libre.</p><div class="row"><button class="btn danger" data-a="release" data-id="${p.id}" data-c="${cost}">Rescindir</button><button class="btn" data-a="close">Cancelar</button></div>`, true);
    },
    release: el => { const p = P(+el.dataset.id); const c = st.clubs[st.user.club]; c.bal -= +el.dataset.c; N.release(st, p); if (c.man) c.man = null; closeModal(); toast('Contrato rescindido.'); after(); },
    bid: el => bidModal(+el.dataset.id),
    sendbid: () => {
      const p = P(ui.neg.pid); const fee = ui.neg.fee;
      const r = N.bidResponse(st, p, fee);
      if (r.ok) { ui.neg = { pid: p.id, m: 'sign', fee, wage: N.wageAsk(st, p, st.user.club), yrs: p.age >= 31 ? 1 : 3 }; negModal(p.id, 'sign', { ok: true, txt: r.txt }); }
      else { if (r.counter) ui.neg.fee = r.counter; bidModal(p.id, r); }
    },
    neg: el => { ui.neg = null; negModal(+el.dataset.id, el.dataset.m); },
    sendneg: () => {
      const n = ui.neg, p = P(n.pid), cid = st.user.club;
      if (n.m === 'sign' && p.tid !== -1 && !N.windowOpen(st)) return negModal(p.id, n.m, { ok: false, txt: 'El mercado está cerrado.' });
      if (n.m === 'sign' && N.squad(st, cid).length >= 32) return negModal(p.id, n.m, { ok: false, txt: 'Tu plantilla está llena (32). Vende o rescinde antes.' });
      const r = N.contractResponse(st, p, cid, n.wage, n.yrs);
      if (!r.ok) return negModal(p.id, n.m, r);
      if (n.m === 'renew') { p.wage = n.wage; p.con = st.season + n.yrs; N.news(st, T(cid).n + ' renueva a ' + N.name(p) + ' hasta ' + (p.con + 1) + '.', [cid]); }
      else { if (n.fee > st.clubs[cid].bal) return negModal(p.id, n.m, { ok: false, txt: 'No tienes saldo para pagar el traspaso.' }); N.doTransfer(st, p, cid, n.fee, n.wage, n.yrs, false); if (st.clubs[cid].man) st.clubs[cid].man = null; }
      closeModal(); toast(r.txt); after();
    },
    call: el => { const n = userNat(); const id = +el.dataset.id; if (n.call.length >= 26) return toast('Máximo 26 convocados.'); if (!n.call.includes(id)) n.call.push(id); st.user.natManual = true; n.man = null; closeModal(); after(); },
    uncall: el => { const n = userNat(); n.call = n.call.filter(x => x !== +el.dataset.id); st.user.natManual = true; n.man = null; closeModal(); after(); },
    natauto: () => { N.autoCall(st, userNat()); userNat().man = null; after(); toast('Convocatoria automática aplicada.'); },
    hire: el => {
      const t = +el.dataset.t; st.fired = false; st.board = 50;
      if (t !== st.user.club) { st.clubs[st.user.club].man = null; st.user.club = t; N.mail(st, { k: 'board', t: 'Nuevo cargo en ' + st.clubs[t].n, b: 'Te incorporas como entrenador de ' + st.clubs[t].n + '.' }); N.setExpectation(st); ui.lgC = null; ui.cupC = null; ui.statC = null; }
      closeModal(); st.view = 'home'; after();
    }
  };

  // ---------- eventos del DOM ----------
  const CHANGE = new Set(['hy', 'newc', 'newnat', 'newname', 'impsave', 'impreal', 'impclubs', 'form', 'autoxi', 'xislot', 'tac', 'ltac', 'subout', 'subin', 'autosub', 'lgc', 'lgmdsel', 'cupc', 'statc', 'ncomp', 'nconf', 'sf', 'sfn', 'sfree', 'clubc', 'clubsel', 'natsel', 'histc', 'bidfee', 'negw', 'negy', 'natmanual']);
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-a]');
    if (!el) { if (e.target.id === 'modal') closeModal(); return; }
    const a = el.dataset.a; if (!$('#busy').hidden) return e.preventDefault(); // simulando
    if (CHANGE.has(a)) return;
    if (el.tagName === 'A' || el.tagName === 'BUTTON') e.preventDefault();
    if (el.tagName === 'TR' && e.target.closest('a,button,input,select')) { if (e.target.closest('[data-a]') !== el) return; }
    if (el.classList.contains('msg') && e.target.closest('button,a')) return;
    if (el.classList.contains('tie') && e.target.closest('a')) return;
    if (ACT[a]) ACT[a](el);
  });
  document.addEventListener('change', e => {
    const el = e.target, a = el.dataset.a; if (!a) return;
    const v = el.value;
    switch (a) {
      case 'newc': ui.newC = v; ui.newTeam = null; return render();
      case 'newnat': ui.newNat = v; return render();
      case 'newname': ui.newName = v; return;
      case 'impsave': { const f = el.files && el.files[0]; if (f) f.text().then(importSave); el.value = ''; return; }
      case 'impclubs': {
        const f = el.files && el.files[0]; el.value = ''; if (!f) return;
        f.text().then(async txt => {
          const r = N.importClubs(N.newWorld({ mode: 'fict' }), txt);
          ui.clubMsg = r.msg; ui.clubOk = r.ok; if (r.ok) { ui.clubTxt = txt; await rebuildPreview('Aplicando tu lista de clubes…'); } else render();
        });
        return;
      }
      case 'impreal': {
        const f = el.files && el.files[0]; el.value = ''; if (!f) return;
        f.text().then(async txt => {
          const r = N.importReal(N.newWorld({ mode: 'fict' }), txt);
          ui.realMsg = r.msg; ui.realOk = r.ok; ui.realTxt = r.ok ? txt : ui.realTxt;
          if (r.ok) await rebuildPreview('Importando jugadores…'); else render();
        });
        return;
      }
      case 'form': { const t = T(+el.dataset.t); t.form = v; t.man = null; return after(); }
      case 'autoxi': { const t = T(+el.dataset.t); if (el.checked) t.man = null; else { const L = N.pickXI(st, t.id); t.man = { form: L.form, xi: L.xi.map(x => x.id), bench: L.bench }; } return after(); }
      case 'xislot': {
        const tid = +el.dataset.t, i = +el.dataset.i, t = T(tid);
        const L = N.pickXI(st, tid); const xi = L.xi.map(x => x.id); while (xi.length < 11) xi.push(null);
        const id = v ? +v : null; const j = xi.indexOf(id);
        if (j >= 0 && j !== i) xi[j] = xi[i];
        xi[i] = id;
        t.man = { form: L.form, xi: xi.filter(x => x != null).length ? xi : [], bench: L.bench.filter(b => !xi.includes(b)) };
        return after();
      }
      case 'tac': { T(+el.dataset.t).tac[el.dataset.k] = v; return after(); }
      case 'ltac': { live.game.setTac(live.side, el.dataset.k, v); return renderMatchOnly(); }
      case 'subout': ui.subOut = v; return;
      case 'subin': ui.subIn = v; return;
      case 'autosub': live.game.autoUser = el.checked; return;
      case 'lgc': ui.lgC = v; ui.lgMd = null; return render();
      case 'hy': ui.hy = v === '' ? null : +v; ui.lgMd = null; return render();
      case 'lgmdsel': ui.lgMd = +v; return render();
      case 'cupc': ui.cupC = v; return render();
      case 'statc': ui.statC = v; return render();
      case 'ncomp': ui.ncomp = v; return render();
      case 'nconf': ui.nconf = v; return render();
      case 'sf': ui.srch[el.dataset.k] = v; return render();
      case 'sfn': ui.srch[el.dataset.k] = +v || 0; if (el.dataset.k === 'age' && !+v) ui.srch.age = 45; return render();
      case 'sfree': ui.srch.free = el.checked; return render();
      case 'clubc': { const c = st.countries.find(x => x.c === v); ui.clubId = c.d1[0]; return render(); }
      case 'clubsel': ui.clubId = +v; return render();
      case 'natsel': ui.natView = +v; return render();
      case 'histc': ui.histC = v; return render();
      case 'bidfee': ui.neg.fee = Math.round(Math.max(0, +v || 0) * 1000); return;
      case 'negw': ui.neg.wage = Math.max(0, +v || 0); return;
      case 'negy': ui.neg.yrs = +v; return;
      case 'natmanual': st.user.natManual = el.checked; return after();
    }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });

  window.pmState = () => st;
  // ---------- arranque ----------
  async function start() {
    busy('Cargando partidas…');
    await S.init();
    await refreshSaves();
    const last = pref('last');
    if (last && ui.saves.some(m => m.id === last)) { try { const s = await S.load(last); if (s && s.clubs) openGame(s, last); } catch (e) { /* menú */ } }
    busy(false);
    render();
    if (!st) await makePreview();
    else setTimeout(makePreview, 500);
    render();
  }
  start();
}
