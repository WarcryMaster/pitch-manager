// Motor de partido: simulación rápida (partidos de la IA) y partido narrado minuto a minuto (los tuyos).
(function (G) {
  const N = G.PM, R = N.R, clamp = N.clamp;

  // ---------- frases ----------
  const TX = {
    goal: ['¡GOOOL de {t}! {p} define con frialdad ante {g}.', '¡Gol! {p} remata a la red tras una gran jugada colectiva.', '¡{p} no perdona! Disparo cruzado y adentro.',
      '¡Golazo de {p}! Desde fuera del área, a la escuadra.', '¡Gol de {p}! Aparece en el segundo palo y empuja el balón.', '¡{p} marca! Recorte al defensa y tiro raso junto al poste.',
      '¡Gol de {t}! {p} se adelanta a todos y la mete.', '¡Qué definición de {p}! Vaselina por encima de {g}.'],
    head: ['¡Gol de cabeza de {p}! Se elevó más que nadie.', '¡{p} cabecea a la red un centro medido!', '¡Testarazo de {p} y gol!'],
    save: ['Disparo de {p}... ¡paradón de {g}!', '{p} prueba desde la frontal; {g} atrapa sin problemas.', 'Cabezazo de {p} que detiene {g} en dos tiempos.',
      '{g} saca una mano prodigiosa al remate de {p}.', 'Tiro de {p} al centro de la portería; blocaje de {g}.', '¡Qué parada de {g}! Le gana el mano a mano a {p}.'],
    wide: ['{p} dispara alto, por encima del larguero.', 'Remate desviado de {p}.', '{p} la manda fuera por poco.', 'Intento lejano de {p} que se marcha a la grada.',
      '{p} se queda solo pero su disparo sale rozando el poste.', 'Cabezazo de {p} que se va desviado.'],
    block: ['El disparo de {p} lo bloquea la defensa.', '{p} chuta pero un defensor se interpone.', 'Remate de {p} que rebota en un central.'],
    post: ['¡AL PALO! {p} estrella el balón en la madera.', '¡Larguero! El remate de {p} se estrella en el travesaño.', '¡Uy! El disparo de {p} besa el poste y sale.'],
    foul: ['Falta de {p} sobre {q}.', '{p} derriba a {q}; el árbitro pita falta.', 'Entrada dura de {p} a {q}.', 'Agarrón de {p} a {q} en la medular.'],
    yel: ['Tarjeta amarilla para {p}.', 'Amarilla a {p} por una entrada a destiempo.', 'El árbitro amonesta a {p} por protestar.', 'Amarilla para {p}, que corta una contra con falta.'],
    red2: ['¡Segunda amarilla para {p}! {t} se queda con diez.'],
    red: ['¡Tarjeta roja directa! {p} se va a la calle tras una entrada terrible.', '¡Expulsado {p}! Cortó una ocasión manifiesta de gol.'],
    off: ['Fuera de juego de {p}.', 'Se levanta la bandera: {p} estaba adelantado.'],
    inj: ['{p} se duele y tiene que ser atendido... no puede seguir.', '{p} cae lesionado y pide el cambio.'],
    pen: ['¡Penalti para {t}! Derribo dentro del área sobre {q}.', '¡Penalti! Mano clara de un defensor y el árbitro señala la pena máxima.'],
    pengoal: ['¡{p} transforma el penalti! Engaña a {g}.', '¡Gol de penalti de {p}, ajustado al palo!'],
    penmiss: ['¡{g} detiene el penalti de {p}!', '¡{p} lanza el penalti fuera!'],
    corner: ['Saque de esquina para {t}.', 'Córner a favor de {t} tras un despeje apurado.'],
    flow: ['{t} mueve el balón con paciencia en campo propio.', 'Fase de dominio de {t}.', '{p} intenta un pase largo que no encuentra destinatario.',
      'Presión de {t} que obliga a rifar el balón.', 'El partido está trabado en el centro del campo.', '{p} conduce por la banda pero le cierran el paso.',
      'Buena combinación de {t} que termina en nada.', '{p} pide calma a sus compañeros.', 'Robo de {p} en la medular y salida rápida de {t}.',
      '{t} busca a {p} en profundidad, pero el pase es largo.', 'Centro de {p} que despeja la defensa.']
  };
  const tx = (k, o) => R.pick(TX[k]).replace(/\{(\w)\}/g, (m, c) => o[c] ?? '');

  // ---------- preparación de un lado ----------
  const MAXSUBS = 5, PENSH = 0.08;
  // a quién se suele cambiar: más a los de ataque, poco a los centrales
  const SUBW = { DFC: -5, LD: -1, LI: -1, MCD: 0, MC: 1, MCO: 3, ED: 4, EI: 4, DC: 3 };
  function side(st, tid, f, userTac) {
    const t = N.team(st, tid);
    const L = N.pickXI(st, tid, { rotate: !N.isNat(tid) && tid !== st.user.club });
    const tac = { ...(t.tac || { men: 'equ', press: 'media', tempo: 'normal' }) };
    return { tid, t, form: L.form, on: L.xi.map(x => ({ id: x.id, slot: x.slot })), bench: L.bench.slice(), out: [], tac, subs: 0, red: 0 };
  }

  // ---------- partido ----------
  class Match {
    constructor(st, f, opt) {
      opt = opt || {};
      this.st = st; this.f = f; this.log = opt.log ? [] : null;
      this.S = [side(st, f.h, f), side(st, f.a, f)];
      this.ko = N.koContext(st, f);
      this.min = 0; this.sc = [0, 0]; this.over = false; this.half = 1; this.added = [R.int(1, 4), R.int(2, 6)];
      this.st0 = { sh: [0, 0], sot: [0, 0], cor: [0, 0], fou: [0, 0], yel: [0, 0], red: [0, 0], off: [0, 0], pos: [0, 0], xg: [0, 0] };
      this.en = {}; this.rt = {}; this.mins = {}; this.yc = {}; this.ev = []; this.g = []; this.key = [];
      this.user = opt.user != null ? opt.user : -1; // lado del usuario (0 local, 1 visitante) o -1
      this.autoUser = opt.autoUser !== false;
      for (const S of this.S) for (const x of S.on) this.enter(x.id, 0);
      // plan de cambios de cada banquillo: tres ventanas en la segunda parte, [minuto, cambios que lleva hechos al acabarla]
      this.plan = this.S.map(() => { const n = R.f() < 0.15 ? 3 : R.f() < 0.5 ? 4 : 5; return [[R.int(54, 64), R.int(1, 2)], [R.int(66, 74), 3], [R.int(76, 86), n]]; });
      this.refresh();
      const nm = i => N.tname(st, this.S[i].tid);
      this.say(0, 'Arranca el partido entre ' + nm(0) + ' y ' + nm(1) + (f.neu ? ' en campo neutral.' : ' en el estadio de ' + nm(0) + '.'), 'info');
    }
    get P() { return id => N.P(this.st, id); }
    enter(id, m) { const p = N.P(this.st, id); this.en[id] = clamp((p.cond || 100) / 100, 0.5, 1); this.rt[id] = this.rt[id] ?? 6.3; this.mins[id] = this.mins[id] ?? [m, null]; }
    // minuto como se lee en un marcador: 45+2, 90+4
    lab(m) { return this.half === 1 && m > 45 ? '45+' + (m - 45) : this.half === 2 && m > 90 ? '90+' + (m - 90) : '' + m; }
    // suceso clave para el resumen: [minuto, tipo, lado, id, nombre, id2, nombre2] (id2: asistente o jugador que sale)
    mark(k, i, id, id2) { const e = [this.lab(this.min), k, i, id, this.nm(id)]; if (id2) e.push(id2, this.nm(id2)); this.key.push(e); }
    say(m, t, k, s) { const e = { m, l: this.lab(m), t, k: k || 'info', s: s ?? -1, sc: this.sc.slice() }; this.ev.push(e); if (this.log) this.log.push(e); }
    nm(id) { return N.short(N.P(this.st, id)); }
    gk(i) { const x = this.S[i].on.find(x => x.slot === 'POR') || this.S[i].on[0]; return x ? x.id : null; }
    refresh() {
      const fat = p => 0.72 + 0.28 * (this.en[p.id] ?? 1);
      this.rat = this.S.map(S => N.lineupRatings(this.st, S.on, fat));
      const neu = !!this.f.neu;
      const o = i => ({ home: i === 0 && !neu, neutral: neu, menA: this.S[i].tac.men, menB: this.S[1 - i].tac.men, pressA: this.S[i].tac.press, pressB: this.S[1 - i].tac.press, tempoA: this.S[i].tac.tempo, tempoB: this.S[1 - i].tac.tempo });
      this.lam = [0, 1].map(i => N.xgFor(this.rat[i], this.rat[1 - i], o(i)) * (1 - 0.22 * this.S[i].red) * (1 + 0.12 * this.S[1 - i].red));
      const m0 = Math.pow(this.rat[0].mid, 2), m1 = Math.pow(this.rat[1].mid, 2);
      this.posH = clamp(m0 / (m0 + m1) + (this.S[0].tac.men === 'ata' ? 0.04 : 0) - (this.S[1].tac.men === 'ata' ? 0.04 : 0), 0.25, 0.75);
    }
    // elige un jugador del lado i según pesos por puesto
    pick(i, kind, excl) {
      const W = {
        shot: { DC: 6.5, ED: 4.5, EI: 4.5, MCO: 4.5, MC: 2.4, MCD: 0.8, LD: 0.8, LI: 0.8, DFC: 0.7, POR: 0 },
        head: { DC: 8, DFC: 4, MCD: 1, MC: 1, ED: 1, EI: 1, MCO: 1, LD: 0.6, LI: 0.6, POR: 0 },
        ast: { MCO: 7, ED: 6, EI: 6, MC: 5, LD: 3, LI: 3, DC: 3, MCD: 2, DFC: 0.6, POR: 0.1 },
        foul: { MCD: 5, DFC: 5, MC: 3, LD: 3, LI: 3, DC: 2, ED: 1.5, EI: 1.5, MCO: 1.5, POR: 0.1 },
        any: { POR: 0.2, DFC: 2, LD: 2, LI: 2, MCD: 3, MC: 4, MCO: 4, ED: 4, EI: 4, DC: 4 }
      }[kind];
      const c = this.S[i].on.filter(x => x.id !== excl);
      if (!c.length) return null;
      const at = kind === 'shot' ? 0 : kind === 'head' ? 3 : kind === 'ast' ? 1 : -1;
      return R.wpick(c, x => (W[x.slot] || 1) * (at >= 0 ? Math.pow(N.P(this.st, x.id).a[at] / 12, 2) : 1)).id;
    }
    // minuto de juego
    step() {
      if (this.over) return;
      const st = this.st;
      if (this.pens) return this.penStep();
      this.min++;
      const m = this.min;
      // fatiga
      for (const S of this.S) for (const x of S.on) {
        const p = N.P(st, x.id); const press = S.tac.press === 'alta' ? 1.3 : S.tac.press === 'baja' ? 0.85 : 1;
        this.en[x.id] = Math.max(0.15, this.en[x.id] - 0.0042 * (1.3 - p.a[7] / 20) * press * (x.slot === 'POR' ? 0.3 : 1));
      }
      if (m % 5 === 0) this.refresh();
      this.st0.pos[0] += this.posH; this.st0.pos[1] += 1 - this.posH;
      let any = false;
      for (const i of [0, 1]) {
        // los goles esperados se reparten entre todos los minutos, descuento incluido; PENSH es la parte que llega de penalti
        const rate = this.lam[i] * (1 - PENSH) / (this.half <= 2 ? 90 + this.added[0] + this.added[1] : 90) / 0.105;
        if (R.f() < rate) { this.shot(i); any = true; }
      }
      // faltas, tarjetas, fueras de juego, lesiones
      for (const i of [0, 1]) {
        if (R.f() < 0.13) {
          const p = this.pick(i, 'foul'); const q = this.pick(1 - i, 'any'); if (!p || !q) continue;
          this.st0.fou[i]++;
          if (R.f() < 0.0105) { this.penalty(1 - i, q); any = true; continue; }
          const r = R.f();
          // quien ya tiene amarilla mide más las entradas
          if (r < (this.yc[p] ? 0.058 : 0.13)) this.card(i, p, false);
          else if (r > 0.997) this.card(i, p, true);
          else if (this.log && R.f() < 0.35) this.say(m, tx('foul', { p: this.nm(p), q: this.nm(q) }), 'foul', i);
          any = true;
        }
        if (R.f() < 0.022) { const p = this.pick(i, 'shot'); this.st0.off[i]++; if (this.log && R.f() < 0.5) this.say(m, tx('off', { p: this.nm(p) }), 'flow', i); }
        if (R.f() < 0.0012) { const x = R.pick(this.S[i].on); if (x && x.slot !== 'POR') this.injury(i, x.id); }
      }
      if (!any && this.log && R.f() < 0.11) {
        const i = R.f() < this.posH ? 0 : 1; const p = this.pick(i, 'any');
        this.say(m, tx('flow', { t: N.tname(st, this.S[i].tid), p: p ? this.nm(p) : '' }), 'flow', i);
      }
      this.ai(m);
      // descanso y final
      if (m === 45 + this.added[0] && this.half === 1) { this.half = 2; this.min = 45; this.say(45, 'Descanso. ' + this.scoreTxt() + '.', 'end'); this.halftime(); }
      else if (this.half === 2 && m === 90 + this.added[1]) this.endRegular();
      else if (this.half === 3 && m === 105) { this.half = 4; this.say(105, 'Fin de la primera parte de la prórroga. ' + this.scoreTxt() + '.', 'end'); }
      else if (this.half === 4 && m === 120) this.endExtra();
    }
    scoreTxt() { return N.tname(this.st, this.S[0].tid) + ' ' + this.sc[0] + '-' + this.sc[1] + ' ' + N.tname(this.st, this.S[1].tid); }
    halftime() { for (const S of this.S) for (const x of S.on) this.en[x.id] = Math.min(1, this.en[x.id] + 0.06); this.refresh(); }
    needWinner() {
      if (!this.ko) return false;
      return this.sc[0] + this.ko.agg[0] === this.sc[1] + this.ko.agg[1];
    }
    endRegular() {
      if (this.needWinner()) {
        this.half = 3; this.min = 90; this.et = true; this.halftime();
        this.say(90, (this.ko.agg[0] || this.ko.agg[1] ? 'Empate en el global. ' : 'Empate tras los 90 minutos. ') + '¡Habrá prórroga!', 'end');
      } else this.finish();
    }
    endExtra() {
      if (this.needWinner()) { this.pens = { k: [0, 0], n: [0, 0], turn: 0, order: [this.shooters(0), this.shooters(1)] }; this.say(120, 'Final de la prórroga. Todo se decide en la tanda de penaltis.', 'end'); }
      else this.finish();
    }
    shooters(i) { return this.S[i].on.map(x => x.id).sort((a, b) => N.P(this.st, b).a[0] - N.P(this.st, a).a[0]); }
    penStep() {
      const P = this.pens; const i = P.turn;
      const order = P.order[i]; const id = order[P.n[i] % order.length];
      const p = N.P(this.st, id), g = N.P(this.st, this.gk(1 - i));
      const prob = clamp(0.76 + (p.a[0] - 12) * 0.012 - ((g ? g.a[10] : 10) - 12) * 0.012, 0.55, 0.92);
      const ok = R.f() < prob; P.n[i]++; if (ok) P.k[i]++;
      this.say(120, (ok ? '✔ ' : '✘ ') + N.tname(this.st, this.S[i].tid) + ': ' + this.nm(id) + (ok ? ' marca.' : ' falla.') + ' (' + P.k[0] + '-' + P.k[1] + ')', ok ? 'pen' : 'flow', i);
      P.turn = 1 - i;
      const [a, b] = P.k, [na, nb] = P.n;
      const reg = na <= 5 && nb <= 5;
      const done = (reg && (a > b + (5 - nb) || b > a + (5 - na))) || (na === nb && na >= 5 && a !== b);
      if (done) { this.pen = [a, b]; this.say(120, '¡' + N.tname(this.st, this.S[a > b ? 0 : 1].tid) + ' gana en la tanda de penaltis (' + a + '-' + b + ')!', 'end'); this.finish(); }
    }
    shot(i) {
      const st = this.st, m = this.min;
      const head = R.f() < 0.22;
      const sid = this.pick(i, head ? 'head' : 'shot'); if (!sid) return;
      const p = N.P(st, sid), gid = this.gk(1 - i), g = gid ? N.P(st, gid) : null;
      this.st0.sh[i]++;
      let q = clamp(0.105 * -Math.log(R.f() || 0.01), 0.015, 0.75);
      this.st0.xg[i] += q;
      const skill = head ? p.a[3] : p.a[0];
      const pr = clamp(q * Math.exp((skill - 12) * 0.045 - ((g ? g.a[10] : 8) - 12) * 0.045), 0.01, 0.85);
      const o = { p: this.nm(sid), g: g ? this.nm(gid) : 'el portero', t: N.tname(st, this.S[i].tid) };
      const r = R.f();
      if (r < pr) {
        this.st0.sot[i]++;
        const aid = R.f() < 0.72 ? this.pick(i, 'ast', sid) : null;
        this.goal(i, sid, aid, head ? 'head' : 'goal');
      } else {
        const r2 = R.f();
        if (r2 < 0.38) { this.st0.sot[i]++; if (gid) this.rt[gid] += 0.12; this.say(m, tx('save', o), 'chance', i); if (R.f() < 0.35) this.corner(i); }
        else if (r2 < 0.43) { this.say(m, tx('post', o), 'chance', i); }
        else if (r2 < 0.65) { this.say(m, tx('block', o), 'flow', i); if (R.f() < 0.4) this.corner(i); }
        else this.say(m, tx('wide', o), 'flow', i);
      }
    }
    corner(i) { this.st0.cor[i]++; if (this.log && R.f() < 0.4) this.say(this.min, tx('corner', { t: N.tname(this.st, this.S[i].tid) }), 'flow', i); }
    goal(i, sid, aid, kind, pen) {
      this.sc[i]++;
      this.g.push([this.min, i, sid, aid || 0, pen ? 1 : 0]);
      this.mark(pen ? 'pgoal' : 'goal', i, sid, aid);
      this.rt[sid] += 1.0; if (aid) this.rt[aid] += 0.6;
      const gid = this.gk(1 - i); if (gid) this.rt[gid] -= 0.35;
      for (const x of this.S[1 - i].on) if (['DFC', 'LD', 'LI'].includes(x.slot)) this.rt[x.id] -= 0.12;
      const o = { p: this.nm(sid), g: gid ? this.nm(gid) : 'el portero', t: N.tname(this.st, this.S[i].tid) };
      const t = pen ? tx('pengoal', o) : tx(kind, o) + (aid ? ' Asistencia de ' + this.nm(aid) + '.' : '');
      this.say(this.min, t + ' ' + this.sc[0] + '-' + this.sc[1], 'goal', i);
    }
    penalty(i, q) {
      const st = this.st; const sid = this.S[i].on.map(x => x.id).sort((a, b) => N.P(st, b).a[0] - N.P(st, a).a[0])[0];
      this.say(this.min, tx('pen', { t: N.tname(st, this.S[i].tid), q: this.nm(q) }), 'chance', i);
      this.st0.sh[i]++; this.st0.xg[i] += 0.76;
      const gid = this.gk(1 - i), g = gid ? N.P(st, gid) : null;
      const pr = clamp(0.78 + (N.P(st, sid).a[0] - 12) * 0.012 - ((g ? g.a[10] : 8) - 12) * 0.012, 0.55, 0.93);
      if (R.f() < pr) { this.st0.sot[i]++; this.goal(i, sid, null, 'goal', true); }
      else { if (gid) this.rt[gid] += 0.6; this.rt[sid] -= 0.5; this.mark('pmiss', i, sid); this.say(this.min, tx('penmiss', { p: this.nm(sid), g: gid ? this.nm(gid) : 'el portero' }), 'chance', i); }
    }
    card(i, id, red) {
      const o = { p: this.nm(id), t: N.tname(this.st, this.S[i].tid) };
      if (!red) {
        this.yc[id] = (this.yc[id] || 0) + 1; this.st0.yel[i]++; this.rt[id] -= 0.2;
        if (this.yc[id] >= 2) { this.st0.red[i]++; this.mark('red2', i, id); this.say(this.min, tx('red2', o), 'red', i); return this.sendOff(i, id); }
        this.mark('yel', i, id); this.say(this.min, tx('yel', o), 'yel', i);
      } else { this.st0.red[i]++; this.mark('red', i, id); this.say(this.min, tx('red', o), 'red', i); this.sendOff(i, id, true); }
    }
    sendOff(i, id, direct) {
      const S = this.S[i]; const k = S.on.findIndex(x => x.id === id); if (k < 0) return;
      this.rt[id] -= 1.3; this.mins[id][1] = this.min; (this.reds || (this.reds = [])).push([id, direct ? 1 : 0]);
      const wasGk = S.on[k].slot === 'POR';
      S.on.splice(k, 1); S.red++; S.out.push(id);
      if (wasGk) { // entra el portero suplente por un jugador de campo
        const gk = S.bench.find(b => N.P(this.st, b).pos === 'POR');
        if (gk && S.subs < MAXSUBS && S.on.length) { const off = S.on.filter(x => x.slot !== 'POR').sort((a, b) => N.P(this.st, a.id).ovr - N.P(this.st, b.id).ovr)[0]; this.doSub(i, off.id, gk, 'POR'); }
        else if (S.on.length) S.on[0].slot = 'POR';
      }
      this.refresh();
    }
    injury(i, id) {
      this.mark('inj', i, id); this.say(this.min, tx('inj', { p: this.nm(id) }), 'inj', i);
      (this.injs || (this.injs = [])).push(id);
      const S = this.S[i];
      if (S.subs < MAXSUBS && S.bench.length) { const x = S.on.find(x => x.id === id); this.doSub(i, id, this.bestFor(i, x.slot), x.slot); }
      else { const k = S.on.findIndex(x => x.id === id); S.on.splice(k, 1); this.mins[id][1] = this.min; S.out.push(id); this.refresh(); }
    }
    bestFor(i, slot) {
      const S = this.S[i];
      return S.bench.slice().sort((a, b) => N.ovrAt(N.P(this.st, b), slot) - N.ovrAt(N.P(this.st, a), slot))[0];
    }
    // cambio: sale outId, entra inId en el puesto slot (por defecto el del que sale)
    doSub(i, outId, inId, slot) {
      const S = this.S[i]; const k = S.on.findIndex(x => x.id === outId);
      if (k < 0 || inId == null || S.subs >= MAXSUBS || !S.bench.includes(inId)) return false;
      slot = slot || S.on[k].slot;
      S.on[k] = { id: inId, slot }; S.bench = S.bench.filter(b => b !== inId); S.out.push(outId); S.subs++;
      this.mins[outId][1] = this.min; this.enter(inId, this.min);
      this.mark('sub', i, inId, outId);
      this.say(this.min, 'Cambio en ' + N.tname(this.st, S.tid) + ': entra ' + this.nm(inId) + ' por ' + this.nm(outId) + '.', 'sub', i);
      this.refresh();
      return true;
    }
    setTac(i, k, v) { this.S[i].tac[k] = v; this.refresh(); }
    // decisiones de la IA (y del usuario si deja los cambios en automático)
    ai(m) {
      for (const i of [0, 1]) {
        if (i === this.user && !this.autoUser) continue;
        const S = this.S[i];
        const diff = this.sc[i] - this.sc[1 - i] + (this.ko ? this.ko.agg[i] - this.ko.agg[1 - i] : 0);
        if (i !== this.user && (m === 65 || m === 78)) {
          const want = diff < 0 ? (m === 78 ? 'ata' : 'ofe') : diff > 0 && m === 78 ? 'cau' : S.t.tac ? S.t.tac.men : 'equ';
          if (want !== S.tac.men) { S.tac.men = want; if (this.log) this.say(m, N.tname(this.st, S.tid) + (want === 'ata' || want === 'ofe' ? ' se vuelca en ataque.' : ' da un paso atrás para proteger el resultado.'), 'info', i); this.refresh(); }
        }
        const w = this.plan[i][0];
        if (w && this.half >= 2 && m >= w[0]) { this.plan[i].shift(); while (S.subs < w[1] && this.autoSub(i)); }
      }
    }
    // hace el cambio más conveniente: cuentan el cansancio, la tarjeta, la nota y lo que se pierde o gana con el suplente
    autoSub(i) {
      const S = this.S[i]; let best = null, bs = -9;
      for (const x of S.on) {
        if (x.slot === 'POR' || this.mins[x.id][0] > 0) continue; // no se quita a quien acaba de entrar
        const now = N.ovrAt(N.P(this.st, x.id), x.slot) * (0.72 + 0.28 * this.en[x.id]);
        const why = (1 - this.en[x.id]) * 12 + (this.yc[x.id] ? 2.5 : 0) + clamp(6.3 - this.rt[x.id], -1.5, 1.5) * 2 + R.f() * 3 + SUBW[x.slot];
        for (const id of S.bench) {
          const p = N.P(this.st, id); if (p.pos === 'POR' || N.posPen(p.pos, x.slot) >= 9) continue;
          const v = N.ovrAt(p, x.slot) * (0.72 + 0.28 * clamp((p.cond || 100) / 100, 0.5, 1)) - now + why;
          if (v > bs) { bs = v; best = [x.id, id]; }
        }
      }
      return !!best && this.doSub(i, best[0], best[1]);
    }
    finish() {
      if (this.over) return;
      this.over = true;
      const s = this.sc; const fin = this.min;
      for (const S of this.S) for (const x of S.on) if (this.mins[x.id][1] == null) this.mins[x.id][1] = fin;
      if (!this.pen) this.say(fin, 'Final del partido. ' + this.scoreTxt() + '.', 'end');
    }
    run() { let guard = 0; while (!this.over && guard++ < 400) this.step(); }
    result() {
      const tot = this.st0.pos[0] + this.st0.pos[1] || 1;
      return {
        r: this.sc.slice(), et: this.et ? 1 : 0, pen: this.pen || null, g: this.g, rt: this.rt, mins: this.mins, reds: this.reds || [], yc: this.yc, injs: this.injs || [],
        stats: { ...this.st0, pos: [Math.round(this.st0.pos[0] / tot * 100), Math.round(this.st0.pos[1] / tot * 100)], xg: this.st0.xg.map(x => Math.round(x * 100) / 100) },
        sides: this.S.map(S => ({ tid: S.tid, xi: S.on.map(x => x.id).concat(S.out) }))
      };
    }
  }
  N.Match = Match;

  // ---------- simulación rápida ----------
  N.quickResult = (st, f) => {
    const S = [side(st, f.h, f), side(st, f.a, f)];
    const rat = S.map(s => N.lineupRatings(st, s.on));
    const neu = !!f.neu;
    const lam = [0, 1].map(i => N.xgFor(rat[i], rat[1 - i], { home: i === 0 && !neu, neutral: neu, menA: S[i].tac.men, menB: S[1 - i].tac.men, pressA: S[i].tac.press, pressB: S[1 - i].tac.press }));
    const sc = [R.poisson(lam[0]), R.poisson(lam[1])];
    const ko = N.koContext(st, f);
    let et = 0, pen = null;
    const g = [];
    const scorer = (i, x) => {
      const on = S[i].on; const w = { DC: 6.5, ED: 4.5, EI: 4.5, MCO: 4.5, MC: 2.4, MCD: 0.9, LD: 0.8, LI: 0.8, DFC: 1.1, POR: 0 };
      const sid = R.wpick(on, y => (w[y.slot] || 1) * Math.pow(N.P(st, y.id).a[0] / 12, 1.6)).id;
      const aw = { MCO: 7, ED: 6, EI: 6, MC: 5, LD: 3, LI: 3, DC: 3, MCD: 2, DFC: 0.6, POR: 0.1 };
      const aid = R.f() < 0.72 ? R.wpick(on.filter(y => y.id !== sid), y => (aw[y.slot] || 1) * Math.pow(N.P(st, y.id).a[1] / 12, 2)).id : 0;
      g.push([x, i, sid, aid, R.f() < 0.08 ? 1 : 0]);
    };
    const mins = (n, a, b) => Array.from({ length: n }, () => R.int(a, b));
    for (const i of [0, 1]) for (const m of mins(sc[i], 1, 90)) scorer(i, m);
    if (ko && sc[0] + ko.agg[0] === sc[1] + ko.agg[1]) {
      et = 1;
      const e = [R.poisson(lam[0] / 3), R.poisson(lam[1] / 3)];
      for (const i of [0, 1]) for (const m of mins(e[i], 91, 120)) scorer(i, m);
      sc[0] += e[0]; sc[1] += e[1];
      if (sc[0] + ko.agg[0] === sc[1] + ko.agg[1]) {
        let a = 0, b = 0; for (let k = 0; k < 5; k++) { if (R.f() < 0.76) a++; if (R.f() < 0.76) b++; }
        while (a === b) { if (R.f() < 0.75) a++; if (R.f() < 0.75) b++; }
        pen = [a, b];
      }
    }
    g.sort((x, y) => x[0] - y[0]);
    // valoraciones, minutos, tarjetas y lesiones
    const rt = {}, mn = {}, yc = {}, reds = [], injs = [];
    for (const i of [0, 1]) {
      const on = S[i].on.slice();
      for (const x of on) { rt[x.id] = 6.3 + R.gauss() * 0.45; mn[x.id] = [0, 90]; }
      // cambios
      const nsub = Math.min(S[i].bench.length, R.int(2, 5));
      const outs = on.filter(x => x.slot !== 'POR').sort(() => R.f() - 0.5).slice(0, nsub);
      outs.forEach((x, k) => {
        const inn = S[i].bench.filter(b => N.P(st, b).pos !== 'POR')[k]; if (inn == null) return;
        const m = R.int(55, 85); mn[x.id][1] = m; mn[inn] = [m, 90]; rt[inn] = 6.2 + R.gauss() * 0.35;
      });
      for (const id in mn) {
        const p = N.P(st, id); if (!p || p.tid !== S[i].tid && !N.isNat(S[i].tid)) { /* convocado */ }
        if (R.f() < 0.11) yc[id] = 1;
        if (R.f() < 0.0035) reds.push([+id, 1]);
        if (R.f() < 0.012) injs.push(+id);
      }
      const ownGk = on.find(x => x.slot === 'POR'); const conc = sc[1 - i];
      if (ownGk) rt[ownGk.id] += conc === 0 ? 0.6 : -0.3 * conc + 0.2;
      for (const x of on) if (['DFC', 'LD', 'LI'].includes(x.slot)) rt[x.id] += conc === 0 ? 0.3 : -0.12 * conc;
    }
    for (const [m, i, sid, aid] of g) { rt[sid] = (rt[sid] || 6.3) + 1; if (aid) rt[aid] = (rt[aid] || 6.3) + 0.6; }
    for (const [id] of reds) rt[id] -= 1.3;
    const sh = [0, 1].map(i => Math.max(sc[i] + R.int(1, 3), Math.round(lam[i] / 0.105 + R.gauss() * 2)));
    const sot = [0, 1].map(i => Math.min(sh[i], sc[i] + R.int(0, Math.max(1, Math.round(sh[i] * 0.3)))));
    const pos0 = clamp(Math.round(100 * Math.pow(rat[0].mid, 2) / (Math.pow(rat[0].mid, 2) + Math.pow(rat[1].mid, 2)) + R.gauss() * 3), 25, 75);
    return { r: sc, et, pen, g, rt, mins: mn, reds, yc, injs, stats: { sh, sot, pos: [pos0, 100 - pos0], xg: lam.map(x => Math.round(x * 100) / 100), cor: [R.int(1, 9), R.int(1, 8)], fou: [R.int(6, 16), R.int(6, 16)], yel: [0, 0], red: [0, 0] }, sides: S.map(s => ({ tid: s.tid, xi: Object.keys(mn).map(Number).filter(id => s.on.some(x => x.id === id) || s.bench.includes(id)) })) };
  };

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
      const box = { id: f.id, y: f.y, d: f.d, c: f.c, h: f.h, a: f.a, r: f.r, et: f.et, pen: f.pen, g: f.g, stats: res.stats, rt: res.rt, mins: res.mins, ev: detail.ev ? detail.ev.filter(e => e.k !== 'flow').map(e => [e.l, e.t, e.k, e.s]) : null, key: detail.key || null, yc: res.yc, reds: res.reds, injs: res.injs };
      st.boxes.unshift(box); if (st.boxes.length > 80) st.boxes.length = 80;
    }
  };
  N.formAdd = (st, f) => {
    const [a, b] = f.r; const h = st.clubs[f.h], w = st.clubs[f.a];
    const push = (c, x) => { c.fm = ((c.fm || '') + x).slice(-6); };
    push(h, a > b ? 'V' : a < b ? 'D' : 'E'); push(w, b > a ? 'V' : b < a ? 'D' : 'E');
  };
  // simula un partido: detallado si participa el usuario
  N.simFixture = (st, f, game) => {
    if (f.r) return;
    const mine = f.h === st.user.club || f.a === st.user.club || (st.user.nat && (f.h === st.user.natId || f.a === st.user.natId));
    if (game) { N.applyResult(st, f, game.result(), { ev: game.ev, key: game.key }); return; }
    if (mine) { const g = new Match(st, f, { log: false, user: -1 }); g.run(); N.applyResult(st, f, g.result(), { ev: g.ev, key: g.key }); return; }
    N.applyResult(st, f, N.quickResult(st, f));
  };
})(typeof window !== 'undefined' ? window : globalThis);
