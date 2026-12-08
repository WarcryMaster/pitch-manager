// Narración: convierte en frases las acciones que el motor ha anotado. No inventa nada: cada nombre, zona, distancia y
// desenlace sale de la jugada que se acaba de jugar. El azar de las palabras es propio y no toca el del partido.
(function (G) {
  const N = G.PM, MID = 34;

  // elige una forma de decirlo
  const pick = (m, a) => { m.vs = Math.imul((m.vs || 1) ^ (m.vs >>> 13 || 0), 1540483477) + 12345 | 0; return a[(m.vs >>> 8) % a.length]; };
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const inBox = (u, v) => u >= 88.5 && v >= 13.85 && v <= 54.15;
  const side = v => v < 14 ? 'izquierda' : v > 54 ? 'derecha' : '';
  const mts = d => { const n = Math.max(1, Math.round(d)); return n + (n === 1 ? ' metro' : ' metros'); };
  // zona del campo vista por el que ataca
  N.zoneName = (u, v) => {
    const s = side(v);
    if (inBox(u, v)) return 'dentro del área';
    if (s) return (u > 88 ? 'cerca del córner, en la ' : u > 52.5 ? 'en la banda ' : 'en su campo, en la banda ') + s;
    if (u > 80 && Math.abs(v - MID) < 13) return 'en la frontal del área';
    return u > 70 ? 'en tres cuartos' : u > 57 ? 'en campo contrario' : u > 47 ? 'en el centro del campo' : u > 18 ? 'en su campo' : 'junto a su área';
  };

  // frase de cada acción, sin el sujeto. o: dónde estaba el balón antes
  function verb(m, r, o) {
    const q = r.q ? m.nm(r.q) : '';
    switch (r.k) {
      case 'saque': return pick(m, ['saca de centro', 'pone el balón en juego desde el centro']);
      case 'banda': return 'saca de banda';
      case 'puerta': return 'saca de puerta';
      case 'libre': return 'pone el balón en juego';
      case 'pase': {
        const d = Math.abs(r.n), s = side(r.v), dv = o ? Math.abs(r.v - o.v) : 0;
        if (inBox(r.u, r.v) && !(o && inBox(o.u, o.v))) return pick(m, ['la mete en el área para ', 'encuentra dentro del área a ']) + q;
        if (dv > 30) return 'cambia el juego' + (s ? ' a la ' + s : '') + ' para ' + q;
        if (r.n < 0) return pick(m, ['retrasa para ', 'juega atrás con ', 'la devuelve atrás a ']) + q;
        if (d > 27) return pick(m, ['juega en largo para ', 'conecta en largo con ', 'pone un balón largo a ']) + q;
        if (s && o && !side(o.v)) return 'abre a la ' + s + ' para ' + q;
        if (r.u > 80 && Math.abs(r.v - MID) < 13 && o && o.u < 78) return 'la pone en la frontal para ' + q;
        if (r.u > 52.5 && o && o.u < 50 && d > 12) return 'supera el centro del campo con un pase a ' + q;
        return pick(m, d < 12 ? ['toca en corto para ', 'combina con ', 'la cede a '] : ['pasa a ', 'encuentra a ', 'juega con ']) + q;
      }
      case 'hueco': return pick(m, ['filtra un pase a la espalda de la defensa para ', 'mete un pase al hueco para ']) + q;
      case 'conduce': return inBox(r.u, r.v) && o && !inBox(o.u, o.v) ? 'avanza y entra en el área' : pick(m, ['avanza ', 'conduce ']) + mts(r.n);
      case 'regate': return pick(m, ['regatea a ', 'se va de ', 'supera a ']) + q + (inBox(r.u, r.v) && o && !inBox(o.u, o.v) ? ' para entrar en el área' : '');
      case 'centro': return 'centra desde la ' + (r.v < MID ? 'izquierda' : 'derecha') + (r.n ? ', casi en la línea de fondo' : '');
      case 'llega': return q ? (r.n ? 'se anticipa a ' : 'gana el salto a ') + q : 'llega al remate';
      case 'mal': return 'busca a ' + q + ', pero el pase queda dividido';
      case 'despeje': return r.s === 'POR' ? 'golpea en largo' : 'despeja';
      case 'rechace': return r.n ? 'despeja por la banda' : 'despeja el balón';
      case 'suelto': return pick(m, ['se hace con el balón suelto', 'llega antes al balón suelto']);
      case 'corner': return 'saca el córner desde la ' + (r.n < 0 ? 'izquierda' : 'derecha');
      case 'cornerCorto': return 'saca el córner en corto para ' + q;
      case 'faltaLat': return 'cuelga la falta al área';
      case 'golpeo': return 'lanza la falta directa';
      case 'punto': return 'se prepara desde el punto de penalti';
    }
    return '';
  }
  const PASS = { pase: 1, hueco: 1, cornerCorto: 1 };
  // acciones que solo dicen quién tiene el balón: ya se contaron al final de la jugada anterior
  const MUTE = { corte: 1, robo: 1, porteria: 1, recoge: 1 };
  const FROM = { saque: 'desde el saque de centro', banda: 'tras el saque de banda', puerta: 'desde el saque de puerta', libre: 'tras la falta', corte: 'tras el robo', robo: 'tras el robo', porteria: 'desde su portero', recoge: 'tras recoger el balón suelto', suelto: 'tras recoger el balón suelto' };

  // une las acciones en frases: «A toca para B, que regatea a C y centra desde la derecha»
  function Story(m) {
    const runs = []; let obj = 0; // obj: el último que ha recibido el balón
    this.add = (p, v, q) => {
      if (!v) return; const l = runs[runs.length - 1];
      if (l && l.p === p && p) l.v.push(v); else runs.push({ p, v: [v], que: !!l && obj === p && !!p });
      obj = q || 0;
    };
    this.text = () => {
      let out = '', n = 0;
      for (const r of runs) {
        const v = r.v.length > 1 ? r.v.slice(0, -1).join(', ') + ' y ' + r.v[r.v.length - 1] : r.v[0];
        if (r.que && n < 2) { out += ', que ' + v; n++; } else { out += (out ? '. ' : '') + (r.p ? m.nm(r.p) + ' ' : '') + v; n = 0; }
      }
      return out;
    };
  }

  const corner = (y, z) => {
    const a = Math.abs(y), s = y < 0 ? 'izquierdo' : 'derecho';
    if (a > 2.7 && z > 1.8) return 'por la escuadra ' + (y < 0 ? 'izquierda' : 'derecha');
    if (a < 1) return z > 1.6 ? 'por el centro, arriba' : 'por el centro';
    return (z < 0.7 ? 'raso, ' : z > 1.7 ? 'arriba, ' : '') + (a > 2.7 ? 'pegado al palo ' : 'al lado ') + s;
  };
  function shotVerb(m, D) {
    const d = mts(D.d);
    if (D.kind === 'penalti') return 'lanza el penalti';
    if (D.kind === 'falta') return 'golpea a portería desde ' + d;
    if (D.kind === 'cab') return 'cabecea a ' + d + ' de la portería';
    if (D.kind === 'raso') return 'remata a ' + d + ' de la portería';
    return pick(m, ['dispara desde ', 'tira desde ']) + d + (D.clr && D.d < 20 ? ', solo ante el portero' : D.press > 0.75 ? ', muy presionado' : '');
  }
  function shotEnd(m, D) {
    const g = D.g ? m.nm(D.g) : '', o = D.o ? m.nm(D.o) : 'la defensa', palo = D.y < 0 ? 'izquierdo' : 'derecho';
    switch (D.r) {
      case 'bloqueo': return o + ' bloquea el remate.';
      case 'bloqcorner': return o + ' lo desvía a córner.';
      case 'larguero': return '¡Al larguero!';
      case 'poste': return '¡Al palo ' + palo + '!';
      case 'alta': return D.z < 2.95 ? 'Se va rozando el larguero.' : D.z > 5 ? 'Se marcha muy alto.' : 'Se va por encima del larguero.';
      case 'fuera': return Math.abs(D.y) < 4.4 ? 'Se va rozando el palo ' + palo + '.' : Math.abs(D.y) > 8 ? 'Se marcha muy desviado.' : 'Se va fuera por el lado ' + palo + '.';
      case 'atrapa': return g + ' atrapa el balón.';
      case 'paradacorner': return '¡Parada de ' + g + '! La manda a córner.';
      case 'rechaza': return g + ' rechaza y el balón queda suelto.';
    }
    return '';
  }

  N.narrate = (m, c, kind, i, D) => {
    const st = new Story(m), team = m.tn(c.length ? c[0].i : i), big = !!D.kind, max = big ? 5 : 3;
    // de una jugada larga se resume el principio y se cuenta el final
    let from = c.length > max + 2 ? c.length - max : 0, intro = '';
    if (from) {
      let n = 0; for (let k = 0; k < from; k++) if (PASS[c[k].k]) n++;
      const s = FROM[c[0].k];
      if (n > 2) intro = s && pick(m, [0, 1]) ? cap(s) + ', ' + team + ' enlaza ' + n + ' pases. ' : team + pick(m, [' enlaza ' + n + ' pases. ', ' mueve el balón con ' + n + ' pases. ']); else from = 0;
    }
    for (let k = from; k < c.length; k++) {
      const r = c[k], o = k ? c[k - 1] : null;
      if (MUTE[r.k]) continue;
      if (r.k === 'tapado') { st.add(r.q, 'le cierra el paso a ' + m.nm(r.p)); continue; }
      if (r.k === 'golpeo' && big || r.k === 'punto') continue; // lo dice el remate
      st.add(r.p, verb(m, r, o && o.i === r.i ? o : null), PASS[r.k] ? r.q : 0);
    }
    const nm = id => m.nm(id), done = s => { const t = intro + st.text(); return (t ? t + (/[.!]$/.test(t) ? '' : '.') : '') + (s ? (t ? ' ' : '') + s : ''); };
    if (big) {
      st.add(D.p, shotVerb(m, D));
      if (D.r !== 'gol') return done(shotEnd(m, D));
      return done('¡GOL de ' + m.tn(i) + '! Marca ' + nm(D.p) + ', ' + corner(D.y, D.z) + '.' + (D.aid ? ' Asistencia de ' + nm(D.aid) + '.' : '') + ' ' + m.scoreTxt() + '.');
    }
    if (kind === 'off') { st.add(D.p, 'busca a ' + nm(D.q)); return done('Fuera de juego de ' + nm(D.q) + '.'); }
    if (D.card !== undefined) { // falta
      const z = N.zoneName(D.u, D.v), w = nm(D.p), v = nm(D.q);
      const f = D.box ? '¡Penalti! ' + w + ' derriba a ' + v + ' dentro del área.' : 'Falta de ' + w + ' sobre ' + v + ' ' + z + '.';
      return done(f + (D.two ? ' Segunda amarilla para ' + w + ': ¡expulsado!' : D.card === 'yel' ? ' Tarjeta amarilla para ' + w + '.' : D.card === 'red' ? ' ¡Roja directa a ' + w + (D.last ? ', que era el último defensa' : '') + '!' : ''));
    }
    const o = D.o ? nm(D.o) : '', q = D.q ? nm(D.q) : '';
    switch (D.r) {
      case 'corte': st.add(D.p, 'busca a ' + q + ', pero ' + o + pick(m, [' corta el pase', ' intercepta el pase', ' se adelanta'])); return done();
      case 'banda': st.add(D.p, 'busca a ' + q + ', pero el balón se va por la banda'); return done();
      case 'largo': st.add(D.p, 'busca a ' + q + ', pero el balón se pierde por la línea de fondo'); return done();
      case 'hueco': st.add(D.p, 'busca la carrera de ' + q + ', pero ' + o + ' llega antes'); return done();
      case 'gkhueco': st.add(D.p, 'busca la carrera de ' + q + ', pero ' + o + ' sale y se queda con el balón'); return done();
      case 'robo': st.add(D.p, pick(m, ['pierde el balón ante ', 'no puede con ']) + o); return done();
      case 'suelto': return done(o + ' se queda con el balón suelto.');
      case 'fuera': return done('El balón se va por la banda.');
      case 'corner': return done((o ? o + ' despeja a córner' : 'Córner para ' + m.tn(i)) + '.');
      case 'blocaje': return done(o + ' sale y atrapa el balón.');
      case 'pasado': return done('Nadie remata y el balón se pierde por la línea de fondo.');
    }
    return done();
  };
})(typeof window !== 'undefined' ? window : globalThis);
