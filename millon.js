/* CREAPROFE: Notas · ¿Quieres ser millonario?: concurso de preguntas con cuatro alternativas, para un alumno o por grupos.
   Usa los mismos temas del bingo (bingo-temas.js) y las listas propias del profesor que tengan pista y respuesta.
   Las preguntas propias del juego están en millon-preguntas.js; las del profesor se guardan en S.bingos.millon.
   app.js lo crea pasándole sus piezas comunes: window.Millon(c). */
window.Millon = function (c) {
  const S = c.S, I = c.I, esc = c.esc, app = c.app;
  const LETRA = ['A', 'B', 'C', 'D'];
  const MAX_GRUPOS = 6;
  // Puntos de cada escalón y cuáles son seguros (lo ganado ahí ya no se pierde)
  const ESCALAS = {
    5: { pts: [1000, 10000, 50000, 200000, 1000000], seguros: [2] },
    10: { pts: [500, 1000, 2000, 5000, 10000, 25000, 50000, 100000, 300000, 1000000], seguros: [4, 7] },
    15: { pts: [100, 200, 300, 500, 1000, 2000, 4000, 8000, 16000, 32000, 64000, 125000, 250000, 500000, 1000000], seguros: [5, 10] }
  };
  const TIEMPOS = [[0, 'Sin tiempo'], [20, '20 s'], [30, '30 s'], [60, '1 min']];
  // Dos comodines, uno por juego cada uno. No se usan juntos en la misma pregunta: quedaría solo la correcta.
  const AYUDAS = { dos: ['Quitar 2', 'Quita dos alternativas equivocadas', 2], uno: ['Quitar 1', 'Quita una alternativa equivocada', 1] };
  const SVG = (d) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>';
  const IC = {
    salon: I.grupo, amigo: I.user, quita: SVG('<circle cx="12" cy="12" r="8.5"/><path d="M8 12h8"/>'),
    seguro: SVG('<path d="M12 3.5l7 2.5v5.5c0 4.4-3 7.4-7 9-4-1.6-7-4.6-7-9V6z"/>'),
    voz: SVG('<path d="M4 10v4h3.5L12 18V6L7.5 10zM15.5 9a4 4 0 010 6M18 6.5a8 8 0 010 11"/>')
  };
  const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pts = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
  const limpio = (t) => String(t == null ? '' : t).trim().replace(/\s+/g, ' ');
  const mezclar = (l) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const x = l[i]; l[i] = l[j]; l[j] = x; } return l; };
  const alDerecho = (n) => { const p = n.split(','); return p[1] ? (p[1].trim().split(/\s+/)[0] + ' ' + p[0].trim().split(/\s+/)[0]) : n; };

  /* ---------- Temas y preguntas ---------- */
  // Las preguntas son solo de este juego (nada se comparte con el bingo): { p: pregunta, r: correcta, m: [3 incorrectas] }, de fácil a difícil.
  const MINIMO = 5, listos = window.MILLON_TEMAS, CURSOS = window.MILLON_CURSOS;
  const propios = () => Object.keys(S.bingos.millon).map(k => S.bingos.millon[k]).sort((a, b) => b.creado - a.creado);
  const temaDe = (id) => S.bingos.millon[id] || listos.find(t => t.id === id) || null;
  // Saca de la cola una pregunta acorde al avance: f va de 0 (primera) a 1 (la del millón)
  function sacarDe(cola, t, f) {
    const n = Math.max(1, t.items.length - 1), cerca = cola.slice().sort((a, b) => Math.abs(a / n - f) - Math.abs(b / n - f)).slice(0, 3), q = cerca[Math.floor(Math.random() * cerca.length)];
    cola.splice(cola.indexOf(q), 1); return q;
  }
  // Alternativa 0 = la correcta; 1, 2 y 3 = las incorrectas
  const textoDe = (x, o) => o ? x.m[o - 1] : x.r;

  /* ---------- Preguntas hechas con una IA: mensaje para copiar y lectura de lo que respondió ---------- */
  const NIVELES = [['sube', 'De fácil a difícil'], ['facil', 'Fácil'], ['medio', 'Intermedia'], ['dificil', 'Difícil']];
  const PIDE = { sube: 'sube poco a poco. Las primeras son muy fáciles, las del medio exigen pensar y las últimas son un verdadero reto para ese grado', facil: 'fácil para ese grado en todas, pensada para repasar', medio: 'intermedia para ese grado en todas: exigen recordar y pensar un poco', dificil: 'difícil para ese grado en todas: exigen razonar, pero sin salirse de lo que se enseña en ese grado' };
  const FU = window.FuenteIA;
  function mensajeIA(d) {
    return ['Eres un profesor con experiencia en colegios del Perú. Prepara preguntas para jugar un concurso de alternativas con mis alumnos.', '',
      limpio(d.tema) ? 'Tema: ' + limpio(d.tema) : (d.fuente || 'ia') === 'ia' ? 'Tema: [ESCRIBE AQUÍ EL TEMA]' : '', 'Grado: ' + (limpio(d.grado) ? limpio(d.grado) + (/primaria|secundaria|inicial/i.test(d.grado) ? '' : ' de ' + d.etapa) : d.etapa), d.fuente === 'mias' ? 'Cantidad: todas las preguntas que te doy' : 'Cantidad: ' + d.num + ' preguntas', 'Dificultad: ' + (d.fuente === 'mias' ? 'la de mis preguntas' : PIDE[d.nivel]) + '.', limpio(d.extra) ? 'Indicaciones del profesor: ' + limpio(d.extra) : '', ''].concat(FU.mensaje(d), ['',
      'FORMATO (obligatorio)', 'Una pregunta por línea, con sus cuatro alternativas separadas por el signo |', 'La correcta va SIEMPRE primero; la aplicación las mezcla después:', 'pregunta | correcta | incorrecta | incorrecta | incorrecta', '',
      'Ejemplo del formato (no copies estos datos):', '¿Cuál es la capital del Perú? | Lima | Cusco | Arequipa | Trujillo', '¿Cuánto es 7 × 8? | 56 | 54 | 63 | 48', '', 'REGLAS',
      '- Ordena las preguntas de la más fácil a la más difícil.', '- Solo una alternativa es correcta, sin lugar a dudas.', '- Las incorrectas son creíbles: errores comunes de los alumnos o datos parecidos, y de largo similar a la correcta.', '- La pregunta tiene máximo 120 letras y cada alternativa máximo 40.', '- No repitas preguntas ni uses «todas las anteriores» o «ninguna de las anteriores».',
      '- Escribe las fórmulas con texto simple (3/4, 5², √9), sin LaTeX.', '- Usa el signo | solo para separar.', '- Revisa que todo sea correcto. Si dudas de un dato, cambia la pregunta.', '- No pongas números de lista, letras A) B) C) D), negritas, títulos ni explicaciones.', '- Entrega ' + (d.fuente === 'mias' ? 'todas las' : 'las ' + d.num) + ' líneas dentro de un solo bloque de código, para copiarlas fácil.'
    ]).join('\n').replace(/\n{3,}/g, '\n\n');
  }
  // Lee lo pegado. Lo normal es «pregunta | correcta | incorrecta…», pero también entiende tablas, Excel y la lista clásica con A) B) C) D) y «Respuesta: B».
  function leerPegado(txt) {
    let t = String(txt || '').replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' '); const cajas = []; t.replace(/```[^\n]*\n([\s\S]*?)```/g, (a, b) => { cajas.push(b); return a; }); if (cajas.length) t = cajas.join('\n');
    const items = [], malas = [], vistas = new Set(), sinMarca = (x) => limpio(x.replace(/\*\*|__|`/g, '')), sinNum = (x) => x.replace(/^\s*(?:[-*•–]\s+|#+\s+)?(?:(?:pregunta\s*)?\d{1,3}\s*[.):-]+\s+)?/i, '');
    const meter = (p, ops) => { // ops: la correcta primero
      p = limpio(p).slice(0, 240); ops = ops.map(x => limpio(x).slice(0, 90)); const k = p.toLowerCase(); if (vistas.has(k)) return;
      if (!p || ops.length < 4 || ops.some(x => !x)) return malas.push([p || ops[0] || '', 'le faltan alternativas']);
      if (new Set(ops.map(x => x.toLowerCase())).size < 4) return malas.push([p, 'tiene alternativas repetidas']);
      vistas.add(k); items.push({ p, r: ops[0], m: ops.slice(1, 4) });
    };
    const lineas = t.split('\n').filter(x => x.trim()), sep = lineas.some(x => x.split('|').length > 3) ? '|' : lineas.some(x => x.split('\t').length > 3) ? '\t' : '';
    if (sep) lineas.forEach(l => {
      if (!l.includes(sep) || /^[\s|:–-]+$/.test(l)) return; let x = sinNum(sinMarca(l.replace(/\t/g, sep === '\t' ? '|' : ' '))).split('|').map(limpio); if (!x[0]) x.shift(); if (x.length && !x[x.length - 1]) x.pop();
      if (/^(n\.?\s?[°º]?|#|\d{1,3})\.?$/i.test(x[0]) && x.length > 5) x.shift(); if (/^preguntas?$/i.test(x[0]) || /^correcta$/i.test(x[1] || '')) return;
      let o = x.slice(1, 5); if (o.length === 4 && o.every((y, i) => new RegExp('^' + LETRA[i] + '\\s*[.):-]', 'i').test(y))) o = o.map(y => y.replace(/^[a-d]\s*[.):-]+\s*/i, '')); meter(x[0], o);
    });
    else {
      const lista = []; let q = null; const clave = {};
      lineas.forEach(l => {
        const s = sinMarca(l).replace(/^[-*•–]\s+/, ''), a = /^\(?([a-d])\s*[.)\]:-]+\s*(.+)$/i.exec(s), r = /^(?:✅\s*)?(?:la\s+)?(?:respuesta|rpta|clave|correcta)\b[^:]*:\s*\(?([a-d])\b/i.exec(s), num = /^(\d{1,3})\s*[.):-]*\s*\(?([a-d])\)?\.?$/i.exec(s);
        if (num) { clave[num[1]] = num[2]; return; } if (r) { if (q) q.ok = 'abcd'.indexOf(r[1].toLowerCase()); return; }
        if (a && q && 'abcd'.indexOf(a[1].toLowerCase()) === q.ops.length) { const si = /✅|✔|✓|\*\s*$|\((?:respuesta\s+)?correcta\)/i.test(a[2]) || /\*\*.+\*\*/.test(l) && !/^\W*\*\*[a-d][.)]\*\*/i.test(l.trim()); if (si) q.si.push(q.ops.length); q.ops.push(a[2].replace(/\s*(?:✅|✔️?|✓|\*|\((?:respuesta\s+)?correcta\))\s*/gi, '')); return; }
        const n = /^(?:pregunta\s*)?(\d{1,3})\s*[.):-]/i.exec(s), p = sinNum(s); if (q && q.ops.length === 0) lista.pop(); q = { n: n ? n[1] : '', p, ops: [], ok: -1, si: [] }; lista.push(q);
      });
      lista.filter(x => x.ops.length).forEach(x => { if (x.ok < 0 && x.si.length === 1) x.ok = x.si[0]; if (x.ok < 0 && clave[x.n]) x.ok = 'abcd'.indexOf(clave[x.n].toLowerCase()); if (x.ops.length < 4) return malas.push([x.p, 'le faltan alternativas']); if (x.ok < 0 || x.ok > 3) return malas.push([x.p, 'no dice cuál es la correcta']); meter(x.p, [x.ops[x.ok]].concat(x.ops.filter((y, i) => i !== x.ok))); });
    }
    return { items: items.slice(0, 100), malas };
  }

  /* ---------- Guardado: la configuración y la partida quedan en este aparato ---------- */
  const PK = 'notaclara.millon';
  const caja = () => { try { return JSON.parse(localStorage.getItem(PK)) || {}; } catch (e) { return {}; } };
  const guardar = (salon, cambio) => { const t = caja(); t[salon.id] = Object.assign({}, t[salon.id], cambio); localStorage.setItem(PK, JSON.stringify(t)); };
  const marcaDe = (t) => t.items.map(x => x.p + '=' + x.r + '=' + x.m.join('/')).join('|');
  function cfgDe(salon) {
    const g = (caja()[salon.id] || {}).cfg || {}; const als = S.alumnos(salon.id);
    const n = Math.min(MAX_GRUPOS, Math.max(2, g.n || 4));
    return {
      modo: g.modo === 'grupos' ? 'grupos' : 'solo', elegir: !!g.elegir, L: ESCALAS[g.L] ? g.L : 10, LG: ESCALAS[g.LG] ? g.LG : 5,
      seg: TIEMPOS.some(x => x[0] === g.seg) ? g.seg : 0, al: als.some(a => a.id === g.al) ? g.al : '', n,
      nombres: Array.from({ length: MAX_GRUPOS }, (_, i) => limpio((g.nombres || [])[i]).slice(0, 24) || 'Grupo ' + (i + 1))
    };
  }
  function partidaDe(salon) {
    const p = (caja()[salon.id] || {}).p; if (!p) return null; const t = temaDe(p.tema);
    return t && marcaDe(t) === p.marca && p.jug && p.jug.length ? p : null;
  }

  /* ---------- Preparar el juego ---------- */
  let K = null; // { salon, cfg }
  const op = (accion, v, txt, si) => '<button type="button" data-action="' + accion + '" data-v="' + v + '" aria-pressed="' + !!si + '">' + txt + '</button>';
  function gruposHtml() {
    const g = K.cfg;
    return '<p class="ml-t">¿Cuántos grupos?</p><div class="dura ml-op" role="group" aria-label="Cuántos grupos">' + [2, 3, 4, 5, 6].map(n => op('ml-n', n, n, g.n === n)).join('') + '</div>' +
      '<p class="ml-t">Nombre de cada grupo</p><div class="ml-equipos">' + Array.from({ length: g.n }, (_, i) => '<label class="ml-eq"><i class="ml-ficha ml-g' + i + '">' + (i + 1) + '</i><input type="text" data-ml-nom="' + i + '" maxlength="24" autocomplete="off" aria-label="Nombre del grupo ' + (i + 1) + '" placeholder="Grupo ' + (i + 1) + '" value="' + (g.nombres[i] === 'Grupo ' + (i + 1) ? '' : esc(g.nombres[i])) + '"></label>').join('') + '</div>';
  }
  function soloHtml() {
    const als = S.alumnos(K.salon.id), g = K.cfg; if (!als.length) return '<p class="ayuda">Este salón todavía no tiene alumnos en la lista. Puede jugar igual: saldrá como «Participante».</p>';
    return '<p class="ml-t">¿Qué alumno?</p><div class="dura ml-op" role="group" aria-label="Qué alumno">' + op('ml-quien', 'azar', 'Que salga al azar', !g.elegir) + op('ml-quien', 'lista', 'Yo lo elijo', g.elegir) + '</div>' +
      (g.elegir ? '<div class="ml-nombres" role="group" aria-label="Alumnos del salón">' + als.map(a => op('ml-al', a.id, esc(alDerecho(a.nombre)), a.id === g.al)).join('') + '</div>' : '');
  }
  // Un alumno no puede jugar a más preguntas de las que hay: se baja al largo que alcance
  const largoDe = (g, t) => g.modo === 'grupos' ? g.LG : [15, 10, 5].find(n => n <= g.L && n <= t.items.length) || 5;
  function cuerpoConfig() {
    const g = K.cfg, t = K.t, L = largoDe(g, t), hay = t.items.length, falta = g.modo === 'solo' && g.elegir && !g.al;
    return '<h2 class="ml-h">¿Quién juega?</h2><div class="ml-modos" role="group" aria-label="Quién juega">' +
        [['solo', IC.amigo, 'Un alumno', 'Sube solo hasta el millón. Si falla, termina su turno.'], ['grupos', IC.salon, 'Por grupos', 'Se turnan para responder. Si fallan, siguen en el juego.']].map(m => '<button type="button" data-action="ml-modo" data-v="' + m[0] + '" aria-pressed="' + (g.modo === m[0]) + '">' + m[1] + '<strong>' + m[2] + '</strong><small>' + m[3] + '</small></button>').join('') + '</div>' +
      '<section class="panel ml-panel">' + (g.modo === 'solo' ? soloHtml() : gruposHtml()) + '</section>' +
      '<section class="panel ml-panel"><p class="ml-t">' + (g.modo === 'solo' ? 'Preguntas para llegar al millón' : 'Preguntas para cada grupo') + '</p><div class="dura ml-op" role="group" aria-label="Cantidad de preguntas">' + [5, 10, 15].map(n => op('ml-l', n, n, L === n).replace('>', g.modo === 'solo' && n > hay ? ' disabled>' : '>')).join('') + '</div>' + (g.modo === 'grupos' && L * g.n > hay ? '<p class="ayuda">Se harán ' + L * g.n + ' preguntas y este tema tiene ' + hay + ': algunas se van a repetir.</p>' : '') +
        '<p class="ml-t">Tiempo para responder</p><div class="dura ml-op" role="group" aria-label="Tiempo para responder">' + TIEMPOS.map(x => op('ml-seg', x[0], x[1], g.seg === x[0])).join('') + '</div></section>' +
      '<button type="button" class="btn btn-pri ml-empezar" data-action="ml-empezar"' + (falta ? ' disabled' : '') + '>' + (falta ? 'Elija un alumno' : 'Empezar a jugar') + '</button>' + (S.bingos.millon[t.id] ? '<a class="btn btn-sec ml-editar" href="#/salon/' + K.salon.id + '/millon/editar-' + t.id + '">Ver o corregir las preguntas</a>' : '');
  }
  function vConfig(salon, t) { K = { salon, t, cfg: cfgDe(salon) }; return c.barra(t.nombre, '/salon/' + salon.id + '/millon') + '<main class="ml-config">' + cuerpoConfig() + '</main>'; }

  /* ---------- Elegir el tema: tarjetas por curso, igual que en el bingo ---------- */
  let filtro = '';
  function tarjeta(salon, t) { const x = t.items[0]; return '<a class="herram bg-tema" href="#/salon/' + salon.id + '/millon/' + t.id + '"><span class="bg-emo" aria-hidden="true">' + (t.emo || '⭐') + '</span><span class="fila-txt"><strong>' + esc(t.nombre) + '</strong><small>' + esc(x.p) + '</small></span>' + I.go + '</a>'; }
  const listaHtml = (salon) => CURSOS.filter(k => !filtro || k === filtro).map(k => '<section class="bloque"><h2>' + k + '</h2><div class="herrams bg-temas">' + listos.filter(t => t.curso === k).map(t => tarjeta(salon, t)).join('') + '</div></section>').join('');
  function vTemas(salon) {
    K = { salon }; const mios = propios(), p = partidaDe(salon);
    return c.barra('¿Quieres ser millonario?', '/salon/' + salon.id + '/herramientas') + '<main>' +
      (p && p.fase !== 'fin' ? '<div class="ml-sigue"><p><strong>Hay un juego a medias</strong><span>' + esc(temaDe(p.tema).nombre) + ' · ' + (p.modo === 'solo' ? esc(p.jug[0].nom) : c.plural(p.jug.length, 'grupo', 'grupos')) + '</span></p><a class="btn btn-sec" href="#/salon/' + salon.id + '/millon/jugar">Continuar</a></div>' : '') +
      '<section class="bloque"><h2>Mis preguntas</h2>' + (mios.length ? '<div class="herrams bg-temas">' + mios.map(t => tarjeta(salon, t)).join('') + '</div>' : '<p class="ayuda">Dígale el tema a una IA, pegue lo que responda y juegue.</p>') +
      '<a class="btn btn-pri bg-crear" href="#/salon/' + salon.id + '/millon/crear">' + I.plus + ' Crear mis preguntas</a></section>' +
      '<div class="dura bg-filtro" role="group" aria-label="Filtrar por curso">' + op('ml-curso', '', 'Todos', !filtro) + CURSOS.map(k => op('ml-curso', k, k, k === filtro)).join('') + '</div><p class="ayuda">Preguntas para 1ro de secundaria, de la más fácil a la más difícil.</p><div class="bg-listos">' + listaHtml(salon) + '</div></main>';
  }

  /* ---------- Crear mis preguntas: copiar el mensaje, pegar la respuesta y jugar ---------- */
  const BK = 'notaclara.millon.borrador'; // lo escrito no se pierde al ir a la IA y volver (en el celular la página puede recargarse)
  const EK = 'notaclara.millon.etapa';
  const borrador = () => { try { return JSON.parse(sessionStorage.getItem(BK)) || {}; } catch (e) { return {}; } };
  const aTexto = (t) => t.items.map(x => [x.p, x.r].concat(x.m).join(' | ')).join('\n');
  function revisionHtml(txt) {
    if (!limpio(txt)) return ''; const r = leerPegado(txt), n = r.items.length;
    if (!n && !r.malas.length) return '<p class="ml-rev-t mal" role="status">No encontré preguntas en ese texto. Copie la respuesta completa de la IA y péguela otra vez.</p>';
    return '<p class="ml-rev-t' + (n < MINIMO ? ' mal' : '') + '" role="status">' + (n < MINIMO ? 'Hay ' + c.plural(n, 'pregunta completa', 'preguntas completas') + ' y hacen falta al menos ' + MINIMO + '.' : I.ok + c.plural(n, 'pregunta lista', 'preguntas listas')) + '</p>' +
      (r.malas.length ? '<div class="ml-malas"><p>' + (r.malas.length === 1 ? 'Esta no entró:' : 'Estas ' + r.malas.length + ' no entraron:') + '</p><ul>' + r.malas.slice(0, 6).map(m => '<li>' + esc(m[0]) + ' <b>(' + m[1] + ')</b></li>').join('') + '</ul></div>' : '') +
      (n ? '<details class="ml-rev"><summary>Revisar las preguntas</summary><ol>' + r.items.map(x => '<li><strong>' + esc(x.p) + '</strong><span class="si">' + I.ok + esc(x.r) + '</span><span>' + x.m.map(esc).join(' · ') + '</span></li>').join('') + '</ol></details>' : '');
  }
  const botonCrear = (txt, t) => { const n = leerPegado(txt).items.length; return '<button type="button" class="btn btn-pri ml-empezar" data-action="ml-guardar"' + (n < MINIMO ? ' disabled' : '') + '>' + (t ? 'Guardar cambios' : 'Crear y jugar') + '</button>'; };
  function vCrear(salon, t) {
    const b = borrador(), grado = b.grado === undefined ? '1ro' : b.grado, txt = t ? aTexto(t) : b.txt || ''; K = { salon, t, d: { tema: b.tema || '', grado, nivel: PIDE[b.nivel] ? b.nivel : 'sube', num: [10, 15, 20, 30].includes(b.num) ? b.num : 20, extra: b.extra || '', fuente: FU.valida(b.fuente), mias: b.mias || '', paginas: b.paginas || '', etapa: localStorage.getItem(EK) === 'primaria' ? 'primaria' : 'secundaria' } }; const d = K.d;
    const campo = (k, tit, max, ej, extra) => '<label class="campo' + (extra || '') + '"><span>' + tit + '</span><input type="text" data-ml-ia="' + k + '" maxlength="' + max + '" autocomplete="off" placeholder="' + ej + '" value="' + esc(d[k]) + '"></label>';
    const pegar = '<label class="campo"><span>' + (t ? 'Preguntas, una por línea' : 'Respuesta de la IA') + '</span><textarea class="ml-txt-ia" rows="' + (t ? 14 : 7) + '" spellcheck="false" placeholder="¿Cuál es la capital del Perú? | Lima | Cusco | Arequipa | Trujillo">' + esc(txt) + '</textarea></label>';
    const nota = '<p class="ayuda">' + (t ? 'En cada línea va' : 'Si prefiere escribirlas usted, ponga en cada línea') + ' la pregunta, la respuesta correcta y tres incorrectas, separadas por el signo <b>|</b>. Van de la más fácil a la más difícil.</p>';
    if (t) return c.barra('Mis preguntas', '/salon/' + salon.id + '/millon/' + t.id) + '<main class="ml-crear"><section class="panel ml-paso"><label class="campo"><span>Nombre</span><input type="text" class="ml-nombre" maxlength="60" autocomplete="off" value="' + esc(t.nombre) + '"></label>' + pegar + nota + '<div class="ml-revision">' + revisionHtml(txt) + '</div><div class="ml-crear-b">' + botonCrear(txt, t) + '</div></section><button type="button" class="btn btn-peligro" data-action="ml-borrar">Eliminar estas preguntas</button></main>';
    return c.barra('Crear mis preguntas', '/salon/' + salon.id + '/millon') + '<main class="ml-crear">' +
      '<section class="panel ml-paso"><h2>1. Pídaselas a una IA</h2><div class="campo"><span>¿De dónde salen las preguntas?</span><div class="dura ml-op" role="group" aria-label="De dónde salen las preguntas">' + FU.opciones.map(x => op('ml-ia-fuente', x[0], x[1], d.fuente === x[0])).join('') + '</div></div>' + FU.campos(d, 'data-ml-ia', esc) + campo('tema', '¿Sobre qué tema?', 120, 'Ej.: Los incas') +
        '<div class="ml-dos">' + campo('grado', 'Grado', 40, 'Ej.: 4to') + '<div class="campo"><span>Nivel</span><div class="dura ml-op" role="group" aria-label="Nivel">' + ['primaria', 'secundaria'].map(x => op('ml-ia-etapa', x, x[0].toUpperCase() + x.slice(1), d.etapa === x)).join('') + '</div></div></div><div class="ml-dos" data-solo-cantidad' + (d.fuente === 'mias' ? ' hidden' : '') + '><div class="campo"><span>Cuántas preguntas</span><div class="dura ml-op" role="group" aria-label="Cuántas preguntas">' + [10, 15, 20, 30].map(n => op('ml-ia-num', n, n, d.num === n)).join('') + '</div></div>' +
        '<div class="campo"><span>Dificultad</span><div class="dura ml-op" role="group" aria-label="Dificultad">' + NIVELES.map(x => op('ml-ia-nivel', x[0], x[1], d.nivel === x[0])).join('') + '</div></div></div>' +
        campo('extra', 'Algo más que deba saber (opcional)', 300, 'Ej.: solo hasta la página 40 del libro') +
        '<button type="button" class="btn btn-pri" data-action="ml-ia-copiar">' + I.copy + ' Copiar mensaje para la IA</button>' +
        '<p class="ml-ias">Péguelo en <a href="https://chatgpt.com/" target="_blank" rel="noopener">ChatGPT</a>, <a href="https://gemini.google.com/app" target="_blank" rel="noopener">Gemini</a> o <a href="https://claude.ai/new" target="_blank" rel="noopener">Claude</a>, y copie lo que responda.</p>' +
        '<details class="ml-rev"><summary>Ver el mensaje</summary><textarea class="ml-msj" rows="10" readonly aria-label="Mensaje para la IA">' + esc(mensajeIA(d)) + '</textarea></details></section>' +
      '<section class="panel ml-paso"><h2>2. Pegue aquí la respuesta</h2><button type="button" class="btn btn-sec" data-action="ml-ia-pegar">Pegar respuesta</button>' + pegar + '<div class="ml-revision">' + revisionHtml(txt) + '</div><div class="ml-crear-b">' + botonCrear(txt) + '</div>' + nota + '</section></main>';
  }
  function anotar() { // guarda el borrador y rehace el mensaje
    const z = app.querySelector('.ml-crear'); if (!z || K.t) return; const m = z.querySelector('.ml-msj'); if (m) m.value = mensajeIA(K.d);
    sessionStorage.setItem(BK, JSON.stringify(Object.assign({ txt: z.querySelector('.ml-txt-ia').value }, K.d)));
  }
  function revisar() { const z = app.querySelector('.ml-crear'), txt = z.querySelector('.ml-txt-ia').value, ab = z.querySelector('.ml-revision details[open]'); z.querySelector('.ml-revision').innerHTML = revisionHtml(txt); z.querySelector('.ml-crear-b').innerHTML = botonCrear(txt, K.t); if (ab) { const d = z.querySelector('.ml-revision details'); if (d) d.open = true; } anotar(); }

  function cambiar(x, foco) { Object.assign(K.cfg, x); guardar(K.salon, { cfg: K.cfg }); const z = app.querySelector('.ml-config'); if (!z) return; z.innerHTML = cuerpoConfig(); const f = foco && z.querySelector(foco); if (f) f.focus(); }

  /* ---------- Juego ---------- */
  let J = null; // { salon, t, p, reloj, resta, duda, espera, lluvia, cuenta }
  const esc10 = () => ESCALAS[J.p.L];
  const juega = () => J.p.jug[J.p.turno];
  const puntos = (p, n) => n ? ESCALAS[p.L].pts[n - 1] : 0;
  const seguro = (p, n) => ESCALAS[p.L].seguros.filter(s => s <= n).pop() || 0;
  const guardarJ = () => guardar(J.salon, { p: J.p });
  function nuevaPregunta(p, t) {
    if (!p.cola.length) p.cola = mezclar(t.items.map((x, i) => i).filter(i => i !== p.q)); // se acabaron: se vuelven a mezclar
    const f = Math.min(1, p.ronda / (p.L - 1)); p.q = sacarDe(p.cola, t, f); p.ops = mezclar([0, 1, 2, 3]); p.fuera = []; p.elige = -1; p.fase = 'pregunta';
  }
  function crear(salon, g) {
    const t = K.t, solo = g.modo === 'solo', als = S.alumnos(salon.id); let jug;
    if (solo) { const a = (g.elegir && als.find(x => x.id === g.al)) || mezclar(als)[0]; jug = [{ nom: a ? alDerecho(a.nombre) : 'Participante', id: a ? a.id : '', nivel: 0, usadas: [] }]; }
    else jug = Array.from({ length: g.n }, (_, i) => ({ nom: g.nombres[i], nivel: 0, usadas: [] }));
    const p = { tema: t.id, marca: marcaDe(t), modo: g.modo, L: largoDe(g, t), seg: g.seg, jug, turno: 0, ronda: 0, cola: [], q: -1, tabla: [] };
    nuevaPregunta(p, t); return p;
  }
  const ultima = () => J.p.modo === 'grupos' && J.p.turno === J.p.jug.length - 1 && J.p.ronda === J.p.L - 1;
  const vale = () => J.p.modo === 'solo' ? J.p.L && ESCALAS[J.p.L].pts[juega().nivel] : ESCALAS[J.p.L].pts[juega().nivel];

  function escaleraHtml() {
    const e = esc10(), p = J.p, actual = juega().nivel;
    return '<ol class="ml-escalera" style="--n:' + p.L + '" aria-label="Escalera de puntos">' + e.pts.map((v, i) => {
      const n = i + 1, aqui = p.modo === 'solo' ? (p.fase === 'fin' ? p.final === n : n === actual + (p.fase === 'revelada' && p.bien ? 0 : 1)) : false, seg = p.modo === 'solo' && e.seguros.includes(n);
      const equipos = p.modo === 'grupos' ? '<span class="ml-fichas">' + p.jug.map((g, k) => g.nivel === n ? '<i class="ml-ficha ml-g' + k + '" title="' + esc(g.nom) + '">' + (k + 1) + '</i>' : '').join('') + '</span>' : '';
      return '<li class="' + (aqui ? 'aqui ' : '') + (n <= actual && p.modo === 'solo' ? 'ya ' : '') + (seg ? 'firme' : '') + '"' + (aqui ? ' aria-current="step"' : '') + '><b>' + n + '</b><span>' + pts(v) + '</span>' + (seg ? '<em title="Seguro">' + IC.seguro + '<span class="oculto">Seguro</span></em>' : '') + equipos + '</li>';
    }).reverse().join('') + '</ol>';
  }
  function marcadorHtml() {
    const p = J.p; if (p.modo === 'solo') return '';
    return '<ul class="ml-marcador" style="--g:' + p.jug.length + '">' + p.jug.map((g, k) => '<li' + (k === p.turno && p.fase !== 'fin' ? ' class="turno" aria-current="true"' : '') + '><i class="ml-ficha ml-g' + k + '">' + (k + 1) + '</i><strong>' + esc(g.nom) + '</strong><span>' + pts(puntos(p, g.nivel)) + '</span></li>').join('') + '</ul>';
  }
  function cabezaHtml() {
    const p = J.p, g = juega();
    return '<div class="ml-cabeza"><h2>' + (p.modo === 'solo' ? '' : 'Le toca a ') + esc(g.nom) + '</h2><p>' + (p.modo === 'solo' ? 'Pregunta ' + Math.min(p.L, g.nivel + (p.fase === 'revelada' && p.bien ? 0 : 1)) + ' de ' + p.L : 'Ronda ' + (p.ronda + 1) + ' de ' + p.L) + ' · <b>' + pts(p.fase === 'revelada' && p.bien ? puntos(p, g.nivel) : vale()) + ' puntos</b></p></div>';
  }
  function opcionHtml(k) {
    const p = J.p, r = textoDe(J.t.items[p.q], p.ops[k]), fuera = p.fuera.includes(k), rev = p.fase === 'revelada', bien = !p.ops[k];
    const est = fuera ? 'fuera' : rev && bien ? 'bien' : rev && p.elige === k ? 'mal' : p.elige === k ? 'elegida' : '';
    return '<button type="button" class="ml-o ' + est + '" data-action="ml-elegir" data-v="' + k + '"' + (fuera || rev || J.duda ? ' disabled' : '') + (rev ? '' : ' aria-pressed="' + (p.elige === k) + '"') + '><b>' + LETRA[k] + '</b><span>' + (fuera ? '' : esc(r)) + '</span>' + (rev && bien ? I.ok + '<em class="oculto">Correcta</em>' : rev && est === 'mal' ? I.x + '<em class="oculto">Incorrecta</em>' : '') + '</button>';
  }
  function avisoHtml() {
    const p = J.p, g = juega(); if (p.fase !== 'revelada') return '';
    const r = '<b>' + esc(J.t.items[p.q].r) + '</b>';
    if (p.bien) return '<p class="ml-aviso">¡Correcto! ' + (p.modo === 'solo' ? 'Ya tiene ' + pts(puntos(p, g.nivel)) + ' puntos' : esc(g.nom) + ' sube a ' + pts(puntos(p, g.nivel))) + '.</p>';
    return '<p class="ml-aviso">' + (p.elige < 0 ? 'Se acabó el tiempo. ' : '') + 'La respuesta era ' + r + '.' + (p.modo === 'grupos' ? ' ' + esc(g.nom) + ' se queda en su escalón.' : '') + '</p>';
  }
  function ayudasHtml() {
    const p = J.p, g = juega(); if (p.fase !== 'pregunta') return '';
    return '<div class="ml-ayudas" role="group" aria-label="Comodines">' + Object.keys(AYUDAS).map(k => { const ya = g.usadas.includes(k); return '<button type="button" data-action="ml-ayuda" data-v="' + k + '" title="' + AYUDAS[k][1] + '"' + (J.duda || ya || p.fuera.length ? ' disabled' : '') + (ya ? ' class="usada"' : '') + '>' + IC.quita + '<span>' + AYUDAS[k][0] + '</span>' + (ya ? '<em class="oculto">ya usado</em>' : '') + '</button>'; }).join('') + '</div>';
  }
  function mandosHtml() {
    const p = J.p, g = juega();
    if (p.fase === 'revelada') {
      const fin = p.modo === 'solo' ? !p.bien || g.nivel >= p.L : ultima();
      return '<button type="button" class="btn btn-pri" data-action="ml-sigue">' + (fin ? 'Ver resultado' : p.modo === 'solo' ? 'Siguiente pregunta' : 'Siguiente grupo') + '</button>';
    }
    return '<button type="button" class="btn btn-pri" data-action="ml-final"' + (p.elige < 0 || J.duda ? ' disabled' : '') + '>' + (J.duda ? 'Veamos…' : p.elige < 0 ? 'Elija una alternativa' : 'Respuesta final: ' + LETRA[p.elige]) + '</button>' +
      (p.modo === 'solo' && g.nivel ? '<button type="button" class="btn btn-link" data-action="ml-retirar"' + (J.duda ? ' disabled' : '') + '>Retirarse con ' + pts(puntos(p, g.nivel)) + '</button>' : '');
  }
  function finHtml() {
    const p = J.p, solo = p.modo === 'solo', img = premioDe(p), otro = '<a class="btn btn-link" href="#/salon/' + J.salon.id + '/millon">Cambiar el juego</a>';
    const foto = img ? '<div class="ml-premio ' + img + '"><img src="premio/' + img + '.webp" width="760" height="' + (img === 'trofeo' ? 687 : 311) + '" alt=""></div>' : '';
    let tit, cifra, txt = '', filas, boton;
    if (solo) {
      const g = p.jug[0], n = p.final, tope = n === p.L; tit = tope ? '¡' + esc(g.nom) + ' llegó al millón!' : n ? '¡Bien jugado, ' + esc(g.nom) + '!' : '¡Buen intento, ' + esc(g.nom) + '!'; cifra = puntos(p, n);
      txt = tope ? 'Respondió bien las ' + p.L + ' preguntas.' : g.nivel ? (p.retiro ? 'Se retiró a tiempo. ' : '') + 'Respondió bien ' + c.plural(g.nivel, 'pregunta', 'preguntas') + (!p.retiro && n ? ' y conservó su seguro' : '') + '.' : 'La próxima sale mejor.';
      const o = p.tabla.slice().sort((a, b) => b.pts - a.pts); filas = o.length > 1 ? o.slice(0, 6).map(x => ({ n: o.filter(y => y.pts > x.pts).length + 1, nom: x.nom, v: x.pts, yo: x === p.tabla[p.tabla.length - 1] })) : [];
      boton = '<button type="button" class="btn btn-pri" data-action="ml-otro-al">Le toca a otro alumno</button>';
    } else {
      const o = p.jug.map((g, k) => ({ g, k })).sort((a, b) => b.g.nivel - a.g.nivel), max = o[0].g.nivel, gan = o.filter(x => x.g.nivel === max); cifra = puntos(p, max);
      tit = !max ? 'Nadie sumó puntos esta vez' : gan.length === 1 ? '¡Ganó ' + esc(gan[0].g.nom) + '!' : '¡Empate! ' + gan.map(x => esc(x.g.nom)).join(', ').replace(/, ([^,]*)$/, ' y $1');
      filas = o.map(x => ({ n: o.filter(y => y.g.nivel > x.g.nivel).length + 1, k: x.k, nom: x.g.nom, v: puntos(p, x.g.nivel), yo: max && x.g.nivel === max })); boton = '<button type="button" class="btn btn-pri" data-action="ml-revancha">Jugar la revancha</button>';
    }
    return '<div class="ml-fin' + (filas.length ? ' con-tabla' : '') + (img === 'trofeo' ? ' gran' : '') + '">' + (img === 'trofeo' ? '<div class="ml-focos" aria-hidden="true"><i></i><i></i></div>' : '') + foto + '<div class="ml-datos"><h2>' + tit + '</h2>' + (cifra || solo ? '<p class="ml-total"><span data-cuenta="' + cifra + '">' + pts(cifra) + '</span><small> puntos</small></p>' : '') + (txt ? '<p class="ml-txt">' + txt + '</p>' : '') +
      (filas.length ? '<ol class="ml-tabla">' + filas.map(x => '<li' + (x.yo ? ' class="yo"' : '') + '><b>' + x.n + '.°</b>' + (x.k === undefined ? '' : '<i class="ml-ficha ml-g' + x.k + '">' + (x.k + 1) + '</i>') + '<strong>' + esc(x.nom) + '</strong><span>' + pts(x.v) + '</span></li>').join('') + '</ol>' : '') + '<div class="ml-fila">' + boton + otro + '</div></div></div>';
  }
  function cuerpoJuego() {
    const p = J.p; if (p.fase === 'fin') return finHtml();
    const x = J.t.items[p.q], q = x.p;
    return '<div class="ml-juego">' + marcadorHtml() + '<div class="ml-centro">' + cabezaHtml() +
      '<div class="ml-pregunta' + (q.length > 60 ? ' larga' : '') + '"><p>' + esc(q) + '</p>' + (p.seg && p.fase === 'pregunta' ? '<span class="ml-reloj" role="timer">' + J.resta + '</span>' : '') + '<button type="button" class="ml-leer" data-action="ml-leer" aria-label="Leer la pregunta en voz alta" title="Leer en voz alta">' + IC.voz + '</button></div>' +
      '<div class="ml-ops' + (p.ops.some(o => textoDe(x, o).length > 22) ? ' largas' : '') + '">' + [0, 1, 2, 3].map(opcionHtml).join('') + '</div><div class="ml-res" aria-live="polite">' + avisoHtml() + '</div>' +
      '<div class="ml-mandos">' + mandosHtml() + '</div>' + ayudasHtml() + '</div>' + escaleraHtml() + '</div>';
  }
  function pintar(nueva) {
    const z = app.querySelector('.ml-cuerpo'); if (!z || !J) return; const a = document.activeElement, foco = a && z.contains(a) ? [a.dataset.action, a.dataset.v, a.dataset.s] : null;
    z.innerHTML = cuerpoJuego(); z.classList.toggle('ml-nueva', !!nueva);
    if (foco) { const b = Array.from(z.querySelectorAll('button:not(:disabled)')).find(x => x.dataset.action === foco[0] && x.dataset.v === foco[1] && x.dataset.s === foco[2]) || z.querySelector('.ml-mandos .btn-pri:not(:disabled), .ml-fin .btn-pri, .ml-o:not(:disabled)'); if (b) b.focus({ preventScroll: true }); }
  }
  function vJugar(salon) {
    const p = partidaDe(salon); if (!p) return vTemas(salon);
    J = { salon, t: temaDe(p.tema), p, reloj: 0, espera: 0, resta: p.seg, duda: false }; c.Sonido.volumen(fuerza()); Mus.preparar(); pedirImagenes();
    if (p.fase === 'pregunta') { arrancar(); sonar(); }
    return c.barra('¿Quieres ser millonario?', '/salon/' + salon.id + '/millon/' + p.tema) + '<main><section class="sorteo-zona ml-zona"><div class="ml-cuerpo ml-nueva">' + cuerpoJuego() + '</div><div class="sorteo-pie">' + volumenHtml() + botonMusica() + c.botonSonido() + c.botonCompleta(false) + '</div></section></main>';
  }
  function arrancar() {
    clearInterval(J.reloj); const yo = J;
    J.reloj = setInterval(() => {
      if (J !== yo) return clearInterval(yo.reloj); if (J.duda || J.p.fase !== 'pregunta') return;
      if (!J.p.seg) return;
      J.resta--; const e = app.querySelector('.ml-reloj'); if (e) { e.textContent = Math.max(0, J.resta); e.classList.toggle('poco', J.resta <= 5); } if (J.resta <= 5 && J.resta > 0) c.Sonido.tic();
      if (J.resta <= 0) { J.p.elige = -1; revelar(); }
    }, 1000);
  }
  function pausaFinal() {
    if (!J || J.duda || J.p.elige < 0 || J.p.fase !== 'pregunta') return; const yo = J; J.duda = true; pintar(); const ms = quieto() ? 500 : 2000;
    const z = app.querySelector('.ml-ops'); if (z) z.classList.add('duda'); Mus.pararFondo(.2); if (ms > 600) Mus.toca('redoble');
    J.espera = setTimeout(() => { if (J === yo) { J.duda = false; revelar(); } }, ms);
  }
  // Música de fondo: solo mientras se piensa la respuesta
  const MK = 'notaclara.millon.musica'; let conMusica = localStorage.getItem(MK) !== 'no';
  const avance = () => J.p.modo === 'solo' ? juega().nivel / (J.p.L - 1) : J.p.ronda / (J.p.L - 1);
  const Mus = window.MusicaMillon(c.Sonido);
  function sonar() { if (J && conMusica && c.Sonido.activo && J.p.fase === 'pregunta' && !J.duda) Mus.fondo(Math.min(1, avance())); else Mus.pararFondo(); }
  c.Sonido.alCambiar(si => { if (!si) Mus.parar(); else sonar(); });
  // Volumen de este juego: del 0 al 10, se recuerda en el aparato. El oído no es lineal, por eso el cuadrado.
  const VK = 'notaclara.millon.volumen'; let vol = Number(localStorage.getItem(VK) || 7); if (!(vol >= 0 && vol <= 10)) vol = 7;
  const fuerza = () => vol * vol / 90;
  const volumenHtml = () => '<div class="ml-vol" role="group" aria-label="Volumen"><button type="button" data-action="ml-vol" data-v="-1" aria-label="Bajar el volumen"' + (vol ? '' : ' disabled') + '>' + SVG('<path d="M5 12h14"/>') + '</button><span aria-live="polite">' + IC.voz + '<b>' + vol * 10 + '%</b></span><button type="button" data-action="ml-vol" data-v="1" aria-label="Subir el volumen"' + (vol < 10 ? '' : ' disabled') + '>' + I.plus + '</button></div>';
  const IC_MUS = SVG('<path d="M9 18V5.5l10-2V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>');
  const botonMusica = () => '<button type="button" class="btn-sonido" data-action="ml-musica" aria-pressed="' + conMusica + '" title="' + (conMusica ? 'Quitar la música' : 'Poner música') + '">' + (conMusica ? IC_MUS : I.x) + '<span>' + (conMusica ? 'Música activada' : 'Música apagada') + '</span></button>';
  function revelar() {
    const p = J.p, g = juega(); p.fase = 'revelada'; p.bien = p.elige >= 0 && p.ops[p.elige] === 0; if (p.bien) g.nivel++;
    Mus.pararFondo(); guardarJ(); pintar(); if (p.bien) { Mus.callar(); Mus.toca('acierto'); c.confeti(app.querySelector('.ml-o.bien')); } else { Mus.callar(); Mus.toca('fallo'); }
  }
  function terminar(n, retiro) {
    const p = J.p; p.fase = 'fin'; if (p.modo === 'solo') { p.final = n; p.retiro = !!retiro; p.tabla.push({ nom: p.jug[0].nom, id: p.jug[0].id, pts: puntos(p, n) }); }
    Mus.parar(); guardarJ(); pintar(); celebrar();
  }
  const premioDe = (p) => p.modo === 'solo' ? (p.final === p.L ? 'trofeo' : p.final ? 'monedas' : '') : p.jug.some(g => g.nivel) ? 'trofeo' : '';
  // El final: entra el premio, la cifra sube contando y llueven monedas mientras suena la victoria
  function celebrar() {
    const yo = J, f = app.querySelector('.ml-fin'), gran = premioDe(J.p); Mus.toca(gran === 'trofeo' ? 'victoria' : gran ? 'premio' : 'animo', 1); if (!gran || quieto()) return;
    f.classList.add('fiesta'); J.lluvia = lluvia(app.querySelector('.ml-zona'), gran === 'trofeo' ? 13 : 3.2, gran === 'trofeo');
    const e = f.querySelector('[data-cuenta]'); if (!e) return; const hasta = Number(e.dataset.cuenta), dura = gran === 'trofeo' ? 2400 : 1200, t0 = performance.now() + 700; e.textContent = '0';
    const paso = () => { if (J !== yo || !e.isConnected) return; const k = Math.max(0, Math.min(1, (performance.now() - t0) / dura)), v = k === 1 ? hasta : Math.round(hasta * (1 - Math.pow(1 - k, 3)) / 100) * 100; e.textContent = pts(v); if (k < 1) requestAnimationFrame(paso); };
    requestAnimationFrame(paso); J.cuenta = setTimeout(() => { if (e.isConnected) e.textContent = pts(hasta); }, dura + 1200); // si la pestaña estaba oculta, igual queda la cifra final
  }
  // Monedas (imagen hecha en Blender, 12 cuadros de giro) y papelitos en un solo lienzo. En celular van menos y con menos resolución.
  const hoja = new Image(); let pedida = false;
  const pedirImagenes = () => { if (pedida) return; pedida = true; hoja.src = 'premio/giro.webp'; ['trofeo', 'monedas'].forEach(n => { new Image().src = 'premio/' + n + '.webp'; }); };
  function lluvia(zona, seg, gran) {
    const l = document.createElement('canvas'); l.className = 'ml-lluvia'; l.setAttribute('aria-hidden', 'true'); zona.prepend(l); const x = l.getContext('2d');
    const chico = innerWidth < 900 || matchMedia('(pointer: coarse)').matches, dpr = chico ? 1 : Math.min(1.5, devicePixelRatio || 1), tope = gran ? (chico ? 60 : 130) : (chico ? 24 : 50);
    const COL = ['#FFC53D', '#FFFFFF', '#FF6B6B', '#4ADE80', '#60A5FA', '#F9A8D4']; let W, H, ps = [], vivo = true, ant = performance.now(), t = 0, debe = 0;
    const medir = () => { W = innerWidth; H = innerHeight; l.width = W * dpr; l.height = H * dpr; }; medir(); addEventListener('resize', medir);
    const una = (ori) => { const m = Math.random() < .55, lado = ori === 'izq' ? 1 : -1, s = m ? (chico ? 24 : 34) * (.65 + Math.random() * .8) : (chico ? 7 : 10) * (.8 + Math.random() * .7);
      return ori ? { m, s, x: lado > 0 ? -10 : W + 10, y: H * .92, vx: lado * W * (.18 + Math.random() * .5), vy: -H * (.75 + Math.random() * .6), g: H * .95, f: Math.random() * 12, vf: 9 + Math.random() * 14, r: Math.random() * 6, vr: (Math.random() - .5) * 8, c: COL[Math.floor(Math.random() * 6)] }
        : { m, s, x: Math.random() * W, y: -40, vx: (Math.random() - .5) * 40, vy: H * (.12 + Math.random() * .12), g: m ? H * .22 : H * .05, f: Math.random() * 12, vf: 8 + Math.random() * 12, r: Math.random() * 6, vr: (Math.random() - .5) * 5, c: COL[Math.floor(Math.random() * 6)] }; };
    const salva = () => { for (let i = 0; i < tope * .35; i++) ps.push(una(i % 2 ? 'izq' : 'der')); }; const salvas = gran ? [.25, 2.9, 9.2] : [.25];
    const fin = () => { if (!vivo) return; vivo = false; removeEventListener('resize', medir); l.remove(); };
    const cuadro = (ahora) => {
      if (!vivo) return; if (!l.isConnected) return fin(); const d = Math.min(.05, (ahora - ant) / 1000); ant = ahora; t += d;
      while (salvas.length && t > salvas[0]) { salvas.shift(); salva(); } if (t < seg) { debe += d * tope / 4.5; while (debe > 1) { debe--; if (ps.length < tope * 1.4) ps.push(una()); } }
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
      ps = ps.filter(p => p.y < H + 60); ps.forEach(p => { p.vy += p.g * d; p.vx *= 1 - .5 * d; if (!p.m && p.vy > H * .28) p.vy = H * .28; p.x += (p.vx + (p.m ? 0 : Math.sin(t * 3 + p.f) * 40)) * d; p.y += p.vy * d; p.f += p.vf * d; p.r += p.vr * d;
        if (p.m) { if (hoja.complete && hoja.naturalWidth) x.drawImage(hoja, (Math.floor(p.f) % 12) * 96, 0, 96, 96, p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); }
        else { x.setTransform(dpr * Math.cos(p.r), dpr * Math.sin(p.r), -dpr * Math.sin(p.r), dpr * Math.cos(p.r), p.x * dpr, p.y * dpr); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s * .3 * Math.abs(Math.cos(p.f * .6)), p.s, p.s * .6 * Math.abs(Math.cos(p.f * .6)) + .6); x.setTransform(dpr, 0, 0, dpr, 0, 0); } });
      if (t > seg && !ps.length) return fin(); requestAnimationFrame(cuadro);
    };
    requestAnimationFrame(cuadro); return fin;
  }
  function otraPregunta() { nuevaPregunta(J.p, J.t); J.resta = J.p.seg; if (J.lluvia) { J.lluvia(); J.lluvia = null; } Mus.callar(); guardarJ(); arrancar(); sonar(); pintar(true); const z = app.querySelector('.ml-zona'); if (z && !z.classList.contains('completa') && z.getBoundingClientRect().top < 0) z.scrollIntoView(); }
  function parar() { if (J) { clearInterval(J.reloj); clearTimeout(J.espera); clearTimeout(J.cuenta); if (J.lluvia) J.lluvia(); Mus.parar(); c.Sonido.volumen(1); c.Sonido.callar(); c.callarVoz(); } J = null; }

  /* ---------- Botones ---------- */
  const elegido = (b) => { b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); anotar(); };
  const acciones = {
    'ml-modo'(b) { cambiar({ modo: b.dataset.v }, '[data-action=ml-modo][data-v=' + b.dataset.v + ']'); },
    'ml-quien'(b) { cambiar({ elegir: b.dataset.v === 'lista' }, '[data-action=ml-quien][data-v=' + b.dataset.v + ']'); },
    'ml-al'(b) { cambiar({ al: b.dataset.v }, '[data-action=ml-al][data-v="' + b.dataset.v + '"]'); },
    'ml-curso'(b) { filtro = b.dataset.v; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); app.querySelector('.bg-listos').innerHTML = listaHtml(K.salon); },
    'ml-ia-num'(b) { K.d.num = Number(b.dataset.v); elegido(b); },
    'ml-ia-etapa'(b) { K.d.etapa = b.dataset.v; localStorage.setItem(EK, b.dataset.v); elegido(b); },
    'ml-ia-fuente'(b) { K.d.fuente = b.dataset.v; FU.mostrar(app.querySelector('.ml-crear'), b.dataset.v); elegido(b); },
    'ml-ia-nivel'(b) { K.d.nivel = b.dataset.v; elegido(b); },
    'ml-ia-copiar'() {
      const no = FU.falta(K.d); if (no) { app.querySelector('[data-ml-ia=' + no[0] + ']').focus(); return c.toast(no[1]); }
      const m = app.querySelector('.ml-msj'), si = () => c.toast('Mensaje copiado. Péguelo en su IA');
      (navigator.clipboard ? navigator.clipboard.writeText(m.value) : Promise.reject()).then(si, () => { m.closest('details').open = true; m.focus(); m.select(); if (document.execCommand('copy')) si(); else c.toast('Quedó seleccionado: cópielo desde ahí'); });
    },
    'ml-ia-pegar'() {
      const z = app.querySelector('.ml-txt-ia'), no = () => { z.focus(); c.toast('Mantenga presionado el cuadro y elija «Pegar»'); };
      (navigator.clipboard && navigator.clipboard.readText ? navigator.clipboard.readText() : Promise.reject()).then(x => { if (!limpio(x)) return no(); z.value = x; revisar(); z.scrollTop = 0; app.querySelector('.ml-crear-b').scrollIntoView({ block: 'center', behavior: quieto() ? 'auto' : 'smooth' }); }, no);
    },
    'ml-guardar'() {
      const items = leerPegado(app.querySelector('.ml-txt-ia').value).items, v = K.t; if (items.length < MINIMO) return;
      const nombre = limpio(v ? app.querySelector('.ml-nombre').value : K.d.tema).slice(0, 60) || 'Mis preguntas', id = v ? v.id : 'mq-' + Date.now().toString(36);
      S.bingos.millon[id] = { id, nombre, items, creado: v ? v.creado : Date.now(), sim: !!S.simulando }; S.guardarBingos(); sessionStorage.removeItem(BK); c.toast(v ? 'Cambios guardados' : 'Preguntas guardadas'); c.ir('/salon/' + K.salon.id + '/millon/' + id);
    },
    'ml-borrar'() { if (!confirm('¿Eliminar «' + K.t.nombre + '»? No se puede recuperar.')) return; delete S.bingos.millon[K.t.id]; S.guardarBingos(); c.toast('Preguntas eliminadas'); c.ir('/salon/' + K.salon.id + '/millon'); },
    'ml-n'(b) { const n = Number(b.dataset.v); cambiar({ n }, '[data-action=ml-n][data-v="' + n + '"]'); },
    'ml-l'(b) { const n = Number(b.dataset.v); cambiar(K.cfg.modo === 'solo' ? { L: n } : { LG: n }, '[data-action=ml-l][data-v="' + n + '"]'); },
    'ml-seg'(b) { cambiar({ seg: Number(b.dataset.v) }, '[data-action=ml-seg][data-v="' + b.dataset.v + '"]'); },
    'ml-empezar'() {
      const v = partidaDe(K.salon); if (v && v.fase !== 'fin' && v.jug.some(g => g.nivel) && !confirm('Hay un juego a medias y se perderá. ¿Empezar uno nuevo?')) return;
      c.Sonido.preparar(); guardar(K.salon, { cfg: K.cfg, p: crear(K.salon, K.cfg) }); c.ir('/salon/' + K.salon.id + '/millon/jugar');
    },
    'ml-elegir'(b) { if (J.duda || J.p.fase !== 'pregunta') return; c.Sonido.preparar(); J.p.elige = Number(b.dataset.v); guardarJ(); c.Sonido.tic(); pintar(); },
    'ml-final'() { c.Sonido.preparar(); pausaFinal(); },
    'ml-sigue'() {
      const p = J.p, g = juega(); if (p.fase !== 'revelada') return;
      if (p.modo === 'solo') { if (!p.bien) return terminar(seguro(p, g.nivel)); if (g.nivel >= p.L) return terminar(p.L); p.ronda++; return otraPregunta(); }
      if (ultima()) return terminar(); p.turno++; if (p.turno >= p.jug.length) { p.turno = 0; p.ronda++; } otraPregunta();
    },
    'ml-retirar'() { const n = juega().nivel; if (confirm('¿' + juega().nom + ' se retira con ' + pts(puntos(J.p, n)) + ' puntos?')) terminar(n, true); },
    'ml-ayuda'(b) {
      const k = b.dataset.v, p = J.p, g = juega(); if (p.fase !== 'pregunta' || J.duda || p.fuera.length || g.usadas.includes(k)) return; c.Sonido.preparar(); g.usadas.push(k); c.Sonido.golpe();
      p.fuera = mezclar([0, 1, 2, 3].filter(i => p.ops[i])).slice(0, AYUDAS[k][2]); if (p.fuera.includes(p.elige)) p.elige = -1; guardarJ(); pintar();
    },
    'ml-musica'(b) { c.Sonido.preparar(); conMusica = !conMusica; localStorage.setItem(MK, conMusica ? 'si' : 'no'); b.outerHTML = botonMusica(); if (conMusica && !c.Sonido.activo) c.toast('El sonido está apagado. Actívelo para oír la música.'); if (conMusica) sonar(); else Mus.pararFondo(); },
    'ml-vol'(b) { c.Sonido.preparar(); vol = Math.max(0, Math.min(10, vol + Number(b.dataset.v))); localStorage.setItem(VK, vol); c.Sonido.volumen(fuerza()); const z = app.querySelector('.ml-vol'); z.outerHTML = volumenHtml(); const o = app.querySelector('.ml-vol [data-v="' + b.dataset.v + '"]'); if (o && !o.disabled) o.focus(); if (J && (J.p.fase !== 'pregunta' || !conMusica)) c.Sonido.tic(); },
    'ml-leer'() { c.Sonido.preparar(); Mus.bajar(5); const p = J.p, x = J.t.items[p.q]; c.leer(x.p.replace(/_+/g, '…'), J.t.curso === 'Inglés' && !/[¿«]/.test(x.p) ? 'en' : 'es', vol / 10); },
    'ml-otro-al'() {
      if (cfgDe(J.salon).elegir) return c.ir('/salon/' + J.salon.id + '/millon/' + J.p.tema); // el profesor prefiere elegir: vuelve a la lista de alumnos
      const p = J.p, ya = new Set(p.tabla.map(x => x.id)), als = S.alumnos(J.salon.id), faltan = als.filter(a => !ya.has(a.id)), a = mezclar(faltan.length ? faltan : als)[0];
      p.jug = [{ nom: a ? alDerecho(a.nombre) : 'Participante', id: a ? a.id : '', nivel: 0, usadas: [] }]; p.ronda = 0; otraPregunta();
    },
    'ml-revancha'() { const p = J.p; p.jug.forEach(g => { g.nivel = 0; g.usadas = []; }); p.turno = 0; p.ronda = 0; otraPregunta(); }
  };
  document.addEventListener('input', e => { const t = e.target; if (t.matches && t.matches('.ml-txt-ia') && !t.closest('.bg-rapido')) return revisar(); if (t.matches && t.matches('[data-ml-ia]')) { K.d[t.dataset.mlIa] = t.value; return anotar(); } if (t.matches && t.matches('[data-ml-nom]')) { K.cfg.nombres[t.dataset.mlNom] = limpio(t.value).slice(0, 24) || 'Grupo ' + (Number(t.dataset.mlNom) + 1); guardar(K.salon, { cfg: K.cfg }); } });
  // Con teclado (computadora conectada al proyector): A, B, C, D o 1 al 4
  document.addEventListener('keydown', e => {
    if (!J || e.ctrlKey || e.metaKey || e.altKey || !app.querySelector('.ml-ops') || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const k = 'abcd'.indexOf(e.key.toLowerCase()), n = e.key.length === 1 && k >= 0 ? k : '1234'.indexOf(e.key); if (e.key.length !== 1 || n < 0) return;
    const b = app.querySelector('.ml-o[data-v="' + n + '"]:not(:disabled)'); if (b) acciones['ml-elegir'](b);
  });
  function vista(salon, sub) {
    if (sub === 'jugar') return vJugar(salon); if (sub === 'crear') return vCrear(salon);
    const ed = /^editar-(.+)$/.exec(sub || ''); if (ed && S.bingos.millon[ed[1]]) return vCrear(salon, S.bingos.millon[ed[1]]);
    return sub && temaDe(sub) ? vConfig(salon, temaDe(sub)) : vTemas(salon);
  }
  return { vista, parar, acciones, leerPegado, mensajeIA };
};
