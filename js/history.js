// Archivo de temporadas: al cerrar cada una se guardan clasificaciones, resultados, eliminatorias y goleadores en formato
// compacto (menos de 1 MB por temporada). N.pastSeason lo devuelve con la misma forma que la temporada en curso.
(function (G) {
  const N = G.PM;
  const trim = r => { while (r.length && !r[r.length - 1]) r.pop(); return r; };

  // goleadores y asistentes de cada competición: [id, equipo, cuántos, nombre]
  function leaders(st) {
    const out = {};
    for (const f of st.fx) if (f.g) for (const [, s, sid, aid] of f.g) {
      const c = out[f.c] || (out[f.c] = { g: {}, a: {} }), t = s ? f.a : f.h, add = (o, id) => { const e = o[id] || (o[id] = [+id, t, 0]); e[1] = t; e[2]++; };
      add(c.g, sid); if (aid) add(c.a, aid);
    }
    const top = o => Object.values(o).sort((x, y) => y[2] - x[2]).slice(0, 25).map(e => { const p = N.P(st, e[0]); return e.concat(p ? N.name(p) : '?'); });
    for (const c in out) out[c] = { g: top(out[c].g), a: top(out[c].a) };
    return out;
  }

  N.archiveSeason = st => {
    const by = {}, lead = leaders(st), A = { rk: {}, c: {} };
    N.uefaRank(st).forEach((c, i) => { A.rk[c.c] = i + 1; });
    for (const f of st.fx) if (f.r) (by[f.c] || (by[f.c] = [])).push(f);
    for (const id in by) {
      const C = st.comps[id], fx = by[id];
      if (C && C.type === 'league') {
        // por jornadas: [día, local, visitante, goles, goles, día, …], con los equipos por su número en la liga
        const ix = {}, R = []; C.teams.forEach((t, i) => { ix[t] = i; });
        for (const f of fx) (R[f.md - 1] || (R[f.md - 1] = [])).push(f.d, ix[f.h], ix[f.a], f.r[0], f.r[1]);
        A.c[id] = { type: 'league', c: C.c, div: C.div, n: C.n, K: C.K, teams: C.teams, tab: C.teams.map(t => C.tab[t] || [0, 0, 0, 0, 0, 0, 0]), R, s: lead[id] };
      } else {
        const { ent, carry, up, alive, P, ...rest } = C || { n: 'Amistoso', st: [] };
        const F = fx.map(f => trim([f.id, f.d, f.h, f.a, f.r[0], f.r[1], f.md || 0, f.lp || 0, f.grp != null ? f.grp + 1 : 0, f.win == null ? 0 : f.win === f.h ? 1 : 2, f.et || 0, ...(f.pen || [0, 0]), ...(f.tie ? [f.tie[0] + 1, f.tie[1], f.tie[2]] : [0, 0, 0])]));
        A.c[id] = { ...rest, F, s: lead[id] };
      }
    }
    // copia suelta: los torneos de selecciones siguen cambiando la temporada siguiente
    (st.history.past || (st.history.past = {}))[st.season] = JSON.parse(JSON.stringify(A));
  };

  function expand(A, y) {
    const X = { season: y, old: true, rk: A.rk, comps: {}, fx: [], fxById: {} };
    for (const id in A.c) {
      const { R, F, ...c } = A.c[id], C = X.comps[id] = { ...c, id };
      if (R) {
        C.tab = {}; C.teams.forEach((t, i) => { C.tab[t] = A.c[id].tab[i]; });
        R.forEach((l, m) => { for (let i = 0; l && i < l.length; i += 5) X.fx.push({ y, c: id, md: m + 1, d: l[i], h: C.teams[l[i + 1]], a: C.teams[l[i + 2]], r: [l[i + 3], l[i + 4]] }); });
      }
      for (const r of F || []) {
        const v = i => r[i] || 0, f = { id: r[0], y, c: id, d: v(1), h: r[2], a: r[3], r: [v(4), v(5)], md: v(6), lp: v(7) };
        if (v(8)) f.grp = v(8) - 1; if (v(9)) f.win = v(9) === 1 ? f.h : f.a; if (v(10)) f.et = 1; if (v(11) || v(12)) f.pen = [v(11), v(12)]; if (v(13)) f.tie = [v(13) - 1, v(14), v(15)];
        X.fx.push(f); X.fxById[f.id] = f;
      }
    }
    return X;
  }

  // Temporadas cerradas antes de existir el archivo: se recupera lo que consta en clubes y jugadores (puestos finales,
  // campeones y goles de liga). Los puntos y los resultados no se guardaron.
  function rebuild(st, y) {
    const X = { season: y, old: true, partial: true, rk: {}, comps: {}, fx: [], fxById: {} }, of = {};
    for (const c of st.clubs) { const h = (c.hist || []).find(h => h[0] === y); if (h) { const id = 'L-' + c.c + '-' + h[1]; of[c.id] = id; (X.comps[id] || (X.comps[id] = { id, type: 'league', c: c.c, div: h[1], pos: [], s: { g: [], a: [] } })).pos.push([h[2], c.id]); } }
    for (const ctry of st.countries) for (const d of [1, 2]) { const L = X.comps['L-' + ctry.c + '-' + d]; if (L) { L.n = d === 1 ? ctry.n1 : ctry.n2; L.teams = L.pos.sort((a, b) => a[0] - b[0]).map(p => p[1]); delete L.pos; } }
    const scan = p => { const g = {}; for (const r of p.car || []) if (r[0] === y && of[r[1]]) { const o = N.carRow(r), e = g[of[r[1]]] || (g[of[r[1]]] = [p.id, r[1], 0]); e[1] = r[1]; e[2] += o.lg; } for (const id in g) if (g[id][2]) X.comps[id].s.g.push(g[id].concat(N.name(p))); };
    st.players.forEach(scan); Object.values(st.retired || {}).forEach(scan);
    for (const id in st.history.comps) { const h = st.history.comps[id].find(h => h.s === y); if (h && !X.comps[id]) X.comps[id] = { id, type: 'past', st: [], champ: h.w, sub: h.l, s: { g: [], a: [] } }; }
    for (const id in st.history.scorers || {}) { const e = st.history.scorers[id].find(e => e.s === y), C = X.comps[id]; if (e && C && !C.s.g.some(x => x[0] === e.id)) C.s.g.push([e.id, e.tid, e.g, e.n]); }
    for (const id in X.comps) X.comps[id].s.g = X.comps[id].s.g.sort((a, b) => b[2] - a[2]).slice(0, 25);
    return X;
  }

  // temporadas que se pueden consultar, de la más reciente a la más antigua
  N.pastSeasons = st => {
    const s = new Set(Object.keys(st.history.past || {}).map(Number));
    for (const id in st.history.comps) if (/^L-/.test(id)) for (const h of st.history.comps[id]) if (h.s < st.season) s.add(h.s);
    return [...s].sort((a, b) => b - a);
  };
  const seen = new WeakMap();
  N.pastSeason = (st, y) => {
    const m = seen.get(st) || seen.set(st, {}).get(st), A = (st.history.past || {})[y];
    return m[y] || (m[y] = A ? expand(A, y) : rebuild(st, y));
  };
})(typeof window !== 'undefined' ? window : globalThis);
