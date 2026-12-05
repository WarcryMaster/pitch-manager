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
  const POSMAP = { goalkeeper: 'POR', defender: 'DFC', centreback: 'DFC', midfield: 'MC', midfielder: 'MC', attack: 'DC', forward: 'DC', centreforward: 'DC', striker: 'DC', por: 'POR', gk: 'POR', portero: 'POR', dfc: 'DFC', cb: 'DFC', ct: 'DFC', central: 'DFC', ld: 'LD', rb: 'LD', rwb: 'LD', li: 'LI', lb: 'LI', lwb: 'LI', mcd: 'MCD', cdm: 'MCD', dm: 'MCD', pivote: 'MCD', mc: 'MC', cm: 'MC', mco: 'MCO', cam: 'MCO', am: 'MCO', mp: 'MCO', ed: 'ED', rw: 'ED', rm: 'ED', md: 'ED', ei: 'EI', lw: 'EI', lm: 'EI', mi: 'EI', dc: 'DC', st: 'DC', cf: 'DC', del: 'DC', delantero: 'DC' };
  Object.assign(POSMAP, { leftwinger: 'EI', rightwinger: 'ED', attackingmidfield: 'MCO', centralmidfield: 'MC', defensivemidfield: 'MCD', leftback: 'LI', rightback: 'LD', secondstriker: 'DC', leftmidfield: 'EI', rightmidfield: 'ED', centreback: 'DFC', centerback: 'DFC', centerforward: 'DC' });
  const posCode = s => { const t = String(s).split(/[,/]/)[0]; return POSMAP[norm(t)] || POSMAP[norm(t.split(' ')[0])] || null; };
  // nombre de liga → [país, división]. Incluye los nombres de las bases de datos públicas más habituales (EA FC / FIFA, Transfermarkt)
  const LEAGUE = {};
  const addL = (names, c, d) => names.split('|').forEach(n => { LEAGUE[norm(n)] = [c, d]; });
  for (const u of N.UEFA) { addL(u.n1, u.c, 1); addL(u.n2, u.c, 2); }
  [['ENG', 'Premier League|English Premier League|EPL|Championship|EFL Championship|Sky Bet Championship'], ['ESP', 'La Liga|LaLiga|LaLiga EA Sports|LaLiga Santander|Primera Division|LaLiga 2|LaLiga Hypermotion|LaLiga SmartBank|Segunda Division'],
    ['ITA', 'Serie A TIM|Serie A Enilive|Italian Serie A|Serie B|Serie BKT'], ['GER', 'Bundesliga|1. Bundesliga|German Bundesliga|2. Bundesliga'], ['FRA', 'Ligue 1|Ligue 1 McDonald\'s|Ligue 1 Uber Eats|Ligue 2|Ligue 2 BKT'],
    ['NED', 'Eredivisie|VriendenLoterij Eredivisie|Eerste Divisie|Keuken Kampioen Divisie'], ['POR', 'Liga Portugal|Liga Portugal Betclic|Liga NOS|Primeira Liga|Liga Portugal 2|Liga Portugal SABSEG'],
    ['BEL', '1A Pro League|Jupiler Pro League|Belgian Pro League|Challenger Pro League'], ['TUR', 'Süper Lig|Trendyol Süper Lig|Turkish Super Lig|1. Lig|Trendyol 1. Lig'], ['SCO', 'Scottish Premiership|cinch Premiership|William Hill Premiership|Scottish Championship'],
    ['AUT', 'Austrian Bundesliga|Admiral Bundesliga|Österreichische Bundesliga|2. Liga Austria'], ['SUI', 'Swiss Super League|Credit Suisse Super League|Brack.ch Super League|Challenge League'], ['DEN', '3F Superliga|Danish Superliga|NordicBet Liga'],
    ['NOR', 'Eliteserien|OBOS-ligaen'], ['SWE', 'Allsvenskan|Superettan'], ['POL', 'Ekstraklasa|PKO BP Ekstraklasa|Fortuna 1 Liga|Betclic 1 Liga'], ['GRE', 'Super League Greece|Stoiximan Super League|Greek Super League'],
    ['CZE', 'Chance Liga|Fortuna Liga|Czech First League'], ['CRO', 'SuperSport HNL|Hrvatska nogometna liga'], ['SRB', 'Mozzart Bet Superliga|Serbian SuperLiga'], ['UKR', 'Ukrainian Premier League|VBET League'], ['ROU', 'SuperLiga|Romanian Liga I|Liga 1 Romania'],
    ['HUN', 'OTP Bank Liga|NB I.'], ['RUS', 'Russian Premier League|Mir Russian Premier League'], ['IRL', 'League of Ireland Premier Division|SSE Airtricity League'], ['CYP', 'Cyprus League|Cypriot First Division'], ['ISR', 'Ligat ha\'Al|Israeli Premier League']]
    .concat([])
    .forEach(([c, s]) => s.split('|').forEach(n => { const d = /championship|liga ?2|ligue 2|serie b|2\. |hypermotion|smartbank|segunda|eerste|keuken|challenger|challenge|1\. lig|superettan|obos|nordicbet|1 liga|sabseg/i.test(n) ? 2 : 1; addL(n, c, d); }));
  // códigos de competición de Transfermarkt
  Object.entries({ GB1: 'ENG1', GB2: 'ENG2', ES1: 'ESP1', ES2: 'ESP2', IT1: 'ITA1', IT2: 'ITA2', L1: 'GER1', L2: 'GER2', FR1: 'FRA1', FR2: 'FRA2', NL1: 'NED1', NL2: 'NED2', PO1: 'POR1', PO2: 'POR2', BE1: 'BEL1', BE2: 'BEL2', TR1: 'TUR1', TR2: 'TUR2', SC1: 'SCO1', SC2: 'SCO2', A1: 'AUT1', A2: 'AUT2', C1: 'SUI1', C2: 'SUI2', DK1: 'DEN1', NO1: 'NOR1', SE1: 'SWE1', PL1: 'POL1', GR1: 'GRE1', TS1: 'CZE1', KR1: 'CRO1', SER1: 'SRB1', UKR1: 'UKR1', RO1: 'ROU1', RU1: 'RUS1', UNG1: 'HUN1', ISR1: 'ISR1', ZYP1: 'CYP1', BU1: 'BUL1', SLO1: 'SVN1', SK1: 'SVK1' })
    .forEach(([k, v]) => { LEAGUE[norm(k)] = [v.slice(0, 3), +v[3]]; });
  // «Serie A», «Super League» o «Bundesliga» a secas son ambiguos: se resuelven con el país si la base lo trae
  const leagueOf = (name, country) => { const k = norm(name); if (!k) return null; const c = N.natCode(country || ''); if (c && N.CTRY_BY[c]) { const hit = LEAGUE[k]; return [c, hit && hit[0] === c ? hit[1] : 0]; } if (k === 'seriea') return ['ITA', 1]; if (k === 'superleague') return null; return LEAGUE[k] || null; };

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
    try { rows = Array.isArray(txt) ? txt : N.parseTable(txt); } catch (e) { return { ok: false, msg: 'No se ha podido leer el archivo: ' + e.message }; }
    if (!rows.length) return { ok: false, msg: 'El archivo no tiene filas.' };
    const bad = [];
    const recs = [];
    rows.forEach((o0, i) => {
      const o = {}; for (const k in o0) o[norm(k)] = o0[k];
      let first = F(o, 'nombre', 'firstname', 'first', 'longname', 'fullname', 'name', 'player', 'playername', 'jugador', 'shortname'), last = F(o, 'apellido', 'apellidos', 'surname', 'lastname', 'last');
      if (first && !last) { const parts = String(first).trim().split(/\s+/); if (parts.length > 1) { last = parts.slice(1).join(' '); first = parts[0]; } else { last = first; first = ''; } }
      const nat = N.natCode(F(o, 'nacionalidad', 'nationality', 'nationalityname', 'nation', 'nat', 'paisnac', 'citizenship', 'countryofcitizenship'));
      const pos = posCode(F(o, 'posicion', 'subposition', 'position', 'playerpositions', 'positions', 'bestposition', 'pos') || '');
      let ovr = +F(o, 'media', 'overall', 'ovr', 'rating', 'ca', 'overallrating');
      let age = +F(o, 'edad', 'age');
      // sin media pero con valor de mercado (Transfermarkt): se estima la media a partir del valor y la edad
      const val = +F(o, 'valor', 'marketvalue', 'marketvalueineur', 'value', 'valueeur');
      if (!(ovr >= 1) && val > 0) ovr = 0;
      if (!age) { const dob = F(o, 'fechanacimiento', 'dob', 'dateofbirth', 'birthdate'); const yb = dob && +String(dob).match(/(19|20)\d\d/)?.[0]; if (yb) age = N.BASE_SEASON - yb; }
      if (ovr === 0 && val > 0 && age) { const k = val / 1000; const af = age <= 21 ? 2.2 : age <= 24 ? 1.5 : age <= 28 ? 1 : age <= 31 ? 0.7 : 0.45; ovr = Math.round(clamp(60 + 5.4 * Math.log(k / af / 450), 40, 93)); }
      if (!last || !nat || !pos || !(ovr >= 1 && ovr <= 99) || !(age >= 15 && age <= 45)) { bad.push(i + 2); return; }
      const pot = +F(o, 'potencial', 'potential', 'pot', 'pa') || ovr;
      const club = F(o, 'club', 'clubname', 'team', 'equipo', 'currentclub', 'currentclubname');
      let ctry = N.natCode(F(o, 'pais', 'paisliga', 'currentclubdomesticcompetitionid', 'leaguecountry', 'leaguenation', 'leaguenationality', 'clubcountry', 'clubnation') || '');
      let div = +F(o, 'division', 'div', 'tier', 'leaguelevel') || 0;
      if (!ctry) { const lg = leagueOf(F(o, 'liga', 'league', 'leaguename', 'competition', 'competitionname', 'currentclubdomesticcompetitionid', 'competitionid') || '', null); if (lg) { ctry = lg[0]; div = div || lg[1]; } }
      else if (!div) { const lg = leagueOf(F(o, 'liga', 'league', 'leaguename') || '', ctry); if (lg && lg[1]) div = lg[1]; }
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
      // primero los clubes que ya existen con ese nombre (modo de equipos reales); el resto ocupa los huecos libres por orden
      const byName = new Map(slots.map(id => [norm(st.clubs[id].n), id]));
      const fixed = clubs.map(cl => byName.get(norm(cl.name)));
      const taken = new Set(fixed.filter(x => x != null));
      const free = slots.filter(id => !taken.has(id));
      const slotOf = clubs.map((cl, i) => fixed[i] != null ? fixed[i] : free.shift());
      clubs.forEach((cl, i) => {
        if (slotOf[i] == null) { nOver++; cl.ps.forEach(r => added.push(mk(r, -1))); return; }
        const target = st.clubs[slotOf[i]];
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
      const byDiv = new Map(clubs.map((cl, i) => [slotOf[i], cl.div]));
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
    st.mode = 'real';
    return { ok: true, msg: 'Importados ' + nPl + ' jugadores en ' + nClubs + ' clubes' + (nOver ? ' (' + nOver + ' clubes no cabían en las ligas y sus jugadores quedan libres)' : '') + (bad.length ? '. Filas descartadas: ' + bad.length + ' (p. ej. línea ' + bad.slice(0, 5).join(', ') + ')' : '') + '.', stats: { nPl, nClubs, bad: bad.length } };
  };
  // ---------- equipos reales ----------
  // abreviatura de 3 letras sin repetir dentro del país
  const STOP = new Set(['fc', 'cf', 'ac', 'sc', 'ss', 'ssc', 'as', 'cd', 'ud', 'rcd', 'ca', 'sd', 'afc', 'fk', 'nk', 'hnk', 'ks', 'kv', 'krc', 'rsc', 'sk', 'if', 'bk', 'ik', 'ff', 'aif', 'tsg', 'vfb', 'vfl', 'sv', 'rb', 'club', 'real', 'de', 'la', 'del', 'the', 'cs', 'us', 'ue', 'ce', 'kf', 'ofk', 'mfk', 'msk', 'fa', 'jk', 'ao', 'pas', 'ns', 'nd', 'ns', '1', 'sporting', 'atletico', 'athletic', 'deportivo', 'dinamo', 'dynamo', 'olympique', 'stade', 'racing', 'hapoel', 'maccabi', 'ironi', 'bnei', 'lokomotiv', 'spartak', 'torpedo', 'jong']);
  const codeFor = (name, want, used) => {
    if (want && !used.has(want)) { used.add(want); return want; }
    const words = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^A-Za-z0-9]+/).filter(Boolean);
    const main = words.filter(w => !STOP.has(w.toLowerCase()) && /[A-Za-z]/.test(w));
    const ws = (main.length ? main : words).map(w => w.toUpperCase().replace(/[^A-Z]/g, '')).filter(Boolean);
    const c = [];
    if (ws[0]) c.push(ws[0].slice(0, 3));
    if (ws[1]) c.push(ws[0][0] + ws[1].slice(0, 2), ws[0].slice(0, 2) + ws[1][0]);
    if (ws[0]) c.push(ws[0][0] + ws[0].slice(-2), ws[0][0] + (ws[0][2] || '') + (ws[0][3] || ''));
    for (const x of c) if (x.length === 3 && !used.has(x)) { used.add(x); return x; }
    for (let k = 2; k < 99; k++) { const x = (ws[0] || 'CLB').slice(0, 2) + k; if (!used.has(x)) { used.add(x); return x; } }
    return want || 'CLB';
  };
  const parseList = s => (s || '').split('|').map(x => x.trim()).filter(Boolean).map(x => { const [n, a] = x.split('~'); return { n: n.trim(), a: a ? a.trim().toUpperCase().slice(0, 4) : null }; });
  // aplica nombres reales a los clubes del mundo: en cada división, el más fuerte de la lista va al club de más nivel
  // src: { ENG: [[{n,a}...], [...]] } (null = base incluida en el juego). Devuelve cuántos clubes se han renombrado.
  N.applyRealClubs = (st, src) => {
    const S = src || Object.fromEntries(Object.entries(N.REAL_CLUBS).map(([c, l]) => [c, l.map(parseList)]));
    let n = 0;
    for (const ctry of st.countries) {
      const L = S[ctry.c]; if (!L) continue;
      if (!src && N.REAL_LEAGUES[ctry.c]) { [ctry.n1, ctry.n2] = N.REAL_LEAGUES[ctry.c]; }
      const ids = { 1: ctry.d1.slice().sort((a, b) => st.clubs[b].lvl - st.clubs[a].lvl), 2: ctry.d2.slice().sort((a, b) => st.clubs[b].lvl - st.clubs[a].lvl) };
      const ren = new Set();
      for (const d of [1, 2]) (L[d - 1] || []).slice(0, ids[d].length).forEach((x, i) => ren.add(ids[d][i]));
      const used = new Set(ctry.d1.concat(ctry.d2).filter(id => !ren.has(id)).map(id => st.clubs[id].s));
      for (const d of [1, 2]) (L[d - 1] || []).slice(0, ids[d].length).forEach((x, i) => { const c = st.clubs[ids[d][i]]; c.n = x.n; c.s = codeFor(x.n, x.a, used); c.real = 1; n++; });
    }
    st.clubMode = 'real';
    return n;
  };
  // lista de clubes propia: columnas pais;division;nombre;abreviatura (sustituye la base incluida para esos países)
  N.importClubs = (st, txt) => {
    let rows; try { rows = N.parseTable(txt); } catch (e) { return { ok: false, msg: 'No se ha podido leer el archivo: ' + e.message }; }
    const S = {}; let bad = 0, ok = 0;
    for (const o0 of rows) {
      const o = {}; for (const k in o0) o[norm(k)] = o0[k];
      const c = N.natCode(F(o, 'pais', 'country', 'liga', 'league') || ''); const d = +F(o, 'division', 'div', 'tier') || 1; const name = F(o, 'nombre', 'club', 'name', 'equipo');
      if (!c || !N.CTRY_BY[c] || !name || (d !== 1 && d !== 2)) { bad++; continue; }
      const L = S[c] || (S[c] = [[], []]); L[d - 1].push({ n: String(name).trim(), a: F(o, 'abreviatura', 'abr', 'short', 'code') ? String(F(o, 'abreviatura', 'abr', 'short', 'code')).trim().toUpperCase().slice(0, 4) : null }); ok++;
    }
    if (!ok) return { ok: false, msg: 'Ninguna fila válida. Columnas: pais;division;nombre;abreviatura.' };
    const n = N.applyRealClubs(st, S);
    return { ok: true, msg: 'Lista propia: ' + n + (n === 1 ? ' club' : ' clubes') + ' de ' + Object.keys(S).length + (Object.keys(S).length === 1 ? ' país' : ' países') + (bad ? ' (' + bad + ' filas descartadas)' : '') + '.' };
  };
  // la base incluida, como CSV editable
  N.realClubsCSV = () => ['pais;division;nombre;abreviatura'].concat(Object.entries(N.REAL_CLUBS).flatMap(([c, l]) => l.flatMap((s, i) => parseList(s).map(x => [c, i + 1, x.n, x.a || ''].join(';'))))).join('\n');
  // ---------- base de jugadores reales incluida (js/real/*.js) ----------
  // PM.REAL_PLAYERS = { país: { club: 'Nombre/POS/NAC/año/media;…' } }. Países fuera de la UEFA = ligas no simuladas.
  N.builtinRows = () => {
    const rows = [];
    for (const [c, clubs] of Object.entries(N.REAL_PLAYERS || {})) for (const [club, list] of Object.entries(clubs)) {
      for (const it of list.split(';')) {
        const x = it.trim(); if (!x) continue;
        const [name, pos, nat, yb, ovr] = x.split('/').map(s => s.trim());
        const age = N.BASE_SEASON - +yb, o = +ovr;
        const pot = Math.min(95, age <= 20 ? o + (23 - age) * 2.5 : age <= 23 ? o + (24 - age) * 1.5 : o);
        const sp = name.split(' ');
        rows.push({ nombre: sp.length > 1 ? sp[0] : '', apellido: sp.length > 1 ? sp.slice(1).join(' ') : name, nacionalidad: nat, edad: age, posicion: pos, media: o, potencial: Math.round(pot), club, pais: c, division: N.CTRY_BY[c] ? 1 : '' });
      }
    }
    return rows;
  };
  N.builtinCount = () => { let n = 0; for (const clubs of Object.values(N.REAL_PLAYERS || {})) for (const l of Object.values(clubs)) n += l.split(';').filter(x => x.trim()).length; return n; };
})(typeof window !== 'undefined' ? window : globalThis);
