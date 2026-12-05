// Competiciones: calendario, ligas, copas, torneos UEFA y torneos de selecciones.
(function (G) {
  const N = G.PM, R = N.R;
  N.EV = N.EV || {};
  N.TIE = N.TIE || {};

  // ---------- calendario de una temporada (días desde el 1 de julio) ----------
  N.calendar = Y => {
    const nd = (y, m, d, dow) => { let x = N.dayOf(Y, y, m, d); while (N.dateAt(Y, x).getUTCDay() !== dow) x++; return x; };
    const A = Y, B = Y + 1; // año de la primera y segunda vuelta
    const win = (y, m, d) => { const a = nd(y, m, d, 4); return [a, a + 3]; }; // jueves y domingo
    const intl = { sep: win(A, 9, 2), oct: win(A, 10, 6), nov: win(A, 11, 10), mar: win(B, 3, 22), jun: win(B, 6, 1) };
    const blocked = new Set(); for (const k of ['sep', 'oct', 'nov', 'mar']) for (let x = intl[k][0] - 1; x <= intl[k][1] + 1; x++) blocked.add(x);
    const sats = []; for (let x = nd(A, 8, 6, 6); x <= N.dayOf(Y, B, 5, 23); x += 7) if (!blocked.has(x)) sats.push(x);
    const mid = [[A, 8, 26], [A, 9, 30], [A, 10, 21], [A, 11, 25], [A, 12, 16], [A, 12, 30], [B, 1, 27], [B, 2, 24], [B, 3, 17], [B, 4, 7], [B, 4, 21], [B, 5, 12]].map(x => nd(x[0], x[1], x[2], 3));
    const cup = [[A, 9, 22], [A, 10, 28], [A, 12, 2], [B, 1, 13], [B, 2, 10], [B, 3, 3], [B, 4, 14]].map(x => nd(x[0], x[1], x[2], 3)).concat([nd(B, 5, 29, 0)]);
    const tue = (y, m, d) => nd(y, m, d, 2), thu = (y, m, d) => nd(y, m, d, 4);
    const qT = [[tue(A, 7, 7), tue(A, 7, 14)], [tue(A, 7, 21), tue(A, 7, 28)], [tue(A, 8, 4), tue(A, 8, 11)], [tue(A, 8, 18), tue(A, 8, 25)]];
    const qH = qT.map(x => [x[0] + 2, x[1] + 2]);
    const clLP = [[A, 9, 15], [A, 9, 29], [A, 10, 20], [A, 11, 3], [A, 11, 24], [A, 12, 8], [B, 1, 19], [B, 1, 26]].map(x => tue(x[0], x[1], x[2]));
    const elLP = clLP.map(x => x + 2);
    const ecLP = [[A, 10, 1], [A, 10, 22], [A, 11, 5], [A, 11, 26], [A, 12, 10], [A, 12, 17]].map(x => thu(x[0], x[1], x[2]));
    const koT = [[tue(B, 2, 16), tue(B, 2, 23)], [tue(B, 3, 9), tue(B, 3, 16)], [tue(B, 4, 6), tue(B, 4, 13)], [tue(B, 4, 27), tue(B, 5, 4)]];
    const koH = koT.map(x => [x[0] + 2, x[1] + 2]);
    const J = d => N.dayOf(Y, B, 6, d);
    return {
      Y, intl, sats, mid, cup, qT, qH, clLP, elLP, ecLP, koT, koH,
      fin: { UCL: nd(B, 5, 29, 6), UEL: nd(B, 5, 19, 3), UECL: nd(B, 5, 26, 3) }, supercup: nd(A, 8, 11, 3),
      t24: [10, 13, 16, 19, 22, 25, 28].map(J), t16: [10, 13, 16, 20, 24, 27, 28].map(J), t8: [10, 13, 16, 22, 27, 28].map(J),
      wc: [12, 15, 18, 21, 24, 26, 28, 29, 30].map(J), nlf: [J(10), J(13)], end: N.dayOf(Y, B, 6, 30)
    };
  };

  // ---------- partidos ----------
  N.indexFx = st => {
    st.fxDay = {}; st.fxById = {};
    for (const f of st.fx) { (st.fxDay[f.d] || (st.fxDay[f.d] = [])).push(f); st.fxById[f.id] = f; }
    for (const f of st.ifx) st.fxById[f.id] = f;
  };
  N.addFx = (st, o) => {
    const f = { id: st.nextFx++, y: st.season, r: null, ...o };
    if (f.y === st.season) { st.fx.push(f); (st.fxDay[f.d] || (st.fxDay[f.d] = [])).push(f); } else st.ifx.push(f);
    st.fxById[f.id] = f;
    return f;
  };
  N.addEvent = (st, y, d, k, a) => {
    const e = { y, d, k, a: a || {} };
    let i = st.events.length; while (i > 0 && (st.events[i - 1].y > y || (st.events[i - 1].y === y && st.events[i - 1].d > d))) i--;
    st.events.splice(i, 0, e);
  };
  N.comp = (st, id) => st.comps[id];

  // calendario de liga por el método del círculo
  N.roundRobin = (teams, legs) => {
    const t = teams.slice(); if (t.length % 2) t.push(-1);
    const n = t.length, rounds = [];
    for (let r = 0; r < n - 1; r++) {
      const rd = [];
      for (let i = 0; i < n / 2; i++) {
        const a = t[i], b = t[n - 1 - i];
        if (a === -1 || b === -1) continue;
        rd.push((r + i) % 2 ? [a, b] : [b, a]);
      }
      rounds.push(rd);
      t.splice(1, 0, t.pop());
    }
    const out = [];
    for (let l = 0; l < legs; l++) for (const rd of rounds) out.push(rd.map(m => l % 2 ? [m[1], m[0]] : m));
    return out;
  };
  // tabla: [pj, g, e, p, gf, gc, pts]
  N.tabAdd = (tab, h, a, hg, ag) => {
    const th = tab[h] || (tab[h] = [0, 0, 0, 0, 0, 0, 0]), ta = tab[a] || (tab[a] = [0, 0, 0, 0, 0, 0, 0]);
    th[0]++; ta[0]++; th[4] += hg; th[5] += ag; ta[4] += ag; ta[5] += hg;
    if (hg > ag) { th[1]++; ta[3]++; th[6] += 3; } else if (hg < ag) { ta[1]++; th[3]++; ta[6] += 3; } else { th[2]++; ta[2]++; th[6]++; ta[6]++; }
  };
  N.sortTab = (st, tab, teams) => teams.slice().sort((x, y) => {
    const a = tab[x] || [0, 0, 0, 0, 0, 0, 0], b = tab[y] || [0, 0, 0, 0, 0, 0, 0];
    return b[6] - a[6] || (b[4] - b[5]) - (a[4] - a[5]) || b[4] - a[4] || b[1] - a[1] || N.tname(st, x).localeCompare(N.tname(st, y));
  });
  const cmpRow = (a, b) => b[6] - a[6] || (b[4] - b[5]) - (a[4] - a[5]) || b[4] - a[4];

  // ---------- ligas ----------
  N.makeLeague = (st, ctry, div, cal) => {
    const teams = (div === 1 ? ctry.d1 : ctry.d2).slice();
    const legs = teams.length <= 10 ? 4 : teams.length <= 12 ? 3 : 2;
    const rounds = N.roundRobin(R.shuffle(teams.slice()), legs);
    const K = rounds.length;
    let dates;
    if (K <= cal.sats.length) dates = spread(cal.sats, K);
    else dates = cal.sats.concat(spread(cal.mid, K - cal.sats.length)).sort((a, b) => a - b);
    const id = 'L-' + ctry.c + '-' + div;
    const comp = { id, type: 'league', c: ctry.c, div, n: div === 1 ? ctry.n1 : ctry.n2, teams, tab: {}, K, last: dates[dates.length - 1] };
    st.comps[id] = comp;
    rounds.forEach((rd, i) => { for (const [h, a] of rd) N.addFx(st, { d: dates[i], c: id, h, a, md: i + 1 }); });
    N.addEvent(st, st.season, comp.last + 1, 'leagueEnd', { id });
    return comp;
  };
  const spread = (arr, k) => { if (k <= 0) return []; if (k >= arr.length) return arr.slice(0, k); const out = []; for (let i = 0; i < k; i++) out.push(arr[Math.round(i * (arr.length - 1) / Math.max(1, k - 1))]); return [...new Set(out)].length === k ? out : arr.slice(arr.length - k); };

  // ---------- eliminatorias ----------
  // stage: {lab, legs, d:[días], ties:[{a,b,f:[ids],w}], neu}
  N.makeTies = (st, comp, s, pairs) => {
    const S = comp.st[s];
    S.ties = pairs.map(([a, b], i) => {
      const tie = { a, b, f: [], w: null };
      if (S.legs === 2) {
        tie.f.push(N.addFx(st, { d: S.d[0], y: S.y, c: comp.id, h: b, a, tie: [s, i, 1] }).id);
        tie.f.push(N.addFx(st, { d: S.d[1], y: S.y, c: comp.id, h: a, a: b, tie: [s, i, 2] }).id);
      } else tie.f.push(N.addFx(st, { d: S.d[0], y: S.y, c: comp.id, h: a, a: b, tie: [s, i, 0], neu: S.neu ? 1 : 0, n: comp.nat ? 1 : 0 }).id);
      if (comp.nat) for (const id of tie.f) st.fxById[id].n = 1;
      return tie;
    });
  };
  // goles previos de la eliminatoria desde el punto de vista de f.h / f.a
  N.koContext = (st, f) => {
    if (!f.tie) return null;
    const [s, i, leg] = f.tie; const comp = st.comps[f.c]; const tie = comp.st[s].ties[i];
    if (leg === 1) return null;
    if (leg === 0) return { agg: [0, 0] };
    const f1 = st.fxById[tie.f[0]];
    if (!f1 || !f1.r) return { agg: [0, 0] };
    return { agg: [f1.h === f.h ? f1.r[0] : f1.r[1], f1.h === f.a ? f1.r[0] : f1.r[1]] };
  };
  // pares sembrados: mitad alta contra mitad baja, evitando mismo país si se puede
  N.seededPairs = (st, teams, key, cKey) => {
    const s = teams.slice().sort((a, b) => key(b) - key(a));
    const half = s.length / 2, top = s.slice(0, half), bot = R.shuffle(s.slice(half));
    for (let it = 0; it < 3; it++) for (let i = 0; i < half; i++) if (cKey && cKey(top[i]) === cKey(bot[i])) {
      for (let j = 0; j < half; j++) if (j !== i && cKey(top[i]) !== cKey(bot[j]) && cKey(top[j]) !== cKey(bot[i])) { [bot[i], bot[j]] = [bot[j], bot[i]]; break; }
    }
    return top.map((t, i) => [t, bot[i]]);
  };
  const ccountry = (st, tid) => st.clubs[tid] ? st.clubs[tid].c : tid;

  // ---------- copas nacionales ----------
  N.makeCup = (st, ctry, cal) => {
    const teams = ctry.d1.concat(ctry.d2);
    let P = 2; while (P < teams.length) P *= 2;
    const nR = Math.log2(P);
    const dates = cal.cup.slice(cal.cup.length - nR);
    const LAB = { 1: 'Final', 2: 'Semifinales', 3: 'Cuartos de final', 4: 'Octavos de final', 5: 'Dieciseisavos', 6: 'Treintaidosavos', 7: 'Primera ronda' };
    const id = 'C-' + ctry.c;
    const comp = { id, type: 'cup', c: ctry.c, n: 'Copa de ' + ctry.n, st: [], alive: teams.slice(), P };
    for (let r = 0; r < nR; r++) comp.st.push({ lab: LAB[nR - r] || 'Ronda ' + (r + 1), legs: 1, d: [dates[r]], ties: [], y: st.season, neu: r === nR - 1 });
    st.comps[id] = comp;
    N.addEvent(st, st.season, dates[0] - 6, 'cupDraw', { id, r: 0 });
    return comp;
  };
  N.EV.cupDraw = (st, a) => {
    const comp = st.comps[a.id]; const r = a.r; const S = comp.st[r];
    let alive;
    if (r === 0) alive = comp.alive;
    else alive = (comp.byes || []).concat(comp.st[r - 1].ties.map(t => t.w));
    comp.byes = [];
    const lvl = t => st.clubs[t].lvl + (st.clubs[t].div === 1 ? 10 : 0);
    alive = alive.slice().sort((x, y) => lvl(y) - lvl(x));
    let playing = alive;
    if (r === 0) {
      const matches = alive.length - comp.P / 2;
      comp.byes = alive.slice(0, alive.length - matches * 2);
      playing = alive.slice(alive.length - matches * 2);
    }
    const pairs = R.shuffle(playing.slice()).reduce((o, t, i, arr) => { if (i % 2 === 0) o.push([arr[i], arr[i + 1]]); return o; }, []);
    // juega en casa el equipo más modesto (salvo la final, en campo neutral)
    N.makeTies(st, comp, r, pairs.map(([x, y]) => lvl(x) <= lvl(y) ? [x, y] : [y, x]));
    if (r + 1 < comp.st.length) N.addEvent(st, st.season, comp.st[r + 1].d[0] - 5, 'cupDraw', { id: comp.id, r: r + 1 });
  };

  // ---------- coeficientes UEFA ----------
  N.ctryCoef = c => c.coef.reduce((a, b) => a + b, 0);
  N.clubCoef = club => club.coef.reduce((a, b) => a + b, 0) + club.rep / 100;
  N.uefaRank = st => st.countries.slice().sort((a, b) => N.ctryCoef(b) - N.ctryCoef(a));

  // ---------- competiciones UEFA ----------
  const EURO = { UCL: 'Liga de Campeones', UEL: 'Liga Europa', UECL: 'Liga Conferencia' };
  N.EURO = EURO;
  // plazas por puesto en el ranking: [plazas por posición liguera], plaza del campeón de copa, [resto por posición]
  const SLOTS = r =>
    r <= 4 ? [['UCL', 'd', 'UCL', 'd', 'UCL', 'd', 'UCL', 'd'], ['UEL', 'd'], ['UEL', 'd', 'UECL', 'd']] :
      r <= 6 ? [['UCL', 'd', 'UCL', 'd', 'UCL', 'd', 'UCL', 'q3'], ['UEL', 'd'], ['UEL', 'd', 'UECL', 'd']] :
        r <= 9 ? [['UCL', 'd', 'UCL', 'q3'], ['UEL', 'd'], ['UEL', 'q3', 'UECL', 'q3']] :
          r <= 13 ? [['UCL', 'd', 'UCL', 'q2'], ['UEL', 'q3'], ['UECL', 'q3', 'UECL', 'q2']] :
            r <= 15 ? [['UCL', 'q2', 'UCL', 'q2'], ['UEL', 'q3'], ['UECL', 'q3', 'UECL', 'q2']] :
              r <= 21 ? [['UCL', 'q2'], ['UEL', 'q3'], ['UECL', 'q2', 'UECL', 'q2']] :
                r <= 25 ? [['UCL', 'q1'], ['UEL', 'q3'], ['UECL', 'q2', 'UECL', 'q2']] :
                  r <= 35 ? [['UCL', 'q1'], ['UECL', 'q1'], ['UECL', 'q1', 'UECL', 'q2']] :
                    [['UCL', 'q1'], ['UECL', 'q1'], ['UECL', 'q1', 'UECL', 'q1']];
  N.SLOTS = SLOTS;
  const QK = ['q1', 'q2', 'q3', 'po'];
  const QLAB = ['1ª ronda previa', '2ª ronda previa', '3ª ronda previa', 'Play-off'];
  // a dónde va el perdedor de cada ronda previa
  const DROP = { UCL: ['UECL:q2', 'UEL:q3', 'UEL:po', 'UEL:lp'], UEL: [null, 'UECL:q3', 'UECL:po', 'UECL:lp'], UECL: [null, null, null, null] };

  N.makeEuro = (st, cal) => {
    for (const id of ['UCL', 'UEL', 'UECL']) {
      const H = id === 'UCL' ? cal.qT : cal.qH;
      const comp = { id, type: 'euro', n: EURO[id], ent: { q1: [], q2: [], q3: [], po: [], lp: [] }, carry: [], up: [], st: [], lp: null, champ: null };
      QK.forEach((k, i) => comp.st.push({ lab: QLAB[i], legs: 2, d: H[i], ties: [], y: st.season, q: 1 }));
      const KO = id === 'UCL' ? cal.koT : cal.koH;
      ['Play-off de eliminatorias', 'Octavos de final', 'Cuartos de final', 'Semifinales'].forEach((lab, i) => comp.st.push({ lab, legs: 2, d: KO[i], ties: [], y: st.season }));
      comp.st.push({ lab: 'Final', legs: 1, d: [cal.fin[id]], ties: [], y: st.season, neu: 1 });
      comp.lpDates = id === 'UCL' ? cal.clLP : id === 'UEL' ? cal.elLP : cal.ecLP;
      st.comps[id] = comp;
    }
    N.addEvent(st, st.season, 1, 'uefaAlloc', {});
    N.addEvent(st, st.season, cal.qT[0][0] - 4, 'uefaQ', { r: 0 });
    N.addEvent(st, st.season, cal.qH[0][1] + 1, 'uefaQ', { r: 1 });
    N.addEvent(st, st.season, cal.qH[1][1] + 1, 'uefaQ', { r: 2 });
    N.addEvent(st, st.season, cal.qH[2][1] + 1, 'uefaQ', { r: 3 });
    N.addEvent(st, st.season, cal.qH[3][1] + 1, 'uefaLP', {});
    N.addEvent(st, st.season, cal.elLP[7] + 2, 'uefaKO', { r: 0 });
    for (let r = 1; r <= 4; r++) N.addEvent(st, st.season, cal.koH[r - 1][1] + 2, 'uefaKO', { r });
  };
  N.EV.uefaAlloc = st => {
    const rank = N.uefaRank(st);
    const L = st.lastTables || {};
    const put = (cid, comp, k) => { st.comps[comp].ent[k === 'd' ? 'lp' : k].push(cid); };
    const where = {};
    rank.forEach((ctry, i) => {
      const r = i + 1; ctry.ur = r;
      const table = (L[ctry.c] && L[ctry.c].table) || ctry.d1.slice().sort((a, b) => st.clubs[b].lvl - st.clubs[a].lvl);
      const cupW = L[ctry.c] && L[ctry.c].cup;
      const [top, cupSlot, rest] = SLOTS(r);
      const taken = new Set();
      const assign = (t, slot) => { taken.add(t); where[t] = slot; };
      for (let j = 0; j < top.length / 2; j++) if (table[j] != null) assign(table[j], [top[2 * j], top[2 * j + 1]]);
      const nextFree = () => table.find(t => !taken.has(t));
      const cw = cupW != null && !taken.has(cupW) ? cupW : nextFree();
      if (cw != null) assign(cw, cupSlot);
      for (let j = 0; j < rest.length; j += 2) { const t = nextFree(); if (t == null) break; assign(t, [rest[j], rest[j + 1]]); }
    });
    // campeones vigentes
    const H = st.holders || {};
    const isD = (t, c) => where[t] && where[t][0] === c && where[t][1] === 'd';
    if (H.UCL != null) where[H.UCL] = ['UCL', 'd'];
    if (H.UEL != null) where[H.UEL] = ['UCL', 'd'];
    if (H.UECL != null && !isD(H.UECL, 'UCL') && !isD(H.UECL, 'UEL')) where[H.UECL] = ['UEL', 'd'];
    for (const t in where) put(+t, where[t][0], where[t][1]);
    // Supercopa de Europa
    let a = H.UCL, b = H.UEL;
    if (a == null || b == null || a === b) { const s = st.clubs.slice().sort((x, y) => N.clubCoef(y) - N.clubCoef(x)); a = s[0].id; b = s.find(c => c.c !== s[0].c).id; }
    const cal = N.calendar(st.season);
    const comp = { id: 'USC', type: 'super', n: 'Supercopa de Europa', st: [{ lab: 'Final', legs: 1, d: [cal.supercup], ties: [], y: st.season, neu: 1 }] };
    st.comps.USC = comp;
    N.makeTies(st, comp, 0, [[a, b]]);
    const u = st.user.club;
    if (u >= 0 && where[u]) N.mail(st, { k: 'board', t: 'Clasificados para la ' + EURO[where[u][0]], b: 'Esta temporada disputaremos la ' + EURO[where[u][0]] + (where[u][1] === 'd' ? ' directamente desde la fase de liga.' : ' desde la ' + QLAB[QK.indexOf(where[u][1])] + '.') });
  };
  N.EV.uefaQ = (st, a) => {
    const r = a.r, k = QK[r];
    for (const id of ['UCL', 'UEL', 'UECL']) {
      const comp = st.comps[id];
      let pool = comp.ent[k].concat(comp.carry); comp.carry = [];
      if (pool.length < 2) { comp.carry = pool; continue; }
      pool.sort((x, y) => N.clubCoef(st.clubs[y]) - N.clubCoef(st.clubs[x]));
      if (pool.length % 2) comp.carry.push(pool.shift());
      const pairs = N.seededPairs(st, pool, t => N.clubCoef(st.clubs[t]), t => st.clubs[t].c);
      N.makeTies(st, comp, r, pairs);
    }
  };
  N.EV.uefaLP = st => {
    const order = ['UCL', 'UEL', 'UECL'];
    order.forEach((id, i) => {
      const comp = st.comps[id];
      let teams = comp.ent.lp.concat(comp.carry); comp.carry = [];
      teams = [...new Set(teams)];
      const below = order[i + 1] ? st.comps[order[i + 1]] : null;
      const co = t => N.clubCoef(st.clubs[t]);
      const direct = new Set(comp.ent.lp);
      if (teams.length > 36) {
        const extra = teams.filter(t => !direct.has(t)).sort((x, y) => co(x) - co(y)).slice(0, teams.length - 36);
        teams = teams.filter(t => !extra.includes(t));
        if (below) below.ent.lp.push(...extra);
      } else if (teams.length < 36 && below) {
        const cand = below.ent.lp.filter(t => (below.dropped || []).includes(t)).sort((x, y) => co(y) - co(x));
        const add = cand.slice(0, 36 - teams.length);
        teams.push(...add); below.ent.lp = below.ent.lp.filter(t => !add.includes(t));
      }
      // si aún faltan, entran los mejores eliminados de la última previa
      if (teams.length < 36) {
        const losers = comp.st[3].ties.map(t => t.w === t.a ? t.b : t.a).filter(t => t != null && !teams.includes(t)).sort((x, y) => co(y) - co(x));
        const add = losers.slice(0, 36 - teams.length);
        teams.push(...add);
        if (below) below.ent.lp = below.ent.lp.filter(t => !add.includes(t));
      }
      comp.lp = { teams, tab: {} };
      N.drawLP(st, comp, teams, id === 'UECL' ? 6 : 8);
    });
  };
  // fase de liga: 4 bombos de 9; cada ronda empareja bombos con un desplazamiento distinto
  const LPR = [[[0, 1], [2, 3], 0], [[0, 2], [1, 3], 0], [[0, 3], [1, 2], 0], [[0, 1], [2, 3], 1], [[0, 2], [1, 3], 1], [[0, 3], [1, 2], 1], [[0, 1], [2, 3], 2], [[0, 2], [1, 3], 2]];
  N.drawLP = (st, comp, teams, nm) => {
    const co = t => N.clubCoef(st.clubs[t]);
    const s = teams.slice().sort((a, b) => co(b) - co(a));
    while (s.length < 36) s.push(null);
    const pots0 = [s.slice(0, 9), s.slice(9, 18), s.slice(18, 27), s.slice(27, 36)];
    let best = null, bc = 1e9;
    for (let it = 0; it < 250 && bc > 0; it++) {
      const pots = pots0.map(p => R.shuffle(p.slice()));
      const games = []; let conf = 0;
      for (let r = 0; r < nm; r++) {
        const [p1, p2, sh] = LPR[r];
        for (const [p, q] of [p1, p2]) for (let k = 0; k < 9; k++) {
          const A = pots[p][k], B = pots[q][(k + sh + (p === 0 && q === 1 ? 0 : 0)) % 9];
          if (A == null || B == null) continue;
          if (st.clubs[A].c === st.clubs[B].c) conf++;
          games.push([r, (k + r) % 2 ? [A, B] : [B, A]]);
        }
      }
      if (conf < bc) { bc = conf; best = games; }
    }
    for (const [r, [h, a]] of best) N.addFx(st, { d: comp.lpDates[r], c: comp.id, h, a, lp: r + 1 });
  };
  N.EV.uefaKO = (st, a) => {
    const r = a.r;
    for (const id of ['UCL', 'UEL', 'UECL']) {
      const comp = st.comps[id]; const s = 4 + r;
      if (r === 0) {
        const tab = N.sortTab(st, comp.lp.tab, comp.lp.teams);
        comp.seeds = tab.slice(0, 8);
        const pairs = []; for (let i = 0; i < 8; i++) if (tab[8 + i] != null && tab[23 - i] != null) pairs.push([tab[8 + i], tab[23 - i]]);
        N.makeTies(st, comp, s, pairs);
      } else if (r === 1) {
        const prev = comp.st[4].ties;
        N.makeTies(st, comp, s, comp.seeds.map((t, k) => [t, prev[7 - k] ? prev[7 - k].w : null]).filter(p => p[1] != null));
      } else {
        const prev = comp.st[s - 1].ties.map(t => t.w);
        const pairs = [];
        if (r === 2) for (let k = 0; k < 4; k++) pairs.push([prev[k], prev[7 - k]]);
        else if (r === 3) pairs.push([prev[0], prev[3]], [prev[1], prev[2]]);
        else pairs.push([prev[0], prev[1]]);
        N.makeTies(st, comp, s, pairs.filter(p => p[0] != null && p[1] != null));
      }
    }
  };

  // ---------- resolución de resultados ----------
  N.onResult = (st, f) => {
    const comp = st.comps[f.c]; if (!comp) return;
    const [hg, ag] = f.r;
    if (comp.type === 'league') N.tabAdd(comp.tab, f.h, f.a, hg, ag);
    if (f.lp) N.tabAdd(comp.lp.tab, f.h, f.a, hg, ag);
    if (f.grp != null) N.tabAdd(comp.groups[f.grp].tab, f.h, f.a, hg, ag);
    if (comp.type === 'euro' || comp.type === 'super') N.euroPoints(st, f);
    if (f.tie && f.tie[2] !== 1) {
      const [s, i] = f.tie; const S = comp.st[s]; const tie = S.ties[i];
      tie.w = f.win;
      const loser = tie.w === tie.a ? tie.b : tie.a;
      if (comp.type === 'euro') {
        if (S.q) {
          comp.carry.push(tie.w);
          const dr = DROP[comp.id][s];
          if (dr) { const [cid, k] = dr.split(':'); st.comps[cid].ent[k].push(loser); (st.comps[cid].dropped = st.comps[cid].dropped || []).push(loser); }
        } else {
          st.clubs[tie.w].coef[4] += 1; // bonus por pasar ronda
          if (s === comp.st.length - 1) N.euroChampion(st, comp, tie.w, loser);
        }
      }
      if (comp.type === 'cup' && s === comp.st.length - 1) N.cupChampion(st, comp, tie.w, loser);
      if (comp.type === 'super') { comp.champ = tie.w; N.record(st, comp.id, tie.w, loser); }
      if (comp.onTie) N.TIE[comp.onTie] && N.TIE[comp.onTie](st, comp, s, tie);
    }
  };
  N.euroPoints = (st, f) => {
    const [hg, ag] = f.r; const q = f.tie && st.comps[f.c].st[f.tie[0]].q ? 0.5 : 1;
    const add = (tid, p) => { const c = st.clubs[tid]; c.coef[4] = Math.round((c.coef[4] + p) * 10) / 10; (st.ctryPts = st.ctryPts || {})[c.c] = (st.ctryPts[c.c] || 0) + p; };
    if (hg > ag) add(f.h, 2 * q); else if (ag > hg) add(f.a, 2 * q); else { add(f.h, q); add(f.a, q); }
  };
  N.euroChampion = (st, comp, w, l) => {
    comp.champ = w; N.record(st, comp.id, w, l);
    N.news(st, st.clubs[w].n + ' gana la ' + comp.n + ' ante ' + st.clubs[l].n + '.', [w, l]);
  };
  N.cupChampion = (st, comp, w, l) => {
    comp.champ = w; N.record(st, comp.id, w, l);
    (st.lastTables[comp.c] = st.lastTables[comp.c] || {}).cupNext = w;
    if (w === st.user.club || l === st.user.club || st.clubs[w].div === 1) N.news(st, st.clubs[w].n + ' gana la ' + comp.n + '.', [w, l]);
  };
  N.record = (st, cid, w, l) => {
    const H = st.history.comps[cid] || (st.history.comps[cid] = []);
    H.unshift({ s: st.season, w, l });
    const t = N.team(st, w); if (t) (t.titles || (t.titles = [])).push([cid, st.season]);
  };
  N.EV.leagueEnd = (st, a) => {
    const comp = st.comps[a.id]; const order = N.sortTab(st, comp.tab, comp.teams);
    comp.final = order;
    N.record(st, comp.id, order[0], order[1]);
    if (comp.div === 1) {
      const L = st.lastTables[comp.c] = st.lastTables[comp.c] || {};
      L.tableNext = order;
      N.news(st, st.clubs[order[0]].n + ' se proclama campeón de la ' + comp.n + ' (' + N.natName(comp.c) + ').', [order[0]]);
    }
  };

  // ---------- selecciones: fechas ----------
  // ventanas internacionales de la temporada Y, en orden
  N.windows = Y => { const c = N.calendar(Y); return ['sep', 'oct', 'nov', 'mar', 'jun'].map(k => ({ k, y: Y, d: c.intl[k] })); };
  N.natTeams = (st, conf) => st.nats.filter(n => !conf || n.conf === conf).map(n => n.id);
  const elo = (st, tid) => st.nats[tid - N.TID_NAT].elo;

  // grupos por bombos (según Elo)
  N.drawGroups = (st, teams, nG) => {
    const s = teams.slice().sort((a, b) => elo(st, b) - elo(st, a));
    const gs = Array.from({ length: nG }, () => []);
    for (let i = 0; i < s.length; i += nG) {
      const pot = R.shuffle(s.slice(i, i + nG));
      const order = R.shuffle(gs.map((g, j) => j)).sort((x, y) => gs[x].length - gs[y].length);
      pot.forEach((t, j) => gs[order[j]].push(t));
    }
    return gs;
  };
  const GL = 'ABCDEFGHIJKLMNOP';
  // crea grupos con partidos en las fechas dadas ([{y,d}]); legs 1 o 2
  N.makeGroups = (st, comp, groups, slots, legs, neu) => {
    comp.groups = groups.map((t, i) => ({ n: 'Grupo ' + GL[i], t, tab: {} }));
    comp.groups.forEach((g, gi) => {
      const rounds = N.roundRobin(g.t, legs);
      rounds.forEach((rd, i) => { const sl = slots[Math.min(i, slots.length - 1)]; for (const [h, a] of rd) N.addFx(st, { y: sl.y, d: sl.d, c: comp.id, h, a, grp: gi, md: i + 1, n: 1, neu: neu ? 1 : 0 }); });
      for (const t of g.t) g.tab[t] = [0, 0, 0, 0, 0, 0, 0];
    });
  };
  N.groupRank = (st, comp) => comp.groups.map(g => N.sortTab(st, g.tab, g.t));
  // mejores de una posición entre grupos (pts, dif, gf)
  N.bestAt = (st, comp, pos, k) => comp.groups.map((g, gi) => ({ t: N.sortTab(st, g.tab, g.t)[pos], row: g.tab[N.sortTab(st, g.tab, g.t)[pos]], gi }))
    .filter(x => x.t != null).sort((a, b) => cmpRow(a.row, b.row)).slice(0, k);
  // orden de cuadro para n sembrados
  N.seedOrder = n => { let a = [1, 2]; while (a.length < n) { const m = a.length * 2 + 1; a = a.flatMap(x => [x, m - x]); } return a; };
  N.bracketFromSeeds = (seeds, grp) => {
    const n = seeds.length; const ord = N.seedOrder(n);
    const pairs = []; for (let i = 0; i < n; i += 2) pairs.push([seeds[ord[i] - 1], seeds[ord[i + 1] - 1]]);
    if (grp) for (let it = 0; it < 4; it++) for (let i = 0; i < pairs.length; i++) if (grp[pairs[i][0]] === grp[pairs[i][1]]) {
      for (let j = 0; j < pairs.length; j++) if (j !== i && grp[pairs[i][0]] !== grp[pairs[j][1]] && grp[pairs[j][0]] !== grp[pairs[i][1]]) { const x = pairs[i][1]; pairs[i][1] = pairs[j][1]; pairs[j][1] = x; break; }
    }
    return pairs;
  };

  // ---------- torneo final (fase de grupos + eliminatorias) ----------
  // spec: {id, n, teams, nG, thirds, dates:[...] (3 de grupos y luego rondas), third:bool}
  N.makeTournament = (st, spec) => {
    const comp = { id: spec.id, type: 'tourn', nat: 1, n: spec.n, conf: spec.conf, y: st.season, teams: spec.teams, thirds: spec.thirds || 0, st: [], champ: null, third: spec.third };
    st.comps[spec.id] = comp;
    const ds = spec.dates;
    N.makeGroups(st, comp, N.drawGroups(st, spec.teams, spec.nG), ds.slice(0, 3).map(d => ({ y: st.season, d })), 1, true);
    const nq = spec.nG * 2 + comp.thirds;
    const labs = { 32: 'Dieciseisavos', 16: 'Octavos de final', 8: 'Cuartos de final', 4: 'Semifinales', 2: 'Final' };
    let k = nq, i = 3;
    while (k >= 2) { comp.st.push({ lab: labs[k], legs: 1, d: [ds[i]], ties: [], y: st.season, neu: 1 }); if (k === 4 && comp.third) { i++; comp.st.push({ lab: 'Tercer puesto', legs: 1, d: [ds[i]], ties: [], y: st.season, neu: 1, third: 1 }); } k /= 2; i++; }
    // la final va después del tercer puesto
    if (comp.third) { const L = comp.st.length; const f = comp.st[L - 1], t = comp.st[L - 2]; if (f.d[0] < t.d[0]) { const x = f.d[0]; f.d[0] = t.d[0]; t.d[0] = x; } }
    N.addEvent(st, st.season, ds[2] + 1, 'tournKO', { id: comp.id, s: 0 });
    N.news(st, 'Arranca la ' + comp.n + ' con ' + spec.teams.length + ' selecciones.');
    return comp;
  };
  N.EV.tournKO = (st, a) => {
    const comp = st.comps[a.id]; const s = a.s; const S = comp.st[s];
    let pairs;
    if (s === 0) {
      const rk = N.groupRank(st, comp);
      const grp = {}; comp.groups.forEach((g, gi) => g.t.forEach(t => { grp[t] = gi; }));
      const by = pos => comp.groups.map((g, gi) => rk[gi][pos]).filter(t => t != null).sort((x, y) => cmpRow(comp.groups[grp[x]].tab[x], comp.groups[grp[y]].tab[y]));
      const seeds = by(0).concat(by(1)).concat(N.bestAt(st, comp, 2, comp.thirds).map(x => x.t));
      pairs = N.bracketFromSeeds(seeds, grp);
    } else if (S.third) {
      pairs = [comp.st[s - 1].ties.map(t => t.w === t.a ? t.b : t.a)];
    } else {
      let p = s - 1; if (comp.st[p].third) p--;
      const w = comp.st[p].ties.map(t => t.w);
      pairs = []; for (let i = 0; i < w.length; i += 2) pairs.push([w[i], w[i + 1]]);
    }
    N.makeTies(st, comp, s, pairs);
    if (s + 1 >= comp.st.length) N.addEvent(st, st.season, S.d[0] + 1, 'tournEnd', { id: comp.id });
    else if (S.third || comp.st[s + 1].d[0] <= S.d[0]) N.EV.tournKO(st, { id: comp.id, s: s + 1 });
    else N.addEvent(st, st.season, S.d[0] + 1, 'tournKO', { id: comp.id, s: s + 1 });
  };
  N.EV.tournEnd = (st, a) => {
    const comp = st.comps[a.id]; const F = comp.st[comp.st.length - 1].ties[0];
    if (!F || F.w == null) return;
    const l = F.w === F.a ? F.b : F.a;
    comp.champ = F.w; N.record(st, comp.id.replace(/-\d+$/, ''), F.w, l);
    N.news(st, '¡' + N.tname(st, F.w) + ' gana la ' + comp.n + '! Derrota en la final a ' + N.tname(st, l) + '.', [F.w, l]);
  };

  // ---------- fase de clasificación (previa a doble partido + grupos de 4 a doble vuelta) ----------
  // spec: {id, n, conf, teams, nG, slots: [{y,d}] (2 previa + 6 grupos), adv: 'top2' | 'top1' ...}
  N.makeQualifier = (st, spec) => {
    const comp = { id: spec.id, type: 'qual', nat: 1, n: spec.n, conf: spec.conf, teams: spec.teams, nG: spec.nG, st: [], groups: null, out: null, rule: spec.rule, y: st.season, slots: spec.slots };
    st.comps[spec.id] = comp;
    const s = spec.teams.slice().sort((a, b) => elo(st, b) - elo(st, a));
    const ties = s.length - spec.nG * 4;
    comp.direct = s.slice(0, s.length - ties * 2);
    if (ties > 0) {
      comp.st.push({ lab: 'Ronda previa', legs: 2, d: [spec.slots[0].d, spec.slots[1].d], ties: [], y: spec.slots[0].y });
      const pre = s.slice(s.length - ties * 2);
      N.makeTies(st, comp, 0, N.seededPairs(st, pre, t => elo(st, t)));
      N.addEvent(st, spec.slots[1].y, spec.slots[1].d + 1, 'qualGroups', { id: comp.id });
    } else N.EV.qualGroups(st, { id: comp.id });
    return comp;
  };
  N.EV.qualGroups = (st, a) => {
    const comp = st.comps[a.id];
    const teams = comp.direct.concat(comp.st.length ? comp.st[0].ties.map(t => t.w) : []);
    const gs = N.drawGroups(st, teams, comp.nG);
    N.makeGroups(st, comp, gs, comp.slots.slice(comp.st.length ? 2 : 0), 2, false);
    const last = comp.slots[comp.slots.length - 1];
    N.addEvent(st, last.y, last.d + 1, 'qualEnd', { id: comp.id });
  };
  N.EV.qualEnd = (st, a) => {
    const comp = st.comps[a.id]; const rk = N.groupRank(st, comp); const r = comp.rule || {};
    const out = []; for (const g of rk) for (let i = 0; i < (r.top || 2); i++) if (g[i] != null) out.push(g[i]);
    if (r.thirds) out.push(...N.bestAt(st, comp, r.top || 2, r.thirds).map(x => x.t));
    comp.out = out;
    comp.second = N.bestAt(st, comp, 1, comp.groups.length).map(x => x.t); // segundos ordenados
    if (r.then && N.EV[r.then]) N.EV[r.then](st, { id: comp.id });
  };

  // ---------- ciclo internacional de cuatro años ----------
  // Y%4: 2 → Liga de Naciones + Copa África, Copa Asia y Copa Oro; 3 → Eurocopa, Copa América y Copa de Oceanía;
  //      0 → Liga de Naciones (y arranca la clasificación sudamericana al Mundial); 1 → clasificación y Mundial
  N.EV.intlCycle = st => {
    const Y = st.season, m = Y % 4, W = N.windows(Y), cal = N.calendar(Y);
    const slots8 = [W[0].d[0], W[0].d[1], W[1].d[0], W[1].d[1], W[2].d[0], W[2].d[1], W[3].d[0], W[3].d[1]].map(d => ({ y: Y, d }));
    const yy = Y + 1;
    if (m === 2 || m === 0) N.makeNationsLeague(st, slots8.slice(2), cal);
    if (m === 2) {
      N.makeQualifier(st, { id: 'Q-AFCON-' + yy, n: 'Clasificación Copa África ' + yy, conf: 'CAF', teams: N.natTeams(st, 'CAF'), nG: 12, slots: slots8, rule: { top: 2, then: 'mkAFCON' } });
      N.makeQualifier(st, { id: 'Q-ASIA-' + yy, n: 'Clasificación Copa de Asia ' + yy, conf: 'AFC', teams: N.natTeams(st, 'AFC'), nG: 9, slots: slots8, rule: { top: 2, thirds: 6, then: 'mkASIA' } });
      N.makeQualifier(st, { id: 'Q-GOLD-' + yy, n: 'Clasificación Copa Oro ' + yy, conf: 'CONCACAF', teams: N.natTeams(st, 'CONCACAF'), nG: 8, slots: slots8, rule: { top: 2, then: 'mkGOLD' } });
    }
    if (m === 3) {
      N.makeQualifier(st, { id: 'Q-EURO-' + yy, n: 'Clasificación Eurocopa ' + yy, conf: 'UEFA', teams: N.natTeams(st, 'UEFA'), nG: 12, slots: slots8, rule: { top: 2, then: 'mkEURO' } });
      N.makeQualifier(st, { id: 'Q-OFC-' + yy, n: 'Clasificación Copa de Oceanía ' + yy, conf: 'OFC', teams: N.natTeams(st, 'OFC'), nG: 2, slots: slots8, rule: { top: 4, then: 'mkOFC' } });
      N.addEvent(st, Y, cal.t16[0] - 5, 'mkCOPA', {});
    }
    if (m === 0) {
      // clasificación sudamericana: liga de 10 a doble vuelta durante dos temporadas (18 jornadas)
      const W2 = N.windows(Y + 1);
      const sl = []; for (const w of W) sl.push({ y: Y, d: w.d[0] }, { y: Y, d: w.d[1] });
      for (const w of W2.slice(0, 4)) sl.push({ y: Y + 1, d: w.d[0] }, { y: Y + 1, d: w.d[1] });
      const id = 'Q-WC-CONMEBOL-' + (Y + 2);
      const comp = { id, type: 'qual', nat: 1, n: 'Clasificación sudamericana Mundial ' + (Y + 2), conf: 'CONMEBOL', teams: N.natTeams(st, 'CONMEBOL'), st: [], rule: { top: 6 }, y: Y };
      st.comps[id] = comp;
      N.makeGroups(st, comp, [comp.teams], sl, 2, false);
      comp.groups[0].n = 'Liguilla';
      N.addEvent(st, Y + 1, sl[17].d + 1, 'qualEnd', { id });
    }
    if (m === 1) {
      const wy = Y + 1;
      N.makeQualifier(st, { id: 'Q-WC-UEFA-' + wy, n: 'Clasificación europea Mundial ' + wy, conf: 'UEFA', teams: N.natTeams(st, 'UEFA'), nG: 12, slots: slots8, rule: { top: 1 } });
      N.makeQualifier(st, { id: 'Q-WC-CAF-' + wy, n: 'Clasificación africana Mundial ' + wy, conf: 'CAF', teams: N.natTeams(st, 'CAF'), nG: 9, slots: slots8, rule: { top: 1 } });
      N.makeQualifier(st, { id: 'Q-WC-AFC-' + wy, n: 'Clasificación asiática Mundial ' + wy, conf: 'AFC', teams: N.natTeams(st, 'AFC'), nG: 8, slots: slots8, rule: { top: 1 } });
      N.makeQualifier(st, { id: 'Q-WC-CONCACAF-' + wy, n: 'Clasificación CONCACAF Mundial ' + wy, conf: 'CONCACAF', teams: N.natTeams(st, 'CONCACAF'), nG: 6, slots: slots8, rule: { top: 1 } });
      N.makeQualifier(st, { id: 'Q-WC-OFC-' + wy, n: 'Clasificación de Oceanía Mundial ' + wy, conf: 'OFC', teams: N.natTeams(st, 'OFC'), nG: 2, slots: slots8, rule: { top: 1 } });
      N.addEvent(st, Y, W[3].d[1] + 2, 'wcPlayoffs', {});
    }
    // amistosos en todas las ventanas para quien no tenga partido
    for (const w of W) N.addEvent(st, Y, w.d[0] - 3, 'friendlies', { d: w.d });
    for (const w of W) N.addEvent(st, Y, w.d[0] - 4, 'callups', {});
    N.addEvent(st, Y, cal.t24[0] - 6, 'callups', {});
  };
  const qOut = (st, id) => (st.comps[id] && st.comps[id].out) || [];
  N.EV.mkAFCON = (st, a) => { const c = N.calendar(st.season); const y = st.season + 1; N.makeTournament(st, { id: 'AFCON-' + y, n: 'Copa África ' + y, conf: 'CAF', teams: qOut(st, a.id), nG: 6, thirds: 4, dates: c.t24 }); };
  N.EV.mkASIA = (st, a) => { const c = N.calendar(st.season); const y = st.season + 1; N.makeTournament(st, { id: 'ASIA-' + y, n: 'Copa de Asia ' + y, conf: 'AFC', teams: qOut(st, a.id), nG: 6, thirds: 4, dates: c.t24 }); };
  N.EV.mkGOLD = (st, a) => { const c = N.calendar(st.season); const y = st.season + 1; N.makeTournament(st, { id: 'GOLD-' + y, n: 'Copa Oro ' + y, conf: 'CONCACAF', teams: qOut(st, a.id), nG: 4, thirds: 0, dates: c.t16, third: false }); };
  N.EV.mkEURO = (st, a) => { const c = N.calendar(st.season); const y = st.season + 1; N.makeTournament(st, { id: 'EURO-' + y, n: 'Eurocopa ' + y, conf: 'UEFA', teams: qOut(st, a.id), nG: 6, thirds: 4, dates: c.t24 }); };
  N.EV.mkOFC = (st, a) => { const c = N.calendar(st.season); const y = st.season + 1; N.makeTournament(st, { id: 'OFC-' + y, n: 'Copa de Oceanía ' + y, conf: 'OFC', teams: qOut(st, a.id), nG: 2, thirds: 0, dates: c.t8, third: true }); };
  N.EV.mkCOPA = st => {
    const c = N.calendar(st.season); const y = st.season + 1;
    const inv = N.natTeams(st, 'CONCACAF').sort((a, b) => elo(st, b) - elo(st, a)).slice(0, 6);
    N.makeTournament(st, { id: 'COPA-' + y, n: 'Copa América ' + y, conf: 'CONMEBOL', teams: N.natTeams(st, 'CONMEBOL').concat(inv), nG: 4, thirds: 0, dates: c.t16, third: true });
  };
  // repesca europea (12 segundos → 4 plazas) y repesca intercontinental (6 → 2), en la ventana de junio
  N.EV.wcPlayoffs = st => {
    const Y = st.season, wy = Y + 1, c = N.calendar(Y), J = c.intl.jun;
    const U = st.comps['Q-WC-UEFA-' + wy];
    const comp = { id: 'PO-WC-' + wy, type: 'po', nat: 1, n: 'Repescas del Mundial ' + wy, st: [], y: Y };
    st.comps[comp.id] = comp;
    const sec = U ? U.second.slice(0, 12) : [];
    // UEFA: los 4 mejores segundos esperan en la final; 8 juegan semifinales
    comp.st.push({ lab: 'Repesca UEFA: semifinales', legs: 1, d: [J[0]], ties: [], y: Y, neu: 0 });
    comp.st.push({ lab: 'Repesca UEFA: finales', legs: 1, d: [J[1]], ties: [], y: Y, neu: 0 });
    comp.uSeed = sec.slice(0, 4);
    const semi = sec.slice(4); const sp = []; for (let i = 0; i < semi.length / 2; i++) sp.push([semi[i], semi[semi.length - 1 - i]]);
    N.makeTies(st, comp, 0, sp);
    // intercontinental: segundo mejor de CAF, AFC y OFC, 7º sudamericano, dos segundos de CONCACAF
    const ic = [];
    const C = id => st.comps[id];
    if (C('Q-WC-CAF-' + wy)) ic.push(C('Q-WC-CAF-' + wy).second[0]);
    if (C('Q-WC-AFC-' + wy)) ic.push(C('Q-WC-AFC-' + wy).second[0]);
    if (C('Q-WC-CONCACAF-' + wy)) ic.push(...C('Q-WC-CONCACAF-' + wy).second.slice(0, 2));
    const sa = C('Q-WC-CONMEBOL-' + wy); if (sa && sa.groups) ic.push(N.groupRank(st, sa)[0][6]);
    const oc = C('Q-WC-OFC-' + wy); if (oc && oc.groups) { const w = N.bestAt(st, oc, 0, 2); if (w[1]) ic.push(w[1].t); }
    const ics = ic.filter(t => t != null).sort((a, b) => elo(st, b) - elo(st, a));
    comp.icSeed = ics.slice(0, 2);
    comp.st.push({ lab: 'Repesca intercontinental: semifinales', legs: 1, d: [J[0]], ties: [], y: Y, neu: 1 });
    comp.st.push({ lab: 'Repesca intercontinental: finales', legs: 1, d: [J[1]], ties: [], y: Y, neu: 1 });
    const rest = ics.slice(2); N.makeTies(st, comp, 2, rest.length >= 4 ? [[rest[0], rest[3]], [rest[1], rest[2]]] : []);
    N.addEvent(st, Y, J[0] + 1, 'wcPlayoffs2', {});
    N.addEvent(st, Y, J[1] + 1, 'mkWC', {});
  };
  N.EV.wcPlayoffs2 = st => {
    const comp = st.comps['PO-WC-' + (st.season + 1)];
    const w0 = comp.st[0].ties.map(t => t.w); N.makeTies(st, comp, 1, comp.uSeed.map((t, i) => [t, w0[w0.length - 1 - i]]).filter(p => p[1] != null));
    const w2 = comp.st[2].ties.map(t => t.w); N.makeTies(st, comp, 3, comp.icSeed.map((t, i) => [t, w2[w2.length - 1 - i]]).filter(p => p[1] != null));
  };
  N.EV.mkWC = st => {
    const wy = st.season + 1, C = id => st.comps[id];
    let teams = [];
    for (const cf of ['UEFA', 'CAF', 'AFC', 'CONCACAF']) { const q = C('Q-WC-' + cf + '-' + wy); if (q && q.out) teams.push(...q.out); }
    const sa = C('Q-WC-CONMEBOL-' + wy); if (sa && sa.groups) teams.push(...N.groupRank(st, sa)[0].slice(0, 6));
    const oc = C('Q-WC-OFC-' + wy); if (oc && oc.groups) { const w = N.bestAt(st, oc, 0, 1); if (w[0]) teams.push(w[0].t); }
    const po = C('PO-WC-' + wy); if (po) { for (const s of [1, 3]) teams.push(...po.st[s].ties.map(t => t.w)); }
    teams = [...new Set(teams.filter(t => t != null))];
    // completa hasta 48 con los mejores Elo no clasificados (por si algún formato se queda corto)
    if (teams.length < 48) teams.push(...st.nats.filter(n => !teams.includes(n.id)).sort((a, b) => b.elo - a.elo).slice(0, 48 - teams.length).map(n => n.id));
    teams = teams.slice(0, 48);
    const c = N.calendar(st.season);
    N.makeTournament(st, { id: 'WC-' + wy, n: 'Copa del Mundo ' + wy, conf: 'FIFA', teams, nG: 12, thirds: 8, dates: c.wc, third: true });
  };

  // ---------- Liga de Naciones UEFA ----------
  N.makeNationsLeague = (st, slots, cal) => {
    const Y = st.season;
    const U = st.nats.filter(n => n.conf === 'UEFA');
    if (!st.nlTier) { const s = U.slice().sort((a, b) => b.elo - a.elo); st.nlTier = {}; s.forEach((n, i) => { st.nlTier[n.id] = i < 16 ? 'A' : i < 32 ? 'B' : i < 48 ? 'C' : 'D'; }); }
    for (const L of ['A', 'B', 'C', 'D']) {
      const teams = U.filter(n => st.nlTier[n.id] === L).map(n => n.id);
      if (teams.length < 3) continue;
      const id = 'NL' + L + '-' + Y;
      const comp = { id, type: 'nl', nat: 1, tier: L, n: 'Liga de Naciones ' + L + ' ' + N.seasonLabel(Y), st: [], y: Y };
      st.comps[id] = comp;
      const nG = Math.max(1, Math.round(teams.length / 4));
      N.makeGroups(st, comp, N.drawGroups(st, teams, nG), slots, 2, false);
      if (L === 'A') {
        comp.st.push({ lab: 'Semifinales', legs: 1, d: [cal.nlf[0]], ties: [], y: Y, neu: 1 });
        comp.st.push({ lab: 'Tercer puesto', legs: 1, d: [cal.nlf[1]], ties: [], y: Y, neu: 1, third: 1 });
        comp.st.push({ lab: 'Final', legs: 1, d: [cal.nlf[1]], ties: [], y: Y, neu: 1 });
      }
    }
    N.addEvent(st, Y, slots[5].d + 1, 'nlEnd', {});
  };
  N.EV.nlEnd = st => {
    const Y = st.season; const up = [], down = [];
    for (const L of ['A', 'B', 'C', 'D']) {
      const comp = st.comps['NL' + L + '-' + Y]; if (!comp) continue;
      const rk = N.groupRank(st, comp);
      if (L !== 'A') up.push(...rk.map(g => g[0]));
      if (L !== 'D') { let last = rk.map(g => g[g.length - 1]); if (L === 'C') last = last.slice(0, 2); down.push(...last); }
      if (L === 'A') {
        const w = N.bestAt(st, comp, 0, 4).map(x => x.t);
        if (w.length === 4) { N.makeTies(st, comp, 0, [[w[0], w[3]], [w[1], w[2]]]); N.addEvent(st, Y, comp.st[0].d[0] + 1, 'tournKO', { id: comp.id, s: 1 }); }
      }
    }
    const ord = ['A', 'B', 'C', 'D'];
    for (const t of up) st.nlTier[t] = ord[Math.max(0, ord.indexOf(st.nlTier[t]) - 1)];
    for (const t of down) st.nlTier[t] = ord[Math.min(3, ord.indexOf(st.nlTier[t]) + 1)];
  };

  // amistosos: empareja selecciones libres en esas fechas
  N.EV.friendlies = (st, a) => {
    for (const d of a.d) {
      const busy = new Set(); for (const f of (st.fxDay[d] || [])) { busy.add(f.h); busy.add(f.a); }
      const free = st.nats.filter(n => !busy.has(n.id)).sort((x, y) => y.elo - x.elo + R.gauss() * 120);
      for (let i = 0; i + 1 < free.length; i += 2) {
        if (R.f() < 0.15) continue;
        const [h, w] = R.f() < 0.5 ? [free[i], free[i + 1]] : [free[i + 1], free[i]];
        N.addFx(st, { d, c: 'FRIENDLY', h: h.id, a: w.id, n: 1 });
      }
    }
  };
  N.EV.callups = st => { for (const n of st.nats) if (n.c !== st.user.nat || !st.user.natManual) N.autoCall(st, n); else N.cleanCall(st, n); };
  N.cleanCall = (st, n) => { n.call = n.call.filter(id => { const p = N.P(st, id); return p && p.tid !== -9 && p.nat === n.c; }); };

  // Elo de selecciones
  N.eloUpdate = (st, f) => {
    const A = st.nats[f.h - N.TID_NAT], B = st.nats[f.a - N.TID_NAT];
    const comp = st.comps[f.c];
    const K = f.c === 'FRIENDLY' ? 20 : comp && comp.type === 'tourn' ? 50 : 35;
    const dh = f.neu ? 0 : 60;
    const e = 1 / (1 + Math.pow(10, (B.elo - A.elo - dh) / 400));
    let [hg, ag] = f.r; if (f.pen) { hg += f.pen[0] > f.pen[1] ? 0.5 : 0; ag += f.pen[1] > f.pen[0] ? 0.5 : 0; }
    const s = hg > ag ? 1 : hg < ag ? 0 : 0.5;
    const gd = Math.abs(f.r[0] - f.r[1]); const mult = gd <= 1 ? 1 : gd === 2 ? 1.5 : (11 + gd) / 8;
    const dlt = Math.round(K * mult * (s - e));
    A.elo += dlt; B.elo -= dlt;
  };
  N.fifaRank = st => st.nats.slice().sort((a, b) => b.elo - a.elo);
})(typeof window !== 'undefined' ? window : globalThis);
