// Reparte los partidos del día entre los núcleos del procesador. Si el navegador no lo permite (por ejemplo, al abrir
// el juego como archivo), devuelve null y los partidos se juegan en la propia página.
(function (G) {
  const N = G.PM, V = new URL(document.currentScript.src).search; // la misma versión que la página
  let W = null, off = false, seq = 0; const wait = {};
  const fail = () => { off = true; for (const w of W || []) w.terminate(); W = null; for (const id in wait) { wait[id](null); delete wait[id]; } };
  function start() {
    if (off || W) return !!W;
    try {
      W = []; const n = Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 2) - 1));
      for (let i = 0; i < n; i++) { const w = new Worker('js/worker.js' + V); w.onmessage = e => { const r = wait[e.data.id]; delete wait[e.data.id]; if (r) r(e.data.res); }; w.onerror = w.onmessageerror = e => { if (e.preventDefault) e.preventDefault(); fail(); }; W.push(w); }
    } catch (e) { fail(); }
    return !!W;
  }
  // lista de partidos -> Map(partido, resultado); progress(jugados) se llama al recibir cada tanda
  N.poolPlay = async (st, list, progress) => {
    if (list.length < 8 || !start()) return null;
    const out = new Map(), size = Math.max(2, Math.min(12, Math.ceil(list.length / (W.length * 3)))); let at = 0;
    const turn = async w => {
      while (at < list.length && !off) {
        const part = list.slice(at, at + size); at += size; const id = ++seq;
        const res = await new Promise(r => { wait[id] = r; w.postMessage({ id, list: part.map(f => N.packMatch(st, f)) }); });
        if (!res) return; part.forEach((f, i) => out.set(f, res[i])); if (progress) progress(out.size);
      }
    };
    await Promise.all(W.map(turn));
    return out;
  };
})(window);
