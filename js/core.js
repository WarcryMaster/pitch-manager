// Núcleo: utilidades, jugadores, clubes, selecciones, alineaciones y creación del mundo.
(function (G) {
  const N = G.PM;

  // ---------- utilidades ----------
  const R = N.R = {
    f: () => Math.random(),
    int: (a, b) => a + Math.floor(Math.random() * (b - a + 1)),
    pick: a => a[Math.floor(Math.random() * a.length)],
    gauss() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); },
    wpick(items, wf) {
      let t = 0; const w = items.map(i => { const x = Math.max(0, wf(i)); t += x; return x; });
      let r = Math.random() * t;
      for (let i = 0; i < items.length; i++) { r -= w[i]; if (r <= 0) return items[i]; }
      return items[items.length - 1];
    },
    shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    poisson(l) { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= Math.random(); } while (p > L && k < 15); return k - 1; }
  };
  const clamp = N.clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  // dinero en miles de euros (k€)
  N.money = k => {
    const s = k < 0 ? '-' : ''; k = Math.abs(k);
    if (k >= 1000) return s + (k / 1000).toFixed(k >= 100000 ? 0 : 1).replace('.', ',') + ' M€';
    return s + Math.round(k) + ' mil €';
  };
  N.seasonLabel = s => s + '/' + String((s + 1) % 100).padStart(2, '0');
  N.TID_NAT = 10000;

  // ---------- fechas: el día 0 es el 1 de julio de la temporada ----------
  N.dateAt = (season, day) => new Date(Date.UTC(season, 6, 1 + day));
  N.dayOf = (season, y, m, d) => Math.round((Date.UTC(y, m - 1, d) - Date.UTC(season, 6, 1)) / 864e5);
  const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const DIA = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  N.dateStr = (season, day, wd) => { const d = N.dateAt(season, day); return (wd ? DIA[d.getUTCDay()] + ' ' : '') + d.getUTCDate() + ' ' + MES[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); };
  N.dateShort = (season, day) => { const d = N.dateAt(season, day); return d.getUTCDate() + ' ' + MES[d.getUTCMonth()]; };

  // ---------- nombres ----------
  const NM = N.NAMES;
  const cum = (w, n, pw) => { const a = []; let t = 0; for (let i = 0; i < n; i++) { t += Math.pow(w ? w[i] : 1, pw); a.push(t); } return a; };
  for (const k in NM) { const c = NM[k]; c.fc = cum(c.fw, c.f.length, 0.6); c.lc = cum(c.lw, c.l.length, 0.6); }
  const pickCum = (arr, c) => { const r = Math.random() * c[c.length - 1]; let lo = 0, hi = c.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (c[m] < r) lo = m + 1; else hi = m; } return arr[lo]; };
  N.NAT_BY = {}; N.NATIONS.forEach((n, i) => { n.i = i; N.NAT_BY[n.c] = n; });
  N.CTRY_BY = {}; N.UEFA.forEach(c => { N.CTRY_BY[c.c] = c; });
  N.natName = c => (N.NAT_BY[c] || {}).n || c || '';
  N.randomName = nat => {
    const n = N.NAT_BY[nat]; const reg = NM[n ? R.pick(n.reg) : 'GBR'] || NM.GBR;
    for (let i = 0; i < 20; i++) {
      const f = pickCum(reg.f, reg.fc), l = pickCum(reg.l, reg.lc);
      if (!N.NAME_BLOCK.has(f + ' ' + l)) return [f, l, reg.o ? 1 : 0];
    }
    return ['Nico', 'Valdés', 0];
  };
  N.name = p => p.o ? p.l + ' ' + p.f : p.f ? p.f + ' ' + p.l : p.l;
  N.short = p => p.o ? p.l + ' ' + p.f : (p.f && p.l ? p.f[0] + '. ' + p.l : p.f || p.l);

  // ---------- jugadores ----------
  N.calcOvr = (a, pos) => {
    const w = N.OVR_W[pos]; let s = 0, t = 0;
    for (let i = 0; i < 11; i++) { s += w[i] * a[i]; t += w[i]; }
    return clamp(Math.round(s / t * 5), 1, 99);
  };
  N.ovrAt = (p, slot) => slot === p.pos ? p.ovr : Math.max(1, p.ovr - N.posPen(p.pos, slot));
  N.potRoom = age => age <= 17 ? 17 : age <= 18 ? 15 : age <= 19 ? 13 : age <= 20 ? 11 : age <= 21 ? 9 : age <= 22 ? 7 : age <= 23 ? 5 : age <= 24 ? 3 : age <= 26 ? 1 : 0;
  // q = media objetivo (1-99)
  N.genPlayer = (st, q, age, pos, nat) => {
    const pr = N.PROFILE[pos], a = [];
    const base = q / 5;
    for (let i = 0; i < 11; i++) a.push(Math.round(clamp(base + pr[i] + R.gauss() * 1.6, 1, 20) * 10) / 10);
    if (R.f() < 0.35) { const i = R.int(0, pos === 'POR' ? 10 : 9); a[i] = Math.min(20, a[i] + 2 + R.f() * 2); }
    // ajuste fino para acercarse a la media pedida
    let ovr = N.calcOvr(a, pos);
    const d = (q - ovr) / 5;
    for (let i = 0; i < 11; i++) a[i] = Math.round(clamp(a[i] + d, 1, 20) * 10) / 10;
    ovr = N.calcOvr(a, pos);
    const [f, l, o] = N.randomName(nat);
    const room = N.potRoom(age);
    const p = { id: st.nextPid++, f, l, nat, age, pos, a, ovr, pot: 0, tid: -1, wage: 0, con: st.season, inj: 0, sus: 0, cond: 100, s: N.emptyStats(), ni: [0, 0], car: [] };
    if (o) p.o = 1;
    p.pot = clamp(Math.max(ovr, Math.round(ovr + room + R.gauss() * (room ? 4 : 0.5))), 1, 99);
    return p;
  };
  // estadísticas del tramo actual (temporada en el club actual). Reparto: l liga, c copa, e Europa, n selección (p = partidos, g = goles)
  N.emptyStats = () => ({ pj: 0, g: 0, as: 0, min: 0, ta: 0, tr: 0, nt: 0, lp: 0, lg: 0, cp: 0, cg: 0, ep: 0, eg: 0, np: 0, ng: 0 });
  // fila de trayectoria: [temporada, equipo, pj, g, as, min, ta, tr, nota×10, lp, lg, cp, cg, ep, eg, np, ng] (sin ceros finales)
  N.CAR = ['y', 't', 'pj', 'g', 'as', 'min', 'ta', 'tr', 'nt', 'lp', 'lg', 'cp', 'cg', 'ep', 'eg', 'np', 'ng'];
  N.carRow = r => { const o = {}; N.CAR.forEach((k, i) => { o[k] = r[i] || 0; }); if (r.length === 6) { o.min = 0; o.nt = r[5]; o.as = r[4]; } return o; };
  // cierra el tramo actual del jugador (fin de temporada o cambio de club) y deja las estadísticas a cero
  N.closeStint = (st, p, tid) => {
    const s = p.s;
    if (s.pj || s.np) {
      const r = [st.season, tid, s.pj, s.g, s.as, s.min, s.ta, s.tr, s.pj ? Math.round(s.nt / s.pj) : 0, s.lp || 0, s.lg || 0, s.cp || 0, s.cg || 0, s.ep || 0, s.eg || 0, s.np || 0, s.ng || 0];
      while (r.length > 9 && !r[r.length - 1]) r.pop();
      p.car.push(r); if (p.car.length > 45) p.car.shift();
    }
    p.s = N.emptyStats();
  };
  // totales de la temporada en curso (todos los clubes de esta temporada)
  N.seasonTot = (st, p) => {
    const t = { pj: p.s.pj, g: p.s.g, as: p.s.as, ntSum: p.s.nt, lg: p.s.lg || 0 };
    for (const r of p.car) if (r[0] === st.season) { const o = N.carRow(r); t.pj += o.pj; t.g += o.g; t.as += o.as; t.ntSum += o.nt * o.pj; t.lg += o.lg; }
    t.nt = t.pj ? t.ntSum / t.pj : 0; return t;
  };
  // jugador en activo o retirado (archivo histórico)
  N.PX = (st, id) => N.P(st, id) || (st.retired && st.retired[id]) || null;
  N.progress = p => {
    const a = p.age; let d;
    const gap = Math.max(0, p.pot - p.ovr);
    if (a <= 21) d = gap * 0.36 + R.gauss() * 2;
    else if (a <= 24) d = gap * 0.4 + R.gauss() * 1.8;
    else if (a <= 28) d = 0.4 + R.gauss() * 1.3;
    else if (a <= 30) d = -0.6 + R.gauss() * 1.3;
    else if (a <= 32) d = -2 + R.gauss() * 1.4;
    else d = -3.6 + R.gauss() * 1.6;
    // los que juegan progresan algo más
    const pj = p.s ? p.s.pj : 0;
    if (a <= 24) d += pj >= 25 ? 0.8 : pj <= 3 ? -0.8 : 0;
    const base = d / 5;
    for (let i = 0; i < 11; i++) {
      let x = base + R.gauss() * 0.35;
      if (a >= 30 && (i === 6 || i === 7)) x -= 0.35;
      if (a >= 27 && i === 9) x += 0.2;
      p.a[i] = Math.round(clamp(p.a[i] + x, 1, 20) * 10) / 10;
    }
    const old = p.ovr;
    p.ovr = N.calcOvr(p.a, p.pos);
    if (a >= 27) p.pot = p.ovr;
    else p.pot = clamp(Math.max(p.ovr, Math.round(p.pot + R.gauss() * 1.6)), 1, 99);
    return p.ovr - old;
  };

  // valor de mercado y salario (k€ y k€/semana)
  N.value = p => {
    let v = 450 * Math.exp((p.ovr - 60) / 5.4);
    const a = p.age;
    if (a <= 23) v *= 1 + Math.max(0, p.pot - p.ovr) / 14;
    if (a >= 29) v *= Math.max(0.12, 1 - 0.14 * (a - 28));
    if (p.tid >= 0 && p.con != null) { /* contrato corto: vale menos */ }
    v = v < 1000 ? Math.round(v / 25) * 25 : v < 10000 ? Math.round(v / 100) * 100 : Math.round(v / 500) * 500;
    return Math.max(25, v);
  };
  N.wageDemand = p => {
    let w = 3 * Math.exp((p.ovr - 55) / 7.3);
    if (p.age >= 31) w *= 0.85;
    return Math.max(1, Math.round(w * 10) / 10);
  };

  // ---------- consultas ----------
  N.P = (st, id) => st.pmap[id] || null;
  N.buildIndex = st => {
    st.pmap = {}; st.byTeam = {};
    for (const p of st.players) { st.pmap[p.id] = p; (st.byTeam[p.tid] || (st.byTeam[p.tid] = [])).push(p); }
  };
  N.squad = (st, tid) => {
    if (tid >= N.TID_NAT) { const n = st.nats[tid - N.TID_NAT]; return (n.call || []).map(id => N.P(st, id)).filter(Boolean); }
    return st.byTeam[tid] || [];
  };
  N.setTeam = (st, p, tid) => {
    const old = st.byTeam[p.tid]; if (old) { const i = old.indexOf(p); if (i >= 0) old.splice(i, 1); }
    p.tid = tid; (st.byTeam[tid] || (st.byTeam[tid] = [])).push(p);
    const c = st.clubs[tid]; if (c) c.xiDirty = 1;
  };
  N.team = (st, tid) => tid >= N.TID_NAT ? st.nats[tid - N.TID_NAT] : st.clubs[tid];
  N.tname = (st, tid) => { const t = N.team(st, tid); return t ? t.n : '—'; };
  N.tshort = (st, tid) => { const t = N.team(st, tid); return t ? t.s : '—'; };
  N.isNat = tid => tid >= N.TID_NAT;

  // ---------- nombres de club ----------
  N.makeClubNames = (lang, n, taken) => {
    const S = N.CLUB_STYLE[lang]; const out = []; const used = new Set();
    let guard = 0;
    while (out.length < n && guard++ < 5000) {
      let x = R.pick(S.pre) + S.join + R.pick(S.suf);
      if (!S.join) x = x.charAt(0).toUpperCase() + x.slice(1);
      if (used.has(x)) continue;
      const nm = R.pick(S.tpl).replace('{X}', x);
      if (taken.has(nm)) continue;
      used.add(x); taken.add(nm);
      out.push({ n: nm, town: x });
    }
    return out;
  };
  const abbr = (town, used) => {
    const clean = town.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z]/g, '').toUpperCase();
    const cands = [clean.slice(0, 3), clean[0] + clean.slice(2, 4), clean[0] + clean[1] + clean[clean.length - 1], clean[0] + clean.slice(-2)];
    for (const c of cands) if (c.length === 3 && !used.has(c)) { used.add(c); return c; }
    for (let i = 0; i < 50; i++) { const c = clean[0] + String.fromCharCode(65 + R.int(0, 25)) + String.fromCharCode(65 + R.int(0, 25)); if (!used.has(c)) { used.add(c); return c; } }
    return clean.slice(0, 3);
  };

  // ---------- nivel de los países y clubes ----------
  N.leagueLevel = rank => 44 + 30 * Math.pow((55 - rank) / 54, 1.45);
  N.repFromLevel = l => clamp(Math.round((l - 40) * 2.2), 1, 99);
  N.revenue = rep => Math.round(300 * Math.exp(rep * 0.083)); // k€ por temporada
  const SQUAD = ['POR', 'POR', 'POR', 'DFC', 'DFC', 'DFC', 'DFC', 'LD', 'LD', 'LI', 'LI', 'MCD', 'MCD', 'MC', 'MC', 'MC', 'MCO', 'ED', 'ED', 'EI', 'EI', 'DC', 'DC'];
  // calidad relativa de cada puesto de la plantilla respecto al nivel del club (titulares arriba)
  const SQ_OFF = [0, -6, -14, 1, 0, -3, -6, 0, -5, 0, -5, 0, -4, 1, 0, -4, 0, 0, -4, 0, -4, 2, -3];

  // reparto de nacionalidades de los extranjeros: pesos por selección
  let foreignW = null;
  const foreignPick = (ctry, q) => {
    if (!foreignW) foreignW = N.NATIONS.map(n => n);
    const aff = AFF[ctry] || '';
    return R.wpick(foreignW, n => {
      if (n.c === ctry) return 0;
      let w = Math.exp((n.lvl - 60) / 7) * (n.conf === 'UEFA' ? 1 : 0.7);
      w *= Math.exp(-Math.max(0, q - n.lvl - 4) / 6); // un jugador muy bueno rara vez sale de una selección débil
      if (aff.includes(n.c)) w *= 6;
      return w;
    }).c;
  };
  const AFF = { ESP: 'ARG URU COL MAR', POR: 'BRA CPV ANG GNB MOZ', FRA: 'SEN CIV MLI ALG MAR CMR GUI COD', BEL: 'COD NED FRA MAR', NED: 'SUR CUW BEL MAR', ENG: 'IRL SCO WAL JAM NGA GHA', ITA: 'ARG BRA ALB', GER: 'TUR AUT POL CRO', AUT: 'GER BIH CRO SRB', SUI: 'KOS ALB SRB', TUR: 'GER AZE NED', ITA2: '', RUS: 'BLR UKR KAZ', UKR: 'BRA', SCO: 'ENG IRL NIR', CYP: 'GRE', GRE: 'ALB CYP', AZE: 'TUR', KAZ: 'RUS', ISR: 'NGA', MLT: 'ITA BRA', AND: 'ESP POR', LUX: 'POR FRA BEL', GIB: 'ESP ENG', SMR: 'ITA', LIE: 'SUI AUT', IRL: 'ENG NIR', NIR: 'IRL SCO', WAL: 'ENG' };

  // ---------- creación del mundo ----------
  N.newWorld = opts => {
    opts = opts || {};
    const st = {
      v: 1, season: N.BASE_SEASON, day: 0, mode: opts.mode || 'fict', user: { club: -1, nat: null },
      nextPid: 1, nextFx: 1, nextMsg: 1, players: [], clubs: [], nats: [], countries: [], comps: {}, fx: [], ifx: [], fxDay: {}, fxById: {}, events: [], lastTables: {},
      news: [], inbox: [], history: { comps: {}, awards: [] }, boxes: [], board: 60, view: 'home', pmap: {}, byTeam: {}, offers: [], listings: [], log: {}
    };
    // países y clubes
    const taken = new Set();
    for (const C of N.UEFA) {
      const L = N.leagueLevel(C.rank);
      const ctry = { c: C.c, n: C.n, rank: C.rank, lang: C.lang, n1: C.n1, n2: C.n2, coef: [], d1: [], d2: [] };
      const total = C.d1 + C.d2;
      const names = N.makeClubNames(C.lang, total, taken);
      const used = new Set();
      // nivel de cada club: los primeros forman la 1ª división
      const lv = [];
      for (let i = 0; i < C.d1; i++) lv.push(L + 9 - 14 * Math.pow(i / (C.d1 - 1), 0.75) + R.gauss() * 1.2);
      for (let i = 0; i < C.d2; i++) lv.push(L - 4 + 4 - 9 * Math.pow(i / (C.d2 - 1), 0.9) + R.gauss() * 1.2);
      names.forEach((nm, i) => {
        const div = i < C.d1 ? 1 : 2;
        const id = st.clubs.length;
        const rep = N.repFromLevel(lv[i] + (div === 2 ? -2 : 0));
        const club = {
          id, n: nm.n, s: abbr(nm.town, used), c: C.c, div, lvl: Math.round(lv[i] * 10) / 10, rep, col: R.int(0, 359), col2: R.f() < 0.5 ? 0 : 1,
          form: R.pick(['4-3-3', '4-2-3-1', '4-4-2', '4-4-2', '4-3-3', '4-1-4-1', '3-5-2', '5-3-2']), tac: { men: 'equ', press: 'media', tempo: 'normal' },
          stad: Math.round(clamp(rep * rep * 9 + 2500 + R.int(0, 4000), 1500, 90000) / 100) * 100, bal: 0, rev: N.revenue(rep), coef: [0, 0, 0, 0, 0],
          w: 0, d: 0, l: 0, hist: []
        };
        // coeficiente inicial de club aproximado a su prestigio y país
        const ce = Math.max(0, (lv[i] - 62) * 1.6 + (56 - C.rank) * 0.25);
        club.coef = [ce, ce, ce, ce, ce].map(x => Math.round(x * (0.7 + R.f() * 0.6) * 10) / 10);
        st.clubs.push(club);
        (div === 1 ? ctry.d1 : ctry.d2).push(id);
      });
      // coeficiente de país (5 temporadas), decreciente con el puesto inicial
      const cf = 22 * Math.pow((56 - C.rank) / 55, 2.2) + 1.5;
      ctry.coef = [0, 1, 2, 3, 4].map(() => Math.round(cf * (0.85 + R.f() * 0.3) * 1000) / 1000);
      st.countries.push(ctry);
    }
    // selecciones
    N.NATIONS.forEach((n, i) => st.nats.push({ id: N.TID_NAT + i, c: n.c, n: n.n, s: n.c, conf: n.conf, lvl: n.lvl, elo: Math.round(1000 + (n.lvl - 30) * 18 + R.gauss() * 20), call: [], form: n.lvl >= 70 ? '4-3-3' : n.lvl >= 55 ? '4-2-3-1' : '4-4-2', tac: { men: 'equ', press: 'media', tempo: 'normal' }, col: R.int(0, 359), titles: [] }));
    // plantillas
    for (const club of st.clubs) {
      const C = N.CTRY_BY[club.c];
      const dom = C.rank <= 8 ? 0.55 : C.rank <= 20 ? 0.66 : C.rank <= 40 ? 0.78 : 0.88;
      const ps = [];
      SQUAD.forEach((pos, i) => {
        const q = club.lvl + SQ_OFF[i] + R.gauss() * 2.6;
        const age = i % 7 === 6 ? R.int(17, 21) : R.int(19, 34);
        const ageAdj = age <= 21 ? -4 : age >= 33 ? -1 : 0;
        const nat = R.f() < dom ? club.c : foreignPick(club.c, q);
        const p = N.genPlayer(st, clamp(q + ageAdj, 25, 92), age, pos, nat);
        p.tid = club.id; p.con = st.season + R.int(0, 4);
        ps.push(p); st.players.push(p);
      });
      // salarios repartidos según la media, ajustados a los ingresos del club
      const tw = 0.55 * club.rev / 52;
      const ws = ps.map(p => Math.exp(p.ovr / 7.3)); const sw = ws.reduce((a, b) => a + b, 0);
      ps.forEach((p, i) => { p.wage = Math.max(0.3, Math.round(tw * ws[i] / sw * 10) / 10); });
      club.bal = Math.round(club.rev * (0.15 + R.f() * 0.35));
    }
    // jugadores en ligas fuera de Europa (y canteras de selecciones pequeñas)
    N.fillNationPools(st, true);
    // agentes libres
    for (let i = 0; i < 260; i++) {
      const pos = R.pick(SQUAD); const q = 45 + R.f() * 25;
      const p = N.genPlayer(st, q, R.int(21, 34), pos, foreignPick('', q));
      p.tid = -1; p.wage = 0; st.players.push(p);
    }
    N.buildIndex(st);
    st.nats.forEach(n => N.autoCall(st, n));
    return st;
  };
  // Cada selección necesita al menos ~30 jugadores; los que faltan juegan en ligas no simuladas (tid -3)
  N.fillNationPools = (st, initial) => {
    const count = {}, best = {};
    for (const p of st.players) if (p.tid !== -9 && p.age <= 35) { count[p.nat] = (count[p.nat] || 0) + 1; }
    for (const n of st.nats) {
      const isU = n.conf === 'UEFA';
      const have = count[n.c] || 0;
      const need = (isU ? 26 : 34) - have;
      const target = isU ? n.lvl - 3 : n.lvl - (initial ? 5 : 5);
      for (let i = 0; i < need; i++) {
        const pos = SQUAD[i % SQUAD.length];
        const age = initial ? R.int(18, 33) : R.int(17, 20);
        const q = clamp(target - (i % 23 > 13 ? 6 : 0) + R.gauss() * 3.5 + (initial ? 0 : -8), 20, 90);
        const p = N.genPlayer(st, q, age, pos, n.c);
        p.tid = -3; p.wage = 0; p.con = st.season + R.int(0, 3);
        st.players.push(p);
        if (st.byTeam && st.byTeam[-3]) st.byTeam[-3].push(p);
        if (st.pmap) st.pmap[p.id] = p;
      }
    }
  };

  // ---------- convocatorias ----------
  N.autoCall = (st, n) => {
    const pool = st.players.filter(p => p.nat === n.c && p.tid !== -9 && p.age <= 38).sort((a, b) => b.ovr - a.ovr);
    const need = { POR: 3, DFC: 5, LD: 2, LI: 2, MCD: 2, MC: 3, MCO: 2, ED: 2, EI: 2, DC: 3 };
    const call = [];
    for (const p of pool) { if (p.inj > 14) continue; if (need[p.pos] > 0) { need[p.pos]--; call.push(p.id); } if (call.length >= 26) break; }
    for (const p of pool) { if (call.length >= 26) break; if (!call.includes(p.id) && p.pos !== 'POR' && !(p.inj > 14)) call.push(p.id); }
    n.call = call;
  };

  // ---------- alineaciones ----------
  // Devuelve {xi:[{id, slot}], bench:[ids]}. Si el equipo tiene una alineación manual válida se respeta.
  // Reparto óptimo de jugadores en puestos (algoritmo húngaro): maximiza la suma de val[puesto][jugador].
  // Necesita al menos tantos jugadores como puestos; devuelve el jugador de cada puesto.
  function assign(val) {
    const n = val.length, m = val[0].length;
    const u = new Array(n + 1).fill(0), v = new Array(m + 1).fill(0), row = new Array(m + 1).fill(0), way = new Array(m + 1).fill(0);
    for (let i = 1; i <= n; i++) {
      row[0] = i; let j0 = 0;
      const min = new Array(m + 1).fill(Infinity), seen = new Array(m + 1).fill(false);
      do {
        seen[j0] = true; const i0 = row[j0]; let d = Infinity, j1 = 0;
        for (let j = 1; j <= m; j++) if (!seen[j]) {
          const c = -val[i0 - 1][j - 1] - u[i0] - v[j];
          if (c < min[j]) { min[j] = c; way[j] = j0; }
          if (min[j] < d) { d = min[j]; j1 = j; }
        }
        for (let j = 0; j <= m; j++) if (seen[j]) { u[row[j]] += d; v[j] -= d; } else min[j] -= d;
        j0 = j1;
      } while (row[j0]);
      do { const j1 = way[j0]; row[j0] = row[j1]; j0 = j1; } while (j0);
    }
    const res = new Array(n); for (let j = 1; j <= m; j++) if (row[j]) res[row[j] - 1] = j - 1;
    return res;
  }
  N.available = (st, p) => !p.inj && !p.sus;
  N.pickXI = (st, tid, opt) => {
    const t = N.team(st, tid);
    const form = N.FORMATIONS[t.form] ? t.form : '4-4-2';
    const slots = N.FORMATIONS[form];
    const pool = N.squad(st, tid).filter(p => N.available(st, p));
    const rot = opt && opt.rotate;
    // lejos de su sitio solo se juega si no hay nadie más adecuado
    const score = (p, slot) => N.ovrAt(p, slot) - (N.posPen(p.pos, slot) >= 7 ? 5 : 0) - (p.cond < 70 ? (75 - p.cond) * 0.5 : 0) * (rot ? 1.6 : 1);
    const xi = new Array(11).fill(null), used = new Set();
    // alineación manual del usuario
    if (t.man && t.man.xi && t.man.form === form) {
      t.man.xi.forEach((id, i) => { const p = N.P(st, id); if (p && pool.includes(p) && !used.has(id)) { xi[i] = { id, slot: slots[i] }; used.add(id); } });
    }
    const idx = slots.map((s, i) => i).filter(i => !xi[i]), free = pool.filter(p => !used.has(p.id));
    if (idx.length && free.length) {
      // si faltan jugadores se completa con huecos vacíos
      const gap = new Array(Math.max(0, idx.length - free.length)).fill(-1000);
      assign(idx.map(i => free.map(p => score(p, slots[i])).concat(gap))).forEach((j, k) => {
        const p = free[j]; if (p) { xi[idx[k]] = { id: p.id, slot: slots[idx[k]] }; used.add(p.id); }
      });
    }
    let bench = [];
    if (t.man && t.man.bench) bench = t.man.bench.filter(id => !used.has(id) && pool.some(p => p.id === id));
    const rest = pool.filter(p => !used.has(p.id) && !bench.includes(p.id)).sort((a, b) => b.ovr - a.ovr);
    if (!bench.some(id => N.P(st, id).pos === 'POR')) { const gk = rest.find(p => p.pos === 'POR'); if (gk) { bench.push(gk.id); rest.splice(rest.indexOf(gk), 1); } }
    for (const p of rest) { if (bench.length >= 9) break; bench.push(p.id); }
    return { form, xi: xi.filter(Boolean), bench: bench.slice(0, 9) };
  };

  // ---------- fuerza del equipo ----------
  // contribución de cada jugador en ataque, creación y defensa (escala 1-99)
  N.pAtt = a => (a[0] * 3 + a[2] * 2 + a[6] * 1.5 + a[9] + a[3]) / 8.5 * 5;
  N.pMid = a => (a[1] * 3 + a[2] * 1.5 + a[9] * 2 + a[7] * 1.5) / 8 * 5;
  N.pDef = a => (a[4] * 2.5 + a[5] * 2.5 + a[3] * 1.5 + a[6] + a[8] + a[9]) / 9.5 * 5;
  const SW = { // pesos [att, mid, def] de cada puesto
    DFC: [0.05, 0.15, 1], LD: [0.2, 0.3, 0.7], LI: [0.2, 0.3, 0.7], MCD: [0.1, 0.8, 0.5], MC: [0.3, 1, 0.25],
    MCO: [0.7, 0.7, 0.05], ED: [0.9, 0.3, 0.1], EI: [0.9, 0.3, 0.1], DC: [1.2, 0.1, 0.02]
  };
  // ratings de un once: {att, mid, def, gk}; fat(p) opcional (0..1) para el cansancio en el directo
  N.lineupRatings = (st, xi, fat) => {
    let at = 0, wa = 0, mi = 0, wm = 0, de = 0, wd = 0, gk = 30;
    for (const x of xi) {
      const p = N.P(st, x.id); if (!p) continue;
      const k = p.ovr ? N.ovrAt(p, x.slot) / p.ovr : 1;
      const f = (fat ? fat(p) : 1) * k * (p.cond < 60 ? 0.94 : 1);
      if (x.slot === 'POR') { gk = (p.a[10] * 4.2 + p.a[9] * 0.8) * f; continue; }
      const w = SW[x.slot];
      at += N.pAtt(p.a) * f * w[0]; wa += w[0];
      mi += N.pMid(p.a) * f * w[1]; wm += w[1];
      de += N.pDef(p.a) * f * w[2]; wd += w[2];
    }
    // jugar con menos de 11 penaliza en proporción
    const miss = Math.max(0, 11 - xi.length);
    return { att: wa ? at / wa - miss * 4 : 20, mid: wm ? mi / wm - miss * 5 : 20, def: wd ? de / wd - miss * 5 : 20, gk };
  };
  N.teamLevel = (st, tid) => {
    const L = N.pickXI(st, tid);
    let s = 0; for (const x of L.xi) s += N.ovrAt(N.P(st, x.id), x.slot);
    return L.xi.length ? s / 11 : 0;
  };
  const MEN = { def: [0.74, 0.8], cau: [0.88, 0.9], equ: [1, 1], ofe: [1.13, 1.1], ata: [1.26, 1.24] };
  // goles esperados de A contra B
  N.xgFor = (ra, rb, opt) => {
    const d1 = ra.att - rb.def, d2 = ra.mid - rb.mid, d3 = rb.gk - ra.att;
    let l = 1.32 * Math.exp(0.034 * d1 + 0.024 * d2 - 0.011 * d3);
    if (opt) {
      l *= opt.home ? 1.13 : opt.neutral ? 1 : 0.9;
      const ma = MEN[opt.menA] || MEN.equ, mb = MEN[opt.menB] || MEN.equ;
      l *= ma[0] * mb[1];
      if (opt.pressA === 'alta') l *= 1.03; if (opt.pressB === 'alta') l *= 0.94; if (opt.pressB === 'baja') l *= 1.04;
      if (opt.tempoA === 'rapido' || opt.tempoB === 'rapido') l *= 1.05;
      if (opt.tempoA === 'lento') l *= 0.95;
    }
    return clamp(l, 0.08, 6);
  };
})(typeof window !== 'undefined' ? window : globalThis);
