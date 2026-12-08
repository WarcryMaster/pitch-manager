// Motor de partido, único para todos los partidos: los 22 jugadores tienen posición en el campo y quien lleva el balón
// decide en cada acción (pase, pase al hueco, centro, regate, conducción, tiro o despeje) según lo que tiene delante.
// Las ocasiones, faltas, córners y fueras de juego salen de esas acciones. Con opt.log se anota cada acción y
// js/narr.js la cuenta; sin él se juega igual, pero sin generar texto.
(function (G) {
  const N = G.PM, R = N.R, clamp = N.clamp, SEED = new Int32Array(1);
  // azar propio de cada partido (mulberry32): rápido y repetible con la misma semilla
  const rnd = () => { const a = SEED[0] = SEED[0] + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const rint = (a, b) => a + Math.floor(rnd() * (b - a + 1));

  // ---------- campo (metros) ----------
  // Coordenadas absolutas x 0-105, y 0-68. Las relativas a un equipo (u, v) miran siempre hacia la portería rival:
  // u = 105 es su línea de gol, v = 0 su banda izquierda.
  const L = 105, W = 68, MID = 34;
  // sitio de cada puesto en el dibujo: [profundidad dentro del bloque 0-1, v]; mismo orden que N.FORMATIONS
  const D4 = [[0, MID], [0.1, 59], [0, 42], [0, 26], [0.1, 9]];
  const SHAPE = {
    '4-4-2': D4.concat([[0.55, 58], [0.42, 42], [0.42, 26], [0.55, 10], [1, 41], [0.93, 27]]),
    '4-3-3': D4.concat([[0.28, MID], [0.5, 47], [0.5, 21], [0.88, 57], [0.88, 11], [1, MID]]),
    '4-2-3-1': D4.concat([[0.32, 26], [0.38, 42], [0.74, 57], [0.72, MID], [0.74, 11], [1, MID]]),
    '4-1-4-1': D4.concat([[0.28, MID], [0.66, 57], [0.52, 44], [0.52, 24], [0.66, 11], [1, MID]]),
    '3-5-2': [[0, MID], [0, 50], [0, MID], [0, 18], [0.4, 61], [0.3, MID], [0.52, 46], [0.52, 22], [0.4, 7], [1, 41], [0.95, 27]],
    '3-4-3': [[0, MID], [0, 50], [0, MID], [0, 18], [0.4, 60], [0.4, 42], [0.4, 26], [0.4, 8], [0.86, 54], [0.86, 14], [1, MID]],
    '5-3-2': [[0, MID], [0.12, 61], [0, 48], [0, MID], [0, 20], [0.12, 7], [0.5, 47], [0.33, MID], [0.5, 21], [1, 41], [0.95, 27]],
    '4-4-2 rombo': D4.concat([[0.25, MID], [0.48, 50], [0.48, 18], [0.75, MID], [1, 42], [0.95, 26]])
  };
  const MEN = { def: -2, cau: -1, equ: 0, ofe: 1, ata: 2 };
  const MAXSUBS = 5;
  // a quién se suele cambiar: más a los de ataque, poco a los centrales
  const SUBW = { DFC: -5, LD: -1, LI: -1, MCD: 0, MC: 1, MCO: 3, ED: 4, EI: 4, DC: 3 };
  // atributos por índice
  const REM = 0, PAS = 1, TEC = 2, CAB = 3, MAR = 4, ENT = 5, VEL = 6, FUE = 8, DEC = 9, POR = 10;

  // funciones que se usan miles de veces por partido, en tabla
  const SG = new Float64Array(2049), EX = new Float64Array(1025), GS = new Float64Array(4096);
  for (let i = 0; i <= 2048; i++) SG[i] = 1 / (1 + Math.exp(8 - i / 128));
  for (let i = 0; i <= 1024; i++) EX[i] = Math.exp(-i / 128);
  for (let i = 0; i < 4096; i++) { let a = -4, b = 4; const p = (i + 0.5) / 4096; for (let k = 0; k < 40; k++) { const m = (a + b) / 2, t = 1 / (1 + 0.2316419 * Math.abs(m)), q = 0.3989423 * Math.exp(-m * m / 2) * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); if ((m > 0 ? 1 - q : q) < p) a = m; else b = m; } GS[i] = a; }
  const sig = x => SG[x <= -8 ? 0 : x >= 8 ? 2048 : (x + 8) * 128 + 0.5 | 0]; // logística: de ventaja a probabilidad
  const gs = () => GS[rnd() * 4096 | 0]; // normal de media 0 y desviación 1
  // peligro de tener el balón en un punto: probabilidad aproximada de acabar en gol
  const TH = new Float64Array(106 * 69); // en tabla, metro a metro: se consulta millones de veces
  for (let u = 0; u <= L; u++) for (let v = 0; v <= W; v++) TH[u * 69 + v] = 0.002 + 0.00011 * u + 0.36 * Math.exp(-Math.hypot(L - u, v - MID) / 9.5);
  const threat = (u, v) => TH[((u < 0 ? 0 : u > L ? L : u) + 0.5 | 0) * 69 + ((v < 0 ? 0 : v > W ? W : v) + 0.5 | 0)];
  // goles esperados de un remate: distancia, ángulo de portería, de cabeza, presión y si no hay defensas por medio
  const xgAt = (u, v, head, press, clear) => {
    const a = Math.max(0.5, L - u), b = v - MID, d = Math.sqrt(a * a + b * b);
    let th = Math.atan2(7.32 * a, a * a + b * b - 13.4); if (th < 0) th += Math.PI;
    return sig(K.xg + 0.87 * th - 0.12 * d - (head ? 0.9 : 0) - 0.5 * press + (clear ? 0.75 : 0));
  };
  // constantes de calibrado, ajustadas a las medias del fútbol real
  const K = N.ENGK = {
    // calidad
    sk: 0.15, // peso de la diferencia de calidad en los pases
    duel: 0.16, // en regates
    fin: 0.12, // rematador contra portero
    home: 0.35, // ventaja de jugar en casa, en puntos de atributo
    // pase
    pass: 3.586, // acierto base
    lane: 0.657, // rival en la trayectoria
    mk: 0.102, // receptor marcado
    den: 0.714, // rivales alrededor del receptor
    pbox: 0.225, // pase al área
    ppr: 0.595, // pasador presionado
    mv: 0.597, // valor de recibir marcado
    see: 0.457, // parte de los compañeros que ve
    hold: 1.52, // tiempo con el balón
    // pase al hueco y fuera de juego
    hueco: -0.877, // acierto base
    th: 0.521, // valor
    hc: 0.082, // coste de arriesgar
    sp: 0.05, // campo a la espalda de la defensa
    offs: 0.521, // metros adelantado en que aún se la dan
    offt: 3.985, // margen del desmarque
    // otras decisiones
    cen: 0.039, // valor de centrar
    low: 0.685, // centros rasos
    hd: 0.028, // peso del cabezazo al buscar rematador
    rc: 0.562, // coste de regatear
    cd: 0.185, // gusto por conducir
    shot: 0.33, // valor de tirar
    sc: 0.029, // coste de tirar
    temp: 0.261, // variedad al elegir
    // remate
    xg: -0.692, // nivel de los goles esperados
    block: 0.319, // bloqueo por cada defensa delante
    err: 0.189, // desvío del tiro
    save: -1.4, // nivel de las paradas
    rch: 2.378, // alcance del portero
    cor: 0.292, // despejes que acaban en córner
    // faltas
    foul: 0.034, // en el regate
    pfoul: 0.039, // al presionar
    box: 0.238, // dentro del área
    yel: 1.253, // tarjetas
    // movimiento
    line: 0.136, // distancia a la línea del fuera de juego
    drop: 4.849, // cuánto baja a recibir el punta
    run: -0.161, // llegada desde segunda línea
    mco: 3, // lo mismo para el mediapunta
    lat: 0.36, // subida de los laterales
    tight: 0.876, // marcaje cerca del área
    // tácticas
    tsa: 2, // mentalidad: altura al atacar
    tlen: 8, // mentalidad: hueco entre líneas
    psd: 1.5, // presión: altura
    plen: 3 // presión: hueco entre líneas
  };

  // Jugador sobre el campo. Las posiciones de los 22 están en tablas del partido (M.X, M.Y) para recorrerlas deprisa.
  class Pl {
    constructor(id, slot, d, v) { this.id = id; this.slot = slot; this.d = d; this.v = v; this.gk = slot === 'POR'; this.e = new Float64Array(11); this.M = null; this.n = 0; this.r = 0; this.dr = 0.001; }
    get x() { return this.M.X[this.n]; } set x(v) { this.M.X[this.n] = v; }
    get y() { return this.M.Y[this.n]; } set y(v) { this.M.Y[this.n] = v; }
  }

  // ---------- preparación de un lado ----------
  const lineup = (st, tid) => N.pickXI(st, tid, { rotate: !N.isNat(tid) && tid !== st.user.club });
  function side(st, tid, X) {
    const t = N.team(st, tid);
    const tac = { ...(t.tac || { men: 'equ', press: 'media', tempo: 'normal' }) };
    const slots = N.FORMATIONS[X.form], shp = SHAPE[X.form], used = new Set();
    const on = X.xi.map(x => {
      let i = slots.findIndex((s, j) => s === x.slot && !used.has(j)); if (i < 0) i = 0; used.add(i);
      return new Pl(x.id, x.slot, shp[i][0], shp[i][1]);
    });
    return { tid, t, form: X.form, on, bench: X.bench.slice(), out: [], tac, subs: 0, red: 0, dq: 10 };
  }

  // opciones del que lleva el balón (se reutilizan para no crear objetos en cada acción)
  const rX = new Float64Array(11), rY = new Float64Array(11); // rivales respecto al que lleva el balón
  const oU = new Float64Array(40), oK = new Int8Array(40), oM = new Array(40).fill(null), oP = new Float64Array(40), oX = new Array(40).fill(null);
  const O_PASE = 0, O_HUECO = 1, O_CENTRO = 2, O_CONDUCE = 3, O_REGATE = 4, O_TIRO = 5, O_DESPEJE = 6;
  let oN = 0;
  const opt = (k, u, p, m, x) => { oK[oN] = k; oU[oN] = u; oP[oN] = p; oM[oN] = m; oX[oN] = x; oN++; };

  const lateFoul = (press, u, v) => rnd() < K.pfoul * press * (u > 88.5 && v > 13.85 && v < 54.15 ? K.box : 1);

  // ---------- partido ----------
  class Match {
    constructor(st, f, o) {
      o = o || {};
      this.seed = o.seed != null ? o.seed | 0 : Math.random() * 4294967296 | 0; SEED[0] = this.seed;
      this.st = st; this.f = f; this.log = !!o.log; this.pos = 0; this.par = 0; this.lag = new Float64Array(2); this.h = null; this.last = null; this.pens = null; this.pen = null; this.et = false; this.reds = []; this.injs = [];
      this.S = [f.h, f.a].map((tid, i) => side(st, tid, o.xi ? o.xi[i] : lineup(st, tid)));
      this.X = new Float64Array(22); this.Y = new Float64Array(22); this.J = new Float64Array(44); this.mk = new Int8Array(22).fill(-1);
      this.index();
      this.ko = o.ko !== undefined ? o.ko : N.koContext(st, f);
      this.t = 0; this.min = 0; this.sc = [0, 0]; this.over = false; this.half = 1; this.added = [0, 0]; this.stop = 0;
      const z = () => [0, 0];
      this.st0 = { sh: z(), sot: z(), cor: z(), fou: z(), yel: z(), red: z(), off: z(), pos: z(), xg: z(), pas: z(), ok: z(), reg: z(), rob: z() };
      this.EN = new Float64Array(64); this.RT = new Float64Array(64); this.ids = []; this.mins = {}; this.yc = {}; this.ev = []; this.g = []; this.key = []; this.c = []; this.nev = 0;
      this.user = o.user != null ? o.user : -1; // lado del usuario (0 local, 1 visitante) o -1
      this.autoUser = o.autoUser !== false;
      for (const S of this.S) for (const x of S.on) this.enter(x, 0);
      // plan de cambios de cada banquillo: tres ventanas en la segunda parte, [minuto, cambios que lleva hechos al acabarla]
      this.plan = this.S.map(() => { const n = rnd() < 0.15 ? 3 : rnd() < 0.5 ? 4 : 5; return [[rint(54, 64), rint(1, 2)], [rint(66, 74), 3], [rint(76, 86), n]]; });
      this.turnAt = [65, 78]; // minutos en que el banquillo revisa la mentalidad
      this.refresh();
      this.first = rnd() < 0.5 ? 0 : 1;
      if (this.log) this.say('Arranca el partido entre ' + this.tn(0) + ' y ' + this.tn(1) + (f.neu ? ' en campo neutral.' : ' en el estadio de ' + this.tn(0) + '.'), 'info');
      this.kickoff(this.first); this.seed = SEED[0];
    }
    // numera a los que están en el campo: locales 0-10, visitantes 11-21
    index() {
      const X = this.X.slice(), Y = this.Y.slice();
      for (let i = 0; i < 2; i++) this.S[i].on.forEach((x, k) => { const o = x.n; x.n = i * 11 + k; if (x.M) { this.X[x.n] = X[o]; this.Y[x.n] = Y[o]; } x.M = this; });
      this.mk.fill(-1);
    }
    tn(i) { return N.tname(this.st, this.S[i].tid); }
    nm(id) { return N.short(N.P(this.st, id)); }
    // energía (EN) y nota (RT) de todos los que juegan, por orden de entrada (x.r)
    enter(x, m) { const p = N.P(this.st, x.id); x.r = this.ids.length; this.ids.push(x.id); this.EN[x.r] = clamp((p.cond || 100) / 100, 0.5, 1); this.RT[x.r] = 6.2; this.mins[x.id] = [m, null]; }
    byId(T) { const o = {}; this.ids.forEach((id, r) => { o[id] = T[r]; }); return o; }
    get en() { return this.byId(this.EN); }
    get rt() { return this.byId(this.RT); }
    // minuto de reloj sin pasar del final de la parte, para estadísticas
    get cap() { return Math.min(this.min, [45, 90, 105, 120][this.half - 1]); }
    // minuto como se lee en un marcador: 45+2, 90+4
    lab() { const m = this.min, e = [45, 90, 105, 120][this.half - 1]; return m > e ? e + '+' + (m - e) : '' + m; }
    say(t, k, s) { this.nev++; this.ev.push({ m: this.cap, l: this.lab(), t, k: k || 'info', s: s ?? -1, sc: this.sc.slice() }); }
    // suceso clave para el resumen: [minuto, tipo, lado, id, nombre, id2, nombre2] (id2: asistente o jugador que sale)
    mark(k, i, id, id2) { const e = [this.lab(), k, i, id, this.nm(id)]; if (id2) e.push(id2, this.nm(id2)); this.key.push(e); }
    gk(i) { const on = this.S[i].on; for (const x of on) if (x.gk) return x; return on[0] || null; }

    // atributos efectivos: cansancio, puesto, forma física y campo
    refresh() {
      const neu = !!this.f.neu;
      for (let i = 0; i < 2; i++) {
        const S = this.S[i], hb = neu ? 0 : i === 0 ? K.home / 2 : -K.home / 2; let q = 0, n = 0;
        for (const x of S.on) {
          const p = N.P(this.st, x.id), a = p.a, e = x.e;
          const f = (0.72 + 0.28 * this.EN[x.r]) * (p.ovr ? N.ovrAt(p, x.slot) / p.ovr : 1) * (p.cond < 60 ? 0.94 : 1) * (1 - 0.045 * S.red); // con uno menos hay que cubrir más campo
          for (let j = 0; j < 11; j++) e[j] = a[j] * f + hb;
          x.dr = 0.0042 * (1.3 - a[7] / 20) * (x.gk ? 0.3 : 1); // cansancio por minuto
          if (!x.gk) { const w = 1.2 - x.d; q += w * (e[MAR] + e[ENT] + e[DEC]) / 3; n += w; }
        }
        S.dq = n ? q / n : 8; // nivel defensivo del equipo, con más peso de los de atrás
        const m = MEN[S.tac.men] || 0, pr = S.tac.press;
        S.risk = m; S.sa = m * K.tsa; S.sd = pr === 'alta' ? K.psd : pr === 'baja' ? -K.psd : 0;
        S.len = 31 + m * K.tlen + (pr === 'alta' ? K.plen : pr === 'baja' ? -K.plen : 0); // quien arriesga deja más hueco entre líneas
        S.pressU = pr === 'alta' ? 105 : pr === 'baja' ? 58 : 78; // hasta dónde sale a presionar
        S.tmp = S.tac.tempo === 'rapido' ? 0.88 : S.tac.tempo === 'lento' ? 1.14 : 1;
      }
    }

    // ---------- movimiento ----------
    // Cada equipo se mueve como un bloque que sigue al balón: se abre y sube cuando lo tiene, se junta y baja cuando no.
    // Los que defienden se acercan al atacante de su zona y el más próximo al balón sale a por él.
    // Para ir más rápido, en cada acción se recoloca la mitad de los jugadores, con el tiempo que llevaban sin moverse;
    // el que presiona y los pases largos no esperan.
    move(dt0) {
      const par = this.par = 1 - this.par, all = dt0 > 3, dt = dt0 + this.lag[par]; this.lag[par] = 0; if (all) this.lag[1 - par] = 0; else this.lag[1 - par] += dt0;
      const a = this.pos, h = this.h, X = this.X, Y = this.Y, J = this.J, mk = this.mk, hn = h.n, bx = X[hn], by = Y[hn];
      const A = this.S[a].on, B = this.S[1 - a].on, a0 = a * 11, a1 = a0 + A.length, b0 = 11 - a0, b1 = b0 + B.length;
      // línea del fuera de juego: el penúltimo rival (o el balón, o el medio campo); y quién está más cerca del balón
      let m1 = 0, m2 = 0, near = -1, nd = 1e9;
      for (let j = b0; j < b1; j++) {
        const x = X[j], u = a ? L - x : x, p = x - bx, q = Y[j] - by, d = p * p + q * q;
        if (u > m1) { m2 = m1; m1 = u; } else if (u > m2) m2 = u;
        if (d < nd && !B[j - b0].gk) { nd = d; near = j; }
      }
      const offU = Math.max(m2, 52.5, a ? L - bx : bx);
      for (let z = 0; z < 2; z++) { // primero se mueven los que atacan y después los que los marcan
        const t = z ? 1 - a : a, S = this.S[t], on = S.on, att = !z, bu = t ? L - bx : bx, bv = t ? W - by : by, n0 = t * 11;
        const line = att ? clamp(9 + 0.5 * bu + S.sa, 14, 60) : clamp(5 + 0.47 * bu + S.sd, 6, 52), len = att ? 46 : S.len, deep = bu < 35 ? 0.6 : 0.35;
        for (let k = 0; k < on.length; k++) {
          const n = n0 + k; if (n === hn || ((n & 1) !== par && !all && n !== near)) continue;
          const x = on[k], xd = x.d, e = x.e; let tu, tv;
          if (x.gk) { tu = att ? clamp(bu * 0.22, 4, 22) : clamp(1.5 + bu * 0.1, 2, 9); tv = MID + (bv - MID) * (att ? 0.1 : 0.16); }
          else {
            const r = rnd(); if (r < 0.12) { J[n] = gs() * 3; J[n + 22] = gs() * 3.2; }
            if (att) {
              tu = line + (xd + (xd < 0.42 && (x.v > 55 || x.v < 13) ? K.lat : xd > 0.3 ? 0.06 : 0)) * len + J[n];
              tv = MID + (x.v - MID) * (bu < 72 || xd < 0.45 ? 1 : (x.v - MID) * (bv - MID) < 0 ? 0.4 : 0.85) + (bv - MID) * 0.22 + J[n + 22]; // el extremo contrario cierra al segundo palo
              if (bu > 70 && xd > 0.4 && xd < 0.9 && J[n] > K.run + (x.v > 27 && x.v < 41 ? K.mco : 0)) tu += 14; // llegada desde segunda línea
              const lim = offU - K.line - (xd > 0.9 ? K.drop : 0) + J[n + 22] * 0.22; if (tu > lim) tu = lim;
            } else if (n === near && bu < S.pressU) { tu = bu - 1.1; tv = bv + (MID - bv) * 0.04; }
            else {
              tu = line + xd * len + J[n] * 0.5; tv = MID + (x.v - MID) * 0.7 + (bv - MID) * 0.42;
              // marcaje: hacia el atacante más cercano a su zona, por el lado de la portería
              if (r > 0.65 || mk[n] >= 0 && mk[n] >= A.length) {
                let bd = 110, bi = -1; const ax = t ? L - tu : tu, ay = t ? W - tv : tv;
                for (let j = a0; j < a1; j++) { const p = X[j] - ax, q = Y[j] - ay, d = p * p + q * q; if (d < bd) { bd = d; bi = j - a0; } }
                mk[n] = bi;
              }
              if (mk[n] >= 0) {
                const j = a0 + mk[n], qu = (t ? L - X[j] : X[j]) - 1.6, qv = t ? W - Y[j] : Y[j], p = qu - tu, q = qv - tv;
                if (p * p + q * q < 170) { const w = (qu < 30 && xd < 0.3 ? K.tight : deep) + e[MAR] * 0.006; tu += p * w; tv += q * w; }
              }
            }
            tu = tu < 2 ? 2 : tu > 103 ? 103 : tu; tv = tv < 1.5 ? 1.5 : tv > 66.5 ? 66.5 : tv;
          }
          const dx = (t ? L - tu : tu) - X[n], dy = (t ? W - tv : tv) - Y[n], d2 = dx * dx + dy * dy, mx = (2.4 + 0.22 * e[VEL]) * dt;
          if (d2 <= mx * mx) { X[n] += dx; Y[n] += dy; } else { const f = mx / Math.sqrt(d2); X[n] += dx * f; Y[n] += dy * f; }
        }
      }
    }
    put(x, i, u, v) { x.x = i ? L - u : u; x.y = i ? W - v : v; }
    rec(k, p, q, x, y, n) { // anota una acción para la narración
      if (!this.log) return; const a = this.pos;
      this.c.push({ k, i: a, p: p ? p.id : 0, q: q ? q.id : 0, u: a ? L - x : x, v: a ? W - y : y, n: n || 0, s: p ? p.slot : '' });
    }
    // cierra la jugada: si hay narración, la cuenta
    flush(kind, i, d) {
      if (this.log) { const t = N.narrate(this, this.c, kind, i, d || {}); if (t) this.say(t, kind, i); }
      this.c = [];
    }

    // ---------- reloj ----------
    tick(dt) {
      this.t += dt; this.st0.pos[this.pos] += dt;
      const m = Math.floor(this.t / 60) + 1 + [0, 45, 90, 105][this.half - 1];
      while (this.min < m) { this.min++; this.minute(); }
    }
    minute() {
      for (const S of this.S) {
        const press = S.tac.press === 'alta' ? 1.5 : S.tac.press === 'baja' ? 0.85 : 1;
        for (const x of S.on) this.EN[x.r] = Math.max(0.15, this.EN[x.r] - x.dr * press);
      }
      if (this.min % 5 === 0) this.refresh();
    }
    // ¿se acaba la parte? El árbitro deja terminar una jugada de peligro
    timeUp() {
      const h = this.half, len = h <= 2 ? 45 : 15, i = h - 1;
      if (this.t < len * 60) return false;
      if (h <= 2 && !this.added[i]) { this.added[i] = clamp(Math.round(this.stop / 60 + rnd() * 1.4), 1, 9); this.stop = 0; }
      const end = (len + (h <= 2 ? this.added[i] : 0)) * 60;
      if (this.t < end) return false;
      const x = this.h.x, y = this.h.y, a = this.pos;
      return this.t > end + 45 || threat(a ? L - x : x, a ? W - y : y) < 0.035;
    }
    // juego parado: pasa el tiempo, los equipos se colocan y los banquillos pueden actuar
    dead(dt) { this.tick(dt); this.st0.pos[this.pos] -= dt; this.bench(); this.move(Math.min(dt, 14)); }

    // ---------- avance ----------
    // juega hasta que haya algo que contar (una jugada terminada); sin narración, una acción
    step() {
      if (this.over) return;
      SEED[0] = this.seed; this.play(); this.seed = SEED[0];
    }
    play() {
      if (this.pens) return this.penStep();
      const n = this.nev; let guard = 0;
      do { if (this.timeUp()) { this.endHalf(); break; } this.act(); } while (this.log && this.nev === n && !this.over && guard++ < 400);
    }
    run() { let guard = 0; while (!this.over && guard++ < 20000) this.step(); }

    // ---------- el que lleva el balón decide ----------
    act() {
      const a = this.pos, b = 1 - a, SA = this.S[a], SB = this.S[b], h = this.h, A = SA.on, B = SB.on, e = h.e, X = this.X, Y = this.Y, nB = B.length, a0 = a * 11, b0 = 11 - a0;
      const hx = X[h.n], hy = Y[h.n], hu = a ? L - hx : hx, hv = a ? W - hy : hy, sg = a ? -1 : 1;
      // todo se mira desde el que lleva el balón y en la dirección de ataque
      let d1 = 1e9, o1 = null, m1 = 0, m2 = 0, ahead = 40, between = 0;
      const gx = L - hu, gy = MID - hv, gd = Math.sqrt(gx * gx + gy * gy);
      for (let j = 0; j < nB; j++) {
        const du = rX[j] = (X[b0 + j] - hx) * sg, dv = rY[j] = (Y[b0 + j] - hy) * sg, d = du * du + dv * dv, ou = hu + du, gk = B[j].gk;
        if (ou > m1) { m2 = m1; m1 = ou; } else if (ou > m2) m2 = ou;
        if (d < d1 && !gk) { d1 = d; o1 = B[j]; }
        if (du > -0.5 && dv < 7 && dv > -7 && du < ahead) ahead = du;
        if (gd < 34 && !gk) { const s = (du * gx + dv * gy) / (gd * gd); if (s > 0 && s < 1 && Math.abs(du * gy - dv * gx) / gd < 1.2 + s * 2.2) between++; }
      }
      d1 = Math.sqrt(d1);
      const press = d1 < 3.2 && !h.gk ? (3.2 - d1) / 3.2 : 0, Vh = threat(hu, hv), lineU = Math.max(m2, 52.5, hu);
      const tp = (e[PAS] * 0.75 + e[DEC] * 0.25 - SB.dq) * K.sk - (SA.tmp < 1 ? 0.04 : 0), fwd = (0.22 + 0.09 * SA.risk) * Vh / 40;
      oN = 0;
      const wide = hu > 76 && (hv < 21 || hv > 47); let cm = null, cw = 0, run = 0;
      const far = h.gk ? 3600 : 2116, see = clamp(K.see + (e[DEC] - SB.dq) * 0.02, 0.35, 0.9); // no ve a todos: depende de sus decisiones
      for (let k = 0; k < A.length; k++) {
        const m = A[k]; if (m === h) continue;
        const dx = (X[a0 + k] - hx) * sg, dy = (Y[a0 + k] - hy) * sg, dd = dx * dx + dy * dy, mu = hu + dx, mv = hv + dy;
        if (wide && mu > 84 && mv > 19 && mv < 49 && !m.gk) { const w = m.e[CAB] + 4 - Math.abs(mv - MID) * 0.2; if (w > cw) { cw = w; cm = m; } }
        if (dd < 16 || dd > far || mu > lineU + K.offs || dd > 200 && rnd() > see) continue;
        const dist = Math.sqrt(dd), inv = 1 / dd, aer = dist > 27, s0 = aer ? 0.8 : 0.1, g0 = dist * 0.025, i1 = 1 / dist; let lane = 2.4, lo = -1, mk = 1e9, mj = 0, cr = 0;
        for (let j = 0; j < nB; j++) {
          const ox = rX[j], oy = rY[j], rx = ox - dx, ry = oy - dy, r2 = rx * rx + ry * ry;
          if (r2 < mk) { mk = r2; mj = j; } cr += r2 < 49 ? 1 : 0; // rivales alrededor del que recibe
          const s = (ox * dx + oy * dy) * inv;
          if (s > s0 && s < 1) { const q = Math.abs(ox * dy - oy * dx) * i1, w = 1 + s * g0; if (q < lane * w) { lane = q / w; lo = j; } }
        }
        const mo = B[mj];
        mk = Math.sqrt(mk);
        let l = K.pass + tp - 0.04 * dist - press * K.ppr - (aer ? 0.3 : 0);
        if (lo >= 0) { const q = B[lo].e; l -= (2.4 - lane) * (K.lane + (q[DEC] + q[MAR] - 2 * SB.dq) * 0.03); }
        if (mk < 3) l -= (3 - mk) * K.mk;
        if (cr > 1) l -= (cr - 1) * K.den;
        if (mu > 86 && mv > 16 && mv < 52) l -= K.pbox;
        const p = sig(l), V = threat(mu, mv);
        opt(O_PASE, p * V * (mk < 3 ? K.mv + mk * (1 - K.mv) / 3 : 1) - (1 - p) * threat(L - (mu + hu) / 2, W - (mv + hv) / 2) + (mu - hu) * fwd, p, m, lo >= 0 ? B[lo] : mk < 5 ? mo : null);
        // pase al hueco, a la espalda de la defensa
        if (m.d >= 0.35 && dist < 40 && mu > lineU - 7 && m2 < 95 && mu > 50 && mu > hu + 3) {
          const tu = Math.min(m2 + 6.5 + Math.max(0, 80 - m2) * 0.6, 98), tv = mv + (MID - mv) * 0.25;
          const q = sig(K.hueco + tp + (m.e[VEL] - mo.e[VEL]) * 0.1 + (m.e[DEC] - mo.e[MAR]) * 0.05 - 0.02 * dist - press * 0.8 - (m2 > 82 ? (m2 - 82) * 0.09 : 0) + (m2 < 80 ? (80 - m2) * K.sp : 0));
          opt(O_HUECO, q * threat(tu, tv) * K.th - (1 - q) * threat(L - tu, W - tv) - K.hc * Vh, q, m, mo);
        }
      }
      if (cm) { const mu = a ? L - cm.x : cm.x, mv = a ? W - cm.y : cm.y; opt(O_CENTRO, K.cen + 0.3 * xgAt(Math.max(mu, 93), mv, true, 0.5, false), 0, cm, null); }
      if (!h.gk) {
        if (ahead > 4.5) { const n = Math.min(ahead - 2, 12), v = hu > 70 ? hv + (MID - hv) * 0.15 : hv; opt(O_CONDUCE, (0.97 - press * 0.12) * threat(Math.min(hu + n, 101), v) + K.cd * Vh - 0.0008, 0.975 - press * 0.1, null, null); run = n; }
        if (d1 < 4.5 && ahead < 8) {
          const o = o1.e, p = sig(-0.15 + K.duel * (e[TEC] * 0.6 + e[VEL] * 0.4 - (o[ENT] * 0.55 + o[VEL] * 0.25 + o[FUE] * 0.2)));
          opt(O_REGATE, p * threat(Math.min(hu + 6, 101), hv + (MID - hv) * 0.12) - (1 - p) * threat(L - hu, W - hv) + (hu > 89 ? 0.004 : 0.001) - K.rc * Vh, p, null, o1);
        }
        if (gd < 33) opt(O_TIRO, K.shot * xgAt(hu, hv, false, press, between === 0) - (gd > 22 ? (gd - 22) * 0.0012 : 0) - K.sc * Vh, 0, null, null);
        if (hu < 34 && press > 0.15) opt(O_DESPEJE, 0.3 * Vh - 0.5 * threat(L - hu - 36, W - hv), 0, null, null);
      }
      // elige: casi siempre lo mejor; los que deciden mal se equivocan más
      let k = 0;
      if (oN > 1) {
        const T = K.temp * (Vh + 0.004) * clamp(1.25 - (e[DEC] - SB.dq) * 0.05, 0.6, 1.8);
        let mx = -1e9, s = 0; for (let j = 0; j < oN; j++) if (oU[j] > mx) mx = oU[j];
        for (let j = 0; j < oN; j++) { const q = (mx - oU[j]) * 128 / T; oU[j] = q < 1024 ? EX[q | 0] : 0; s += oU[j]; }
        let r = rnd() * s; for (k = 0; k < oN - 1; k++) { r -= oU[k]; if (r <= 0) break; }
      } else if (!oN) return this.clear(h); // sin opciones: balón largo
      // el que aprieta puede llegar tarde
      if (press > 0.2 && lateFoul(press, hu, hv)) { this.tick(1); return this.foul(o1, h, hu > 88.5 && hv > 13.85 && hv < 54.15, false); }
      const kind = oK[k], m = oM[k], x = oX[k], ok = rnd() < oP[k], hold = (0.9 + rnd() * 1.7) * K.hold * SA.tmp;
      if (kind === O_PASE) return this.pass(h, m, x, ok, hold, lineU);
      if (kind === O_HUECO) return this.through(h, m, x, ok, hold, lineU, m2);
      if (kind === O_CONDUCE) {
        this.tick(run / 5.5 + 0.4); const nu = Math.min(hu + run, 101), nv = hu > 70 ? hv + (MID - hv) * 0.15 : hv;
        this.put(h, a, nu, clamp(nv + gs() * 1.5, 2, 66));
        if (ok) { this.rec('conduce', h, null, h.x, h.y, run); return this.move(run / 5.5); }
        return o1 ? this.steal(o1, h) : this.clear(h);
      }
      if (kind === O_REGATE) return this.dribble(h, x, ok, hu, hv);
      if (kind === O_TIRO) { this.tick(hold * 0.6); return this.shot(h, 'pie', press, between); }
      if (kind === O_CENTRO) { this.tick(hold + 1); this.rec('centro', h, null, hx, hy, hu > 96 ? 1 : 0); this.last = h; return this.aerial(h, hu > 88 && rnd() < K.low); }
      return this.clear(h);
    }

    pass(h, m, x, ok, hold, lineU) {
      const a = this.pos, st = this.st0, mu = a ? L - m.x : m.x, mv = a ? W - m.y : m.y, hu = a ? L - h.x : h.x;
      const dx = m.x - h.x, dy = m.y - h.y, dist = Math.sqrt(dx * dx + dy * dy), dt = hold + dist / 16;
      st.pas[a]++; this.tick(dt);
      if (mu > lineU + 0.15 && mu > hu) return this.offside(h, m);
      if (ok) {
        st.ok[a]++; this.RT[h.r] += 0.004 + (mu - hu > 12 ? 0.008 : 0);
        this.rec('pase', h, m, m.x, m.y, dist * (mu < hu - 6 ? -1 : 1)); this.last = h; this.h = m;
        return this.move(dt);
      }
      this.RT[h.r] -= 0.02;
      if (x && rnd() < 0.8) { // lo corta el rival que estaba en la trayectoria o el que marcaba
        this.put2(x, h.x + dx * 0.8, h.y + dy * 0.8); this.st0.rob[1 - a]++; this.RT[x.r] += 0.035;
        this.flush('flow', a, { r: 'corte', p: h.id, q: m.id, o: x.id }); return this.turn(x, 'corte', h);
      }
      if ((mv < 11 || mv > 57) && rnd() < 0.75) { this.flush('flow', a, { r: 'banda', p: h.id, q: m.id }); return this.throwIn(1 - a, mu, mv); }
      if (mu > 88) { this.flush('flow', a, { r: 'largo', p: h.id, q: m.id }); return this.goalKick(1 - a); }
      this.rec('mal', h, m, m.x, m.y); return this.loose(m.x + gs() * 4, m.y + gs() * 4);
    }
    through(h, m, x, ok, hold, lineU, m2) {
      const a = this.pos, mu = a ? L - m.x : m.x, mv = a ? W - m.y : m.y;
      this.st0.pas[a]++; this.tick(hold + 1.6);
      // el desmarque tiene que arrancar a tiempo
      if (mu - lineU + gs() * 1.1 - (m.e[DEC] - this.S[1 - a].dq) * 0.05 > K.offt) return this.offside(h, m);
      const tu = Math.min(m2 + 4 + rnd() * 5 + Math.max(0, 80 - m2) * 0.6, 99), tv = clamp(mv + (MID - mv) * 0.25 + gs() * 2, 3, 65);
      if (ok) {
        this.st0.ok[a]++; this.RT[h.r] += 0.05; this.move(1.6); this.put(m, a, tu, tv);
        this.rec('hueco', h, m, m.x, m.y); this.last = h; this.h = m; return;
      }
      this.RT[h.r] -= 0.015;
      const g = this.gk(1 - a);
      if (g && tu > 88 && rnd() < 0.6) { this.flush('flow', a, { r: 'gkhueco', p: h.id, q: m.id, o: g.id }); this.put(g, 1 - a, 6, MID); return this.turn(g, 'porteria', null); }
      this.put(x, a, tu - 2, tv); this.st0.rob[1 - a]++; this.RT[x.r] += 0.04;
      this.flush('flow', a, { r: 'hueco', p: h.id, q: m.id, o: x.id }); return this.turn(x, 'corte', h);
    }
    put2(x, px, py) { x.x = clamp(px, 1, L - 1); x.y = clamp(py, 1, W - 1); }
    dribble(h, o, ok, hu, hv) {
      const a = this.pos; this.tick(2 + rnd());
      const box = hu > 88.5 && hv > 13.85 && hv < 54.15;
      const pf = K.foul * (box ? K.box : 1) * (ok ? 1.3 : 0.7) * (this.yc[o.id] ? 0.6 : 1) * clamp(1.2 - (o.e[ENT] - this.S[1 - a].dq) * 0.05, 0.6, 1.6);
      if (rnd() < pf) return this.foul(o, h, box, ok);
      if (ok) {
        this.last = null; this.st0.reg[a]++; this.RT[h.r] += 0.05; this.RT[o.r] -= 0.03;
        this.put(h, a, Math.min(hu + 5 + rnd() * 3, 101), clamp(hv + (MID - hv) * 0.12 + gs() * 1.5, 2, 66)); this.rec('regate', h, o, h.x, h.y);
        const ox = o.x, oy = o.y; this.move(1.2); o.x = ox; o.y = oy; return; // el superado se queda atrás
      }
      // pegado a la banda, el defensa a veces la manda fuera
      if ((hv < 8 || hv > 60) && rnd() < 0.45) { this.rec('tapado', h, o, h.x, h.y); if (hu > 94 && rnd() < 0.6) { this.flush('flow', a, { r: 'corner' }); return this.corner(a, hv); } return this.throwIn(a, hu, hv, true); }
      return this.steal(o, h);
    }
    steal(o, h) {
      const a = this.pos; this.st0.rob[1 - a]++; this.RT[o.r] += 0.05; this.RT[h.r] -= 0.03;
      this.put2(o, h.x, h.y); this.flush('flow', a, { r: 'robo', p: h.id, o: o.id }); this.turn(o, 'robo', h);
    }
    // el balón cambia de equipo
    turn(o, how, from) { this.pos = 1 - this.pos; this.h = o; this.last = null; this.rec(how, o, from, o.x, o.y); this.move(0.8); }
    // balón dividido: llega antes el que está más cerca
    loose(x, y) {
      x = clamp(x, 2, L - 2); y = clamp(y, 2, W - 2); let best = null, bi = 0, bd = 1e9;
      for (let i = 0; i < 2; i++) for (const p of this.S[i].on) {
        const dx = p.x - x, dy = p.y - y, d = Math.sqrt(dx * dx + dy * dy) - p.e[VEL] * 0.12 + rnd() * 5 + (p.gk ? 3 : 0); if (d < bd) { bd = d; best = p; bi = i; }
      }
      this.tick(1.5); this.put2(best, x, y);
      if (bi === this.pos) { this.rec('suelto', best, null, x, y); this.h = best; this.last = null; return this.move(1.5); }
      this.flush('flow', this.pos, { r: 'suelto', o: best.id }); this.turn(best, 'recoge', null);
    }
    clear(h) {
      const a = this.pos, hu = a ? L - h.x : h.x, hv = a ? W - h.y : h.y; this.tick(2.5);
      this.rec('despeje', h, null, h.x, h.y);
      const u = hu + 28 + rnd() * 18, v = hv + gs() * 14;
      if (v < 1 || v > 67) { this.flush('flow', a, { r: 'fuera' }); return this.throwIn(1 - a, Math.min(u, 100), v < 1 ? 1 : 67); }
      return this.loose(a ? L - u : u, a ? W - v : v);
    }

    // ---------- reanudaciones ----------
    kickoff(i) {
      this.pos = i; this.last = null;
      for (let t = 0; t < 2; t++) for (const x of this.S[t].on) this.put(x, t, x.gk ? 4 : 14 + x.d * 36, MID + (x.v - MID) * 0.9);
      let h = null; for (const x of this.S[i].on) if (!h || x.d > h.d) h = x;
      this.h = h; this.put(h, i, 52, MID); this.c = []; this.rec('saque', h, null, h.x, h.y);
    }
    nearest(i, u, v, noGk) { const x = i ? L - u : u, y = i ? W - v : v; let b = null, bd = 1e9; for (const p of this.S[i].on) { if (noGk && p.gk) continue; const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < bd) { bd = d; b = p; } } return b; }
    // (u, v) relativas al equipo que atacaba; i es el que saca
    throwIn(i, u, v, same) {
      if (!same) { u = L - u; v = W - v; }
      const keep = i === this.pos; this.pos = i; u = clamp(u, 3, 102); v = v < MID ? 0.5 : 67.5;
      const h = this.nearest(i, u, v, true); this.h = h; this.put(h, i, u, v); this.last = null;
      if (!keep) this.c = []; this.rec('banda', h, null, h.x, h.y); this.dead(11 + rnd() * 7);
    }
    goalKick(i) { this.pos = i; const g = this.gk(i); this.h = g; this.put(g, i, 5.5, MID); this.last = null; this.c = []; this.rec('puerta', g, null, g.x, g.y); this.dead(18 + rnd() * 9); }
    offside(h, m) {
      const a = this.pos, u = a ? L - m.x : m.x, v = a ? W - m.y : m.y; this.st0.off[a]++;
      this.flush('off', a, { p: h.id, q: m.id }); this.pos = 1 - a;
      const t = this.nearest(1 - a, L - u, W - v); this.h = t; this.put(t, 1 - a, L - u, W - v); this.last = null; this.rec('libre', t, null, t.x, t.y); this.dead(18 + rnd() * 8);
    }
    foul(o, h, box, beat) {
      const a = this.pos, b = 1 - a, u = a ? L - h.x : h.x, v = a ? W - h.y : h.y, V = threat(u, v); this.st0.fou[b]++;
      this.RT[o.r] -= 0.04; this.RT[h.r] += 0.02;
      // ocasión manifiesta: regateado y sin nadie más por delante
      let last = beat && u > 70 && Math.abs(v - MID) < 18; if (last) for (const p of this.S[b].on) if (p !== o && !p.gk && (a ? L - p.x : p.x) > u + 1) { last = false; break; }
      const r = rnd(), yp = K.yel * (0.115 + (V > 0.02 ? 0.1 : 0) + (beat ? 0.05 : 0)) * (this.yc[o.id] ? 0.4 : 1);
      const card = last && !box && r < 0.7 ? 'red' : r < 0.0025 ? 'red' : r < yp + 0.0025 ? 'yel' : null;
      const hurt = rnd() < 0.013;
      const d = { p: o.id, q: h.id, box, card, last, u, v, two: card === 'yel' && !!this.yc[o.id] };
      this.flush(card ? (d.two ? 'red' : card) : box ? 'pen' : 'foul', b, d);
      if (card) this.card(b, o, card === 'red', last);
      this.h = h; if (hurt) this.injury(a, h, o);
      if (box) return this.penalty(a);
      this.freeKick(a, u, v);
    }
    best(i, f, ex) { let b = null, bs = -1e9; for (const x of this.S[i].on) { if (x.gk || x === ex) continue; const s = f(x.e); if (s > bs) { bs = s; b = x; } } return b || this.S[i].on[0]; }
    freeKick(a, u, v) {
      this.pos = a; this.last = null; const d = Math.hypot(L - u, v - MID);
      if (d < 30 && Math.abs(v - MID) < 19 && rnd() < 0.62) {
        const t = this.best(a, e => e[REM] * 0.5 + e[TEC] * 0.3 + e[PAS] * 0.3); this.h = t; this.put(t, a, u, v); this.dead(40 + rnd() * 15); this.put(t, a, u, v);
        if (this.h !== t) return; this.rec('golpeo', t, null, t.x, t.y, d); return this.shot(t, 'falta', 0, 3);
      }
      if (u > 70) { const t = this.best(a, e => e[PAS] + e[TEC] * 0.3); this.h = t; this.put(t, a, u, v); this.dead(35 + rnd() * 10); if (this.h !== t) return; this.crowd(a, t); this.put(t, a, u, v); this.rec('faltaLat', t, null, t.x, t.y); this.last = t; return this.aerial(t, false); }
      const t = this.nearest(a, u, v); this.h = t; this.put(t, a, u, v); this.rec('libre', t, null, t.x, t.y); this.dead(16 + rnd() * 12);
    }
    // los rematadores suben al área y el rival defiende dentro
    crowd(a, t) {
      const A = this.S[a].on.filter(x => !x.gk && x !== t).sort((p, q) => q.e[CAB] - p.e[CAB]).slice(0, 5);
      A.forEach((x, j) => this.put(x, a, 94 + rnd() * 5, 27 + j * 3.5 + rnd() * 2));
      const B = this.S[1 - a].on.filter(x => !x.gk).sort((p, q) => q.e[CAB] - p.e[CAB]).slice(0, 8);
      B.forEach((x, j) => this.put(x, a, 95.5 + rnd() * 5, 25.5 + (j % 6) * 3.4 + rnd() * 2));
      const g = this.gk(1 - a); if (g) this.put(g, a, 103.5, MID);
    }
    corner(a, v) {
      this.st0.cor[a]++; this.pos = a; this.last = null;
      const t = this.best(a, e => e[PAS] + e[TEC] * 0.4); this.h = t; this.put(t, a, 104.5, v < MID ? 0.5 : 67.5); this.dead(27 + rnd() * 10);
      if (this.h !== t) return; this.put(t, a, 104.5, v < MID ? 0.5 : 67.5);
      if (rnd() < 0.14) { const m = this.nearestMate(t); this.put(m, a, 94, v < MID ? 8 : 60); this.rec('cornerCorto', t, m, m.x, m.y); this.st0.pas[a]++; this.st0.ok[a]++; this.tick(2); this.last = t; this.h = m; return; }
      this.crowd(a, t); this.rec('corner', t, null, t.x, t.y, v < MID ? -1 : 1); this.last = t; return this.aerial(t, false, true);
    }
    nearestMate(h) { let b = null, bd = 1e9; for (const p of this.S[this.pos].on) { if (p === h || p.gk) continue; const d = (p.x - h.x) ** 2 + (p.y - h.y) ** 2; if (d < bd) { bd = d; b = p; } } return b || h; }
    // balón al área: lo disputan el rematador, su marcador y el portero
    aerial(t, low, set) {
      const a = this.pos, b = 1 - a, SB = this.S[b], g = this.gk(b), st = this.st0; st.pas[a]++; this.tick(1.8);
      const inBox = []; let s = 0;
      for (const m of this.S[a].on) { if (m === t || m.gk) continue; const u = a ? L - m.x : m.x, v = a ? W - m.y : m.y; if (u > 83 && v > 17 && v < 51) { const w = Math.exp(K.hd * (low ? m.e[VEL] : m.e[CAB])); s += w; inBox.push(m, w); } }
      const good = inBox.length && rnd() < sig(0.75 + 0.1 * (t.e[PAS] - SB.dq));
      if (good && !(g && rnd() < (low ? 0.07 : 0.13) * clamp(1 + (g.e[POR] - SB.dq) * 0.04, 0.4, 1.8))) {
        let r = rnd() * s, m = inBox[0]; for (let j = 0; j < inBox.length; j += 2) { r -= inBox[j + 1]; if (r <= 0) { m = inBox[j]; break; } }
        let o = null, od = 1e9; for (const q of SB.on) { if (q.gk) continue; const d = (q.x - m.x) ** 2 + (q.y - m.y) ** 2; if (d < od) { od = d; o = q; } }
        const i = low ? MAR : CAB, df = o ? (low ? (m.e[VEL] + m.e[REM]) / 2 - (o.e[MAR] + o.e[VEL]) / 2 : (m.e[CAB] * 0.7 + m.e[FUE] * 0.3) - (o.e[CAB] * 0.7 + o.e[FUE] * 0.3)) : 5;
        if (rnd() < sig(-0.45 + 0.13 * df)) { st.ok[a]++; this.RT[t.r] += 0.05; this.h = m; if ((a ? L - m.x : m.x) < 93) this.put(m, a, 93 + rnd() * 5, clamp((a ? W - m.y : m.y) + gs() * 2, 25, 43)); this.rec('llega', m, o, m.x, m.y, low ? 1 : 0); return this.shot(m, low ? 'raso' : 'cab', od < 4 ? 0.5 : 0.2, low ? 1 : 0); }
        if (o) { this.RT[o.r] += 0.05; return this.away(o, t, low); }
      } else if (good) { this.RT[g.r] += 0.04; this.flush('flow', a, { r: 'blocaje', o: g.id }); this.put(g, b, 5, MID); return this.turn(g, 'porteria', null); }
      if (rnd() < 0.3) { this.RT[t.r] -= 0.02; this.flush('flow', a, { r: 'pasado' }); return this.goalKick(b); }
      let o = null; for (const q of SB.on) if (!q.gk && (!o || q.e[CAB] + rnd() * 6 > o.e[CAB] + 3)) o = q;
      return o ? this.away(o, t, low) : this.goalKick(b);
    }
    // la defensa despeja: córner, banda o balón dividido en la frontal
    away(o, t, low) {
      const a = this.pos, r = rnd(), v = a ? W - t.y : t.y;
      if (r < K.cor) { this.flush('flow', a, { r: 'corner', o: o.id, low }); return this.corner(a, rnd() < 0.7 ? v : W - v); }
      if (r < K.cor + 0.12) { this.rec('rechace', o, null, o.x, o.y, 1); return this.throwIn(a, 80 + rnd() * 15, v, true); }
      this.rec('rechace', o, null, o.x, o.y); const u = 74 + rnd() * 14, w = MID + gs() * 12; return this.loose(a ? L - u : u, a ? W - w : w);
    }

    // ---------- remate ----------
    // Se calcula a dónde va el balón en la portería: y (metros desde el centro) y z (altura). De ahí sale si entra,
    // da en el palo, se va fuera o lo para el portero.
    shot(h, kind, press, between) {
      const a = this.pos, b = 1 - a, st = this.st0, SB = this.S[b], g = this.gk(b), e = h.e, head = kind === 'cab', pen = kind === 'penalti';
      const u = a ? L - h.x : h.x, v = a ? W - h.y : h.y, d = Math.max(2, Math.hypot(L - u, v - MID)), clr = kind === 'pie' && between === 0;
      const x = pen ? 0.76 : kind === 'falta' ? 0.055 : xgAt(u, v, head, press, clr); st.sh[a]++; st.xg[a] += x;
      const D = { kind, d, u, v, press, clr, p: h.id, g: g ? g.id : 0, x }, gr = g ? g.e[POR] : SB.dq - 8;
      const sk = head ? e[CAB] * 0.6 + e[REM] * 0.4 : kind === 'falta' ? e[TEC] * 0.5 + e[REM] * 0.5 : e[REM], rel = sk - SB.dq;
      if (!pen) {
        let pb = kind === 'falta' ? 0.22 : head ? 0.06 : 1 - Math.pow(1 - K.block, Math.min(between, 4)) * (1 - 0.1 * press);
        if (rnd() < pb) {
          let o = this.nearest(b, L - u - 2, W - v, true); D.o = o ? o.id : 0; if (o) this.RT[o.r] += 0.05; this.tick(1.5);
          const r = rnd(); D.r = r < 0.3 ? 'bloqcorner' : 'bloqueo'; this.flush('chance', a, D);
          if (r < 0.3) return this.corner(a, v); return this.loose(a ? L - u + gs() * 5 : u + gs() * 5, h.y + gs() * 6);
        }
      }
      // puntería: apunta a un lado y se desvía según la distancia, la presión y su calidad
      const err = pen ? 0.085 : (head ? 0.19 : K.err) * (1 + 0.55 * press) * clamp(1 - rel * 0.022, 0.65, 1.45), sd = d * err;
      const sideY = rnd() < 0.5 ? -1 : 1, y = sideY * (pen ? 2.5 : clamp(2.75 - d * 0.02, 1.8, 2.7)) + gs() * sd, z = Math.abs((head ? 1 : 0.75) + gs() * sd * 0.62 + (d > 18 ? 0.35 : 0)), ay = Math.abs(y);
      const miss = () => { if (pen) { this.mark('pmiss', a, h.id); this.RT[h.r] -= 0.5; } };
      D.y = y; D.z = z; this.tick(1.2);
      if ((ay > 3.6 && ay < 3.78 && z < 2.5) || (z > 2.38 && z < 2.55 && ay < 3.75)) { D.r = z > 2.38 ? 'larguero' : 'poste'; miss(); this.RT[h.r] += 0.05; this.flush('chance', a, D); if (rnd() < 0.5) return this.goalKick(b); return this.loose(a ? 8 : L - 8, MID + gs() * 6); }
      if (ay > 3.66 || z > 2.44) { D.r = z > 2.44 ? 'alta' : 'fuera'; miss(); this.RT[h.r] -= 0.03; this.flush(x > 0.09 || ay < 4.6 && z < 3.1 ? 'chance' : 'miss', a, D); return this.goalKick(b); }
      st.sot[a]++;
      // portero: cuánto tiempo tiene y cuánto le queda lejos el balón
      const time = d / (head ? 16 : pen ? 27 : 24) + (clr ? -0.08 : 0.05), reach = 1.3 + K.rch * time + (between > 1 ? -0.25 : 0);
      const ps = pen ? clamp(0.2 + (gr - sk) * 0.012 - (ay - 2.4) * 0.16, 0.03, 0.6) : g ? sig(1.35 + K.save + 1.15 * (reach - ay) - Math.max(0, z - 1.5) * 0.5 + K.fin * (gr - sk)) : 0.1;
      if (rnd() >= ps) return this.goal(a, h, D);
      miss(); this.RT[g.r] += 0.08 + x * 0.9; this.RT[h.r] += 0.04;
      const r = rnd(), hard = ay > 1.7 || z > 1.7 || d < 10;
      D.r = !hard || r < 0.4 ? 'atrapa' : r < 0.78 ? 'paradacorner' : 'rechaza'; this.flush('chance', a, D);
      if (D.r === 'atrapa') { this.put(g, b, 5, MID); return this.turn(g, 'porteria', null); }
      if (D.r === 'paradacorner') return this.corner(a, v < MID ? 10 : 58);
      this.loose(a ? 4 + rnd() * 8 : L - 4 - rnd() * 8, MID + gs() * 6);
    }
    goal(i, h, D) {
      // asistencia: el último que se la dio, si el goleador no la ha perdido por el camino
      const pen = D.kind === 'penalti', aid = !pen && this.last && this.last !== h && D.kind !== 'falta' ? this.last.id : 0, sid = h.id;
      this.sc[i]++; this.g.push([this.cap, i, sid, aid, pen ? 1 : 0]); this.mark(pen ? 'pgoal' : 'goal', i, sid, aid);
      this.RT[h.r] += 1; if (aid) this.RT[this.last.r] += 0.6;
      const g = this.gk(1 - i); if (g) this.RT[g.r] -= 0.3;
      for (const x of this.S[1 - i].on) if (x.d < 0.2 && !x.gk) this.RT[x.r] -= 0.12;
      D.r = 'gol'; D.aid = aid; this.flush('goal', i, D); this.stop += 45; this.pos = i; this.dead(50); this.kickoff(1 - i);
    }
    penalty(a) {
      this.pos = a; this.last = null; const t = this.best(a, e => e[REM] + e[DEC] * 0.2); this.h = t; this.stop += 50; this.put(t, a, 94, MID); this.dead(75);
      const s = this.h; this.put(s, a, 94, MID); this.rec('punto', s, null, s.x, s.y); this.shot(s, 'penalti', 0, 0);
    }

    // ---------- tarjetas, lesiones y cambios ----------
    card(i, x, direct) {
      const id = x.id; this.stop += 20;
      if (!direct) {
        this.yc[id] = (this.yc[id] || 0) + 1; this.st0.yel[i]++; this.RT[x.r] -= 0.2;
        if (this.yc[id] < 2) return this.mark('yel', i, id);
        this.mark('red2', i, id);
      } else this.mark('red', i, id);
      this.st0.red[i]++; this.sendOff(i, x, direct);
    }
    sendOff(i, x, direct) {
      const S = this.S[i], k = S.on.indexOf(x); if (k < 0) return;
      this.RT[x.r] -= 1.3; this.mins[x.id][1] = this.cap; this.reds.push([x.id, direct ? 1 : 0]);
      S.on.splice(k, 1); this.index(); S.red++; S.out.push(x.id);
      if (x.gk) this.needKeeper(i, x); else this.cover(i, x);
      this.refresh();
    }
    // sin portero: entra el suplente por el jugador de campo de menor nivel o se pone uno cualquiera
    needKeeper(i, old) {
      const S = this.S[i]; if (!S.on.length) return;
      const off = S.on.slice().sort((a, b) => N.P(this.st, a.id).ovr - N.P(this.st, b.id).ovr)[0], gk = S.bench.find(b => N.P(this.st, b).pos === 'POR');
      const sw = { slot: off.slot, d: off.d, v: off.v };
      off.slot = 'POR'; off.gk = true; off.d = 0; off.v = MID;
      if (gk != null && S.subs < MAXSUBS) this.doSub(i, off.id, gk, 'POR');
      this.cover(i, sw);
    }
    // si falta un defensa, retrasa su posición el centrocampista más cercano
    cover(i, x) {
      if (x.d > 0.2) return; let b = null, bd = 1e9;
      for (const p of this.S[i].on) { if (p.gk || p.d <= 0.2) continue; const d = (p.d - x.d) * 40 + Math.abs(p.v - x.v) * 0.6; if (d < bd) { bd = d; b = p; } }
      if (b) { b.d = x.d; b.v = x.v; b.slot = x.slot; }
    }
    injury(i, x, by) {
      const id = x.id, S = this.S[i]; this.stop += 60; this.mark('inj', i, id); this.injs.push(id);
      if (this.log) this.say(this.nm(id) + (by ? ' no puede seguir tras la entrada de ' + this.nm(by.id) + '.' : ' se echa la mano al muslo y pide el cambio.'), 'inj', i);
      if (S.subs < MAXSUBS && S.bench.length) return this.doSub(i, id, this.bestFor(i, x.slot), x.slot);
      const k = S.on.indexOf(x); if (k < 0 || S.on.length < 2) return; const px = x.x, py = x.y; S.on.splice(k, 1); this.index(); this.mins[id][1] = this.cap; S.out.push(id);
      if (x.gk) this.needKeeper(i, x); else this.cover(i, x);
      if (this.h === x) { this.h = this.nearest(i, i ? L - px : px, i ? W - py : py); this.put2(this.h, px, py); }
      this.refresh();
    }
    bestFor(i, slot) { return this.S[i].bench.slice().sort((a, b) => N.ovrAt(N.P(this.st, b), slot) - N.ovrAt(N.P(this.st, a), slot))[0]; }
    // cambio: sale outId, entra inId en el puesto slot (por defecto el del que sale)
    doSub(i, outId, inId, slot) {
      const S = this.S[i], x = S.on.find(x => x.id === outId);
      if (!x || inId == null || S.subs >= MAXSUBS || !S.bench.includes(inId)) return false;
      x.id = inId; x.slot = slot || x.slot; x.gk = x.slot === 'POR'; if (this.last === x) this.last = null;
      S.bench = S.bench.filter(b => b !== inId); S.out.push(outId); S.subs++; this.stop += 20;
      this.mins[outId][1] = this.cap; this.enter(x, this.cap); this.mark('sub', i, inId, outId);
      if (this.log) this.say('Cambio en ' + this.tn(i) + ': entra ' + this.nm(inId) + ' por ' + this.nm(outId) + '.', 'sub', i);
      this.refresh();
      return true;
    }
    setTac(i, k, v) { this.S[i].tac[k] = v; this.refresh(); }
    // con el juego parado: lesiones musculares y decisiones del banquillo (las tuyas solo si las dejas en automático)
    bench() {
      for (let i = 0; i < 2; i++) {
        const S = this.S[i];
        if (rnd() < 0.004 && S.on.length > 7) { const x = S.on[Math.floor(rnd() * S.on.length)]; if (!x.gk && rnd() < 1.5 - this.EN[x.r]) this.injury(i, x); }
        if (this.half < 2 || (i === this.user && !this.autoUser)) continue;
        const m = this.min;
        if (i !== this.user && this.turnAt[0] && m >= this.turnAt[0]) {
          const late = this.turnAt[0] > 70, diff = this.sc[i] - this.sc[1 - i] + (this.ko ? this.ko.agg[i] - this.ko.agg[1 - i] : 0);
          const want = diff < 0 ? (late ? 'ata' : 'ofe') : diff > 0 && late ? 'cau' : S.t.tac ? S.t.tac.men : 'equ';
          if (!S.rev || S.rev < this.turnAt[0]) {
            S.rev = this.turnAt[0];
            if (want !== S.tac.men) { S.tac.men = want; if (this.log) this.say(this.tn(i) + (want === 'ata' || want === 'ofe' ? ' adelanta líneas y se vuelca en ataque.' : want === 'cau' ? ' da un paso atrás para proteger el resultado.' : ' vuelve a su plan inicial.'), 'info', i); this.refresh(); }
          }
        }
        const w = this.plan[i][0];
        if (w && m >= w[0]) { this.plan[i].shift(); while (S.subs < w[1] && this.autoSub(i)); }
      }
      if (this.half >= 2 && this.turnAt.length > 1 && this.min >= this.turnAt[1]) this.turnAt.shift();
    }
    // hace el cambio más conveniente: cuentan el cansancio, la tarjeta, la nota y lo que se pierde o gana con el suplente
    autoSub(i) {
      const S = this.S[i]; let best = null, bs = -9;
      for (const x of S.on) {
        if (x.gk || this.mins[x.id][0] > 0) continue; // no se quita a quien acaba de entrar
        const now = N.ovrAt(N.P(this.st, x.id), x.slot) * (0.72 + 0.28 * this.EN[x.r]);
        const why = (1 - this.EN[x.r]) * 12 + (this.yc[x.id] ? 2.5 : 0) + clamp(6.3 - this.RT[x.r], -1.5, 1.5) * 2 + rnd() * 3 + SUBW[x.slot];
        for (const id of S.bench) {
          const p = N.P(this.st, id); if (p.pos === 'POR' || N.posPen(p.pos, x.slot) >= 9) continue;
          const v = N.ovrAt(p, x.slot) * (0.72 + 0.28 * clamp((p.cond || 100) / 100, 0.5, 1)) - now + why;
          if (v > bs) { bs = v; best = [x.id, id]; }
        }
      }
      return !!best && this.doSub(i, best[0], best[1]);
    }

    // ---------- partes, prórroga y penaltis ----------
    scoreTxt() { return this.tn(0) + ' ' + this.sc[0] + '-' + this.sc[1] + ' ' + this.tn(1); }
    needWinner() { return !!this.ko && this.sc[0] + this.ko.agg[0] === this.sc[1] + this.ko.agg[1]; }
    nextHalf(h, txt) {
      if (this.log) this.say(txt, 'end');
      this.half = h; this.t = 0; this.stop = 0; this.min = [0, 45, 90, 105][h - 1];
      if (h < 4) for (const S of this.S) for (const x of S.on) this.EN[x.r] = Math.min(1, this.EN[x.r] + 0.06);
      this.refresh(); this.kickoff(h % 2 ? this.first : 1 - this.first);
    }
    endHalf() {
      const h = this.half; this.c = [];
      if (h === 1) return this.nextHalf(2, 'Descanso. ' + this.scoreTxt() + '.');
      if (h === 2) { if (!this.needWinner()) return this.finish(); this.et = true; return this.nextHalf(3, (this.ko.agg[0] || this.ko.agg[1] ? 'Empate en el global. ' : 'Empate tras los 90 minutos. ') + '¡Habrá prórroga!'); }
      if (h === 3) return this.nextHalf(4, 'Fin de la primera parte de la prórroga. ' + this.scoreTxt() + '.');
      if (!this.needWinner()) return this.finish();
      this.min = 120; this.pens = { k: [0, 0], n: [0, 0], turn: 0, order: [this.shooters(0), this.shooters(1)] };
      if (this.log) this.say('Final de la prórroga. Todo se decide en la tanda de penaltis.', 'end');
    }
    shooters(i) { return this.S[i].on.map(x => x.id).sort((a, b) => N.P(this.st, b).a[REM] - N.P(this.st, a).a[REM]); }
    penStep() {
      const P = this.pens, i = P.turn, order = P.order[i], id = order[P.n[i] % order.length];
      const p = N.P(this.st, id), x = this.gk(1 - i), g = x && N.P(this.st, x.id);
      const ok = rnd() < clamp(0.76 + (p.a[REM] - 12) * 0.012 - ((g ? g.a[POR] : 10) - 12) * 0.012, 0.55, 0.92); P.n[i]++; if (ok) P.k[i]++;
      if (this.log) this.say((ok ? '✔ ' : '✘ ') + this.tn(i) + ': ' + this.nm(id) + (ok ? ' marca.' : ' falla.') + ' (' + P.k[0] + '-' + P.k[1] + ')', ok ? 'pen' : 'miss', i);
      P.turn = 1 - i;
      const [a, b] = P.k, [na, nb] = P.n, reg = na <= 5 && nb <= 5;
      if ((reg && (a > b + (5 - nb) || b > a + (5 - na))) || (na === nb && na >= 5 && a !== b)) {
        this.pen = [a, b]; if (this.log) this.say('¡' + this.tn(a > b ? 0 : 1) + ' gana en la tanda de penaltis (' + a + '-' + b + ')!', 'end'); this.finish();
      }
    }
    finish() {
      if (this.over) return;
      this.over = true; const fin = this.cap;
      for (let i = 0; i < 2; i++) for (const x of this.S[i].on) {
        if (this.mins[x.id][1] == null) this.mins[x.id][1] = fin;
        if (!this.sc[1 - i] && x.d < 0.2) this.RT[x.r] += x.gk ? 0.4 : 0.3; // portería a cero
      }
      const w = this.sc[0] - this.sc[1]; if (w) for (const i of [0, 1]) for (const x of this.S[i].on) this.RT[x.r] += (i ? -w : w) > 0 ? 0.12 : -0.12;
      if (!this.pen && this.log) this.say('Final del partido. ' + this.scoreTxt() + '.', 'end');
    }
    result() {
      const s = this.st0, tot = s.pos[0] + s.pos[1] || 1, p0 = Math.round(s.pos[0] / tot * 100);
      return {
        r: this.sc.slice(), et: this.et ? 1 : 0, pen: this.pen || null, g: this.g, rt: this.rt, mins: this.mins, reds: this.reds, yc: this.yc, injs: this.injs,
        stats: { ...s, pos: [p0, 100 - p0], xg: s.xg.map(x => Math.round(x * 100) / 100) }
      };
    }
  }
  N.Match = Match;

  // ---------- aplicar el resultado ----------
  N.applyResult = (st, f, res, detail) => {
    f.r = res.r; if (res.et) f.et = 1; if (res.pen) f.pen = res.pen;
    f.g = res.g.map(x => [x[0], x[1], x[2], x[3], x[4] || 0]);
    if (f.tie && f.tie[2] !== 1) {
      const ko = N.koContext(st, f);
      const a = res.r[0] + (ko ? ko.agg[0] : 0), b = res.r[1] + (ko ? ko.agg[1] : 0);
      f.win = a > b ? f.h : a < b ? f.a : (res.pen && res.pen[0] > res.pen[1] ? f.h : f.a);
    }
    const nat = N.isNat(f.h);
    const club = !nat;
    const kind = nat ? 'n' : f.c[0] === 'L' && f.c[1] === '-' ? 'l' : f.c[0] === 'C' && f.c[1] === '-' ? 'c' : 'e';
    // estadísticas de jugadores
    for (const id in res.mins) {
      const p = N.P(st, +id); if (!p) continue;
      const [a, b] = res.mins[id]; const m = Math.max(0, (b ?? 90) - a);
      p.s[kind + 'p'] = (p.s[kind + 'p'] || 0) + 1;
      if (nat) { p.ni[0]++; }
      else {
        p.s.pj++; p.s.min += m; p.s.nt += Math.round(clamp(res.rt[id] || 6.3, 3, 10) * 10);
        if (res.yc[id]) { p.s.ta++; p.yc = (p.yc || 0) + 1; if (p.yc >= 5) { p.yc = 0; p.sus = (p.sus || 0) + 1; } }
      }
      p.cond = Math.max(30, (p.cond || 100) - m / 90 * (20 + (20 - p.a[7]) * 0.7));
    }
    for (const [mi, side, sid, aid] of f.g) {
      const p = N.P(st, sid); if (p) { if (nat) p.ni[1]++; else p.s.g++; p.s[kind + 'g'] = (p.s[kind + 'g'] || 0) + 1; }
      if (aid) { const q = N.P(st, aid); if (q && !nat) q.s.as++; }
    }
    if (club) for (const [id, direct] of res.reds) { const p = N.P(st, id); if (p) { p.s.tr++; p.sus = (p.sus || 0) + (direct ? R.int(1, 3) : 1); } }
    for (const id of res.injs) { const p = N.P(st, id); if (p) { const d = R.f() < 0.6 ? R.int(3, 14) : R.f() < 0.8 ? R.int(15, 45) : R.int(46, 160); p.inj = Math.max(p.inj || 0, d); if (p.tid === st.user.club) N.mail(st, { k: 'med', t: 'Lesión: ' + N.name(p), b: N.name(p) + ' estará de baja unos ' + d + ' días.' }); } }
    // sanciones: cumplen partido los sancionados que no jugaron
    if (club) for (const tid of [f.h, f.a]) for (const p of N.squad(st, tid)) if (p.sus > 0 && !res.mins[p.id]) p.sus--;
    if (nat) N.eloUpdate(st, f);
    else N.formAdd(st, f);
    N.onResult(st, f);
    if (detail) {
      const box = { id: f.id, y: f.y, d: f.d, c: f.c, h: f.h, a: f.a, r: f.r, et: f.et, pen: f.pen, g: f.g, stats: res.stats, rt: res.rt, mins: res.mins, ev: detail.ev ? detail.ev.filter(e => e.k !== 'flow' && e.k !== 'foul' && e.k !== 'miss' && e.k !== 'off').map(e => [e.l, e.t, e.k, e.s]) : null, key: detail.key || null, yc: res.yc, reds: res.reds, injs: res.injs };
      st.boxes.unshift(box); if (st.boxes.length > 80) st.boxes.length = 80;
    }
  };
  N.formAdd = (st, f) => {
    const [a, b] = f.r; const h = st.clubs[f.h], w = st.clubs[f.a];
    const push = (c, x) => { c.fm = ((c.fm || '') + x).slice(-6); };
    push(h, a > b ? 'V' : a < b ? 'D' : 'E'); push(w, b > a ? 'V' : b < a ? 'D' : 'E');
  };
  // juega un partido; si participa el usuario se guarda la ficha con la narración
  N.isMine = (st, f) => f.h === st.user.club || f.a === st.user.club || !!st.user.nat && (f.h === st.user.natId || f.a === st.user.natId);
  // lo mínimo para jugar un partido en otro hilo, y cómo jugarlo allí
  N.packMatch = (st, f, seed) => {
    const xi = [f.h, f.a].map(tid => lineup(st, tid)), ps = [];
    for (const X of xi) for (const id of X.xi.map(x => x.id).concat(X.bench)) { const p = N.P(st, id); ps.push({ id, a: p.a, ovr: p.ovr, pos: p.pos, cond: p.cond, f: p.f, l: p.l, o: p.o }); }
    return { f: { h: f.h, a: f.a, neu: f.neu }, xi, ps, ko: N.koContext(st, f), t: [f.h, f.a].map(tid => { const t = N.team(st, tid); return { n: t.n, tac: t.tac }; }), seed };
  };
  N.playPack = k => {
    const st = { pmap: {}, clubs: {}, nats: {} }; for (const p of k.ps) st.pmap[p.id] = p;
    [k.f.h, k.f.a].forEach((tid, i) => { if (N.isNat(tid)) st.nats[tid - N.TID_NAT] = k.t[i]; else st.clubs[tid] = k.t[i]; });
    const g = new Match(st, k.f, { xi: k.xi, ko: k.ko, seed: k.seed }); g.run(); return g.result();
  };
  N.simFixture = (st, f, game, res) => {
    if (f.r) return;
    const mine = N.isMine(st, f);
    if (res && !mine) return N.applyResult(st, f, res, null);
    if (!game) { game = new Match(st, f, { log: mine, user: -1 }); game.run(); }
    N.applyResult(st, f, game.result(), mine ? { ev: game.ev, key: game.key } : null);
  };
})(typeof window !== 'undefined' ? window : globalThis);
