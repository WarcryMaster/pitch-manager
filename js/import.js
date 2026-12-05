// Importación de una base de datos de jugadores reales (CSV o JSON) para el modo «jugadores reales».
// El juego no trae datos reales: el usuario aporta su propio archivo y aquí se encaja en el mundo generado.
(function (G) {
  const N = G.PM, R = N.R, clamp = N.clamp;

  N.IMPORT_COLS = ['nombre', 'apellido', 'nacionalidad', 'edad', 'posicion', 'media', 'potencial', 'club', 'pais', 'division'];
  N.IMPORT_TEMPLATE = 'nombre;apellido;nacionalidad;edad;posicion;media;potencial;club;pais;division\n' +
    'Ejemplo;Jugador;ESP;24;MC;78;84;Club de Ejemplo;ESP;1\n' +
    'Otro;Ejemplo;ARG;29;DC;81;81;Club de Ejemplo;ESP;1\n';

  const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  // nombres y códigos alternativos (ISO, inglés) de selecciones
  const ALT = {
    DEU: 'GER', NLD: 'NED', PRT: 'POR', CHE: 'SUI', HRV: 'CRO', DNK: 'DEN', GRC: 'GRE', BGR: 'BUL', SVN: 'SVN', LVA: 'LVA', ROU: 'ROU', IRN: 'IRN', ZAF: 'RSA', DZA: 'ALG', CHL: 'CHI', URY: 'URU', PRY: 'PAR', SAU: 'KSA', ARE: 'UAE', NGA: 'NGA', CRI: 'CRC', SLV: 'SLV', GTM: 'GUA', HND: 'HON', NIC: 'NCA', KOS: 'KOS', XKX: 'KOS', MNE: 'MNE', MKD: 'MKD', BIH: 'BIH', LTU: 'LTU', EST: 'EST',
    GBR: 'ENG', UK: 'ENG', MAR: 'MAR', TUN: 'TUN', CIV: 'CIV', GHA: 'GHA', CMR: 'CMR', SEN: 'SEN', MLI: 'MLI', JPN: 'JPN', KOR: 'KOR', AUS: 'AUS', USA: 'USA', CAN: 'CAN', MEX: 'MEX', BRA: 'BRA', ARG: 'ARG', COL: 'COL', ECU: 'ECU', PER: 'PER', VEN: 'VEN', BOL: 'BOL'
  };
  const EN = {
    england: 'ENG', spain: 'ESP', france: 'FRA', germany: 'GER', italy: 'ITA', netherlands: 'NED', holland: 'NED', portugal: 'POR', belgium: 'BEL', turkey: 'TUR', turkiye: 'TUR', czechia: 'CZE', czechrepublic: 'CZE', greece: 'GRE', norway: 'NOR', poland: 'POL', denmark: 'DEN', austria: 'AUT',
    switzerland: 'SUI', scotland: 'SCO', sweden: 'SWE', croatia: 'CRO', hungary: 'HUN', ukraine: 'UKR', romania: 'ROU', slovakia: 'SVK', slovenia: 'SVN', russia: 'RUS', wales: 'WAL', ireland: 'IRL', republicofireland: 'IRL', northernireland: 'NIR', iceland: 'ISL', finland: 'FIN',
    brazil: 'BRA', argentina: 'ARG', uruguay: 'URU', colombia: 'COL', mexico: 'MEX', unitedstates: 'USA', usa: 'USA', canada: 'CAN', japan: 'JPN', southkorea: 'KOR', korearepublic: 'KOR', morocco: 'MAR', senegal: 'SEN', nigeria: 'NGA', ivorycoast: 'CIV', cotedivoire: 'CIV',
    egypt: 'EGY', algeria: 'ALG', ghana: 'GHA', cameroon: 'CMR', southafrica: 'RSA', australia: 'AUS', newzealand: 'NZL', serbia: 'SRB', bosniaandherzegovina: 'BIH', northmacedonia: 'MKD', albania: 'ALB', kosovo: 'KOS', georgia: 'GEO', armenia: 'ARM', azerbaijan: 'AZE', israel: 'ISR', cyprus: 'CYP'
  };
  const lookup = {};
  for (const n of N.NATIONS) { lookup[norm(n.c)] = n.c; lookup[norm(n.n)] = n.c; }
  for (const k in ALT) lookup[norm(k)] = ALT[k];
  for (const k in EN) lookup[k] = EN[k];
  N.natCode = s => lookup[norm(s)] || null;
  const POSMAP = { por: 'POR', gk: 'POR', portero: 'POR', dfc: 'DFC', cb: 'DFC', ct: 'DFC', central: 'DFC', ld: 'LD', rb: 'LD', rwb: 'LD', li: 'LI', lb: 'LI', lwb: 'LI', mcd: 'MCD', cdm: 'MCD', dm: 'MCD', pivote: 'MCD', mc: 'MC', cm: 'MC', mco: 'MCO', cam: 'MCO', am: 'MCO', mp: 'MCO', ed: 'ED', rw: 'ED', rm: 'ED', md: 'ED', ei: 'EI', lw: 'EI', lm: 'EI', mi: 'EI', dc: 'DC', st: 'DC', cf: 'DC', del: 'DC', delantero: 'DC' };
  const posCode = s => POSMAP[norm(String(s).split(/[,/ ]/)[0])] || null;

  // CSV con ; , o tabulador; admite comillas
  N.parseTable = txt => {
    txt = String(txt || '').replace(/^﻿/, '').trim();
    if (!txt) return [];
    if (txt[0] === '[' || txt[0] === '{') { const j = JSON.parse(txt); return Array.isArray(j) ? j : j.players || j.jugadores || []; }
    const first = txt.split(/\r?\n/)[0];
    const sep = [';', '\t', ','].sort((a, b) => first.split(b).length - first.split(a).length)[0];
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < txt.length; i++) {
      const c = txt[i];
      if (q) { if (c === '"') { if (txt[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; continue; }
      if (c === '"') q = true; else if (c === sep) { row.push(cell); cell = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && txt[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; } else cell += c;
    }
    row.push(cell); rows.push(row);
    const head = rows.shift().map(h => norm(h));
    return rows.filter(r => r.some(x => String(x).trim())).map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] ?? '').trim()])));
  };
  const F = (o, ...ks) => { for (const k of ks) if (o[k] != null && String(o[k]).trim() !== '') return o[k]; return null; };

  // Devuelve {ok, msg, stats}. Debe llamarse antes de N.buildSeason.
  N.importReal = (st, txt) => {
    let rows;
    try { rows = N.parseTable(txt); } catch (e) { return { ok: false, msg: 'No se ha podido leer el archivo: ' + e.message }; }
    if (!rows.length) return { ok: false, msg: 'El archivo no tiene filas.' };
    const bad = [];
    const recs = [];
    rows.forEach((o0, i) => {
      const o = {}; for (const k in o0) o[norm(k)] = o0[k];
      let first = F(o, 'nombre', 'name', 'firstname', 'first'), last = F(o, 'apellido', 'apellidos', 'surname', 'lastname', 'last');
      if (first && !last) { const parts = String(first).trim().split(/\s+/); if (parts.length > 1) { last = parts.slice(1).join(' '); first = parts[0]; } else { last = first; first = ''; } }
      const nat = N.natCode(F(o, 'nacionalidad', 'nationality', 'nation', 'nat', 'pais_nac'));
      const pos = posCode(F(o, 'posicion', 'position', 'pos') || '');
      const ovr = +F(o, 'media', 'overall', 'ovr', 'rating', 'ca');
      const age = +F(o, 'edad', 'age');
      if (!last || !nat || !pos || !(ovr >= 1 && ovr <= 99) || !(age >= 15 && age <= 45)) { bad.push(i + 2); return; }
      const pot = +F(o, 'potencial', 'potential', 'pot', 'pa') || ovr;
      const club = F(o, 'club', 'team', 'equipo');
      const ctry = N.natCode(F(o, 'pais', 'country', 'liga', 'league', 'paisliga') || '');
      const div = +F(o, 'division', 'div', 'tier') || 0;
      recs.push({ first: String(first || '').trim(), last: String(last).trim(), nat, pos, ovr: Math.round(ovr), pot: Math.max(Math.round(ovr), Math.round(pot)), age: Math.round(age), club: club ? String(club).trim() : null, ctry, div });
    });
    if (!recs.length) return { ok: false, msg: 'Ninguna fila es válida. Revisa las columnas: ' + N.IMPORT_COLS.join(', ') + '.' };
    // agrupa por país de la liga y club
    const byC = {};
    const abroad = [];
    for (const r of recs) {
      if (r.club && r.ctry && N.CTRY_BY[r.ctry]) { const k = r.ctry; (byC[k] = byC[k] || {}); (byC[k][r.club] = byC[k][r.club] || []).push(r); }
      else abroad.push(r);
    }
    const mk = (r, tid) => {
      const p = N.genPlayer(st, r.ovr, r.age, r.pos, r.nat);
      p.f = r.first; p.l = r.last; delete p.o;
      // ajuste exacto a la media declarada
      for (let it = 0; it < 6 && p.ovr !== r.ovr; it++) { const d = (r.ovr - p.ovr) / 5; p.a = p.a.map((x, i) => Math.round(clamp(x + d, 1, 20) * 10) / 10); p.ovr = N.calcOvr(p.a, p.pos); }
      p.pot = Math.max(p.ovr, r.pot); p.tid = tid; p.con = st.season + R.int(0, 3); p.real = 1;
      if (r.club && tid === -3) p.cl = r.club;
      return p;
    };
    let nClubs = 0, nPl = 0, nOver = 0;
    const remove = new Set();
    const added = [];
    for (const c in byC) {
      const ctry = st.countries.find(x => x.c === c);
      const clubs = Object.entries(byC[c]).map(([name, ps]) => ({ name, ps, lvl: ps.map(p => p.ovr).sort((a, b) => b - a).slice(0, 14).reduce((a, b, i, arr) => a + b / arr.length, 0), div: ps.reduce((a, p) => Math.max(a, p.div || 0), 0) }));
      // primero los que indican división 1, luego por nivel
      clubs.sort((a, b) => ((a.div || 1) - (b.div || 1)) || b.lvl - a.lvl);
      const slots = ctry.d1.concat(ctry.d2);
      clubs.forEach((cl, i) => {
        if (i >= slots.length) { nOver++; cl.ps.forEach(r => added.push(mk(r, -1))); return; }
        // sustituye el club generado de más nivel aún no usado en esa división
        const target = st.clubs[slots[i]];
        for (const p of st.players) if (p.tid === target.id) remove.add(p.id);
        target.n = cl.name; target.s = cl.name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 3) || target.s; target.real = 1;
        target.lvl = Math.round(cl.lvl * 10) / 10; target.rep = N.repFromLevel(cl.lvl); target.rev = N.revenue(target.rep);
        const ps = cl.ps.map(r => mk(r, target.id)); added.push(...ps); nPl += ps.length; nClubs++;
        // completa hasta 20 con jugadores generados
        const need = ['POR', 'POR', 'DFC', 'DFC', 'DFC', 'LD', 'LI', 'MCD', 'MC', 'MC', 'MCO', 'ED', 'EI', 'DC', 'DC', 'DFC', 'MC', 'DC', 'POR', 'LD'];
        const have = ps.map(p => p.pos);
        for (const pos of need) { if (ps.length >= 20) break; const k = have.indexOf(pos); if (k >= 0) { have.splice(k, 1); continue; } const g = N.genPlayer(st, clamp(cl.lvl - 6 + R.gauss() * 3, 30, 85), R.int(18, 30), pos, c); g.tid = target.id; g.con = st.season + R.int(0, 3); ps.push(g); added.push(g); }
        const tw = 0.55 * target.rev / 52; const ws = ps.map(p => Math.exp(p.ovr / 7.3)); const sw = ws.reduce((a, b) => a + b, 0);
        ps.forEach((p, k) => { p.wage = Math.max(0.3, Math.round(tw * ws[k] / sw * 10) / 10); });
        target.bal = Math.round(target.rev * 0.3);
      });
      // reordena divisiones por nivel tras la importación
      const all = slots.slice().sort((a, b) => st.clubs[b].lvl - st.clubs[a].lvl);
      const byDiv = new Map(clubs.map((cl, i) => [slots[i], cl.div]));
      const d1 = all.filter(t => byDiv.get(t) === 1), d2f = all.filter(t => byDiv.get(t) === 2);
      const rest = all.filter(t => !d1.includes(t) && !d2f.includes(t));
      const n1 = ctry.d1.length;
      const new1 = d1.concat(rest).slice(0, n1);
      ctry.d1 = new1; ctry.d2 = all.filter(t => !new1.includes(t));
      for (const t of ctry.d1) st.clubs[t].div = 1; for (const t of ctry.d2) st.clubs[t].div = 2;
    }
    for (const r of abroad) { added.push(mk(r, r.club ? -3 : -1)); nPl++; }
    // selecciones con suficientes reales: fuera los inventados de ligas no simuladas
    const realCount = {}; for (const p of added) if (p.real) realCount[p.nat] = (realCount[p.nat] || 0) + 1;
    for (const p of st.players) if (p.tid === -3 && realCount[p.nat] >= 23) remove.add(p.id);
    st.players = st.players.filter(p => !remove.has(p.id)).concat(added);
    N.buildIndex(st);
    N.fillNationPools(st, true);
    N.buildIndex(st);
    st.nats.forEach(n => N.autoCall(st, n));
    st.mode = 'real';
    return { ok: true, msg: 'Importados ' + nPl + ' jugadores en ' + nClubs + ' clubes' + (nOver ? ' (' + nOver + ' clubes no cabían en las ligas y sus jugadores quedan libres)' : '') + (bad.length ? '. Filas descartadas: ' + bad.length + ' (p. ej. línea ' + bad.slice(0, 5).join(', ') + ')' : '') + '.', stats: { nPl, nClubs, bad: bad.length } };
  };
})(typeof window !== 'undefined' ? window : globalThis);
