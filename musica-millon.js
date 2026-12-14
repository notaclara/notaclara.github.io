/* CREAPROFE: Notas · música y efectos de «¿Quieres ser millonario?».
   Composición propia: no es la música del programa de TV, que tiene derechos de autor.
   No hay archivos de audio: cada pieza se arma una sola vez en el aparato (OfflineAudioContext) y después solo se reproduce, así no pesa al jugar. */
window.MusicaMillon = function (Sonido) {
  const R = 32000, LA = 440, hz = (m) => LA * Math.pow(2, (m - 69) / 12); // m = nota MIDI (60 es do central)
  function estudio(seg) {
    const x = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, Math.ceil(seg * R), R);
    const mezcla = x.createDynamicsCompressor(), seco = x.createGain(), envio = x.createGain(), sala = x.createConvolver(), eco = x.createGain();
    mezcla.threshold.value = -16; mezcla.ratio.value = 3; mezcla.attack.value = .008; mezcla.release.value = .18; eco.gain.value = .55;
    const ir = x.createBuffer(2, R * 1.9, R); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let a = 0; for (let i = 0; i < d.length; i++) { a = a * .35 + (Math.random() * 2 - 1) * .65; d[i] = a * Math.pow(1 - i / d.length, 3.2); } } sala.buffer = ir;
    seco.connect(mezcla); envio.connect(sala); sala.connect(eco); eco.connect(mezcla); mezcla.connect(x.destination);
    const ruido = x.createBuffer(1, R * 2, R), n = ruido.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    const canal = (pan, rev) => { const g = x.createGain(); let s = g; if (pan && x.createStereoPanner) { const p = x.createStereoPanner(); p.pan.value = pan; g.connect(p); s = p; } s.connect(seco); if (rev) { const e = x.createGain(); e.gain.value = rev; s.connect(e); e.connect(envio); } return g; };
    const osc = (tipo, f, t, fin, des, a) => { const o = x.createOscillator(); o.type = tipo; o.frequency.value = f; o.detune.value = des || 0; o.connect(a); o.start(t); o.stop(fin); return o; };
    const soplo = (t, fin, a) => { const s = x.createBufferSource(); s.buffer = ruido; s.loop = true; s.connect(a); s.start(t, Math.random()); s.stop(fin); };
    const env = (g, t, v, ata, dur, sol) => { const p = g.gain; p.setValueAtTime(.0001, t); p.linearRampToValueAtTime(v, t + ata); p.setValueAtTime(v, Math.max(t + ata, t + dur)); p.exponentialRampToValueAtTime(.0001, t + dur + sol); };
    const filtro = (tipo, f, q, a) => { const b = x.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q || .7; b.connect(a); return b; };
    const I = {
      x,
      cuerdas(m, t, d, v, pan, brillo, ata) { const g = canal(pan, .5), f = filtro('lowpass', brillo || 1700, .5, g); env(g, t, v, ata === undefined ? .22 : ata, d, .35); [-9, 0, 8].forEach(c => osc('sawtooth', hz(m), t, t + d + .4, c, f)); },
      tremolo(m, t, d, v0, v1, pan, hasta) { const g = canal(pan, .5), f = filtro('lowpass', 2600, .6, g), tr = x.createGain(), lfo = x.createOscillator(), prof = x.createGain(); g.gain.setValueAtTime(v0, t); g.gain.linearRampToValueAtTime(v1, t + d); g.gain.linearRampToValueAtTime(.0001, t + d + .08); tr.gain.value = .6; prof.gain.value = .4; lfo.frequency.value = 13; lfo.connect(prof); prof.connect(tr.gain); lfo.start(t); lfo.stop(t + d + .1); tr.connect(f); [-8, 7].forEach(c => { const o = osc('sawtooth', hz(m), t, t + d + .1, c, tr); if (hasta) o.frequency.exponentialRampToValueAtTime(hz(hasta), t + d); }); },
      metal(m, t, d, v, pan) { const g = canal(pan, .42), f = filtro('lowpass', 500, 1.1, g); env(g, t, v, .025, d * .8, .16); f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(3400, t + .05); f.frequency.exponentialRampToValueAtTime(1500, t + Math.max(.15, d)); [-6, 5].forEach(c => osc('sawtooth', hz(m), t, t + d + .3, c, f)); const o = x.createGain(); o.gain.value = .5; o.connect(f); osc('square', hz(m), t, t + d + .3, 0, o); },
      bajo(m, t, d, v) { const g = canal(0, .08), f = filtro('lowpass', 620, 1.4, g); env(g, t, v, .012, d * .55, .12); osc('sawtooth', hz(m), t, t + d + .2, 0, f); osc('triangle', hz(m + 12), t, t + d + .2, 3, f); },
      arpa(m, t, v, pan) { const g = canal(pan, .6); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + 1.1); osc('triangle', hz(m), t, t + 1.15, 0, g); const h = x.createGain(); h.gain.value = .28; h.connect(g); osc('sine', hz(m + 12), t, t + 1.15, 2, h); osc('sine', hz(m) * 3, t, t + .4, 0, h); },
      timbal(m, t, v) { const g = canal(-.12, .5); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + .7); const o = osc('sine', hz(m) * 1.6, t, t + .75, 0, g); o.frequency.setValueAtTime(hz(m) * 1.6, t); o.frequency.exponentialRampToValueAtTime(hz(m), t + .07); const g2 = canal(-.12, .2), f = filtro('lowpass', 900, .7, g2); g2.gain.setValueAtTime(v * .6, t); g2.gain.exponentialRampToValueAtTime(.0001, t + .07); soplo(t, t + .08, f); },
      caja(t, v) { const g = canal(.1, .3), f = filtro('bandpass', 2100, .6, g); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + .16); soplo(t, t + .18, f); const h = canal(.1, .1); h.gain.setValueAtTime(v * .6, t); h.gain.exponentialRampToValueAtTime(.0001, t + .07); osc('triangle', 190, t, t + .08, 0, h); },
      reloj(t, v, agudo) { const g = canal(.25, .12), f = filtro('bandpass', agudo ? 5200 : 3800, 5, g); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + .035); soplo(t, t + .04, f); },
      plato(t, d, v, crece) { const g = canal(.2, .35), f = filtro('highpass', 4200, .5, g); if (crece) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + d); g.gain.linearRampToValueAtTime(.0001, t + d + .05); soplo(t, t + d + .06, f); } else { g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); soplo(t, t + d, f); } },
      redoble(m, t, d, v) { const n = Math.round(d * 15); for (let i = 0; i < n; i++) I.timbal(m, t + d * i / n, v * (.25 + .75 * i / n)); }
    };
    return I;
  }

  /* ---------- Piezas ---------- */
  // Suspenso: ocho compases en re menor que se repiten sin corte. Cada nivel va más rápido, más agudo y con más instrumentos.
  function suspensoDe(nivel) {
    const bpm = [92, 106, 120][nivel], p = 60 / bpm, tono = [0, 2, 3][nivel], largo = 32 * p, I = estudio(largo + 2.4);
    const AC = [[38, 50, 57, 62, 65], [38, 50, 57, 62, 65], [34, 50, 58, 62, 65], [31, 50, 55, 58, 62], [38, 50, 57, 62, 65], [41, 48, 57, 60, 65], [43, 50, 55, 58, 62], [45, 49, 57, 61, 64]].map(a => a.map(n => n + tono));
    const FRASE = [[0, 0, 74, 1.5], [0, 2, 76, .5], [0, 2.5, 77, 1.5], [1, 0, 76, 1], [1, 1.5, 74, 2], [2, 0, 77, 1.5], [2, 2, 79, .5], [2, 2.5, 81, 1.5], [3, 0, 79, 3], [4, 0, 74, 1.5], [4, 2, 76, .5], [4, 2.5, 77, 1.5], [5, 0, 81, 2], [5, 2, 79, 2], [6, 0, 77, 1], [6, 1, 76, 1], [6, 2, 74, 2], [7, 0, 73, 3.5]];
    AC.forEach((a, c) => {
      const t = c * 4 * p;
      a.slice(1).forEach((n, i) => I.cuerdas(n, t, 4 * p - .1, .04, [-.5, -.2, .25, .5][i], 1100 + nivel * 450));
      [1, .55, .75, .55, 1, .55, .8, .7].forEach((v, k) => I.bajo(a[0] + (k === 3 || k === 7 ? 12 : 0), t + k * p / 2, p / 2, .17 * v));
      for (let k = 0; k < 16; k++) { if (nivel || k % 2 === 0) I.arpa([a[1], a[2], a[3], a[4], a[3], a[2], a[3], a[4]][(nivel ? k : k / 2) % 8] + 12, t + k * p / 4, (k % 4 ? .035 : .055) + nivel * .006, k % 2 ? .4 : -.4); }
      for (let k = 0; k < 4; k++) { I.reloj(t + k * p, .16, false); I.reloj(t + (k + .5) * p, .11, true); }
      I.timbal(a[0] + (a[0] < 36 ? 12 : 0), t, .34); if (c % 2) { I.timbal(a[0] + (a[0] < 36 ? 12 : 0), t + 3 * p, .2); I.timbal(a[0] + (a[0] < 36 ? 12 : 0), t + 3.5 * p, .26); }
      if (nivel === 2) { I.tremolo(a[4] + 12, t, 4 * p - .1, .012, .022, .4); I.caja(t + p, .08); I.caja(t + 3 * p, .1); }
    });
    FRASE.forEach(f => I.cuerdas(f[2] + tono, (f[0] * 4 + f[1]) * p, f[3] * p, nivel ? .034 : .026, .1, 2400, .09));
    return { I, largo };
  }
  function victoria() {
    const p = 60 / 124, t0 = 1.1, I = estudio(t0 + 36 * p + 4.5), en = (c, b) => t0 + (c * 4 + b) * p;
    I.redoble(45, 0, t0, .4); I.plato(0, t0, .16, true); I.tremolo(69, 0, t0, .01, .05, -.3, 74); I.tremolo(64, 0, t0, .01, .05, .3, 66);
    const D = [38, 62, 66, 69], G = [43, 59, 62, 67], A = [45, 61, 64, 69], B = [35, 59, 62, 66], E = [40, 59, 64, 67], AS = [45, 62, 64, 69];
    const AC = [[D, D], [G, A], [B, B], [G, A], [D, B], [G, D], [E, A], [G, A]];
    const MEL = [[69, .5], [69, .5], [74, 1], [74, .5], [76, .5], [78, 1], [79, 1], [78, .5], [76, .5], [76, 1.5], [69, .5], [78, 1], [78, .5], [79, .5], [81, 1.5], [78, .5], [83, 1], [81, .5], [79, .5], [81, 2],
      [86, 1.5], [85, .5], [83, 1], [81, 1], [83, 1], [81, .5], [79, .5], [78, 1], [74, 1], [79, 1], [78, .5], [79, .5], [81, 1], [76, 1], [83, .75], [83, .25], [83, 1], [85, .75], [85, .25], [85, 1]];
    let b = 0; MEL.forEach(n => { const t = en(0, b); I.metal(n[0], t, n[1] * p, .15, -.1); I.metal(n[0] - 12, t, n[1] * p, .07, .25); if (b >= 16) I.cuerdas(n[0] + 12, t, n[1] * p, .03, .35, 4200, .05); b += n[1]; });
    AC.forEach((par, c) => {
      par.forEach((a, m) => { const t = en(c, m * 2); a.slice(1).forEach((n, i) => { I.metal(n, t, 1.7 * p, .048, [-.5, .1, .5][i]); I.cuerdas(n + 12, t, 2 * p - .05, .022, [.5, -.1, -.5][i], 2600, .06); });
        [0, .75, 1, 1.5].forEach((q, k) => I.bajo(a[0] + (k === 2 ? 12 : 0), t + q * p, p * .5, .19)); I.timbal(a[0] < 38 ? a[0] + 12 : a[0], t, .36);
        for (let k = 0; k < 8; k++) I.arpa(a[1 + [0, 1, 2, 1][k % 4]] + (k > 3 ? 24 : 12), t + k * p / 4, .04, k % 2 ? .5 : -.5); });
      [1, 3].forEach(q => I.caja(en(c, q), .2)); [2.5, 3.5, 3.75].forEach(q => I.caja(en(c, q), .08)); for (let k = 0; k < 8; k++) I.reloj(en(c, k / 2), .1, true);
      if (c === 0 || c === 4) I.plato(en(c, 0), 2.2, .24);
    });
    I.redoble(45, en(7, 2), 2 * p, .42); I.plato(en(7, 1), 3 * p, .16, true);
    const f = en(8, 0); I.plato(f, 3.4, .3); I.timbal(38, f, .6); [38, 50, 57].forEach(n => I.metal(n, f, 4 * p, .08, 0)); [62, 66, 69, 74, 78, 86].forEach((n, i) => { I.metal(n, f, 4 * p, .06, (i - 2.5) / 5); I.cuerdas(n + 12, f, 4.4 * p, .026, (2.5 - i) / 4, 4200, .04); });
    [74, 78, 81, 86, 90, 93, 98].forEach((n, i) => I.arpa(n, f + i * .07, .08, (i - 3) / 5)); [0, 1, 1.5, 2].forEach(q => I.timbal(38, f + q * p, .4)); I.timbal(38, f + 4 * p, .6);
    return { I };
  }
  const CORTAS = {
    // Dos segundos que crecen mientras se espera el resultado
    redoble() { const I = estudio(2.3); I.redoble(38, 0, 2, .42); I.tremolo(62, 0, 2, .015, .075, -.4, 69); I.tremolo(65, 0, 2, .015, .075, .4, 73); I.plato(.8, 1.2, .12, true); for (let t = 0, d = .4; t < 1.95; t += d, d *= .88) I.bajo(38, t, .2, .24); return { I }; },
    acierto() { const I = estudio(2.6); [[67, 0], [71, .09], [74, .18]].forEach(n => I.arpa(n[0] + 12, n[1], .12, 0)); I.plato(.28, 1.4, .14); I.timbal(43, .28, .4); [43, 55, 62, 67, 71, 74].forEach((n, i) => I.metal(n, .28, .75, .085, (i - 2.5) / 4)); [79, 83, 86, 91].forEach((n, i) => I.arpa(n, .3 + i * .06, .1, (i - 1.5) / 3)); return { I }; },
    fallo() { const I = estudio(2.8); [[62, 65, 69], [61, 64, 68], [60, 63, 67]].forEach((a, k) => a.forEach((n, i) => I.metal(n - 12, k * .24, .2, .09, (i - 1) / 2))); I.timbal(31, .74, .55); [35, 47, 53, 56, 59].forEach((n, i) => I.cuerdas(n, .74, 1.1, .075, (i - 2) / 3, 1100, .03)); return { I }; },
    // Se retira o conserva su seguro: alegre pero corta
    premio() { const I = estudio(5.4), p = .24; [[67, 0, 1], [71, 1, 1], [74, 2, 1], [79, 3, 2.6], [76, 6, 1], [78, 7, 1], [79, 8, 5]].forEach(n => { I.metal(n[0], n[1] * p, n[2] * p, .13, 0); I.metal(n[0] - 12, n[1] * p, n[2] * p, .05, .3); }); [[0, 43, 59, 62], [3, 40, 59, 64], [6, 45, 60, 66], [8, 43, 59, 62]].forEach(a => { I.bajo(a[1], a[0] * p, .5, .2); I.timbal(a[1], a[0] * p, .3); a.slice(2).forEach(n => I.cuerdas(n, a[0] * p, (a[0] === 8 ? 6 : 2.6) * p, .045, 0, 2400, .04)); }); I.plato(8 * p, 2, .16); [79, 83, 86, 91].forEach((n, i) => I.arpa(n, 8 * p + i * .07, .09, 0)); return { I }; },
    animo() { const I = estudio(3.6); [[55, 62, 67, 71], [60, 64, 67, 72], [55, 62, 67, 74]].forEach((a, k) => a.forEach((n, i) => { I.arpa(n + 12, k * .55 + i * .06, .1, (i - 1.5) / 3); I.cuerdas(n, k * .55, k === 2 ? 1.2 : .5, .04, 0, 1500, .08); })); return { I }; },
    victoria
  };

  /* ---------- Armado y reproducción ---------- */
  const hechas = {}; let cola = Promise.resolve();
  function pieza(nombre) {
    if (hechas[nombre]) return hechas[nombre];
    return (hechas[nombre] = cola = cola.catch(() => {}).then(() => {
      const d = nombre.startsWith('fondo') ? suspensoDe(Number(nombre.slice(5))) : CORTAS[nombre](), x = d.I.x;
      return new Promise((si, no) => { x.oncomplete = e => si(e.renderedBuffer); const r = x.startRendering(); if (r && r.catch) r.catch(no); }).then(b => {
        let max = 0; const n = d.largo ? Math.round(d.largo * R) : b.length, fin = d.largo ? new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: R }) : b;
        for (let c = 0; c < 2; c++) { const de = b.getChannelData(c), a = fin.getChannelData(c); if (d.largo) { a.set(de.subarray(0, n)); for (let i = n; i < de.length; i++) a[i - n] += de[i]; } for (let i = 0; i < n; i++) max = Math.max(max, Math.abs(a[i])); } // la cola del eco entra por el principio: la vuelta no se nota
        for (let c = 0; c < 2; c++) { const a = fin.getChannelData(c); for (let i = 0; i < n; i++) a[i] *= .86 / max; } return fin;
      });
    }));
  }
  let fondo = null, quiero = '', sueltas = new Set();
  const apagar = (f, seg) => { if (!f) return; const t = f.g.context.currentTime; f.g.gain.cancelScheduledValues(t); f.g.gain.setTargetAtTime(0, t, seg / 3); try { f.s.stop(t + seg * 2); } catch (e) { /* ya terminó */ } };
  const poner = (b, vol, vuelta) => { const x = Sonido.contexto(); if (!x) return null; const s = x.createBufferSource(), g = x.createGain(); s.buffer = b; s.loop = !!vuelta; g.gain.value = vol; s.connect(g); g.connect(Sonido.salidaGeneral()); s.start(); return { s, g }; };
  const M = {
    // Se van armando en orden: primero lo que suena antes
    preparar() { ['fondo0', 'redoble', 'acierto', 'fallo', 'fondo1', 'victoria', 'premio', 'fondo2', 'animo'].forEach(pieza); },
    fondo(f) {
      const nom = 'fondo' + (f < .4 ? 0 : f < .8 ? 1 : 2); if (fondo && quiero === nom) { const g = fondo.g.gain, t = fondo.g.context.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(.75, t, .2); return; }
      apagar(fondo, .25); fondo = null; quiero = nom; pieza(nom).then(b => { if (quiero === nom && !fondo) { fondo = poner(b, .75, true); if (!fondo) quiero = ''; } }, () => {});
    },
    pararFondo(seg) { quiero = ''; apagar(fondo, seg || .12); fondo = null; },
    bajar(seg) { if (!fondo) return; const g = fondo.g.gain, t = fondo.g.context.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(.14, t, .1); g.setTargetAtTime(.75, t + seg, .4); },
    toca(nom, vol) { const pedido = performance.now(); pieza(nom).then(b => { if (performance.now() - pedido > 2500) return; const x = poner(b, vol || .9); if (x) { sueltas.add(x); x.s.onended = () => sueltas.delete(x); } }, () => {}); },
    callar() { sueltas.forEach(x => apagar(x, .12)); sueltas.clear(); },
    parar() { M.pararFondo(); M.callar(); },
    pieza
  };
  return M;
};
