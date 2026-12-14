/* CREAPROFE: Notas · Bingo: temas listos (bingo-temas.js) o hechos por el profesor, bombo con bolitas, voz,
   resumen de lo que salió, cartillas en PDF y comprobación de la cartilla ganadora.
   app.js lo crea pasándole sus piezas comunes: window.Bingo(c). */
window.Bingo = function (c) {
  const S = c.S, I = c.I, esc = c.esc, app = c.app;
  const COL = ['#DC2626', '#A16207', '#047857', '#0E7490', '#BE185D']; // las cinco bolitas; el texto va en tinta sobre disco blanco
  const LETRAS = ['B', 'I', 'N', 'G', 'O'];
  const MINIMO = { 3: 12, 4: 20, 5: 30 }; // palabras necesarias para que las cartillas salgan distintas
  const GANA = { linea: 'Una línea', esquinas: 'Cuatro esquinas', llena: 'Cartilla llena' };
  const GANA_TXT = { linea: 'Gana quien complete una línea: horizontal, vertical o diagonal.', esquinas: 'Gana quien marque las cuatro esquinas.', llena: 'Gana quien llene toda la cartilla.' };
  const RITMOS = [[0, 'Manual'], [6, 'Cada 6 s'], [10, 'Cada 10 s'], [15, 'Cada 15 s']];
  const MAX_CART = 60;
  const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const leer = (k, d) => { const v = localStorage.getItem(k); return v === null ? d : v; };
  const limpio = (t) => String(t == null ? '' : t).trim().replace(/\s+/g, ' ');

  /* ---------- Temas y configuración ---------- */
  const listos = window.BINGO_TEMAS;
  const propios = () => Object.keys(S.bingos.propios).map(k => S.bingos.propios[k]).sort((a, b) => b.creado - a.creado);
  const temaDe = (id) => S.bingos.propios[id] || listos.find(t => t.id === id) || null;
  const tienePistas = (t) => t.items.some(x => x.p);
  const clave = (salon, t) => salon.id + '|' + t.id;
  const ladosDe = (t) => t.clasico ? [5] : [3, 4, 5].filter(n => t.items.length >= MINIMO[n]);
  // Cuántas puede llevar cada alumno sin que se repitan: depende de cuántas combinaciones permiten las palabras del tema
  function maxCada(t, lado, als) {
    if (!als) return 1; if (t.clasico) return 5; const k = lado * lado - (lado === 5 ? 1 : 0), n = t.items.length; let comb = 1; for (let i = 1; i <= k; i++) comb = comb * (n - k + i) / i;
    return Math.max(1, Math.min(5, Math.floor(comb * .7 / als)));
  }
  function cfgDe(salon, t) {
    const g = S.bingos.cfg[clave(salon, t)] || {}; const ls = ladosDe(t);
    const lado = ls.includes(g.lado) ? g.lado : t.clasico ? 5 : ls.includes(4) ? 4 : 3;
    const als = S.alumnos(salon.id).length;
    const cada = Math.min(g.cada || 1, maxCada(t, lado, als));
    return { cada, lado, gana: GANA[g.gana] ? g.gana : 'linea', canta: g.canta === 'respuesta' || !tienePistas(t) ? 'respuesta' : 'pista', v: g.v || 1, cuantas: cada > 1 ? als * cada : Math.min(MAX_CART, g.cuantas || als || 24), hoja: [1, 2, 4].includes(g.hoja) ? g.hoja : 2, dis: g.dis === 'simple' ? 'simple' : 'color', nombres: g.nombres !== false && als > 0, lista: g.lista || null, extras: g.extras || [] };
  }
  function guardarCfg(salon, t, cambio) { S.bingos.cfg[clave(salon, t)] = Object.assign({}, S.bingos.cfg[clave(salon, t)], cambio); S.guardarBingos(); }

  /* ---------- Cartillas: salen siempre iguales para el mismo curso, tema y mezcla ---------- */
  const huella = (t) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const azar = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const mezclar = (l, rnd) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const x = l[i]; l[i] = l[j]; l[j] = x; } return l; };
  const semilla = (salon, t, cfg) => huella([salon.id, t.id, cfg.v, cfg.lado].concat(t.items.map(x => x.r)).join('|'));
  // Código corto impreso en cada cartilla, sin letras ni números que se confundan (O y 0, I y 1)
  const codigo = (salon, t, cfg) => { const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let h = semilla(salon, t, cfg), s = ''; for (let i = 0; i < 4; i++) { s += ABC[h % 32]; h = Math.floor(h / 32); } return s; };
  // Cada cartilla es una lista de posiciones de t.items; -1 es la casilla libre del centro
  function cartillas(salon, t, cfg, n) {
    const L = cfg.lado, base = semilla(salon, t, cfg), todos = t.items.map((_, i) => i), vistas = new Set(), out = [];
    for (let k = 0, intento = 0; out.length < n; k++) {
      const rnd = azar((base + Math.imul(k + 1, 2654435761)) >>> 0); let celdas;
      if (t.clasico) {
        const cols = LETRAS.map((_, col) => mezclar(todos.slice(col * 15, col * 15 + 15), rnd).slice(0, 5));
        celdas = Array.from({ length: 25 }, (_, i) => cols[i % 5][Math.floor(i / 5)]); celdas[12] = -1;
      } else {
        celdas = mezclar(todos, rnd).slice(0, L * L - (L === 5 ? 1 : 0)); if (L === 5) celdas.splice(12, 0, -1);
      }
      const h = celdas.slice().sort((a, b) => a - b).join(',');
      if (vistas.has(h) && intento++ < 4000) continue;
      vistas.add(h); out.push(celdas);
    }
    return out;
  }
  const LINEAS = (L) => { const r = Array.from({ length: L }, (_, i) => i); return r.map(f => r.map(x => f * L + x)).concat(r.map(x => r.map(f => f * L + x)), [r.map(i => i * L + i), r.map(i => i * L + L - 1 - i)]); };
  // Lo que falta para ganar (la opción más cercana); vacío = ¡bingo!
  function revisar(celdas, cfg, salidas) {
    const L = cfg.lado, ok = (i) => celdas[i] === -1 || salidas.has(celdas[i]);
    const grupos = cfg.gana === 'llena' ? [celdas.map((_, i) => i)] : cfg.gana === 'esquinas' ? [[0, L - 1, L * L - L, L * L - 1]] : LINEAS(L);
    return grupos.map(g => ({ grupo: g, faltan: g.filter(i => !ok(i)) })).sort((a, b) => a.faltan.length - b.faltan.length)[0];
  }
  // Reparto: qué número le toca a quién. Las extra ({ n, nom }) conservan su número aunque cambie la cantidad, para que lo ya impreso siga valiendo.
  const MAX_EXTRA = 40;
  function reparto(salon, cfg) {
    const als = cfg.nombres ? S.alumnos(salon.id).map(a => a.nombre) : [], out = cfg.extras.map(x => ({ n: x.n, nom: x.nom, extra: true })), usados = new Set(out.map(x => x.n));
    for (let n = 1, k = 0; k < cfg.cuantas; n++) if (!usados.has(n)) { out.push({ n, nom: (cfg.cada > 1 && als.length ? als[k % als.length] : als[k]) || '' }); k++; }
    return out.sort((a, b) => a.n - b.n);
  }
  // Para repartir fácil, en el PDF salen juntas las de cada alumno; los números van por vueltas (1, 25, 49) y así lo ya impreso sigue valiendo
  const paraImprimir = (salon, rep) => { const o = new Map(S.alumnos(salon.id).map((a, i) => [a.nombre, i])), de = (x) => o.has(x.nom) ? o.get(x.nom) : 9999; return rep.slice().sort((a, b) => de(a) - de(b) || a.n - b.n); };
  const porNumero = (rep, base) => { const l = (base || []).slice(); rep.forEach(x => { l[x.n - 1] = x.nom; }); return Array.from(l, x => x || ''); };
  const nombresDe = (salon, cfg) => cfg.lista ? porNumero(cfg.extras, cfg.lista) : porNumero(reparto(salon, cfg));

  /* ---------- Partida en curso (se recuerda en este dispositivo aunque se recargue) ---------- */
  const PK = 'notaclara.bingo.juego';
  const partidas = () => { try { return JSON.parse(localStorage.getItem(PK)) || {}; } catch (e) { return {}; } };
  const marcaTema = (t) => huella(t.items.map(x => x.r + '=' + x.p).join('|'));
  function partida(salon, t) {
    const p = partidas()[clave(salon, t)];
    if (p && p.marca === marcaTema(t) && p.orden.length === t.items.length) return p;
    return { marca: marcaTema(t), orden: mezclar(t.items.map((_, i) => i), Math.random), n: 0 };
  }
  function guardarPartida(salon, t, p) { const todo = partidas(); todo[clave(salon, t)] = p; localStorage.setItem(PK, JSON.stringify(todo)); }

  /* ---------- Voz ---------- */
  const synth = window.speechSynthesis;
  let vozSi = leer('notaclara.bingo.voz', 'si') !== 'no';
  const PREF = { es: ['es-PE', 'es-MX', 'es-US', 'es-419', 'es-CO', 'es-AR', 'es-ES'], en: ['en-US', 'en-GB'] };
  const BUENAS = /google|paulina|m[oó]nica|marisol|sabina|dalia|camila|juan|samantha|jenny|aria|natural|premium|enhanced|mejorada/i;
  const RARAS = /eddy|flo|grandma|grandpa|abuel|reed|rocko|sandy|shelley|bells|bubbles|jester|organ|zarvox|trinoids|whisper|wobble|boing|cellos|albert|bad news|good news|superstar|bahh|fred|junior|kathy|ralph/i;
  function elegirVoz(id) {
    const vs = synth.getVoices().filter(v => v.lang.slice(0, 2).toLowerCase() === id);
    const pts = (v) => { const i = PREF[id].indexOf(v.lang.replace('_', '-')); return (i < 0 ? 9 : i) - (BUENAS.test(v.name) ? 20 : 0) + (RARAS.test(v.name) ? 40 : 0); };
    return vs.sort((a, b) => pts(a) - pts(b))[0] || null;
  }
  const SUP = { '²': ' al cuadrado', '³': ' al cubo' };
  const hablado = (t) => t.replace(/[²³]/g, x => SUP[x]).replace(/(\d)\s*[×x*]\s*(\d)/g, '$1 por $2').replace(/(\d)\s*÷\s*(\d)/g, '$1 entre $2').replace(/(\d)\s*\+\s*(\d)/g, '$1 más $2').replace(/(\d)\s*[−-]\s*(\d)/g, '$1 menos $2').replace(/(\d+)\/(\d+)/g, '$1 sobre $2').replace(/%/g, ' por ciento').replace(/…/g, '');
  // Safari se traga la frase si se habla justo después de cortar otra, y la pierde si nadie guarda la referencia.
  // Por eso: se corta solo si está hablando, se espera un instante, y si en 2,5 s no arrancó se prueba con la voz del sistema.
  let frase = null, vozReloj = 0, avisado = false;
  function callar() { clearTimeout(vozReloj); frase = null; if (synth && (synth.speaking || synth.pending)) { synth.cancel(); return true; } return false; }
  function decir(texto, idioma, deNuevo) {
    if (!vozSi || !texto) return; if (!synth) return sinVoz();
    const corto = callar();
    const hablar = () => {
      try {
        const u = new SpeechSynthesisUtterance(idioma === 'en' ? texto : hablado(texto)), v = deNuevo ? null : elegirVoz(idioma); let arranco = false;
        u.lang = v ? v.lang : idioma === 'en' ? 'en-US' : 'es-MX'; if (v) u.voice = v; u.rate = .9; u.volume = volVoz; frase = u;
        const fallo = () => { if (frase !== u || arranco) return; if (deNuevo) { frase = null; sinVoz(); } else decir(texto, idioma, true); };
        u.onstart = () => { arranco = true; clearTimeout(vozReloj); }; u.onerror = (e) => { if (!/interrupted|canceled/.test(e.error)) fallo(); };
        synth.speak(u); synth.resume(); vozReloj = setTimeout(fallo, 2500);
      } catch (e) { sinVoz(); }
    };
    if (corto) vozReloj = setTimeout(hablar, 120); else hablar();
  }
  function sinVoz() { if (avisado) return; avisado = true; c.toast('Este navegador no pudo hablar. Pruebe con Safari o Chrome actualizados.'); }
  // El iPhone solo deja hablar después si la primera vez fue dentro de un toque
  let vozLista = false, volVoz = 1;
  function prepararVoz() { if (vozLista || !synth || !vozSi) return; vozLista = true; try { const u = new SpeechSynthesisUtterance('.'); u.volume = 0; u.lang = 'es-MX'; synth.speak(u); } catch (e) { /* sin voz */ } }
  if (synth) synth.getVoices();

  /* ---------- Estado de la pantalla de juego ---------- */
  let turno = 0; // distingue el escenario nuevo del anterior mientras dura la transición
  let J = null; // { salon, t, cfg, p, ritmo, reloj, sacando, vista }
  const actual = () => J && J.p.n ? J.p.orden[J.p.n - 1] : -1;
  const salidas = () => new Set(J.p.orden.slice(0, J.p.n));
  const enBola = (t, cfg, i) => cfg.canta === 'pista' && t.items[i].p ? t.items[i].p : t.items[i].r;
  const letraDe = (t, i) => t.clasico ? LETRAS[Math.floor(i / 15)] : '';
  const colorDe = (t, i) => t.clasico ? Math.floor(i / 15) : i % 5;
  function cantar() {
    const i = actual(); if (i < 0) return; const t = J.t, x = t.items[i]; const pista = J.cfg.canta === 'pista' && x.p; const voz = t.voz || ['es', 'es'];
    if (t.clasico) return decir('Salió: ' + letraDe(t, i) + ', ' + x.r, 'es');
    if (!pista && /^\d+$/.test(x.r) && voz[1] === 'es') return decir('Salió el ' + x.r, 'es');
    if (pista && t.deletrear) return decir('Símbolo: ' + x.p.toUpperCase().split('').join(', '), 'es');
    decir(pista ? x.p : x.r, pista ? voz[0] : voz[1]);
  }
  // Tamaño de la letra según lo que tiene que entrar en el disco blanco (en % del ancho de la bolita)
  function letraBola(txt) {
    const larga = Math.max.apply(null, txt.split(' ').map(w => w.length)); const n = txt.length;
    return Math.min(n <= 3 ? 34 : n <= 7 ? 19 : n <= 14 ? 14 : n <= 26 ? 11 : n <= 40 ? 9 : 7.6, 66 / (larga * .57)).toFixed(1);
  }
  function bola(t, cfg, i) {
    const txt = enBola(t, cfg, i), l = letraDe(t, i);
    return '<div class="bg-bola" style="--c:' + COL[colorDe(t, i)] + '"><div class="bg-disco">' + (l ? '<small>' + l + '</small>' : '') + '<b style="font-size:' + (l ? 36 : letraBola(txt)) + 'cqw">' + esc(txt) + '</b></div></div>';
  }
  function respuestaHtml() {
    const i = actual(); if (i < 0 || J.cfg.canta !== 'pista' || !J.t.items[i].p) return '';
    return J.vista ? '<p class="bg-resp">' + esc(J.t.items[i].r) + '</p>' : '<button type="button" class="bg-ver" data-action="bg-ver">Ver respuesta</button>';
  }
  const cuentaHtml = () => J.p.n ? 'Bolita ' + J.p.n + ' de ' + J.p.orden.length : J.p.orden.length + ' bolitas en el bombo';
  // «Ya salieron» se puede ver como bolitas (igual que la grande) o como lista; el bingo del 1 al 75 tiene además su tablero
  const VK = 'notaclara.bingo.vista';
  const modoDe = (t) => { const v = leer(VK + (t.clasico ? '75' : ''), ''); return t.clasico ? (v === 'bolas' ? 'bolas' : 'lista') : v === 'lista' ? 'lista' : 'bolas'; };
  const bolita = (t, i, tapada) => { const txt = tapada ? '?' : t.items[i].r, l = tapada ? '' : letraDe(t, i); return '<div class="bg-bola" style="--c:' + COL[colorDe(t, i)] + '"><div class="bg-disco">' + (l ? '<small>' + l + '</small>' : '') + '<b style="font-size:' + (l ? 36 : Math.min(txt.length <= 3 ? 40 : 24, 78 / (Math.max.apply(null, txt.split(' ').map(w => w.length)) * .54), txt.length > 14 ? 13 : 99).toFixed(1)) + 'cqw">' + esc(txt) + '</b></div></div>'; };
  function resumenHtml(entra) {
    const t = J.t, cfg = J.cfg, n = J.p.n, sal = J.p.orden.slice(0, n), modo = modoDe(t);
    let cuerpo;
    if (t.clasico && modo === 'lista') {
      const s = new Set(sal);
      cuerpo = '<div class="bg-75">' + LETRAS.map((l, k) => '<b style="--c:' + COL[k] + '">' + l + '</b>' + t.items.slice(k * 15, k * 15 + 15).map((x, j) => { const i = k * 15 + j; return '<span' + (s.has(i) ? ' class="' + (i === actual() ? 'si ult' : 'si') + '" style="--c:' + COL[k] + '"' : '') + '>' + x.r + '</span>'; }).join('')).join('') + '</div>';
    } else if (!n) cuerpo = '<p class="bg-nada">Aquí se van juntando las bolitas que salen, para que nadie se pierda.</p>';
    else if (modo === 'bolas') {
      const larga = Math.max.apply(null, t.items.map(x => x.r.length));
      cuerpo = '<ol class="bg-bolas" style="--m:' + (larga <= 3 ? 62 : larga <= 8 ? 78 : 96) + 'px">' + sal.slice().reverse().map((i, k) => {
        const x = t.items[i], par = cfg.canta === 'pista' && x.p, tapada = par && !k && !J.vista;
        return '<li' + (k ? '' : ' class="ult' + (entra ? ' entra' : '') + '"') + ' title="' + esc(tapada ? x.p : par ? x.p + ' → ' + x.r : x.r) + '">' + bolita(t, i, tapada) + '</li>';
      }).join('') + '</ol>';
    } else cuerpo = '<ol class="bg-lista">' + sal.slice().reverse().map((i, k) => {
      const x = t.items[i]; const par = cfg.canta === 'pista' && x.p;
      return '<li' + (k ? '' : ' class="ult"') + '><i style="--c:' + COL[colorDe(t, i)] + '">' + (n - k) + '</i><span>' + esc(par ? x.p : x.r) + (par && (k || J.vista) ? ' <b>' + esc(x.r) + '</b>' : '') + '</span></li>';
    }).join('') + '</ol>';
    return '<div class="bg-res-cab"><h2>Ya salieron</h2><span>' + n + ' de ' + J.p.orden.length + '</span><div class="dura bg-modo" role="group" aria-label="Cómo ver las que salieron">' + op('bg-modo', 'bolas', 'Bolitas', modo === 'bolas') + op('bg-modo', 'lista', t.clasico ? 'Tablero' : 'Lista', modo === 'lista') + '</div></div>' + cuerpo;
  }
  // En pantalla completa las bolitas se achican solas para que siempre se vean todas
  function acomodar() {
    const o = app.querySelector('.bg-bolas'); if (!o) return; o.style.removeProperty('--s'); if (!o.closest('.completa') || innerWidth < 900) return;
    const W = o.parentNode.clientWidth - 236, H = o.parentNode.clientHeight - 34, n = o.children.length, g = 8; let s = Math.min(H, 150);
    while (s > 34 && Math.floor((W + g) / (s + g)) * Math.floor((H + g) / (s + g)) < n) s -= 2;
    o.style.setProperty('--s', s + 'px');
  }
  let vigia = null;

  /* ---------- Título del juego: sale del curso y el profesor lo puede cambiar ---------- */
  const TITULOS = { 'Matemática': 'Bingo matemático', 'Comunicación': 'Bingo de palabras', 'Ciencia y Tecnología': 'Bingo científico', 'Personal Social': 'Bingo del Perú', 'Inglés': 'Bingo en inglés' };
  const tituloDe = (salon, t) => limpio((S.bingos.cfg[clave(salon, t)] || {}).titulo) || TITULOS[t.curso] || 'Bingo';
  const letrasHtml = () => '<span class="bg-letras" aria-hidden="true">' + LETRAS.map((l, k) => '<i style="--c:' + COL[k] + '">' + l + '</i>').join('') + '</span>';
  function tituloHtml() {
    const txt = tituloDe(J.salon, J.t), m = /^bingo\b\s*(.*)$/i.exec(txt);
    return '<h2 aria-label="' + esc(txt) + '">' + (m ? letrasHtml() + (m[1] ? '<span aria-hidden="true">' + esc(m[1]) + '</span>' : '') : '<span aria-hidden="true">' + esc(txt) + '</span>') + '</h2><p>' + esc(J.t.nombre) + '</p>';
  }
  const botonVoz = () => '<button type="button" class="btn-sonido" data-action="bg-voz" aria-pressed="' + vozSi + '">' + (vozSi ? I.mic : I.x) + '<span>' + (vozSi ? 'Voz activada' : 'Voz apagada') + '</span></button>';
  const op = (accion, v, txt, si, extra) => '<button type="button" data-action="' + accion + '" data-v="' + v + '" aria-pressed="' + !!si + '"' + (extra || '') + '>' + txt + '</button>';

  function pestanas(salon, t, cual) {
    const b = '#/salon/' + salon.id + '/bingo/' + t.id; const a = (r, id, txt) => '<a href="' + b + r + '"' + (id === cual ? ' aria-current="page"' : '') + '>' + txt + '</a>';
    return '<nav class="bg-tabs" aria-label="Partes del bingo">' + a('', 'jugar', 'Jugar') + a('/cartillas', 'cartillas', 'Cartillas') + a('/palabras', 'palabras', t.clasico ? 'Números' : 'Palabras') + '</nav>';
  }

  /* ---------- Pantalla: elegir bingo ---------- */
  let filtroCurso = '';
  function filaTema(salon, t) {
    const x = t.items[Math.min(6, t.items.length - 1)];
    return '<a class="herram bg-tema" href="#/salon/' + salon.id + '/bingo/' + t.id + '"><span class="bg-emo" aria-hidden="true">' + (t.emo || '⭐') + '</span><span class="fila-txt"><strong>' + esc(t.nombre) + '</strong><small>' + esc(t.clasico ? 'Con las letras B, I, N, G, O' : x.p ? x.p + ' → ' + x.r : t.items.length + (/^\d+$/.test(x.r) ? ' números' : ' palabras')) + '</small></span>' + I.go + '</a>';
  }
  function listaTemas(salon) {
    const cs = window.BINGO_CURSOS.filter(k => !filtroCurso || k === filtroCurso);
    return cs.map(k => '<section class="bloque"><h2>' + k + '</h2><div class="herrams bg-temas">' + listos.filter(t => t.curso === k).map(t => filaTema(salon, t)).join('') + '</div></section>').join('');
  }
  function vLista(salon) {
    const mios = propios();
    return c.barra('Bingo', '/salon/' + salon.id + '/herramientas') + '<main>' +
      '<section class="bloque"><h2>Mis bingos</h2>' + (mios.length ? '<div class="herrams bg-temas">' + mios.map(t => filaTema(salon, t)).join('') + '</div>' : '<p class="ayuda">Escriba sus propias palabras y la app arma las bolitas y las cartillas. También puede partir de un tema listo y cambiarlo.</p>') +
      '<a class="btn btn-pri bg-crear" href="#/salon/' + salon.id + '/bingo/nuevo">' + I.plus + ' Crear mi bingo</a></section>' +
      '<div class="dura bg-filtro" role="group" aria-label="Filtrar por curso">' + op('bg-curso', '', 'Todos', !filtroCurso, ' data-salon="' + salon.id + '"') + window.BINGO_CURSOS.map(k => op('bg-curso', k, k, k === filtroCurso, ' data-salon="' + salon.id + '"')).join('') + '</div>' +
      '<div class="bg-listos">' + listaTemas(salon) + '</div></main>';
  }

  /* ---------- Pantalla: jugar ---------- */
  function opcionesHtml() {
    const t = J.t, cfg = J.cfg; const x = t.items.find(y => y.p);
    return '<details class="quienes bg-ops"><summary>Opciones del juego</summary>' +
      (x ? '<p class="bg-op-t">Qué sale en la bolita</p><div class="dura" role="group" aria-label="Qué sale en la bolita">' + op('bg-canta', 'pista', 'La pista: ' + esc(x.p), cfg.canta === 'pista') + op('bg-canta', 'respuesta', 'Lo de la cartilla: ' + esc(x.r), cfg.canta === 'respuesta') + '</div>' : '') +
      '<p class="bg-op-t">Se gana con</p><div class="dura" role="group" aria-label="Se gana con">' + Object.keys(GANA).map(k => op('bg-gana', k, GANA[k], cfg.gana === k)).join('') + '</div>' +
      '<form class="bg-comp-f" data-bg-titulo novalidate><label class="campo"><span>Título del juego</span><input name="titulo" type="text" maxlength="32" autocomplete="off" value="' + esc(tituloDe(J.salon, t)) + '"></label><button class="btn btn-sec" type="submit">Cambiar</button></form>' +
      '<p class="bg-op-t">Voz</p><button type="button" class="btn btn-sec bg-probar" data-action="bg-probar">Probar la voz</button></details>';
  }
  function comprobarHtml() {
    return '<details class="quienes bg-comp"><summary>Comprobar una cartilla</summary><form class="bg-comp-f" data-bg-comp novalidate><label class="campo"><span>Número de la cartilla</span><input name="num" type="text" inputmode="numeric" maxlength="3" autocomplete="off" placeholder="Ej.: 7"></label><button class="btn btn-pri" type="submit">Comprobar</button></form><div class="bg-veredicto" aria-live="polite"></div></details>';
  }
  function vJugar(salon, t) {
    volVoz = 1;
    J = { salon, t, cfg: cfgDe(salon, t), p: partida(salon, t), ritmo: 0, reloj: 0, sacando: false, vista: false, id: String(++turno) };
    esperarBombo(J, 0); const i = actual();
    return c.barra(t.nombre, '/salon/' + salon.id + '/bingo') + '<main>' + pestanas(salon, t, 'jugar') +
      '<section class="bloque sorteo-zona bg-zona"><div class="bg-escena" data-canta="' + J.cfg.canta + '" data-n="' + J.p.n + '" data-j="' + J.id + '"><div class="bg-titulo">' + tituloHtml() + '</div><div class="bg-bombo" aria-hidden="true"></div><div class="bg-sale"><div class="bg-caja" aria-live="polite">' + (i >= 0 ? bola(t, J.cfg, i) : '<p class="bg-lema">¿Listos con su cartilla?</p>') + '</div><div class="bg-pie-bola">' + respuestaHtml() + '</div><p class="bg-cuenta">' + cuentaHtml() + '</p></div></div>' +
      '<div class="bg-mandos"><button class="btn btn-pri" data-action="bg-sacar">' + textoSacar() + '</button><button class="btn btn-sec" data-action="bg-repetir"' + (J.p.n ? '' : ' disabled') + '>Repetir</button>' +
      '<div class="dura bg-ritmo" role="group" aria-label="Cada cuánto sale una bolita">' + RITMOS.map(r => op('bg-ritmo', r[0], r[1], r[0] === 0)).join('') + '</div></div>' +
      '<div class="bg-resumen">' + resumenHtml() + '</div>' +
      '<div class="bg-abajo">' + comprobarHtml() + opcionesHtml() + '<button class="btn btn-link" data-action="bg-nuevo">Empezar un juego nuevo</button></div>' +
      '<div class="sorteo-pie">' + botonVoz() + c.botonSonido() + c.botonCompleta(false) + '</div></section></main>';
  }
  const textoSacar = () => J.p.n >= J.p.orden.length ? 'Ya salieron todas' : J.ritmo ? 'Pausar' : 'Sacar bolita';
  function pintar(entra) {
    const z = app.querySelector('.bg-zona'); if (!z || !J) return; const i = actual();
    z.querySelector('.bg-caja').innerHTML = i >= 0 ? bola(J.t, J.cfg, i) : '<p class="bg-lema">¿Listos con su cartilla?</p>';
    if (entra && i >= 0) z.querySelector('.bg-bola').classList.add('entra');
    z.querySelector('.bg-escena').dataset.canta = J.cfg.canta; z.querySelector('.bg-escena').classList.remove('sacando'); z.querySelector('.bg-pie-bola').innerHTML = respuestaHtml(); z.querySelector('.bg-cuenta').textContent = cuentaHtml();
    z.querySelector('.bg-resumen').innerHTML = resumenHtml(entra); acomodar(); pintarMandos();
  }
  function pintarMandos() {
    const b = app.querySelector('[data-action=bg-sacar]'); if (!b) return; const fin = J.p.n >= J.p.orden.length;
    b.textContent = textoSacar(); b.disabled = fin || (J.sacando && !J.ritmo);
    app.querySelector('[data-action=bg-repetir]').disabled = !J.p.n || J.sacando;
    app.querySelectorAll('.bg-ritmo button').forEach(x => x.setAttribute('aria-pressed', Number(x.dataset.v) === J.ritmo));
  }
  function sacar() {
    if (!J || J.sacando || J.p.n >= J.p.orden.length) return;
    const yo = J; J.sacando = true; pintarMandos(); clearTimeout(J.reloj);
    if (frase) callar();
    const z = app.querySelector('.bg-escena'), tres = B && !quieto(); const dura = tres ? B.dura : quieto() ? 60 : 500; if (z) z.classList.add('sacando');
    if (tres) {
      B.sacar(J.p.orden[J.p.n], enBombo()); // los choques suenan solos, desde el 3D
      J.golpe = setTimeout(() => { if (J === yo) c.Sonido.canal(); }, B.cae);
    } else if (dura > 100) c.Sonido.bombo(dura / 1000, enBombo().length);
    J.espera = setTimeout(() => {
      if (J !== yo) return;
      J.sacando = false; J.vista = false; J.p.n++; guardarPartida(J.salon, J.t, J.p);
      const fin = J.p.n >= J.p.orden.length; if (fin) J.ritmo = 0;
      quitarVeredicto(); pintar(true); if (B && !tres) B.poner(actual(), enBombo()); c.Sonido.salida(); setTimeout(() => { if (J === yo) cantar(); }, 750);
      if (J.ritmo) J.reloj = setTimeout(sacar, J.ritmo * 1000);
    }, dura);
  }
  function pausar() { if (!J) return; J.ritmo = 0; clearTimeout(J.reloj); pintarMandos(); }
  function quitarVeredicto() { const v = app.querySelector('.bg-veredicto'); if (v) v.innerHTML = ''; }
  // Al salir de la pantalla se apaga todo
  function parar() { if (J) { clearTimeout(J.reloj); clearTimeout(J.espera); clearTimeout(J.golpe); } J = null; if (B) B.destruir(); B = null; if (vigia) vigia.disconnect(); vigia = null; callar(); c.Sonido.callarBingo(); }

  function tablaCartilla(t, cfg, celdas, marcadas, grupo, faltan) {
    return '<div class="bg-cart" style="--l:' + cfg.lado + '">' + (t.clasico ? LETRAS.map((l, i) => '<b style="--c:' + COL[i] + '">' + l + '</b>').join('') : '') + celdas.map((k, i) => {
      const x = k === -1 ? 'LIBRE' : t.items[k].r; const larga = Math.max.apply(null, x.split(' ').map(w => w.length));
      const m = marcadas && (k === -1 || marcadas.has(k));
      return '<span class="' + (k === -1 ? 'libre ' : (i % cfg.lado + Math.floor(i / cfg.lado)) % 2 ? 'tinte ' : '') + (m ? 'm ' : '') + (grupo && grupo.includes(i) ? (faltan.includes(i) ? 'falta' : 'g') : '') + '" style="--t:' + Math.min(30, 130 / Math.max(3, larga)).toFixed(1) + '">' + esc(x) + '</span>';
    }).join('') + '</div>';
  }
  function comprobar(f) {
    const v = f.parentNode.querySelector('.bg-veredicto'); const n = parseInt(f.elements.num.value, 10); const cfg = J.cfg;
    const max = Math.max(reparto(J.salon, cfg).pop().n, nombresDe(J.salon, cfg).length);
    if (!(n >= 1 && n <= max)) { v.innerHTML = '<p class="error" role="alert">Escriba un número de cartilla del 1 al ' + max + '.</p>'; f.elements.num.focus(); return; }
    pausar(); if (J.sacando) return;
    const sal = salidas(), celdas = cartillas(J.salon, J.t, cfg, n)[n - 1], r = revisar(celdas, cfg, sal), gano = !r.faltan.length; const nom = nombresDe(J.salon, cfg)[n - 1];
    v.innerHTML = '<div class="bg-ver-caja" data-e="' + (gano ? 'si' : 'no') + '"><p class="bg-ver-t">' + (gano ? '¡BINGO!' : 'Todavía no') + '</p><p>Cartilla ' + n + (nom ? ' · ' + esc(nom) : '') + '. ' + (gano ? 'Todo lo marcado sí salió.' : 'Le ' + (r.faltan.length === 1 ? 'falta: ' : 'faltan: ') + r.faltan.slice(0, 6).map(i => '<b>' + esc(J.t.items[celdas[i]].r) + '</b>').join(', ') + (r.faltan.length > 6 ? ' y ' + (r.faltan.length - 6) + ' más' : '') + '.') + '</p>' +
      tablaCartilla(J.t, cfg, celdas, sal, r.grupo, r.faltan) + '<p class="bg-cod">La hoja del alumno debe decir «Juego ' + codigo(J.salon, J.t, cfg) + '». Si dice otro código, es de otra mezcla.</p></div>';
    if (gano) { c.confeti(v.firstChild); c.Sonido.gana(); setTimeout(() => decir('¡Bingo!', 'es'), 700); }
    v.scrollIntoView({ block: 'nearest', behavior: quieto() ? 'auto' : 'smooth' });
  }

  /* ---------- Bombo en 3D (bombo3d.js). Si el aparato no puede con él, queda la bolita sola y el juego sigue ---------- */
  let B = null;
  const datoBola = (i) => ({ texto: enBola(J.t, J.cfg, i), letra: letraDe(J.t, i), color: COL[colorDe(J.t, i)] });
  const enBombo = () => J.p.orden.slice(J.p.n);
  // La pantalla aparece con una transición: se espera a que el escenario exista
  function esperarBombo(yo, n) { setTimeout(() => { if (J !== yo || n > 400) return; const e = app.querySelector('.bg-escena[data-j="' + yo.id + '"]'); if (e) { vigia = new ResizeObserver(acomodar); vigia.observe(app.querySelector('.bg-resumen')); montarBombo(yo, e); } else esperarBombo(yo, n + 1); }, n ? 25 : 0); }
  function montarBombo(yo, e) {
    import('./bombo3d.js').then(m => J !== yo || !e.isConnected ? null : m.crear(e, { dato: datoBola, choque: c.Sonido.choque, resto: enBombo(), grande: actual() }).then(b => {
      if (J !== yo || !e.isConnected) return b.destruir(); B = b; B.dura = m.DURACION; B.cae = m.CAIDA; e.classList.add('con3d'); if (J.sacando || J.p.n !== e.dataset.n * 1) B.poner(actual(), enBombo());
    })).catch(() => { e.classList.add('sin3d'); });
  }

  /* ---------- Pantalla: cartillas ---------- */
  let K = null; // { salon, t }
  function extrasHtml(salon, cfg) {
    const g = new Map(); cfg.extras.forEach(x => g.set(x.nom, (g.get(x.nom) || []).concat(x.n))); const als = S.alumnos(salon.id);
    return '<section class="panel bg-extras"><div><h2>Cartillas extra</h2><p class="bg-nota">Para darle más solo a algunos, o para tener unas sin nombre. Si es para todo el salón, use «Cartillas para cada alumno», arriba. Cada una sale distinta y con su propio número.</p></div>' +
      '<form class="bg-extra-f" data-bg-extra novalidate><label class="campo"><span>Para</span><select name="quien"><option value="">Sin nombre</option>' + als.map(a => '<option value="a:' + esc(a.nombre) + '">' + esc(a.nombre) + '</option>').join('') + '<option value="otro"' + (c.enPrueba() ? ' disabled>Escribir otro nombre (con su cuenta)' : '>Escribir otro nombre') + '</option>' + '</select></label>' +
      '<label class="campo bg-otro" hidden><span>Nombre que saldrá en la cartilla</span><input name="otro" type="text" maxlength="40" autocomplete="off"></label>' +
      '<label class="campo"><span>Cuántas</span><select name="num">' + [1, 2, 3, 4, 5, 6, 8, 10].map(n => '<option>' + n + '</option>').join('') + '</select></label><button class="btn btn-sec" type="submit">Agregar</button></form>' +
      (g.size ? '<ul class="bg-extra-l">' + [...g].map(([nom, ns]) => '<li><span><strong>' + esc(nom || 'Sin nombre') + '</strong><small>' + c.plural(ns.length, 'cartilla', 'cartillas') + ': N° ' + ns.join(', ') + '</small></span><button type="button" data-action="bg-extra-quitar" data-v="' + esc(nom) + '" aria-label="Quitar las extra de ' + esc(nom || 'sin nombre') + '">Quitar</button></li>').join('') + '</ul>' : '') + '</section>';
  }
  function agregarExtra(f) {
    const q = f.elements.quien.value, nom = q === 'otro' ? limpio(f.elements.otro.value) : q.slice(2), cuantas = Number(f.elements.num.value), cfg = cfgDe(K.salon, K.t);
    if (q === 'otro' && !nom) { c.toast('Escriba el nombre que saldrá en la cartilla.'); return f.elements.otro.focus(); }
    if (cfg.extras.length + cuantas > MAX_EXTRA) return c.toast('Se pueden tener hasta ' + MAX_EXTRA + ' cartillas extra.');
    const n = Math.max(reparto(K.salon, cfg).pop().n, (cfg.lista || []).length);
    cambiarCart({ extras: cfg.extras.concat(Array.from({ length: cuantas }, (_, i) => ({ n: n + 1 + i, nom }))) });
    c.toast(c.plural(cuantas, 'cartilla extra', 'cartillas extra') + (nom ? ' para ' + nom : ' sin nombre'));
  }
  function cuerpoCartillas() {
    const salon = K.salon, t = K.t, cfg = cfgDe(salon, t), ls = ladosDe(t), als = S.alumnos(salon.id).length, muestra = cartillas(salon, t, cfg, 2), rep = reparto(salon, cfg), noms = porNumero(rep), nx = cfg.extras.length;
    const falta = [4, 5].find(n => !t.clasico && !ls.includes(n));
    const color = cfg.dis === 'color', tit = tituloDe(salon, t), m = /^bingo\b\s*(.*)$/i.exec(tit);
    const linda = (x, i) => '<div class="bg-linda"><div class="bg-linda-cab">' + (m && !t.clasico ? letrasHtml() + '<strong>' + esc(m[1]) + '</strong>' : '<strong>' + esc(tit) + '</strong>') + '<em>N° ' + (i + 1) + '</em></div><div class="bg-linda-nom"><span>' + esc(noms[i] || 'Nombre:') + '</span><small>' + esc(t.nombre) + '</small></div>' + tablaCartilla(t, cfg, x) + '</div>';
    return '<div class="bg-cfg"><section class="panel"><div><p class="bg-op-t">Diseño</p><div class="dura" role="group" aria-label="Diseño de la cartilla">' + op('bg-dis', 'color', 'A color', color) + op('bg-dis', 'simple', 'Sencilla', !color) + '</div><p class="bg-nota">' + (color ? 'Para impresora a color.' : 'En blanco y negro, para fotocopiar y gastar poca tinta.') + '</p></div><div><p class="bg-op-t">Tamaño</p><div class="dura" role="group" aria-label="Tamaño de la cartilla">' + (t.clasico ? [5] : [3, 4, 5]).map(n => op('bg-lado', n, n + ' × ' + n, cfg.lado === n, ls.includes(n) ? '' : ' disabled')).join('') + '</div>' + (falta ? '<p class="bg-nota">Para ' + falta + ' × ' + falta + ' hacen falta ' + MINIMO[falta] + ' palabras. Este bingo tiene ' + t.items.length + '.</p>' : '') + '</div>' +
      '<div><p class="bg-op-t">Se gana con</p><div class="dura" role="group" aria-label="Se gana con">' + Object.keys(GANA).map(k => op('bg-gana', k, GANA[k], cfg.gana === k)).join('') + '</div></div>' +
      (als ? '<div><p class="bg-op-t">Cartillas para cada alumno</p><div class="dura" role="group" aria-label="Cartillas para cada alumno">' + [1, 2, 3, 4, 5].map(n => op('bg-cada', n, n, cfg.cada === n, n > maxCada(t, cfg.lado, als) ? ' disabled' : '')).join('') + '</div>' + (cfg.cada > 1 ? '<p class="bg-nota">' + als + ' alumnos × ' + cfg.cada + ' = <strong>' + cfg.cuantas + ' cartillas</strong>, todas distintas.' + (cfg.nombres ? ' En el PDF salen juntas las de cada alumno.' : '') + '</p>' : '') + '</div>' : '') +
      (cfg.cada > 1 ? '' : '<div><p class="bg-op-t">Cuántas cartillas</p><div class="bg-cuantas"><button type="button" data-action="bg-cuantas" data-v="-1" aria-label="Una menos">−</button><output>' + cfg.cuantas + '</output><button type="button" data-action="bg-cuantas" data-v="1" aria-label="Una más">+</button>' + (als && cfg.cuantas !== Math.min(als, MAX_CART) ? '<button type="button" class="bg-als" data-action="bg-cuantas" data-v="als">Una por alumno (' + als + ')</button>' : '') + '</div></div>') +
      '<div><p class="bg-op-t">Cartillas por hoja</p><div class="dura" role="group" aria-label="Cartillas por hoja">' + [1, 2, 4].map(n => op('bg-hoja', n, n, cfg.hoja === n)).join('') + '</div></div>' +
      (als ? '<label class="bg-check"><input type="checkbox" data-bg-nombres' + (cfg.nombres ? ' checked' : '') + '><span>Poner el nombre de cada alumno</span></label>' : '') + '</section>' +
      '<section class="bg-muestras" aria-label="Así se ven">' + muestra.map((x, i) => color ? '<figure>' + linda(x, i) + '</figure>' : '<figure><figcaption><strong>Cartilla ' + (i + 1) + '</strong><span>' + esc(noms[i] || 'Nombre: ____________') + '</span></figcaption>' + tablaCartilla(t, cfg, x) + '</figure>').join('') + '</section></div>' +
      extrasHtml(salon, cfg) +
      '<div class="bg-acciones"><button class="btn btn-pri" data-action="bg-pdf">' + I.down + ' Descargar ' + c.plural(rep.length, 'cartilla', 'cartillas') + ' en PDF</button>' + (nx ? '<button class="btn btn-sec" data-action="bg-pdf" data-v="extra">Solo ' + (nx === 1 ? 'la extra' : 'las ' + nx + ' extra') + '</button>' : '') + '<button class="btn btn-sec" data-action="bg-mezclar">Mezclar de nuevo</button></div>' +
      '<p class="ayuda">Todas salen distintas y numeradas. Durante el juego, escriba el número en «Comprobar una cartilla» y la app le dice si de verdad hay bingo. La última hoja del PDF es la lista para el profesor.</p>';
  }
  function vCartillas(salon, t) { K = { salon, t }; return c.barra(t.nombre, '/salon/' + salon.id + '/bingo') + '<main>' + pestanas(salon, t, 'cartillas') + '<div class="bg-cartillas">' + cuerpoCartillas() + '</div></main>'; }
  function cambiarCart(cambio) { guardarCfg(K.salon, K.t, cambio); const z = app.querySelector('.bg-cartillas'); if (z) z.innerHTML = cuerpoCartillas(); }

  /* PDF hecho aquí mismo (A4 parado, Helvetica). Dos diseños: sencillo, en blanco y negro para no gastar tinta, y a color */
  function pdf(salon, t, cfg, rep) {
    const W = 595, H = 842, M = 30, AN = c.PDF_AN; const pags = []; let o = '';
    const lim = (s) => String(s == null ? '' : s).replace(/[“”«»]/g, '"').replace(/[‘’]/g, "'").replace(/[–—−]/g, '-').replace(/…/g, '...').replace(/[^\x20-\x7e\xa1-\xff]/g, '').trim();
    const an = (s, sz, neg) => { let w = 0; for (const ch of s) { const k = ch.normalize('NFD').charCodeAt(0); const a = k >= 32 && k <= 126 ? AN[k - 32] : 584; w += !neg || (k >= 48 && k <= 57) ? a : a < 300 ? a * 1.25 : a * 1.1; } return w / 1000 * sz; };
    const cad = (s) => { let r = ''; for (const ch of lim(s)) { const k = ch.charCodeAt(0); r += k > 126 ? '\\' + k.toString(8) : '\\()'.includes(ch) ? '\\' + ch : ch; } return r; };
    const f = (n) => n.toFixed(1);
    const txt = (x, y, s, sz, neg, gris) => { o += 'BT /F' + (neg ? 2 : 1) + ' ' + f(sz) + ' Tf ' + (typeof gris === 'string' ? gris : (gris || 0) + ' g') + ' ' + f(x) + ' ' + f(H - y) + ' Td (' + cad(s) + ') Tj ET\n'; };
    const centro = (x, y, s, sz, neg, gris) => txt(x - an(lim(s), sz, neg) / 2, y, s, sz, neg, gris);
    const caja = (x, y, w, h, gris, g) => { o += (gris != null ? gris + ' g ' : '') + '0 G ' + (g || 1) + ' w ' + f(x) + ' ' + f(H - y - h) + ' ' + f(w) + ' ' + f(h) + ' re ' + (gris != null ? 'B' : 'S') + '\n'; };
    const partir = (s, sz, max) => { const out = []; let l = ''; lim(s).split(/\s+/).forEach(p => { const pr = l ? l + ' ' + p : p; if (!l || an(pr, sz, true) <= max) l = pr; else { out.push(l); l = p; } }); if (l) out.push(l); return out; };
    const recorta = (s, sz, neg, max) => { s = lim(s); if (an(s, sz, neg) <= max) return s; while (s && an(s + '...', sz, neg) > max) s = s.slice(0, -1); return s + '...'; };
    const enCelda = (s, x, y, w, h, tono) => { const aire = Math.min(12, w * .12); let sz = Math.min(h * (/^\d+$/.test(s) ? .44 : .3), tono ? 58 : 34), ls; for (; sz > 5; sz -= .5) { ls = partir(s, sz, w - aire); if (ls.length * sz * 1.12 <= h - 8 && ls.every(l => an(l, sz, true) <= w - aire)) break; } const y0 = y + h / 2 - ls.length * sz * 1.12 / 2 + sz * .86; ls.forEach((l, i) => centro(x + w / 2, y0 + i * sz * 1.12, l, sz, true, tono)); };
    const cod = codigo(salon, t, cfg), L = cfg.lado, gap = 18;
    const cols = cfg.hoja === 4 ? 2 : 1, fils = cfg.hoja === 1 ? 1 : 2; const cw = (W - 2 * M - (cols - 1) * gap) / cols, ch = (H - 2 * M - (fils - 1) * gap) / fils;
    // Piezas del diseño a color: rectángulos redondeados, círculos y bolitas con brillo
    const rgb = (h) => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3)).join(' '), TINTA = rgb('#14256B') + ' rg', BLANCO = '1 g';
    const redondo = (x, y, w, h, q) => { const z = H - y - h, k = q * .4477; return [[x + q, z, 'm'], [x + w - q, z, 'l'], [x + w - k, z, x + w, z + k, x + w, z + q, 'c'], [x + w, z + h - q, 'l'], [x + w, z + h - k, x + w - k, z + h, x + w - q, z + h, 'c'], [x + q, z + h, 'l'], [x + k, z + h, x, z + h - k, x, z + h - q, 'c'], [x, z + q, 'l'], [x, z + k, x + k, z, x + q, z, 'c']].map(a => a.map(n => typeof n === 'number' ? n.toFixed(2) : n).join(' ')).join(' ') + ' h '; };
    const placa = (x, y, w, h, q, col) => { o += rgb(col) + ' rg ' + redondo(x, y, w, h, q) + 'f\n'; };
    const bolaPdf = (cx, cy, q, i, l) => { o += 'q ' + redondo(cx - q, cy - q, 2 * q, 2 * q, q) + 'W n ' + q.toFixed(2) + ' 0 0 ' + q.toFixed(2) + ' ' + f(cx) + ' ' + f(H - cy) + ' cm /B' + i + ' sh Q\n'; placa(cx - q * .7, cy - q * .7, q * 1.4, q * 1.4, q * .7, '#FFFFFF'); centro(cx, cy + q * .36, l, q, true, TINTA); };
    const estrella = (cx, cy, q) => { o += '1 g ' + Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? q * .45 : q; return f(cx + Math.cos(a) * d) + ' ' + f(H - cy + Math.sin(a) * d) + (i ? ' l' : ' m'); }).join(' ') + ' h f\n'; };
    function aColor(celdas, quien, x0, y0) {
      const ch_ = cfg.hoja === 4, u = ch_ ? .66 : cfg.hoja === 1 ? 1.2 : 1, pad = 13 * u, f1 = 32 * u, f2 = 24 * u, sep = 7 * u, e = ch_ ? 2.5 : 4, pie = 17 * u, cab = pad + f1 + sep + f2 + sep, let_ = t.clasico ? 30 * u : 0;
      const w = cw, x = x0, ix = x + pad, iw = w - 2 * pad, wc = (iw - (L - 1) * e) / L, hc = Math.min((ch - cab - let_ - pie - (L - 1) * e) / L, wc * (ch_ ? 1.2 : 1)), alto = cab + let_ + L * hc + (L - 1) * e + pie, y = y0 + (ch - alto) / 2;
      o += 'q ' + redondo(x, y, w, alto, 16 * u) + 'W n q ' + f(w) + ' 0 0 ' + f(alto) + ' ' + f(x) + ' ' + f(H - y - alto) + ' cm /Fo sh Q\n'; // fondo azul y dos círculos suaves, como en la pantalla del juego
      const cx1 = x + w * .8, r1 = 62 * u, r2 = 34 * u; placa(cx1 - r1, y - r1 * .9, 2 * r1, 2 * r1, r1, '#2F5BE0'); placa(x + w - r2 * .9, y + 22 * u, 2 * r2, 2 * r2, r2, '#3D6BEF'); o += 'Q\n';
      const tit = tituloDe(salon, t), m = t.clasico ? null : /^bingo\b\s*(.*)$/i.exec(tit), q = f1 / 2, ym = y + pad + q; let tx = ix;
      if (m) { LETRAS.forEach((l, i) => bolaPdf(ix + q + i * (f1 + 2 * u), ym, q, i, l)); tx = ix + 5 * (f1 + 2 * u) + 6 * u; }
      const num = 'N° ' + quien.n, sn = 15 * u, wn = an(num, sn, true) + 18 * u; placa(ix + iw - wn, ym - 13 * u, wn, 26 * u, 13 * u, '#FFD54A'); centro(ix + iw - wn / 2, ym + sn * .36, num, sn, true, TINTA);
      const tt = lim(m ? m[1] : tit), mx = ix + iw - wn - 8 * u - tx; let st = 22 * u; while (st > 9 * u && an(tt, st, true) > mx) st -= .5; if (tt) txt(tx, ym + st * .35, recorta(tt, st, true, mx), st, true, BLANCO);
      const y2 = y + pad + f1 + sep, sq = 11.5 * u, wt = Math.min(iw * .4, an(lim(t.nombre), 10 * u, true) + 2), wp = iw - wt - 10 * u; placa(ix, y2, wp, f2, f2 / 2, '#FFFFFF');
      if (quien.nom) txt(ix + 11 * u, y2 + f2 / 2 + sq * .36, recorta(quien.nom, sq, true, wp - 22 * u), sq, true, TINTA); else txt(ix + 11 * u, y2 + f2 / 2 + sq * .36, 'Nombre:', sq, false, TINTA);
      const tn = recorta(t.nombre, 10 * u, true, wt); txt(ix + iw - an(tn, 10 * u, true), y2 + f2 / 2 + 3.6 * u, tn, 10 * u, true, BLANCO);
      let yc = y + cab; if (t.clasico) { LETRAS.forEach((l, i) => bolaPdf(ix + wc / 2 + i * (wc + e), yc + let_ / 2 - 2 * u, let_ / 2 - 2 * u, i, l)); yc += let_; }
      celdas.forEach((id, i) => { const col = i % L, fil = Math.floor(i / L), cx = ix + col * (wc + e), cy = yc + fil * (hc + e);
        placa(cx, cy, wc, hc, Math.min(8 * u, hc / 4), id === -1 ? '#FFD54A' : (col + fil) % 2 ? '#E3ECFF' : '#FFFFFF');
        if (id === -1) { const s1 = Math.min(hc * .2, wc * .2); estrella(cx + wc / 2, cy + hc * .36, hc * .24); centro(cx + wc / 2, cy + hc * .84, 'LIBRE', s1, true, TINTA); } else enCelda(t.items[id].r, cx, cy, wc, hc, TINTA); });
      txt(ix, y + alto - pie / 2 + 3 * u, 'Juego ' + cod + '   ·   Se gana con: ' + GANA[cfg.gana].toLowerCase(), ch_ ? 6.5 : 8.5 * u, false, BLANCO);
    }
    const todas = cartillas(salon, t, cfg, Math.max.apply(null, rep.map(x => x.n)));
    rep.forEach((quien, k) => { const celdas = todas[quien.n - 1];
      const pos = k % cfg.hoja; if (k && !pos) { pags.push(o); o = ''; }
      const x0 = M + (pos % cols) * (cw + gap), y0 = M + Math.floor(pos / cols) * (ch + gap); if (cfg.dis === 'color') return aColor(celdas, quien, x0, y0);
      const chico = cfg.hoja === 4; const cab = chico ? 58 : 66, pie = 16, let_ = t.clasico ? (chico ? 20 : 28) : 0;
      const w = Math.min(cw, cfg.hoja === 1 ? cw : (ch - cab - pie - let_) / L * L * 1.45), x = x0 + (cw - w) / 2, hc = Math.min((ch - cab - pie - let_) / L, w / L), wc = w / L;
      txt(x, y0 + (chico ? 20 : 26), 'BINGO', chico ? 20 : 27, true); const wb = an('BINGO', chico ? 20 : 27, true);
      const num = 'N° ' + quien.n, sn = chico ? 14 : 19; txt(x + w - an(num, sn, true), y0 + (chico ? 18 : 24), num, sn, true);
      txt(x + wb + 10, y0 + (chico ? 18 : 24), recorta(t.nombre, chico ? 9 : 12, false, w - wb - an(num, sn, true) - 24), chico ? 9 : 12, false, .25);
      const st = chico ? 9 : 12, yn = y0 + (chico ? 42 : 50); const nom = quien.nom;
      if (nom) txt(x, yn, recorta(nom, st, true, w), st, true); else { txt(x, yn, 'Nombre:', st); const a = an('Nombre:', st) + 6; o += '0 G 0.7 w ' + f(x + a) + ' ' + f(H - yn - 2) + ' m ' + f(x + w) + ' ' + f(H - yn - 2) + ' l S\n'; }
      let y = y0 + cab; if (t.clasico) { LETRAS.forEach((l, i) => { caja(x + i * wc, y, wc, let_, .82, 1.2); centro(x + (i + .5) * wc, y + let_ * .74, l, let_ * .68, true); }); y += let_; }
      celdas.forEach((id, i) => { const cx = x + (i % L) * wc, cy = y + Math.floor(i / L) * hc; caja(cx, cy, wc, hc, id === -1 ? .9 : null, 1); enCelda(id === -1 ? 'LIBRE' : t.items[id].r, cx, cy, wc, hc); });
      caja(x, y, w, hc * L, null, 2.2); txt(x, y + hc * L + 11, 'Juego ' + cod + '   ·   Se gana con: ' + GANA[cfg.gana].toLowerCase(), chico ? 7 : 8.5, false, .3);
    });
    pags.push(o); o = '';
    // Hoja del profesor: todo lo que puede salir, con casillas para marcar
    const cabP = () => { txt(M, M + 16, 'Lista para el profesor', 17, true); txt(M, M + 33, recorta(t.nombre + '  ·  ' + salon.nombre + '  ·  Juego ' + cod, 10, false, W - 2 * M), 10, false, .25); };
    cabP(); const nc = t.clasico || !tienePistas(t) ? 5 : 2, filas = 34, wcol = (W - 2 * M) / nc;
    t.items.forEach((x, i) => { const j = i % (nc * filas); if (i && !j) { pags.push(o); o = ''; cabP(); } const cx = M + Math.floor(j / filas) * wcol, cy = M + 52 + (j % filas) * 21.5; caja(cx, cy, 10, 10, null, .8);
      const r = recorta((t.clasico ? letraDe(t, i) + ' ' : '') + x.r, 9.5, true, wcol - 24); txt(cx + 15, cy + 8.8, r, 9.5, true); if (x.p) { const a = an(r, 9.5, true); txt(cx + 15 + a + 6, cy + 8.8, recorta(x.p, 8, false, wcol - a - 34), 8, false, .3); } });
    pags.push(o);
    const tono = (tipo, coords, a, b) => '<< /ShadingType ' + tipo + ' /ColorSpace /DeviceRGB /Coords [' + coords + '] /Extend [true true] /Function << /FunctionType 2 /Domain [0 1] /C0 [' + rgb(a) + '] /C1 [' + rgb(b) + '] /N 1 >> >>';
    const tonos = cfg.dis === 'color' ? ' /Shading << /Fo ' + tono(2, '0 1 0 0', '#2552D8', '#1A3795') + COL.map((x, i) => ' /B' + i + ' ' + tono(3, '-.35 .45 0 0 0 1.05', '#FFFFFF', x)).join('') + ' >>' : '';
    const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>']; const kids = [];
    pags.forEach(p => { const n = objs.length + 1; kids.push(n + ' 0 R'); objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >>' + tonos + ' >> /Contents ' + (n + 1) + ' 0 R >>', '<< /Length ' + p.length + ' >>\nstream\n' + p + 'endstream'); });
    objs[1] = '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + kids.length + ' >>';
    let s = '%PDF-1.4\n'; const pos = []; objs.forEach((x, i) => { pos.push(s.length); s += (i + 1) + ' 0 obj\n' + x + '\nendobj\n'; }); const xr = s.length;
    s += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + pos.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xr + '\n%%EOF\n';
    const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255; return b;
  }
  function bajarPdf(soloExtra) {
    const cfg = cfgDe(K.salon, K.t), todo = reparto(K.salon, cfg), rep = soloExtra ? todo.filter(x => x.extra) : todo;
    guardarCfg(K.salon, K.t, { lista: porNumero(rep, soloExtra ? cfg.lista || porNumero(todo) : null), ...(cfg.cada > 1 ? {} : { cuantas: cfg.cuantas }) }); // queda anotado a quién le tocó cada número
    const url = URL.createObjectURL(new Blob([pdf(K.salon, K.t, cfg, cfg.cada > 1 && cfg.nombres ? paraImprimir(K.salon, rep) : rep)], { type: 'application/pdf' })); const a = document.createElement('a');
    a.href = url; a.download = ('Bingo - ' + K.t.nombre + ' - ' + K.salon.nombre + (soloExtra ? ' - extra' : '') + (cfg.dis === 'color' ? ' - a color' : '')).replace(/[\\/:*?"<>|·]+/g, ' ').replace(/\s+/g, ' ').trim() + '.pdf'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
    c.toast('Cartillas descargadas');
  }

  /* ---------- Pantallas: palabras y editor ---------- */
  const aTexto = (t) => t.items.map(x => x.p ? x.p + ' = ' + x.r : x.r).join('\n');
  // Una línea por palabra; con "=" la izquierda es la pista y la derecha va en la cartilla
  function deTexto(txt) {
    const items = [], vistos = {}, repes = [];
    txt.split('\n').forEach(l => {
      const i = l.lastIndexOf('='); const r = limpio(i < 0 ? l : l.slice(i + 1)).slice(0, 40), p = i < 0 ? '' : limpio(l.slice(0, i)).slice(0, 90); if (!r) return;
      const k = r.toLowerCase(); if (vistos[k]) return repes.push(r); vistos[k] = 1; items.push({ r, p });
    });
    return { items: items.slice(0, 120), repes };
  }
  function avisoEditor(txt) {
    const d = deTexto(txt), n = d.items.length;
    return (n < 12 ? 'Van ' + n + '. Faltan ' + (12 - n) + ' para poder jugar.' : c.plural(n, 'palabra', 'palabras') + '. Alcanza para cartillas de ' + [3, 4, 5].filter(k => n >= MINIMO[k]).map(k => k + ' × ' + k).join(', ') + '.') + (d.repes.length ? ' Repetidas que no se cuentan: ' + d.repes.slice(0, 4).join(', ') + '.' : '');
  }
  // Mensaje para pedirle la lista a cualquier IA (ChatGPT, Gemini, Claude…) ya en el formato que lee deTexto()
  const IA_TIPOS = [['pista', 'Pista y respuesta'], ['palabra', 'Solo palabras']];
  const IA_NIVEL = { facil: ['Fácil', 'fácil para ese grado, para repasar lo básico'], medio: ['Intermedia', 'intermedia para ese grado: hay que recordar y pensar un poco'], dificil: ['Difícil', 'difícil para ese grado: exige pensar, sin salirse de lo que se enseña en ese grado'], mixto: ['Variada', 'variada para ese grado: un tercio fáciles, un tercio intermedias y un tercio difíciles, mezcladas'] };
  const FU = window.FuenteIA;
  function mensajeIA(d) {
    const pista = d.tipo !== 'palabra';
    return ['Eres un profesor con experiencia en colegios del Perú. Prepara la lista para jugar un bingo educativo con mis alumnos.', '',
      limpio(d.tema) ? 'Tema: ' + limpio(d.tema) : (d.fuente || 'ia') === 'ia' ? 'Tema: [ESCRIBE AQUÍ EL TEMA]' : '', d.etapa ? 'Grado: ' + (limpio(d.grado) ? limpio(d.grado) + (/primaria|secundaria|inicial/i.test(d.grado) ? '' : ' de ' + d.etapa) : d.etapa) : limpio(d.grado) ? 'Grado: ' + limpio(d.grado) : '', d.fuente === 'mias' ? 'Cantidad: una línea por cada pregunta que te doy' : 'Cantidad: ' + d.num + ' líneas', d.nivel && d.fuente !== 'mias' ? 'Dificultad: ' + IA_NIVEL[d.nivel][1] + '.' : '', limpio(d.extra) ? 'Indicaciones del profesor: ' + limpio(d.extra) : '', ''].concat(FU.mensaje(d), ['',
      'CÓMO SE JUEGA', pista ? 'Sale una bolita con la pista, la leo en voz alta y cada alumno busca la respuesta en su cartilla.' : 'Sale una bolita con la palabra, la leo en voz alta y cada alumno la busca en su cartilla.', '',
      'FORMATO (obligatorio)', pista ? 'Una por línea, primero la pista, luego el signo = y al final la respuesta:' : 'Una palabra por línea, sin nada más. No uses el signo =.',
      pista ? 'pista = respuesta' : '', '', 'Ejemplo del formato (no copies estos datos):', pista ? 'Capital del Perú = Lima\n7 × 8 = 56' : 'cóndor\nvicuña', '',
      'REGLAS']).concat([].concat([
        (pista ? 'La respuesta es corta: de 1 a 3 palabras y máximo 20 letras, porque va dentro de un cuadrito.' : 'Cada una es corta: de 1 a 3 palabras y máximo 20 letras, porque va dentro de un cuadrito.'),
        'No repitas ninguna ' + (pista ? 'respuesta' : 'palabra') + '.'
      ], pista ? ['Cada pista tiene una sola respuesta correcta dentro de toda la lista.', 'La pista es clara para ese grado, tiene máximo 80 letras y no dice la respuesta.', 'Usa el signo = una sola vez en cada línea.'] : [], [
        'Revisa que todo sea correcto. Si dudas de un dato, cámbialo por otro.',
        'No pongas números de lista, viñetas, negritas, títulos ni explicaciones.',
        'Entrega ' + (d.fuente === 'mias' ? 'todas las' : 'las ' + d.num) + ' líneas dentro de un solo bloque de código, para copiarlas fácil.'
      ]).map(x => '- ' + x)).join('\n').replace(/\n{3,}/g, '\n\n');
  }
  // Lo que se pega desde una IA a veces trae ```, viñetas, numeración, negritas o una frase de saludo: se deja solo la lista
  function limpiarPegado(txt) {
    let t = txt.replace(/\r\n?/g, '\n'); const bloque = t.match(/```[^\n]*\n([\s\S]*?)```/); if (bloque) t = bloque[1];
    let l = t.split('\n').map(x => x.replace(/\*\*|__|`/g, '').replace(/^\s*(?:[-*•–]|#+)\s+/, '').trim()).filter(Boolean);
    const num = /^\d{1,3}[.)]\s+/; if (l.filter(x => num.test(x)).length > l.length * .6) l = l.map(x => x.replace(num, ''));
    if (l.filter(x => x.includes('=')).length > l.length * .6) l = l.filter(x => x.includes('=') && !/^pista\s*=\s*respuesta$/i.test(x)); else l = l.filter(x => !/:$/.test(x));
    return l.join('\n');
  }
  const datosIA = () => { const z = app.querySelector('.bg-ia'), v = (k) => z.querySelector('[data-ia=' + k + ']').value; return { tema: v('tema'), grado: v('grado'), num: v('num'), tipo: v('tipo') }; };
  const pintarIA = () => { app.querySelector('.bg-ia-msj').value = mensajeIA(datosIA()); };
  function iaHtml(salon, abierto) {
    const grado = salon.nombre.split('·')[0].trim(); // sin el curso: el tema puede ser de otro
    const sel = (k, t, l, v) => '<label class="campo"><span>' + t + '</span><select data-ia="' + k + '">' + l.map(x => '<option value="' + x[0] + '"' + (x[0] === v ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select></label>';
    return '<details class="panel bg-ia"' + (abierto ? ' open' : '') + '><summary><span><strong>Que una IA escriba la lista</strong><small>Sirve con ChatGPT, Gemini, Claude o la que use</small></span></summary><div class="bg-ia-c">' +
      '<div class="bg-ia-d"><label class="campo bg-ia-tema"><span>Tema</span><input type="text" data-ia="tema" maxlength="120" autocomplete="off" placeholder="Ej.: Los planetas del sistema solar"></label>' +
      '<label class="campo"><span>Grado</span><input type="text" data-ia="grado" maxlength="40" autocomplete="off" value="' + esc(grado) + '"></label>' +
      sel('tipo', 'Qué sale en la bolita', IA_TIPOS, 'pista') + sel('num', 'Cuántas', [12, 20, 30, 40, 50].map(n => [n, n]), 30) + '</div>' +
      '<label class="campo"><span>Mensaje para la IA</span><textarea class="bg-ia-msj" rows="9" readonly>' + esc(mensajeIA({ tema: '', grado, num: 30, tipo: 'pista' })) + '</textarea></label>' +
      '<button type="button" class="btn btn-sec" data-action="bg-ia-copiar">' + I.copy + ' Copiar mensaje</button>' +
      '<p class="bg-nota">Péguelo en su IA, copie la lista que le dé y péguela abajo, en «Palabras». Revísela antes de jugar: las IA a veces se equivocan.</p></div></details>';
  }
  function vPalabras(salon, t) {
    if (S.bingos.propios[t.id]) return vEditor(salon, t);
    return c.barra(t.nombre, '/salon/' + salon.id + '/bingo') + '<main>' + pestanas(salon, t, 'palabras') +
      (t.clasico ? '<p class="ayuda">El bingo clásico usa los números del 1 al 75, repartidos en cinco columnas. No se puede cambiar; para usar otros números, cree su propio bingo.</p><a class="btn btn-pri" href="#/salon/' + salon.id + '/bingo/nuevo">' + I.plus + ' Crear mi bingo</a>'
        : '<a class="btn btn-pri" href="#/salon/' + salon.id + '/bingo/nuevo/' + t.id + '">Personalizar este bingo</a><ul class="lista bg-pal">' + t.items.map(x => '<li class="fila"><span class="fila-txt"><strong>' + esc(x.r) + '</strong>' + (x.p ? '<small>' + esc(x.p) + '</small>' : '') + '</span></li>').join('') + '</ul>') + '</main>';
  }
  /* Crear rápido: copiar el mensaje, pegar la respuesta y jugar (misma forma que en el millonario) */
  const BK = 'notaclara.bingo.borrador', EK = 'notaclara.millon.etapa'; // lo escrito no se pierde al ir a la IA y volver
  const borrador = () => { try { return JSON.parse(sessionStorage.getItem(BK)) || {}; } catch (e) { return {}; } };
  function revisionHtml(txt) {
    if (!limpio(txt)) return ''; const l = deTexto(txt).items, n = l.length;
    return '<p class="ml-rev-t' + (n < 12 ? ' mal' : '') + '" role="status">' + (n < 12 ? 'Van ' + n + ' y hacen falta al menos 12 distintas.' : I.ok + n + ' bolitas listas') + '</p>' +
      (n ? '<details class="ml-rev"><summary>Revisar la lista</summary><ol>' + l.map(x => '<li><strong>' + esc(x.p || x.r) + '</strong>' + (x.p ? '<span class="si">' + I.ok + esc(x.r) + '</span>' : '') + '</li>').join('') + '</ol></details>' : '');
  }
  function vCrear(salon) {
    const b = borrador(), d = { tema: b.tema || '', grado: b.grado === undefined ? '1ro' : b.grado, etapa: localStorage.getItem(EK) === 'primaria' ? 'primaria' : 'secundaria', num: [20, 30, 40, 50].includes(b.num) ? b.num : 30, nivel: IA_NIVEL[b.nivel] ? b.nivel : 'mixto', tipo: b.tipo === 'palabra' ? 'palabra' : 'pista', extra: b.extra || '', fuente: FU.valida(b.fuente), mias: b.mias || '', paginas: b.paginas || '' }, txt = b.txt || ''; K = { salon, ia: d };
    const campo = (k, tit, max, ej) => '<label class="campo"><span>' + tit + '</span><input type="text" data-bg-ia="' + k + '" maxlength="' + max + '" autocomplete="off" placeholder="' + ej + '" value="' + esc(d[k]) + '"></label>';
    const grupo = (k, tit, l) => '<div class="campo"><span>' + tit + '</span><div class="dura ml-op" role="group" aria-label="' + tit + '">' + l.map(x => op('bg-ia-op', x[0], x[1], d[k] === x[0], ' data-k="' + k + '"')).join('') + '</div></div>';
    return c.barra('Crear mi bingo', '/salon/' + salon.id + '/bingo') + '<main class="ml-crear"><form data-form="bingo" data-salon="' + salon.id + '" novalidate class="ml-crear bg-rapido">' +
      '<section class="panel ml-paso"><h2>1. Pídaselo a una IA</h2>' + grupo('fuente', '¿De dónde salen las preguntas?', FU.opciones) + FU.campos(d, 'data-bg-ia', esc) + campo('tema', '¿Sobre qué tema?', 120, 'Ej.: Los planetas') +
        '<div class="ml-dos">' + campo('grado', 'Grado', 40, 'Ej.: 4to') + grupo('etapa', 'Nivel', [['primaria', 'Primaria'], ['secundaria', 'Secundaria']]) + '</div>' +
        '<div class="ml-dos" data-solo-cantidad' + (d.fuente === 'mias' ? ' hidden' : '') + '>' + grupo('num', 'Cuántas bolitas', [20, 30, 40, 50].map(n => [n, n])) + grupo('nivel', 'Dificultad', Object.keys(IA_NIVEL).map(k => [k, IA_NIVEL[k][0]])) + '</div>' +
        grupo('tipo', 'Qué sale en la bolita', IA_TIPOS) + campo('extra', 'Algo más que deba saber (opcional)', 300, 'Ej.: solo hasta la página 40 del libro') +
        '<button type="button" class="btn btn-pri" data-action="bg-ia-rapido">' + I.copy + ' Copiar mensaje para la IA</button>' +
        '<p class="ml-ias">Péguelo en <a href="https://chatgpt.com/" target="_blank" rel="noopener">ChatGPT</a>, <a href="https://gemini.google.com/app" target="_blank" rel="noopener">Gemini</a> o <a href="https://claude.ai/new" target="_blank" rel="noopener">Claude</a>, y copie lo que responda.</p>' +
        '<details class="ml-rev"><summary>Ver el mensaje</summary><textarea class="ml-msj" rows="10" readonly aria-label="Mensaje para la IA">' + esc(mensajeIA(d)) + '</textarea></details></section>' +
      '<section class="panel ml-paso"><h2>2. Pegue aquí la respuesta</h2><button type="button" class="btn btn-sec" data-action="bg-ia-pegar">Pegar respuesta</button>' +
        '<label class="campo"><span>Respuesta de la IA</span><textarea name="palabras" class="ml-txt-ia" rows="7" spellcheck="false" placeholder="Capital del Perú = Lima&#10;7 × 8 = 56">' + esc(txt) + '</textarea></label>' +
        '<div class="ml-revision">' + revisionHtml(txt) + '</div><p class="error" role="alert" hidden></p><div class="ml-crear-b"><button class="btn btn-pri ml-empezar" type="submit"' + (deTexto(txt).items.length < 12 ? ' disabled' : '') + '>Crear y jugar</button></div>' +
        '<p class="ayuda">Si prefiere escribirlo usted, ponga una por línea: la pista, el signo <b>=</b> y lo que va en la cartilla. Sin pista, solo la palabra.</p></section></form></main>';
  }
  function anotar() {
    const z = app.querySelector('.bg-rapido'); if (!z || !K || !K.ia) return; z.querySelector('.ml-msj').value = mensajeIA(K.ia);
    sessionStorage.setItem(BK, JSON.stringify(Object.assign({}, K.ia, { txt: z.querySelector('[name=palabras]').value })));
  }
  function revisar() {
    const z = app.querySelector('.bg-rapido'), txt = z.querySelector('[name=palabras]').value, r = z.querySelector('.ml-revision'), ab = r.querySelector('details[open]');
    r.innerHTML = revisionHtml(txt); if (ab && r.querySelector('details')) r.querySelector('details').open = true; z.querySelector('[type=submit]').disabled = deTexto(txt).items.length < 12; anotar();
  }
  function vEditor(salon, t, base) {
    if (!t && !base) return vCrear(salon);
    const x = t || base; const nombre = t ? t.nombre : base ? base.nombre + ' (mi versión)' : '', txt = x ? aTexto(x) : '';
    return c.barra(t ? t.nombre : 'Crear mi bingo', '/salon/' + salon.id + '/bingo' + (base ? '/' + base.id + '/palabras' : '')) + '<main>' + (t ? pestanas(salon, t, 'palabras') : '') +
      '<form data-form="bingo" data-salon="' + salon.id + '"' + (t ? ' data-id="' + t.id + '"' : '') + ' novalidate class="bg-form">' + c.campo('nombre', 'Nombre del bingo', 'text', 'maxlength="50" autocomplete="off" placeholder="Ej.: Los animales del Perú"', nombre) + iaHtml(salon, !x) +
      '<label class="campo"><span>Palabras, una por línea</span><textarea name="palabras" rows="13" placeholder="cóndor&#10;vicuña&#10;7 × 8 = 56&#10;Capital del Perú = Lima">' + esc(txt) + '</textarea></label><p class="bg-cuenta-ed" role="status">' + esc(avisoEditor(txt)) + '</p>' +
      '<p class="ayuda">Si quiere que la bolita muestre una pista, escriba primero la pista, luego el signo = y al final lo que va en la cartilla. Ejemplo: <b>Capital del Perú = Lima</b>.</p>' +
      '<p class="error" role="alert" hidden></p><button class="btn btn-pri" type="submit">' + (t ? 'Guardar cambios' : 'Crear bingo') + '</button>' + (t ? '<button type="button" class="btn btn-peligro" data-action="bg-borrar" data-id="' + t.id + '" data-salon="' + salon.id + '">Eliminar este bingo</button>' : '') + '</form></main>';
  }
  function guardarEditor(f, d) {
    const rapido = f.classList.contains('bg-rapido'), nombre = rapido ? limpio(K.ia.tema).slice(0, 50) || 'Mi bingo' : limpio(d.nombre); if (!nombre) { c.error(f, 'Escriba el nombre del bingo.'); f.elements.nombre.focus(); return; }
    const items = deTexto(d.palabras).items; if (items.length < 12) { c.error(f, 'Escriba al menos 12 palabras distintas. Van ' + items.length + '.'); return; }
    const viejo = f.dataset.id && S.bingos.propios[f.dataset.id];
    if (viejo && marcaTema(viejo) !== marcaTema({ items }) && !confirm('Las cartillas que ya imprimió de este bingo dejarán de servir y tendrá que descargarlas otra vez. ¿Guardar los cambios?')) return;
    const id = viejo ? viejo.id : 'mio-' + Date.now().toString(36);
    S.bingos.propios[id] = { id, nombre, items, creado: viejo ? viejo.creado : Date.now(), sim: !!S.simulando }; S.guardarBingos(); if (rapido) sessionStorage.removeItem(BK); c.toast(viejo ? 'Cambios guardados' : 'Bingo creado'); c.ir('/salon/' + f.dataset.salon + '/bingo/' + id);
  }

  /* ---------- Rutas, botones y formularios ---------- */
  function vista(salon, id, sub) {
    if (!id) return vLista(salon);
    if (id === 'nuevo') return vEditor(salon, null, sub ? temaDe(sub) : null);
    const t = temaDe(id); if (!t) return vLista(salon);
    return sub === 'cartillas' ? vCartillas(salon, t) : sub === 'palabras' ? vPalabras(salon, t) : vJugar(salon, t);
  }
  const acciones = {
    'bg-curso'(b) { filtroCurso = b.dataset.v; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); app.querySelector('.bg-listos').innerHTML = listaTemas(S.salon(b.dataset.salon)); },
    'bg-sacar'() { c.Sonido.preparar(); prepararVoz(); if (J.ritmo) return pausar(); sacar(); },
    'bg-repetir'() { if (!vozSi) return c.toast('La voz está apagada. Actívela abajo.'); cantar(); },
    'bg-ver'() { J.vista = true; pintar(false); if (J.t.voz || J.cfg.canta === 'pista') { const x = J.t.items[actual()]; decir(x.r, (J.t.voz || ['es', 'es'])[1]); } },
    'bg-ritmo'(b) { c.Sonido.preparar(); prepararVoz(); J.ritmo = Number(b.dataset.v); clearTimeout(J.reloj); if (J.p.n >= J.p.orden.length) J.ritmo = 0; pintarMandos(); if (J.ritmo) sacar(); },
    'bg-voz'(b) { vozSi = !vozSi; localStorage.setItem('notaclara.bingo.voz', vozSi ? 'si' : 'no'); b.outerHTML = botonVoz(); if (vozSi) cantar(); else callar(); },
    'bg-probar'() { if (!vozSi) return c.toast('La voz está apagada. Actívela abajo.'); avisado = false; vozLista = true; decir('Hola, yo voy a cantar las bolitas.', 'es'); c.toast('Si no se escucha, suba el volumen del equipo.'); },
    'bg-modo'(b) { localStorage.setItem(VK + (J.t.clasico ? '75' : ''), b.dataset.v); const z = app.querySelector('.bg-resumen'); z.innerHTML = resumenHtml(); acomodar(); z.querySelector('[data-action=bg-modo][data-v=' + b.dataset.v + ']').focus(); },
    'bg-canta'(b) { guardarCfg(J.salon, J.t, { canta: b.dataset.v }); J.cfg = cfgDe(J.salon, J.t); marcar(b); pintar(false); if (B) B.poner(actual(), enBombo()); },
    'bg-gana'(b) { if (!b.closest('.bg-zona')) return cambiarCart({ gana: b.dataset.v }); guardarCfg(J.salon, J.t, { gana: b.dataset.v }); J.cfg = cfgDe(J.salon, J.t); marcar(b); quitarVeredicto(); c.toast(GANA_TXT[b.dataset.v]); },
    'bg-nuevo'() {
      if (J.sacando || (J.p.n && !confirm('Se borra el resumen y todas las bolitas vuelven al bombo. Las cartillas siguen siendo las mismas. ¿Empezar un juego nuevo?'))) return;
      pausar(); J.p = { marca: marcaTema(J.t), orden: mezclar(J.t.items.map((_, i) => i), Math.random), n: 0 }; J.vista = false; guardarPartida(J.salon, J.t, J.p); quitarVeredicto(); pintar(false); if (B) B.poner(-1, enBombo());
    },
    'bg-lado'(b) { cambiarCart({ lado: Number(b.dataset.v) }); },
    'bg-dis'(b) { const v = b.dataset.v; cambiarCart({ dis: v }); app.querySelector('[data-action=bg-dis][data-v=' + v + ']').focus(); },
    'bg-cada'(b) { const v = b.dataset.v; cambiarCart({ cada: Number(v) }); app.querySelector('[data-action=bg-cada][data-v="' + v + '"]').focus(); },
    'bg-hoja'(b) { cambiarCart({ hoja: Number(b.dataset.v) }); },
    'bg-cuantas'(b) { const v = b.dataset.v; const ya = cfgDe(K.salon, K.t).cuantas; cambiarCart({ cuantas: v === 'als' ? Math.min(MAX_CART, S.alumnos(K.salon.id).length) : Math.max(1, Math.min(MAX_CART, ya + Number(v))) }); const o = app.querySelector('.bg-cuantas [data-v="' + v + '"]'); if (o) o.focus(); },
    'bg-mezclar'() { if (!confirm('Salen cartillas nuevas. Las que ya imprimió dejarán de servir. ¿Mezclar de nuevo?')) return; cambiarCart({ v: cfgDe(K.salon, K.t).v + 1, lista: null }); c.toast('Cartillas mezcladas'); },
    'bg-pdf'(b) { bajarPdf(b.dataset.v === 'extra'); },
    'bg-extra-quitar'(b) { if (!confirm('¿Quitar estas cartillas extra? Si ya las imprimió, dejarán de servir para comprobar.')) return; const cfg = cfgDe(K.salon, K.t), fuera = new Set(cfg.extras.filter(x => x.nom === b.dataset.v).map(x => x.n)); let l = cfg.lista && cfg.lista.map((x, i) => fuera.has(i + 1) ? '' : x); if (l) while (fuera.has(l.length)) { l = l.slice(0, -1); } cambiarCart({ extras: cfg.extras.filter(x => !fuera.has(x.n)), lista: l }); },
    'bg-ia-op'(b) { const k = b.dataset.k; K.ia[k] = k === 'num' ? Number(b.dataset.v) : b.dataset.v; if (k === 'fuente') FU.mostrar(app.querySelector('.bg-rapido'), b.dataset.v); if (k === 'etapa') localStorage.setItem(EK, b.dataset.v); marcar(b); anotar(); },
    'bg-ia-rapido'() {
      const no = FU.falta(K.ia); if (no) { app.querySelector('[data-bg-ia=' + no[0] + ']').focus(); return c.toast(no[1]); } const m = app.querySelector('.ml-msj'), si = () => c.toast('Mensaje copiado. Péguelo en su IA');
      (navigator.clipboard ? navigator.clipboard.writeText(m.value) : Promise.reject()).then(si, () => { m.closest('details').open = true; m.focus(); m.select(); if (document.execCommand('copy')) si(); else c.toast('Quedó seleccionado: cópielo desde ahí'); });
    },
    'bg-ia-pegar'() {
      const z = app.querySelector('.bg-rapido [name=palabras]'), no = () => { z.focus(); c.toast('Mantenga presionado el cuadro y elija «Pegar»'); };
      (navigator.clipboard && navigator.clipboard.readText ? navigator.clipboard.readText() : Promise.reject()).then(x => { if (!limpio(x)) return no(); z.value = limpiarPegado(x) || x; revisar(); z.scrollTop = 0; app.querySelector('.ml-crear-b').scrollIntoView({ block: 'center' }); }, no);
    },
    'bg-ia-copiar'() {
      const tema = app.querySelector('[data-ia=tema]'), m = app.querySelector('.bg-ia-msj'); if (!limpio(tema.value)) { tema.focus(); return c.toast('Primero escriba el tema'); } pintarIA();
      const nom = app.querySelector('.bg-form [name=nombre]'); if (!nom.value.trim()) nom.value = limpio(tema.value).slice(0, 50);
      (navigator.clipboard ? navigator.clipboard.writeText(m.value) : Promise.reject()).then(() => c.toast('Mensaje copiado. Péguelo en su IA'), () => { m.focus(); m.select(); c.toast(document.execCommand('copy') ? 'Mensaje copiado. Péguelo en su IA' : 'Quedó seleccionado: cópielo desde ahí'); });
    },
    'bg-borrar'(b) { const t = S.bingos.propios[b.dataset.id]; if (!t || !confirm('¿Eliminar el bingo «' + t.nombre + '»? No se puede recuperar.')) return; delete S.bingos.propios[t.id]; Object.keys(S.bingos.cfg).filter(k => k.split('|')[1] === t.id).forEach(k => { delete S.bingos.cfg[k]; }); S.guardarBingos(); c.toast('Bingo eliminado'); c.ir('/salon/' + b.dataset.salon + '/bingo'); }
  };
  const marcar = (b) => b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
  document.addEventListener('submit', e => { const f = e.target.closest('[data-bg-comp]'); if (f) { e.preventDefault(); c.Sonido.preparar(); prepararVoz(); comprobar(f); } });
  document.addEventListener('submit', e => { const f = e.target.closest('[data-bg-titulo]'); if (!f) return; e.preventDefault(); guardarCfg(J.salon, J.t, { titulo: limpio(f.elements.titulo.value) }); f.elements.titulo.value = tituloDe(J.salon, J.t); app.querySelector('.bg-titulo').innerHTML = tituloHtml(); c.toast('Título cambiado'); });
  document.addEventListener('submit', e => { const f = e.target.closest('[data-bg-extra]'); if (f) { e.preventDefault(); agregarExtra(f); } });
  document.addEventListener('change', e => { if (e.target.matches('[data-bg-extra] [name=quien]')) { const o = e.target.form.querySelector('.bg-otro'); o.hidden = e.target.value !== 'otro'; if (!o.hidden) o.querySelector('input').focus(); } });
  document.addEventListener('change', e => { if (e.target.matches('[data-bg-nombres]')) cambiarCart({ nombres: e.target.checked, lista: null }); });
  document.addEventListener('input', e => { if (e.target.name !== 'palabras') return; if (e.target.closest('.bg-rapido')) revisar(); else app.querySelector('.bg-cuenta-ed').textContent = avisoEditor(e.target.value); });
  document.addEventListener('input', e => { if (e.target.matches('[data-ia]')) pintarIA(); else if (e.target.matches('[data-bg-ia]')) { K.ia[e.target.dataset.bgIa] = e.target.value; anotar(); } });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches && e.target.matches('input[data-ia], input[data-bg-ia]')) e.preventDefault(); });
  document.addEventListener('paste', e => {
    const a = e.target; if (a.name !== 'palabras' || !app.contains(a)) return; const txt = (e.clipboardData || window.clipboardData).getData('text'); if (!/\n/.test(txt)) return;
    const l = limpiarPegado(txt); if (!l) return; e.preventDefault(); const antes = a.value.slice(0, a.selectionStart), t = (antes && !antes.endsWith('\n') ? '\n' : '') + l;
    if (!document.execCommand('insertText', false, t)) { a.setRangeText(t, a.selectionStart, a.selectionEnd, 'end'); a.dispatchEvent(new Event('input', { bubbles: true })); }
  });
  // Lectura a pedido para otros juegos: suena aunque la voz del bingo esté apagada
  const leerAlto = (txt, id, vol) => { const v = vozSi; volVoz = vol === undefined ? 1 : vol; vozSi = true; vozLista = true; decir(txt, id); vozSi = v; };
  return { leer: leerAlto, callar, limpiarPegado, mensajeIA, vista, parar, acciones, formularios: { bingo: guardarEditor }, pdf, cartillas, cfgDe, temaDe, reparto, nombresDe };
};
