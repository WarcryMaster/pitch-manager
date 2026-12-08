// Juega partidos en otro núcleo del procesador con el mismo motor (js/engine.js)
importScripts(...['names.js', 'data.js', 'core.js', 'engine.js'].map(f => f + location.search));
onmessage = e => postMessage({ id: e.data.id, res: e.data.list.map(PM.playPack) });
