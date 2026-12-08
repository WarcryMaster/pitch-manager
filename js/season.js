// Temporada: construcción del calendario, avance de días, mercado, finanzas, junta directiva y cambio de temporada.
(function (G) {
  const N = G.PM, R = N.R, clamp = N.clamp;

  // ---------- bandeja y noticias ----------
  N.mail = (st, m) => { st.inbox.unshift({ id: st.nextMsg++, y: st.season, d: st.day, read: false, ...m }); if (st.inbox.length > 150) st.inbox.length = 150; };
  N.news = (st, t, tids) => { st.news.unshift({ y: st.season, d: st.day, t, tids: tids || [] }); if (st.news.length > 200) st.news.length = 200; };

  // ---------- ventanas de fichajes ----------
  N.windowOpen = st => {
    const d = st.day, Y = st.season;
    if (d <= N.dayOf(Y, Y, 8, 31)) return 'verano';
    if (d >= N.dayOf(Y, Y + 1, 1, 1) && d <= N.dayOf(Y, Y + 1, 1, 31)) return 'invierno';
    return null;
  };

  // ---------- construcción de la temporada ----------
  N.buildSeason = st => {
    const Y = st.season;
    st.fx = []; st.fxDay = {}; st.fxById = st.fxById || {};
    const keep = []; for (const f of st.ifx) { if (f.y === Y) { st.fx.push(f); (st.fxDay[f.d] || (st.fxDay[f.d] = [])).push(f); } else if (f.y > Y) keep.push(f); }
    st.ifx = keep;
    N.indexFx(st);
    st.lastTables = st.lastTables || {};
    // quita competiciones de clubes de la temporada pasada (las de selecciones viven más)
    for (const id in st.comps) { const c = st.comps[id]; if (!c.nat && c.type !== 'tourn') delete st.comps[id]; else if (c.nat && c.y != null && c.y < Y - 2) delete st.comps[id]; }
    const cal = N.calendar(Y);
    for (const ctry of st.countries) { N.makeLeague(st, ctry, 1, cal); N.makeLeague(st, ctry, 2, cal); N.makeCup(st, ctry, cal); }
    N.makeEuro(st, cal);
    N.addEvent(st, Y, 0, 'intlCycle', {});
    N.addEvent(st, Y, N.dayOf(Y, Y + 1, 3, 15), 'youth', {});
    N.addEvent(st, Y, N.dayOf(Y, Y + 1, 1, 10), 'expiringMail', {});
    st.ctryPts = {};
    st.seasonFin = { tv: 0, gate: 0, prize: 0, sales: 0, wages: 0, buys: 0 };
    for (const c of st.clubs) { c.fm = ''; c.bud = Math.max(0, Math.round(c.bal * (c.id === st.user.club ? 0.6 : 0.5))); }
    if (st.user.club >= 0) N.setExpectation(st);
  };

  // ---------- avance de un día ----------
  N.dayEvents = st => {
    let guard = 0;
    while (st.events.length && guard++ < 500) {
      const e = st.events[0];
      if (e.y > st.season || (e.y === st.season && e.d > st.day)) break;
      st.events.shift();
      if (N.EV[e.k]) N.EV[e.k](st, e.a);
    }
  };
  N.userTids = st => { const t = []; if (st.user.club >= 0) t.push(st.user.club); if (st.user.natId != null) t.push(st.user.natId); return t; };
  N.userFxToday = st => { const u = N.userTids(st); return (st.fxDay[st.day] || []).find(f => !f.r && (u.includes(f.h) || u.includes(f.a))) || null; };
  N.nextUserFx = st => { const u = N.userTids(st); return st.fx.filter(f => !f.r && (u.includes(f.h) || u.includes(f.a)) && f.d >= st.day).sort((a, b) => a.d - b.d)[0] || null; };
  // juega los partidos del día que falten (done: resultados ya calculados en otros hilos); con ms para al pasar ese tiempo y devuelve false si quedan (para no congelar la pantalla)
  N.playDay = (st, game, ms, done) => {
    N.dayEvents(st); const t0 = Date.now();
    for (const f of (st.fxDay[st.day] || []).slice()) {
      if (f.r) continue;
      if (ms && Date.now() - t0 > ms) return false;
      N.simFixture(st, f, game && game.f === f ? game : null, done && done.get(f));
      if (!N.isNat(f.h) && f.c !== 'FRIENDLY') N.gate(st, f);
    }
    return true;
  };
  N.simDay = (st, game) => { N.playDay(st, game); N.dayEnd(st); };
  N.dayEnd = st => {
    for (const p of st.players) {
      if (p.cond < 100) p.cond = Math.min(100, p.cond + 7);
      if (p.inj > 0) p.inj--;
    }
    const w = N.windowOpen(st);
    if (w) N.aiTransfers(st);
    if (st.day % 7 === 3) N.weekly(st);
    if (st.day % 30 === 15) N.boardMonthly(st);
    st.day++;
    if (st.day > N.calendar(st.season).end) N.endSeason(st);
  };

  // ---------- finanzas ----------
  N.gate = (st, f) => {
    const c = st.clubs[f.h]; if (!c) return;
    const fill = clamp(0.42 + c.rep / 190 + (f.c[0] === 'U' || f.c === 'USC' ? 0.15 : 0), 0.3, 1);
    const price = 10 + c.rep * 0.55 + (f.c[0] === 'U' ? 15 : 0);
    const k = Math.round(c.stad * fill * price / 1000);
    c.bal += k;
    if (f.h === st.user.club) st.seasonFin.gate += k;
    // premios UEFA por resultado
    if (st.comps[f.c] && st.comps[f.c].type === 'euro' && f.r) {
      const P = { UCL: 2100, UEL: 450, UECL: 400 }[f.c] || 0;
      for (const [tid, gf, ga] of [[f.h, f.r[0], f.r[1]], [f.a, f.r[1], f.r[0]]]) {
        const won = gf > ga ? P : gf === ga ? P / 3 : 0;
        if (won && st.clubs[tid]) { st.clubs[tid].bal += Math.round(won); if (tid === st.user.club) st.seasonFin.prize += Math.round(won); }
      }
    }
  };
  N.wageBill = (st, cid) => N.squad(st, cid).reduce((s, p) => s + p.wage, 0);
  N.weekly = st => {
    for (const c of st.clubs) {
      const tv = Math.round(c.rev * 0.6 / 52), wages = Math.round(N.wageBill(st, c.id));
      c.bal += tv - wages;
      if (c.id === st.user.club) { st.seasonFin.tv += tv; st.seasonFin.wages += wages; }
    }
  };

  // ---------- junta directiva ----------
  N.leagueOf = (st, cid) => { const c = st.clubs[cid]; return st.comps['L-' + c.c + '-' + c.div]; };
  N.setExpectation = st => {
    const c = st.clubs[st.user.club]; const L = N.leagueOf(st, c.id); if (!L) return;
    const ord = L.teams.slice().sort((a, b) => st.clubs[b].lvl - st.clubs[a].lvl);
    const rk = ord.indexOf(c.id) + 1, n = ord.length;
    let exp = rk <= 1 ? 1 : rk <= 3 ? Math.min(3, rk) : rk;
    const txt = exp === 1 ? 'ganar la liga' : exp <= 4 ? 'terminar entre los ' + Math.max(4, exp) + ' primeros' : exp <= Math.ceil(n / 2) ? 'terminar en la mitad alta' : exp <= n - 4 ? 'una temporada tranquila, lejos del descenso' : 'evitar el descenso';
    const goal = exp === 1 ? 1 : exp <= 4 ? Math.max(4, exp) : exp <= Math.ceil(n / 2) ? Math.ceil(n / 2) : exp <= n - 4 ? n - 4 : n - (c.div === 1 && n >= 18 ? 3 : n >= 12 ? 2 : 1);
    st.expect = { pos: goal, txt, div: c.div };
    N.mail(st, { k: 'board', t: 'Objetivo de la temporada ' + N.seasonLabel(st.season), b: 'La junta espera ' + txt + ' (puesto ' + goal + ' o mejor). Presupuesto de fichajes: ' + N.money(c.bud) + '.' });
  };
  N.boardMonthly = st => {
    if (st.user.club < 0 || !st.expect) return;
    const L = N.leagueOf(st, st.user.club); if (!L) return;
    const gp = (L.tab[st.user.club] || [0])[0]; if (gp < 6) return;
    const pos = N.sortTab(st, L.tab, L.teams).indexOf(st.user.club) + 1;
    st.board = clamp(st.board + clamp((st.expect.pos - pos) * 1.2, -8, 6), 0, 100);
    if (st.board <= 8 && !st.fired) { st.fired = true; N.mail(st, { k: 'board', t: 'Destituido', b: 'La junta ha perdido la confianza en ti. Quedas destituido.' }); }
  };

  // ---------- mercado de la IA ----------
  const squadCap = 28, squadMin = 20;
  N.aiTransfers = st => {
    const clubs = st.clubs; const n = Math.max(3, Math.round(clubs.length * 0.012));
    for (let k = 0; k < n; k++) {
      const c = R.pick(clubs); if (c.id === st.user.club) continue;
      N.aiSign(st, c);
    }
    // ofertas de la IA por jugadores del usuario
    if (st.user.club >= 0 && R.f() < 0.06) N.aiBidUser(st);
  };
  N.aiSign = (st, c) => {
    const sq = N.squad(st, c.id);
    if (sq.length >= squadCap + 2) { // vende o libera al peor veterano
      const w = sq.slice().sort((a, b) => (a.ovr - a.age * 0.3) - (b.ovr - b.age * 0.3))[0];
      if (w) N.release(st, w, true);
      return;
    }
    const L = N.pickXI(st, c.id);
    let weak = null, wv = 1e9;
    for (const x of L.xi) { const v = N.ovrAt(N.P(st, x.id), x.slot); if (v < wv) { wv = v; weak = x.slot; } }
    if (L.xi.length < 11) { weak = 'DC'; wv = 0; }
    if (!weak) return;
    const budget = Math.max(0, Math.min(c.bud || 0, c.bal * 0.7));
    let best = null, bs = -1e9;
    for (let i = 0; i < 260; i++) {
      const p = R.pick(st.players);
      if (p.tid === c.id || p.tid === -9 || p.tid === st.user.club || p.age > 33) continue;
      if (p.pos !== weak && N.posPen(p.pos, weak) > 4) continue;
      if (p.ovr < wv + 2) continue;
      const seller = st.clubs[p.tid];
      if (seller && seller.rep > c.rep + 8) continue;
      if (p.ovr > c.lvl + 9) continue;
      const fee = p.tid === -1 ? 0 : Math.round(N.value(p) * (p.tid === -3 ? 0.8 : 1.15));
      if (fee > budget) continue;
      const sc = p.ovr - wv - fee / Math.max(500, budget) * 3 + (p.age <= 24 ? 1.5 : 0);
      if (sc > bs) { bs = sc; best = { p, fee }; }
    }
    if (best) N.doTransfer(st, best.p, c.id, best.fee, null, null, true);
  };
  N.release = (st, p, ai) => {
    const old = p.tid;
    if (old >= 0) { N.closeStint(st, p, old); (p.mv = p.mv || []).push([st.season, st.day, old, -1, 0]); }
    N.setTeam(st, p, -1); p.wage = 0; p.con = st.season; p.listed = 0;
    if (old === st.user.club && !ai) N.news(st, st.clubs[old].n + ' rescinde el contrato de ' + N.name(p) + '.', [old]);
  };
  // traspaso: p pasa a buyer pagando fee (k€); wage/yrs opcionales
  N.doTransfer = (st, p, buyer, fee, wage, yrs, ai) => {
    const from = p.tid; const B = st.clubs[buyer], S = st.clubs[from];
    if (S) { S.bal += fee; S.bud = (S.bud || 0) + Math.round(fee * 0.5); if (from === st.user.club) { st.seasonFin.sales += fee; } }
    B.bal -= fee; B.bud = Math.max(0, (B.bud || 0) - fee);
    if (buyer === st.user.club) st.seasonFin.buys += fee;
    if (wage == null) wage = Math.round(N.wageDemand(p) * clamp(0.6 + B.rep / 110, 0.55, 1.5) * 10) / 10;
    p.wage = wage; p.con = st.season + (yrs || (p.age >= 31 ? 1 : R.int(2, 4))) - (N.windowOpen(st) === 'invierno' ? 1 : 0);
    if (p.con < st.season) p.con = st.season;
    p.listed = 0;
    if (from !== buyer) { N.closeStint(st, p, from); (p.mv = p.mv || []).push([st.season, st.day, from, buyer, fee]); }
    N.setTeam(st, p, buyer);
    if (S && S.man) { S.man = null; }
    const what = from === -1 ? 'ficha como agente libre a ' : from === -3 ? 'incorpora a ' : 'ficha a ';
    const txt = B.n + ' ' + what + N.name(p) + (S ? ' (' + S.n + ')' : from === -3 ? ' (' + N.natName(p.nat) + ')' : '') + (fee ? ' por ' + N.money(fee) : '') + '.';
    if (!ai || fee >= 15000 || buyer === st.user.club || from === st.user.club) N.news(st, txt, [buyer, from]);
    (st.transfers = st.transfers || []).unshift({ y: st.season, d: st.day, pid: p.id, from, to: buyer, fee });
    if (st.transfers.length > 400) st.transfers.length = 400;
    // el vendedor repone si se queda corto
    if (S && from !== st.user.club && N.squad(st, from).length < squadMin) {
      const pool = (st.byTeam[-1] || []).filter(q => q.pos === p.pos && q.ovr <= S.lvl + 2).sort((a, b) => b.ovr - a.ovr);
      if (pool[0]) N.doTransfer(st, pool[0], from, 0, null, null, true);
    }
  };
  N.aiBidUser = st => {
    const mine = N.squad(st, st.user.club).filter(p => !p.inj);
    if (!mine.length) return;
    const p = R.wpick(mine, q => Math.pow(q.ovr, 3) * (q.listed ? 4 : 1));
    const u = st.clubs[st.user.club];
    const cands = st.clubs.filter(c => c.id !== u.id && c.rep >= u.rep - 12 && c.lvl >= p.ovr - 6 && c.bal > N.value(p));
    if (!cands.length) return;
    const c = R.pick(cands);
    const fee = Math.round(N.value(p) * (p.listed ? 0.85 : 0.95 + R.f() * 0.35) / 50) * 50;
    if (st.inbox.some(m => m.k === 'bid' && m.open && m.pid === p.id)) return;
    N.mail(st, { k: 'bid', open: true, pid: p.id, from: c.id, fee, t: 'Oferta de ' + c.n + ' por ' + N.name(p), b: c.n + ' ofrece ' + N.money(fee) + ' por ' + N.name(p) + ' (valor de mercado ' + N.money(N.value(p)) + ').' });
  };

  // ---------- negociaciones del usuario ----------
  N.askingPrice = (st, p) => {
    if (p.tid === -1) return 0;
    if (p.tid === -3) return Math.round(N.value(p) * 0.9 / 50) * 50;
    const sq = N.squad(st, p.tid).slice().sort((a, b) => b.ovr - a.ovr);
    let k = 1.15;
    if (sq.indexOf(p) < 5) k += 0.25;
    if (p.con >= st.season + 2) k += 0.15;
    if (p.con <= st.season) k -= 0.35;
    if (p.listed) k -= 0.2;
    return Math.round(N.value(p) * k / 50) * 50;
  };
  N.bidResponse = (st, p, fee) => {
    if (!N.windowOpen(st)) return { ok: false, txt: 'El mercado está cerrado. Abre en verano (julio-agosto) e invierno (enero).' };
    const ask = N.askingPrice(st, p);
    const u = st.clubs[st.user.club];
    if (fee > u.bal) return { ok: false, txt: 'No tienes saldo suficiente (' + N.money(u.bal) + ').' };
    if (fee >= ask) return { ok: true, txt: 'Oferta aceptada. Ahora negocia el contrato con el jugador.' };
    if (fee >= ask * 0.85) return { ok: false, counter: ask, txt: 'Rechazan la oferta, pero aceptarían ' + N.money(ask) + '.' };
    return { ok: false, txt: 'Oferta rechazada: está muy lejos de lo que piden.' };
  };
  N.wageAsk = (st, p, cid) => {
    const c = st.clubs[cid]; const cur = st.clubs[p.tid];
    let k = clamp(1 + ((cur ? cur.rep : 40) - c.rep) / 70, 0.85, 1.7);
    if (p.tid === cid) k = 1;
    const base = Math.max(N.wageDemand(p), p.tid === cid ? p.wage * 1.05 : 0);
    return Math.round(base * k * 10) / 10;
  };
  N.contractResponse = (st, p, cid, wage, yrs) => {
    const c = st.clubs[cid];
    if (p.ovr > c.lvl + 13 && p.tid !== cid) return { ok: false, refuse: true, txt: N.name(p) + ' no tiene interés en jugar en un club de este nivel.' };
    const ask = N.wageAsk(st, p, cid);
    const maxY = p.age >= 33 ? 1 : p.age >= 30 ? 2 : 5;
    if (yrs > maxY) return { ok: false, txt: 'Por su edad solo firmaría hasta ' + maxY + (maxY > 1 ? ' años.' : ' año.'), ask };
    if (wage >= ask) return { ok: true, txt: N.name(p) + ' acepta: ' + N.money(wage) + ' a la semana durante ' + yrs + (yrs > 1 ? ' años.' : ' año.') };
    if (wage >= ask * 0.9) return { ok: false, txt: 'Casi: su agente pide ' + N.money(ask) + ' a la semana.', ask };
    return { ok: false, txt: 'Su agente considera la oferta insuficiente. Pide ' + N.money(ask) + ' a la semana.', ask };
  };

  // ---------- eventos de temporada ----------
  N.EV.youth = st => {
    for (const c of st.clubs) {
      const n = N.squad(st, c.id).length >= 30 ? 1 : R.int(2, 3);
      const C = N.CTRY_BY[c.c];
      for (let i = 0; i < n; i++) {
        const pos = R.pick(N.POS.concat(['DFC', 'MC', 'DC']));
        const nat = R.f() < 0.85 ? c.c : R.pick(N.NATIONS).c;
        const p = N.genPlayer(st, clamp(c.lvl - 24 + R.gauss() * 4, 20, 70), R.int(15, 16), pos, nat);
        p.pot = clamp(Math.max(p.ovr + 5, Math.round(c.lvl - 6 + R.gauss() * 7 + (R.f() < 0.04 ? 12 : 0))), 1, 96);
        p.wage = 0.5; p.con = st.season + 3; p.tid = -2;
        st.players.push(p); st.pmap[p.id] = p; N.setTeam(st, p, c.id);
        if (c.id === st.user.club) N.mail(st, { k: 'news', t: 'Llega un juvenil: ' + N.name(p), b: N.name(p) + ' (' + p.age + ' años, ' + p.pos + ') sube del juvenil. Media ' + p.ovr + ', potencial estimado ' + clamp(p.pot + R.int(-5, 5), p.ovr, 99) + '.' });
      }
    }
  };
  N.EV.expiringMail = st => {
    if (st.user.club < 0) return;
    const exp = N.squad(st, st.user.club).filter(p => p.con <= st.season);
    if (exp.length) N.mail(st, { k: 'board', t: 'Contratos que terminan en junio', b: exp.map(p => N.name(p) + ' (' + p.pos + ', ' + p.ovr + ')').join(', ') + '. Si no los renuevas, se irán libres al final de la temporada.' });
  };

  // ---------- fin de temporada ----------
  N.endSeason = st => {
    const Y = st.season;
    // procesa los eventos pendientes de la temporada (finales que caen el último día)
    while (st.events.length && st.events[0].y <= Y) { const e = st.events.shift(); if (N.EV[e.k]) N.EV[e.k](st, e.a); }
    N.archiveSeason(st);
    // ascensos y descensos
    const moves = [];
    for (const ctry of st.countries) {
      const L1 = st.comps['L-' + ctry.c + '-1'], L2 = st.comps['L-' + ctry.c + '-2'];
      const f1 = L1.final || N.sortTab(st, L1.tab, L1.teams), f2 = L2.final || N.sortTab(st, L2.tab, L2.teams);
      const k = f1.length >= 18 ? 3 : f1.length >= 12 ? 2 : 1;
      const down = f1.slice(-k), up = f2.slice(0, k);
      ctry.d1 = f1.filter(t => !down.includes(t)).concat(up);
      ctry.d2 = f2.filter(t => !up.includes(t)).concat(down);
      for (const t of up) { st.clubs[t].div = 1; st.clubs[t].rep = clamp(st.clubs[t].rep + 3, 1, 99); moves.push([t, 1]); }
      for (const t of down) { st.clubs[t].div = 2; st.clubs[t].rep = clamp(st.clubs[t].rep - 4, 1, 99); moves.push([t, -1]); }
      f1.forEach((t, i) => { const c = st.clubs[t]; c.hist.unshift([Y, 1, i + 1]); if (c.hist.length > 30) c.hist.length = 30; });
      f2.forEach((t, i) => { const c = st.clubs[t]; c.hist.unshift([Y, 2, i + 1]); if (c.hist.length > 30) c.hist.length = 30; });
      if (f1[0] != null) st.clubs[f1[0]].rep = clamp(st.clubs[f1[0]].rep + 2, 1, 99);
      const L = st.lastTables[ctry.c] = st.lastTables[ctry.c] || {};
      L.table = f1; L.cup = L.cupNext; L.tableNext = null; L.cupNext = null;
    }
    // coeficientes UEFA
    const part = {};
    for (const id of ['UCL', 'UEL', 'UECL']) { const c = st.comps[id]; if (!c) continue; const all = new Set(); for (const s of c.st) for (const t of s.ties) { all.add(t.a); all.add(t.b); } if (c.lp) c.lp.teams.forEach(t => all.add(t)); for (const t of all) if (st.clubs[t]) part[st.clubs[t].c] = (part[st.clubs[t].c] || new Set()).add(t); }
    for (const ctry of st.countries) { const n = part[ctry.c] ? part[ctry.c].size : 1; ctry.coef.shift(); ctry.coef.push(Math.round((st.ctryPts[ctry.c] || 0) / n * 1000) / 1000); }
    for (const c of st.clubs) { c.coef.shift(); c.coef.push(0); }
    st.holders = { UCL: st.comps.UCL && st.comps.UCL.champ, UEL: st.comps.UEL && st.comps.UEL.champ, UECL: st.comps.UECL && st.comps.UECL.champ };
    // premios individuales
    N.awards(st);
    // junta
    N.boardSeason(st);
    // jugadores
    N.playersRollover(st);
    // clubes: nivel e ingresos
    for (const c of st.clubs) {
      c.lvl = Math.round((c.lvl * 0.5 + N.teamLevel(st, c.id) * 0.5) * 10) / 10;
      c.rep = clamp(Math.round(c.rep * 0.8 + N.repFromLevel(c.lvl + (c.div === 2 ? -2 : 0)) * 0.2), 1, 99);
      c.rev = Math.round(N.revenue(c.rep) * (c.div === 2 ? 0.75 : 1));
    }
    st.season++; st.day = 0; st.pmap = {}; N.buildIndex(st);
    N.buildSeason(st);
    if (st.user.club >= 0) N.mail(st, { k: 'board', t: 'Nueva temporada ' + N.seasonLabel(st.season), b: 'Empieza la pretemporada. El mercado de verano está abierto hasta el 31 de agosto.' });
  };
  N.awards = st => {
    const TOT = new Map(); for (const p of st.players) if (p.tid >= 0) TOT.set(p.id, N.seasonTot(st, p));
    const T = p => TOT.get(p.id);
    const elig = st.players.filter(p => p.tid >= 0 && T(p).pj >= 15);
    // como la Bota de Oro: los goles valen más en las ligas fuertes
    const RK = {}; N.uefaRank(st).forEach((c, i) => { RK[c.c] = i + 1; });
    const rk = p => RK[st.clubs[p.tid].c] || 55;
    const fac = p => st.clubs[p.tid].div !== 1 ? 0.5 : rk(p) <= 5 ? 2 : rk(p) <= 21 ? 1.5 : 1;
    const score = p => T(p).nt / 10 * 2 + T(p).g * 0.06 * fac(p) + T(p).as * 0.04 * fac(p) + p.ovr * 0.16 + (st.clubs[p.tid].div === 1 ? 0 : -3) + (55 - rk(p)) / 12;
    const best = elig.slice().sort((a, b) => score(b) - score(a))[0];
    const top = elig.slice().sort((a, b) => T(b).g * fac(b) - T(a).g * fac(a))[0];
    st.history.awards.unshift({ s: st.season, best: best ? { id: best.id, n: N.name(best), tid: best.tid, nat: best.nat, g: T(best).g, pj: T(best).pj } : null, top: top ? { id: top.id, n: N.name(top), tid: top.tid, g: T(top).g } : null });
    // máximo goleador de cada liga, copa y competición europea de la temporada
    const SC = st.history.scorers || (st.history.scorers = {});
    const cnt = {};
    for (const f of st.fx) if (f.g && f.g.length && !N.isNat(f.h)) { const m = cnt[f.c] || (cnt[f.c] = {}); for (const x of f.g) { const k = x[2]; const e = m[k] || (m[k] = { g: 0, tid: x[1] ? f.a : f.h }); e.g++; e.tid = x[1] ? f.a : f.h; } }
    for (const cid in cnt) {
      const [id, e] = Object.entries(cnt[cid]).sort((a, b) => b[1].g - a[1].g)[0]; const p = N.P(st, +id);
      (SC[cid] || (SC[cid] = [])).unshift({ s: st.season, id: +id, n: p ? N.name(p) : '?', tid: e.tid, g: e.g });
    }
    if (best) N.news(st, N.name(best) + ' (' + st.clubs[best.tid].n + ') es elegido mejor jugador de la temporada.', [best.tid]);
  };
  N.boardSeason = st => {
    if (st.user.club < 0 || !st.expect) return;
    const c = st.clubs[st.user.club]; const L = N.leagueOf(st, c.id); if (!L) return;
    const pos = (L.final || N.sortTab(st, L.tab, L.teams)).indexOf(c.id) + 1;
    const d = st.expect.pos - pos;
    st.board = clamp(st.board + d * 4 + 5, 0, 100);
    const titles = Object.entries(st.comps).filter(([id, cp]) => cp.champ === c.id).map(([id, cp]) => cp.n);
    if (titles.length) st.board = clamp(st.board + 10 * titles.length, 0, 100);
    N.mail(st, { k: 'board', t: 'Balance de la temporada', b: 'Terminamos ' + pos + 'º (objetivo: ' + st.expect.pos + 'º).' + (titles.length ? ' Títulos: ' + titles.join(', ') + '.' : '') + ' Confianza de la junta: ' + Math.round(st.board) + '/100.' });
    if (st.board <= 12) { st.fired = true; N.mail(st, { k: 'board', t: 'Destituido', b: 'La junta no renueva su confianza. Busca un nuevo club.' }); }
  };
  N.playersRollover = st => {
    const Y = st.season;
    const out = [];
    for (const p of st.players) {
      N.closeStint(st, p, p.tid); p.yc = 0; p.sus = 0;
      p.age++;
      N.progress(p);
      // retirada
      let ret = 0;
      if (p.age >= 35) ret = 0.45 + 0.15 * (p.age - 35);
      else if (p.age >= 32 && (p.tid === -1 || p.ovr < 45)) ret = 0.3;
      if (p.tid === -1 && p.age >= 30 && R.f() < 0.25) ret = Math.max(ret, 0.35);
      if (p.tid === st.user.club && p.age < 34) ret *= 0.5;
      if (R.f() < ret) { out.push(p); continue; }
      // contratos
      if (p.tid >= 0 && p.con <= Y) {
        if (p.tid === st.user.club) { (p.mv = p.mv || []).push([Y, 365, p.tid, -1, 0]); N.setTeam(st, p, -1); p.wage = 0; N.news(st, N.name(p) + ' deja ' + st.clubs[p.tid < 0 ? st.user.club : p.tid].n + ' al terminar su contrato.', [st.user.club]); }
        else {
          const sq = N.squad(st, p.tid); const med = sq.map(q => q.ovr).sort((a, b) => a - b)[Math.floor(sq.length / 2)] || 0;
          const keep = p.age < 31 ? (p.ovr >= med - 3 ? 0.85 : 0.55) : p.ovr >= med ? 0.6 : 0.3;
          if (R.f() < keep) { p.con = Y + 1 + R.int(0, p.age >= 31 ? 0 : 3); p.wage = Math.round(Math.max(p.wage, N.wageDemand(p) * 0.8) * 10) / 10; }
          else { (p.mv = p.mv || []).push([Y, 365, p.tid, -1, 0]); N.setTeam(st, p, -1); p.wage = 0; }
        }
      }
      if (p.tid === -3 && p.con <= Y) p.con = Y + R.int(1, 3);
    }
    if (out.length) {
      const set = new Set(out.map(p => p.id));
      for (const p of out) if (p.tid === st.user.club) N.news(st, N.name(p) + ' anuncia su retirada.', [p.tid]);
      // archivo histórico: se conservan la trayectoria y los traspasos de los jugadores destacados
      const R2 = st.retired || (st.retired = {});
      const star = new Set(); for (const a of st.history.awards) { if (a.best) star.add(a.best.id); if (a.top) star.add(a.top.id); }
      for (const sc of Object.values(st.history.scorers || {})) for (const x of sc) star.add(x.id);
      for (const p of out) {
        const apps = p.car.reduce((t, r) => t + (r[2] || 0), 0);
        if (apps >= 150 || p.ni[0] >= 10 || star.has(p.id) || p.car.some(r => r[1] === st.user.club))
          R2[p.id] = { id: p.id, f: p.f, l: p.l, o: p.o, nat: p.nat, pos: p.pos, age: p.age, ovr: p.ovr, car: p.car, ni: p.ni, mv: p.mv, ret: Y };
      }
      st.players = st.players.filter(p => !set.has(p.id));
    }
    // limita la bolsa de agentes libres
    const fa = st.players.filter(p => p.tid === -1).sort((a, b) => b.ovr - a.ovr);
    if (fa.length > 1400) { const drop = new Set(fa.slice(1400).map(p => p.id)); st.players = st.players.filter(p => !drop.has(p.id)); }
    N.buildIndex(st);
    N.fillNationPools(st, false);
    N.buildIndex(st);
    // ningún club baja de 22 jugadores: entran agentes libres o canteranos
    const need = ['POR', 'DFC', 'DFC', 'LD', 'LI', 'MCD', 'MC', 'MC', 'MCO', 'ED', 'EI', 'DC', 'DC'];
    for (const c of st.clubs) {
      if (c.id === st.user.club) continue;
      let sq = N.squad(st, c.id), k = 0;
      while (sq.length < 22 && k++ < 12) {
        const cnt = {}; for (const p of sq) cnt[p.pos] = (cnt[p.pos] || 0) + 1;
        const pos = need.find(x => (cnt[x] || 0) < (x === 'POR' ? 2 : need.filter(y => y === x).length + 1)) || R.pick(need);
        const fa = (st.byTeam[-1] || []).filter(p => p.pos === pos && p.ovr <= c.lvl + 3 && p.ovr >= c.lvl - 12).sort((a, b) => b.ovr - a.ovr)[0];
        if (fa) N.doTransfer(st, fa, c.id, 0, null, null, true);
        else {
          const p = N.genPlayer(st, clamp(c.lvl - 6 + R.gauss() * 3, 20, 85), R.int(18, 22), pos, R.f() < 0.8 ? c.c : R.pick(N.NATIONS).c);
          p.tid = -2; p.con = Y + R.int(1, 3); p.wage = Math.round(N.wageDemand(p) * 0.7 * 10) / 10;
          st.players.push(p); st.pmap[p.id] = p; N.setTeam(st, p, c.id);
        }
        sq = N.squad(st, c.id);
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
