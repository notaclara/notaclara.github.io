/* CREAPROFE: Notas · pantallas */
(function () {
  const S = window.Store;
  const app = document.getElementById('app');
  const MESES_L = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Setiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];
  const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const ESTADOS = { P: 'Presente', T: 'Tarde', F: 'Falta', J: 'Justificada' };
  let orden = 'az'; const bolsa = {}; let grupoTexto = ''; let modoSorteo = 'rapido'; let corriendo = false;
  const ROM = ['I', 'II', 'III', 'IV'];
  const perNombre = (salon, n, corto) => ROM[n - 1] + ' ' + (corto ? (salon.tipoPeriodo === 'Trimestre' ? 'Trim' : 'Bim') : (salon.tipoPeriodo || 'Bimestre'));
  function periodos(salon, soloVer) {
    const ver = S.periodo(salon.id); const actual = salon.actual || 1; const n = salon.periodos || 4;
    return '<div class="per"><div class="periodos" role="group" aria-label="' + (salon.tipoPeriodo || 'Bimestre') + '">' + Array.from({ length: n }, (_, i) =>
      '<button type="button" data-action="periodo" data-salon="' + salon.id + '" data-v="' + (i + 1) + '" aria-pressed="' + (ver === i + 1) + '"' + (actual === i + 1 ? ' class="actual" title="Periodo actual"' : '') + '>' + perNombre(salon, i + 1, true) + '</button>').join('') + '</div>' +
      (ver !== actual ? (soloVer ? '<p class="ayuda">Está viendo un periodo anterior. El actual es el ' + perNombre(salon, actual) + '.</p>'
        : '<button type="button" class="btn btn-link per-fijar" data-action="fijar-periodo" data-salon="' + salon.id + '" data-v="' + ver + '">Empezar el ' + perNombre(salon, ver) + ' (hacerlo el actual)</button>') : '') + '</div>';
  }
  const temaActual = () => localStorage.getItem('notaclara.tema') || 'oceano';
  document.documentElement.dataset.tema = temaActual();

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const fecha = (iso) => { const p = iso.split('-').map(Number); return p[2] + ' ' + MESES[p[1] - 1]; };
  const fechaLarga = (iso) => { const p = iso.split('-').map(Number); const dt = new Date(p[0], p[1] - 1, p[2]); return DIAS[dt.getDay()] + ' ' + p[2] + ' de ' + MESES[p[1] - 1]; };
  const num = (v) => v === null ? '–' : (Math.round(v * 10) / 10).toString().replace('.', ',');
  const cuando = (ts) => {
    const d = new Date(ts); const iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    return (iso === S.hoy() ? 'hoy' : 'el ' + fecha(iso)) + ' a las ' + d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0');
  };
  const iniciales = (n) => { const p = n.split(','); const a = (p[0] || '').trim()[0] || ''; const b = ((p[1] || '').trim()[0]) || ((p[0] || '').trim().split(/\s+/)[1] || '')[0] || ''; return (b + a).toUpperCase(); };
  const avatar = (n, i) => '<span class="avatar av-' + (i % 4) + '" aria-hidden="true">' + esc(iniciales(n)) + '</span>';
  const nombreCorto = (n) => { const p = n.split(','); return (p[1] || p[0]).trim().split(/\s+/)[0]; };
  const plural = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);

  const svg = (d) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>';
  const RA = '/gestion-73951'; // la entrada del administrador no se llama "admin" para que no se adivine
  const I = {
    back: svg('<path d="M15 5l-7 7 7 7"/>'),
    plus: svg('<path d="M12 5v14M5 12h14"/>'),
    grupo: svg('<circle cx="9" cy="8" r="3"/><path d="M3 19c0-3 2.7-5 6-5s6 2 6 5"/><circle cx="17" cy="9" r="2.3"/><path d="M17 14c2.3 0 4 1.5 4 4"/>'),
    lista: svg('<path d="M6 3h9l4 4v14H6z"/><path d="M9 11h7M9 15h7M9 7h3"/>'),
    go: svg('<path d="M9 5l7 7-7 7"/>'),
    gear: svg('<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>'),
    alert: svg('<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17.5v.01"/>'),
    ok: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>'),
    send: svg('<path d="M4 12l16-8-6 16-3-6z"/>'),
    copy: svg('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2"/>'),
    print: svg('<path d="M7 8V4h10v4M7 17H5a2 2 0 01-2-2v-5a2 2 0 012-2h14a2 2 0 012 2v5a2 2 0 01-2 2h-2"/><rect x="7" y="14" width="10" height="6"/>'),
    out: svg('<path d="M10 4H6a2 2 0 00-2 2v12a2 2 0 002 2h4M15 8l4 4-4 4M19 12H9"/>'),
    search: svg('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'),
    mic: svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21"/>'),
    stop: svg('<rect x="6.5" y="6.5" width="11" height="11" rx="2"/>'),
    bell: svg('<path d="M6 16V11a6 6 0 0112 0v5l2 2H4zM10 20a2 2 0 004 0"/>'),
    down: svg('<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>'),
    up: svg('<path d="M12 16V5M7 9l5-5 5 5M5 20h14"/>'),
    user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-6 8-6s8 2 8 6"/>'),
    x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    cal: svg('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>'),
    dado: svg('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 8.5v.01M15.5 15.5v.01M12 12v.01M15.5 8.5v.01M8.5 15.5v.01"/>')
  };
  const CAT = {
    'Tarea': { c: 0, i: svg('<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>') },
    'Exposición': { c: 1, i: svg('<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M12 16v4M8 20h8"/>') },
    'Trabajo en clase': { c: 2, i: svg('<circle cx="9" cy="8" r="3"/><path d="M3 19c0-3 2.7-5 6-5s6 2 6 5"/><circle cx="17" cy="9" r="2.3"/><path d="M17 14c2.3 0 4 1.5 4 4"/>') },
    'Actividad de refuerzo': { c: 3, i: svg('<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>') },
    'Práctica calificada': { c: 4, i: svg('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM9 14l2 2 4-4"/>') },
    'Examen': { c: 5, i: svg('<path d="M6 3h9l4 4v14H6z"/><path d="M9 11h7M9 15h7M9 7h3"/>') }
  };
  const CAT_OTRO = { c: 6, i: svg('<path d="M4 4h7l9 9-7 7-9-9z"/><circle cx="8.5" cy="8.5" r="1.3"/>') };
  const cat = (tipo) => { const m = CAT[tipo] || CAT_OTRO; return '<span class="cat cat-' + m.c + '" aria-hidden="true">' + m.i + '</span>'; };

  function toast(msg) {
    const t = document.getElementById('toast'); t.innerHTML = I.ok + '<span>' + esc(msg) + '</span>'; t.classList.add('on');
    clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2800);
  }
  function ir(ruta) { if (location.hash === '#' + ruta) render(); else location.hash = ruta; }

  function chip(v) {
    const l = S.letra(v);
    if (!l) return '<span class="chip chip-vacio">Sin notas</span>';
    return '<span class="chip chip-' + l + '"><b>' + num(v) + '</b></span>';
  }
  function barra(titulo, atras, extra) {
    return '<header class="bar">' +
      (atras ? '<a class="icon-btn" href="#' + atras + '" aria-label="Volver">' + I.back + '</a>' : '<img class="marca" src="icon.svg" alt="" width="36" height="36">') +
      '<h1 tabindex="-1">' + esc(titulo) + '</h1>' + (extra || '') +
      (S.sesion && !/data-action="salir/.test(extra || '') ? '<button class="icon-btn bar-salir" data-action="salir-barra" aria-label="Cerrar sesión" title="Cerrar sesión">' + I.out + '<span>Salir</span></button>' : '') + '</header>';
  }
  /* Navegación del aula: barra fija abajo, al alcance del pulgar, con "Poner notas" siempre al centro */
  // Título con el nombre del curso: si hay más de uno, al tocarlo se cambia de curso sin salir de la sección
  let dlgCurso = null;
  function barraCurso(salon, seccion) {
    if (S.salones().length < 2) return barra(salon.nombre, '/salones');
    return barra(salon.nombre, '/salones').replace(/<h1 tabindex="-1">[\s\S]*?<\/h1>/, () => '<h1 tabindex="-1"><button type="button" class="cambia" data-action="cambiar-curso" data-id="' + salon.id + '" data-sec="' + seccion + '" aria-haspopup="dialog" aria-label="' + esc(salon.nombre) + '. Cambiar de curso"><span>' + esc(salon.nombre) + '</span>' + svg('<path d="M6 9l6 6 6-6"/>') + '</button></h1>');
  }
  function abrirCursos(id, sec) {
    if (dlgCurso) dlgCurso.remove();
    dlgCurso = document.createElement('dialog'); dlgCurso.className = 'hoja-cursos'; dlgCurso.setAttribute('aria-label', 'Cambiar de curso');
    dlgCurso.innerHTML = '<h2>Cambiar de curso</h2><ul>' + S.salones().map((s, i) => '<li><a href="#/salon/' + s.id + '/' + sec + '"' + (s.id === id ? ' aria-current="true"' : '') + '><span class="avatar av-' + (i % 4) + '" aria-hidden="true">' + esc(s.nombre.trim().slice(0, 2)) + '</span><strong>' + esc(s.nombre) + '</strong>' + (s.id === id ? I.ok : '') + '</a></li>').join('') + '</ul><button type="button" class="btn btn-sec">Cerrar</button>';
    dlgCurso.addEventListener('click', e => { if (e.target === dlgCurso || e.target.closest('button, a')) dlgCurso.close(); });
    document.body.appendChild(dlgCurso); dlgCurso.showModal();
  }
  function vMas(salon) {
    const b = '/salon/' + salon.id; const grupo = (t, h) => '<section class="bloque"><h2>' + t + '</h2><div class="herrams">' + h + '</div></section>';
    return barraCurso(salon, 'mas') + tabs(salon.id, 'mas') + '<main>' +
      grupo('Para la clase', herramienta(b + '/herramientas', I.dado, 'Juegos y herramientas', 'Ruleta, bingo, millonario y más')) +
      grupo('Para las familias', herramienta(b + '/avisos', I.bell, 'Avisos', 'Avisar de un examen o una tarea') + herramienta(b + '/accesos', I.print, 'Accesos', 'Usuarios y contraseñas para repartir')) +
      grupo('Del curso', herramienta(b + '/alumnos-nuevo', I.plus, 'Agregar alumnos', 'Desde Excel o escribiendo') + herramienta(b + '/semanas', I.cal, 'Semanas y capacidades', 'Cuándo empieza y termina el periodo') +
        (S.actividades(salon.id).length ? herramienta(b + '/registro', I.lista, 'Registro auxiliar', 'La hoja de notas para imprimir') : '')) + '</main>';
  }
  function tabs(salonId, activo) {
    const base = '#/salon/' + salonId + '/';
    const item = (id, txt, ico) => '<a href="' + base + id + '"' + (id === activo ? ' aria-current="page"' : '') + '>' + ico + '<span>' + txt + '</span></a>';
    return '<nav class="nav-abajo" aria-label="Secciones del salón">' + item('alumnos', 'Alumnos', I.grupo) + item('notas', 'Notas', I.lista) +
      '<a class="nav-mas" href="' + base + 'actividad-nueva" aria-label="Poner notas">' + I.plus + '<span>Poner notas</span></a>' +
      item('asistencia', 'Asistencia', I.cal) + item('mas', 'Más', svg('<path d="M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z"/>')) + '</nav>';
  }
  function vacio(titulo, texto) { return '<div class="vacio"><h2>' + titulo + '</h2><p>' + texto + '</p></div>'; }
  const OJO = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/><path class="ojo-raya" d="M4 4l16 16"/></svg>';
  function campo(name, label, type, attrs, value) {
    const inp = '<input name="' + name + '" type="' + type + '" ' + (attrs || '') + ' value="' + esc(value || '') + '" required>';
    // Las contraseñas llevan un ojito para verlas mientras se escriben
    return '<label class="campo"><span>' + label + '</span>' + (type === 'password' ? '<span class="con-ojo">' + inp + '<button type="button" class="ojo" data-action="ojo" aria-pressed="false" aria-label="Mostrar contraseña">' + OJO + '</button></span>' : inp) + '</label>';
  }
  function notaTag(n) {
    return !n || (n.valor === null && !n.np) ? '<span class="nota nota-vacia">Sin nota</span>'
      : n.np ? '<span class="nota nota-np">No presentó</span>'
      : '<span class="nota nota-' + S.letra(n.valor) + '">' + n.valor + '</span>';
  }

  /* ---------- Gráficos ---------- */
  const TIPO_CORTO = { 'Exposición': 'Expos.', 'Trabajo en clase': 'Trabajo', 'Actividad de refuerzo': 'Refuerzo', 'Práctica calificada': 'Práctica' };
  const tipoCorto = (t) => TIPO_CORTO[t] || (t.length > 9 ? t.slice(0, 8) + '.' : t);
  function gTendencia(a) {
    const s = S.serie(a.id);
    if (!s.length) return '<p class="ayuda">Cuando tenga notas, aparecerán aquí.</p>';
    return '<ol class="cols" aria-label="Notas de ' + esc(nombreCorto(a.nombre)) + ', de la más antigua a la más reciente">' + s.map((p, i) =>
      '<li style="--i:' + i + '"><a href="#/actividad/' + p.act.id + '" title="' + esc(p.act.tipo + ' «' + p.act.nombre + '», ' + fecha(p.act.fecha) + ': ' + (p.np ? 'no presentó' : p.valor) + '. Toque para abrirla') + '">' +
      '<b' + (p.np ? ' class="col-np"' : '') + '>' + (p.np ? 'NP' : p.valor) + '</b><span class="col-pista">' + (p.np ? '' : '<i class="seg-' + S.letra(p.valor) + '" style="height:' + Math.max(5, p.valor * 5) + '%"></i>') + '</span>' +
      '<small>' + fecha(p.act.fecha) + '</small><small class="col-tipo">' + esc(tipoCorto(p.act.tipo)) + '</small><small class="col-tema">' + esc(p.act.nombre) + '</small></a></li>').join('') + '</ol>';
  }
  function gCategorias(a) {
    const cs = S.porCategoria(a.id);
    if (!cs.length) return '';
    return '<ul class="barras">' + cs.map(c => '<li title="' + esc(c.tipo + ': promedio ' + num(c.prom) + ' en ' + plural(c.items.length, 'actividad', 'actividades')) + '">' + cat(c.tipo) +
      '<div class="barra-txt"><span>' + esc(c.tipo) + (c.np ? ' <small class="aviso">' + c.np + ' sin presentar</small>' : '') + '</span>' +
      '<div class="pista-b"><div class="lleno" data-ancho="' + Math.max(2, c.prom * 5) + '"></div></div></div>' + chip(c.prom) + '</li>').join('') + '</ul>';
  }
  function asistenciaBloque(a) {
    const as = S.asistenciaAlumno(a.id); const dias = as.P + as.T + as.F + as.J;
    const pct = dias ? Math.round((as.P + as.T) * 100 / dias) : null;
    return '<section class="bloque"><h2>Asistencia</h2><div class="panel"><dl class="datos"><div><dt>Asistió</dt><dd>' + (pct === null ? '–' : pct + '%') + '</dd></div>' +
      '<div class="' + (as.F ? 'mal' : '') + '"><dt>Faltas</dt><dd>' + as.F + '</dd></div><div><dt>Tardanzas</dt><dd>' + as.T + '</dd></div></dl>' +
      (as.detalle.length ? '<ul class="lista lista-plana">' + as.detalle.map(d => '<li class="fila"><span class="fila-txt"><strong>' + ESTADOS[d.estado] + '</strong><small>' + fechaLarga(d.fecha) + '</small></span></li>').join('') + '</ul>' : '<p class="ayuda">Sin faltas ni tardanzas registradas.</p>') +
      '</div></section>';
  }
  function estadisticas(a) {
    return '<section class="bloque"><h2>Cómo va</h2><div class="panel">' + gTendencia(a) + '</div></section>' +
      (S.porCategoria(a.id).length ? '<section class="bloque"><h2>Promedio por tipo de actividad</h2><div class="panel">' + gCategorias(a) + '</div></section>' : '') + asistenciaBloque(a);
  }
  function notasPorCategoria(a) {
    const cs = S.porCategoria(a.id);
    if (!cs.length) return '<p class="ayuda">Todavía no hay actividades calificadas.</p>';
    return cs.map(c => '<div class="grupo"><div class="grupo-cab">' + cat(c.tipo) + '<h3>' + esc(c.tipo) + '</h3>' + chip(c.prom) + '</div><ul class="lista">' +
      c.items.map(x => '<li class="fila"><span class="fila-txt"><strong>' + esc(x.act.nombre) + '</strong><small>' + fecha(x.act.fecha) + '</small></span>' + notaTag(x.n) + '</li>').join('') + '</ul></div>').join('');
  }
  function gSalon(salon) {
    const r = S.resumenSalon(salon.id); const l = S.letra(r.prom);
    if (!l) return '';
    return '<section class="salon-prom sp-' + l + '"><span class="sp-txt"><small>Promedio del salón</small><strong>' + num(r.prom) + '</strong></span></section>';
  }
  function herramienta(href, icono, titulo, texto) {
    return '<a class="herram" href="#' + href + '"><span class="cat cat-6" aria-hidden="true">' + icono + '</span><span class="fila-txt"><strong>' + titulo + '</strong><small>' + texto + '</small></span>' + I.go + '</a>';
  }

  /* ---------- Entrada ---------- */
  function vEntrada(modo) {
    const fam = modo !== 'profesor';
    return '<div class="portada"><img src="icon.svg" alt="" width="72" height="72"><strong>CREAPROFE: Notas</strong><span>Notas y asistencia al día</span></div><main class="entrada">' +
      '<div class="seg" role="tablist" aria-label="Tipo de cuenta">' +
        '<a role="tab" href="#/entrar/familia" aria-selected="' + fam + '">Soy papá o mamá</a>' +
        '<a role="tab" href="#/entrar/profesor" aria-selected="' + !fam + '">Soy profesor</a></div>' +
      (fam
        ? '<form data-form="entrar-familia" novalidate>' +
            '<p class="ayuda">Escriba el usuario y la contraseña que le envió el profesor de su hijo.</p>' +
            campo('usuario', 'Usuario', 'text', 'autocapitalize="none" autocomplete="username" placeholder="perez.luis.123"') +
            campo('clave', 'Contraseña', 'text', 'autocapitalize="none" autocomplete="current-password"') +
            '<p class="error" role="alert" hidden></p>' +
            '<button class="btn btn-pri" type="submit">Ver las notas de mi hijo</button></form>' +
          ''
        : '<form data-form="entrar-profesor" novalidate>' +
            campo('email', 'Usuario o correo', 'text', 'autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="username"') +
            campo('clave', 'Contraseña', 'password', 'autocomplete="current-password"') +
            '<p class="error" role="alert" hidden></p>' +
            '<button class="btn btn-pri" type="submit">Entrar</button></form>' +
          '<p class="ayuda centro">¿Es profesor y aún no tiene cuenta? Solicítela a CREAPROFE.</p>' +
          '<button class="btn btn-link" data-action="demo-profesor">Ver una prueba con aulas de ejemplo (10 minutos)</button>') +
      '</main>';
  }
  function temas() {
    return '<section class="bloque"><h2>Color de la aplicación</h2><div class="temas">' + [['oceano', 'Azul'], ['selva', 'Verde'], ['atardecer', 'Coral']].map(t =>
      '<button type="button" class="tema tema-' + t[0] + '" data-action="tema" data-v="' + t[0] + '" aria-pressed="' + (temaActual() === t[0]) + '"><span></span>' + t[1] + '</button>').join('') + '</div></section>';
  }
  function formClave(extra) {
    return '<form data-form="clave" ' + (extra || '') + ' novalidate><h2>Cambiar contraseña</h2>' +
      campo('actual', 'Contraseña actual', 'password', 'autocomplete="current-password"') +
      campo('nueva', 'Contraseña nueva (mínimo 6 caracteres)', 'password', 'autocomplete="new-password"') +
      '<p class="error" role="alert" hidden></p><button class="btn btn-sec" type="submit">Cambiar contraseña</button></form>';
  }

  /* ---------- Administrador (quien vende CREAPROFE: Notas) ---------- */
  function vAdminEntrada() {
    return '<div class="portada"><img src="icon.svg" alt="" width="72" height="72"><strong>CREAPROFE: Notas</strong><span>Administración</span></div><main class="entrada">' +
      '<form data-form="admin-entrar" novalidate>' + campo('email', 'Usuario', 'text', 'autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="username"') + campo('clave', 'Contraseña', 'password', 'autocomplete="current-password"') +
      '<p class="error" role="alert" hidden></p><button class="btn btn-pri" type="submit">Entrar</button></form>' +
      '<a class="btn btn-link" href="#/">Volver</a></main>';
  }
  function vAdmin() {
    const ps = S.profesores();
    return barra('Profesores', null, '<button class="icon-btn" data-action="salir" aria-label="Cerrar sesión">' + I.out + '</button>') + '<main>' +
      '<p class="ayuda">Aquí usted crea las cuentas de los profesores. Nadie más puede crear una.</p>' +
      (ps.length ? '<ul class="lista">' + ps.map((p, i) => { const d = S.datosProfesor(p.id);
        return '<li><a class="fila" href="#' + RA + '/prof/' + p.id + '">' + avatar(p.nombre.replace(/^Prof\.?\s*/i, ''), i) + '<span class="fila-txt"><strong>' + esc(p.nombre) + '</strong><small>' + esc(S.usuarioDe(p)) + '</small><small>' + plural(d.salones, 'salón', 'salones') + ' · ' + plural(d.alumnos, 'alumno', 'alumnos') + '</small></span>' +
          '<span class="chip ' + (p.activo === false || S.vencido(p) ? 'chip-C' : 'chip-A') + '"><b>' + (p.activo === false ? 'Suspendida' : S.vencido(p) ? 'Vencida' : 'Activa') + '</b></span></a></li>'; }).join('') + '</ul>'
        : vacio('Aún no hay profesores', 'Cree la cuenta del primer profesor que le compre CREAPROFE: Notas.')) +
      '<a class="btn btn-pri" href="#' + RA + '/nuevo">' + I.plus + ' Nuevo profesor</a>' + (S.enNube ? vUso() + formClave() + '<p class="ayuda">Si acaba de entrar, puede dejar vacía la contraseña actual.</p>' : '') + '</main>';
  }
  const diaMs = (ms) => { const d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  function textoAcceso(p) {
    if (!p.vence) return 'Sin fecha de vencimiento';
    const dias = Math.ceil((p.vence - Date.now()) / 86400000);
    return dias <= 0 ? 'Venció el ' + fechaLarga(diaMs(p.vence)) : 'Hasta el ' + fechaLarga(diaMs(p.vence)) + ' (' + (dias === 1 ? 'queda 1 día' : 'quedan ' + dias + ' días') + ')';
  }
  function vUso() {
    const u = S.usoHoy(); const pct = (n, t) => Math.min(100, n / t * 100); const txt = (n, t) => { const p = n / t * 100; return (p > 0 && p < 1 ? 'menos del 1' : Math.round(p)) + ' %'; };
    const fila = (nombre, n, t) => '<div class="uso-fila"><div class="uso-cab"><span>' + nombre + '</span><b>' + n.toLocaleString('es-PE') + ' de ' + t.toLocaleString('es-PE') + ' · ' + txt(n, t) + '</b></div>' +
      '<div class="uso-barra" role="img" aria-label="' + txt(n, t) + ' usado"><i class="' + (n / t > .8 ? 'alto' : n / t > .5 ? 'medio' : '') + '" style="width:' + Math.max(1, pct(n, t)) + '%"></i></div></div>';
    const max = Math.max(u.guardados / u.limiteGuardados, u.lecturas / u.limiteLecturas);
    return '<section class="bloque uso"><h2>Uso del plan gratuito (hoy)</h2>' +
      '<p class="uso-estado ' + (max > .8 ? 'alto' : '') + '">' + (max > .8 ? 'Se está acercando al límite gratis de hoy. Conviene revisar el plan.' : 'Todo dentro del plan gratis. No se le cobra nada.') + '</p>' +
      fila('Guardados', u.guardados, u.limiteGuardados) + fila('Lecturas', u.lecturas, u.limiteLecturas) +
      '<p class="ayuda">' + plural(u.profesores, 'profesor', 'profesores') + ' · ' + plural(u.salones, 'curso', 'cursos') + ' · ' + plural(u.alumnos, 'alumno', 'alumnos') + '. El contador vuelve a cero cada día. Es un cálculo aproximado.</p>' +
      '<p class="ayuda">Su proyecto no tiene tarjeta registrada: si un día se pasara del límite, la app se pausa hasta el día siguiente, pero no se cobra.</p>' +
      '<a class="btn btn-link" target="_blank" rel="noopener" href="https://console.firebase.google.com/project/notaclara-1bca5/firestore/databases/-default-/usage">Ver el uso exacto en Firebase</a></section>';
  }
  function vAdminNuevo() {
    return barra('Nuevo profesor', RA) + '<main><form data-form="admin-nuevo" novalidate>' +
      campo('nombre', 'Nombre del profesor', 'text', 'placeholder="Prof. Juan Quispe"') +
      campo('email', 'Usuario para entrar', 'text', 'autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="juan.quispe"') +
      '<p class="ayuda">Se arma solo con el nombre; puede cambiarlo. Si pone el correo real del profesor, también sirve como usuario.</p>' +
      campo('clave', 'Contraseña inicial (mínimo 6)', 'text', 'autocapitalize="none" autocorrect="off" spellcheck="false" value="' + esc(S.claveNueva()) + '"') +
      '<p class="ayuda">El profesor la cambia después en Ajustes. Mejor una que no se adivine con solo saber su nombre.</p>' +
      '<label class="campo"><span>Tiempo de acceso</span><select name="meses"><option value="1">1 mes</option><option value="3">3 meses</option><option value="6">6 meses</option><option value="12">1 año</option><option value="0">Sin límite</option></select></label>' +
      '<p class="ayuda">Al vencer, el profesor y las familias de sus alumnos dejan de poder entrar hasta que usted renueve. No se borra nada.</p>' +
      '<p class="error" role="alert" hidden></p><button class="btn btn-pri" type="submit">Crear cuenta</button></form></main>';
  }
  function mensajeProfesor(p) {
    return 'Hola, ' + p.nombre + '. Ya tiene su cuenta de CREAPROFE: Notas.\n\nEntre a: ' + location.origin + location.pathname + '\nUsuario: ' + S.usuarioDe(p) + '\nContraseña: ' + p.clave + '\n\nPuede cambiar la contraseña en Ajustes.';
  }
  function vAdminProf(p) {
    const d = S.datosProfesor(p.id); const act = p.activo !== false;
    return barra(p.nombre, RA) + '<main>' +
      '<section class="bloque"><div class="resumen"><span class="chip ' + (act ? 'chip-A' : 'chip-C') + '"><b>' + (act ? 'Activa' : 'Suspendida') + '</b></span><span>' + plural(d.salones, 'salón', 'salones') + ' · ' + plural(d.alumnos, 'alumno', 'alumnos') + '</span></div></section>' +
      '<section class="bloque"><h2>Acceso del profesor</h2><dl class="acceso"><div><dt>Usuario</dt><dd>' + esc(S.usuarioDe(p)) + '</dd></div><div><dt>Contraseña</dt><dd>' + esc(p.clave || 'El profesor la cambió') + '</dd></div></dl>' +
      '<div class="fila-btns"><a class="btn btn-pri" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(mensajeProfesor(p)) + '">' + I.send + ' Enviar por WhatsApp</a>' +
      '<button class="btn btn-sec" data-action="copiar-prof" data-id="' + p.id + '">' + I.copy + ' Copiar</button></div>' +
      '<button class="btn btn-link" data-action="clave-prof" data-id="' + p.id + '">Reiniciar contraseña</button><p class="ayuda">Úselo si el profesor la olvidó. Se crea una contraseña nueva para enviarle y no se pierde nada.</p></section>' +
      (S.enNube ? '<section class="bloque"><h2>Tiempo de acceso</h2><p class="acceso-hasta' + (S.vencido(p) ? ' vencido' : '') + '">' + textoAcceso(p) + '</p>' +
        '<div class="fila-btns renovar">' + [[1, '+ 1 mes'], [3, '+ 3 meses'], [12, '+ 1 año']].map(m => '<button class="btn btn-sec" data-action="renovar" data-id="' + p.id + '" data-m="' + m[0] + '">' + m[1] + '</button>').join('') + '</div>' +
        '<button class="btn btn-link" data-action="renovar" data-id="' + p.id + '" data-m="0">Dejar sin límite</button>' +
        '<button class="btn btn-link" data-action="renovar" data-id="' + p.id + '" data-m="-1">Terminar el acceso hoy</button>' +
        '<p class="ayuda">Al vencer, el profesor y las familias de sus alumnos no pueden entrar. Sus datos se conservan y vuelven al renovar.</p></section>' : '') +
      '<button class="btn ' + (act ? 'btn-peligro' : 'btn-sec') + '" data-action="activar-prof" data-id="' + p.id + '" data-v="' + (act ? '0' : '1') + '">' + (act ? 'Suspender esta cuenta' : 'Reactivar esta cuenta') + '</button>' +
      (S.enNube ? '<button class="btn btn-link btn-borrar" data-action="borrar-prof" data-id="' + p.id + '">Eliminar esta cuenta para siempre</button>' : '') + '</main>';
  }

  /* ---------- Profesor ---------- */
  // Cuando al profesor le quedan pocos días de acceso, se le avisa arriba de sus cursos
  function avisoVence() {
    const p = S.profesor(); if (!p || !p.vence) return '';
    const dias = Math.ceil((p.vence - Date.now()) / 86400000); if (dias > 7) return '';
    return '<p class="aviso-vence">' + (dias <= 1 ? 'Su acceso a CREAPROFE: Notas vence hoy.' : 'Su acceso a CREAPROFE: Notas vence en ' + dias + ' días.') + ' Comuníquese con CREAPROFE para renovarlo.</p>';
  }
  function vSalones() {
    const ss = S.salones(); const hoy = fechaLarga(S.hoy());
    const lista = ss.length ? '<div class="cursos">' + ss.map((s, i) => {
      const r = S.resumenSalon(s.id); const base = '#/salon/' + s.id + '/'; const tomada = !!S.asistenciaDia(s.id, S.hoy());
      return '<article class="curso" style="--i:' + i + '"><a class="curso-cab" href="' + base + 'alumnos"><span class="avatar av-' + (i % 4) + '" aria-hidden="true">' + esc(s.nombre.trim().slice(0, 2)) + '</span>' +
        '<span class="fila-txt"><strong>' + esc(s.nombre) + '</strong><small>' + plural(r.total, 'alumno', 'alumnos') + ' · ' + perNombre(s, s.actual || 1) + '</small></span>' + I.go + '</a>' +
        (r.total ? '<dl class="curso-datos solo"><div><dd>' + num(r.prom) + '</dd><dt>Promedio del salón</dt></div></dl>' +
          '<div class="curso-acc"><a href="' + base + 'actividad-nueva">' + I.plus + '<span>Poner notas</span></a>' +
          '<a href="' + base + 'asistencia"' + (tomada ? ' class="hecho"' : '') + '>' + (tomada ? I.ok : I.cal) + '<span>' + (tomada ? 'Asistencia lista' : 'Tomar asistencia') + '</span></a><a class="juegos" href="' + base + 'herramientas">' + I.dado + '<span>Juegos y herramientas</span></a></div>'
          : '<div class="curso-acc"><a href="' + base + 'alumnos-nuevo">' + I.plus + '<span>Agregar alumnos</span></a></div>') + '</article>';
    }).join('') + '</div>'
      : vacio('Cree su primer salón', 'Un salón es un grupo de alumnos en un curso, por ejemplo “3ro B · Matemática”.');
    return barra('Mis salones', null, '<a class="icon-btn" href="#/ajustes" aria-label="Ajustes">' + I.gear + '</a>') +
      '<main><div class="saludo-caja"><p class="saludo saludo-g">Hola, ' + esc(S.profesor().nombre) + '</p><p class="saludo">' + hoy.charAt(0).toUpperCase() + hoy.slice(1) + '</p></div>' + avisoVence() + lista +
      '<a class="btn btn-sec" href="#/salon-nuevo">' + I.plus + ' Nuevo curso</a></main>';
  }
  function vSalonNuevo() {
    return barra('Nuevo curso', '/salones') + '<main><form data-form="salon-nuevo" novalidate>' +
      campo('nombre', 'Nombre del curso o salón', 'text', 'placeholder="3ro B · Matemática"') +
      '<fieldset class="tipos"><legend>¿Cómo se divide el año?</legend><div class="tipos-g">' +
        '<label><input type="radio" name="tipoPeriodo" value="Bimestre" checked><span>4 bimestres</span></label><label><input type="radio" name="tipoPeriodo" value="Trimestre"><span>3 trimestres</span></label></div></fieldset>' +
      '<label class="campo"><span>¿En cuál están ahora?</span><select name="actual"><option value="1">I (primero)</option><option value="2">II (segundo)</option><option value="3">III (tercero)</option><option value="4">IV (cuarto)</option></select></label>' +
      '<h2>Alumnos <span class="chip cuenta-al">0 alumnos</span></h2>' +
      '<label class="btn btn-sec subir">' + I.up + ' Subir lista desde Excel<input type="file" class="oculto" accept=".xlsx,.csv,.txt" data-change="excel-alumnos"></label>' +
      '<button type="button" class="btn btn-link" data-action="plantilla">' + I.down + ' Descargar el formato de Excel para llenar</button>' +
      '<label class="campo"><span>O escríbalos aquí, uno por línea: apellidos, nombres</span>' +
      '<textarea name="lista" rows="8" placeholder="Pérez Quispe, Luis&#10;Rojas Vargas, Ana"></textarea></label>' +
      '<p class="ayuda">Puede crear el curso ahora y agregar o quitar alumnos después.</p>' +
      '<p class="error" role="alert" hidden></p><button class="btn btn-pri" type="submit">Crear curso</button></form></main>';
  }
  function buscador(placeholder) {
    return '<label class="buscar">' + I.search + '<input type="search" data-buscar placeholder="' + placeholder + '" aria-label="' + placeholder + '" autocomplete="off"></label>';
  }
  function vAlumnos(salon) {
    const als = S.alumnos(salon.id).map(a => ({ a, p: S.promedio(a.id) }));
    if (orden === 'bajos') als.sort((x, y) => (x.p === null ? 99 : x.p) - (y.p === null ? 99 : y.p));
    const cuerpo = als.length ? '<div class="herr"><div class="herr-fila">' + buscador('Buscar alumno') +
      '<div class="orden" role="group" aria-label="Orden"><button data-action="orden" data-v="az" aria-pressed="' + (orden === 'az') + '">A–Z</button><button data-action="orden" data-v="bajos" aria-pressed="' + (orden === 'bajos') + '">Más bajos</button></div></div></div>' +
      '<ul class="lista" data-filtrable>' + als.map((x, i) => {
        const a = x.a; const np = S.noPresentadas(a.id);
        return '<li data-nombre="' + esc(norm(a.nombre)) + '"><a class="fila" href="#/alumno/' + a.id + '">' + avatar(a.nombre, i) + '<span class="fila-txt"><strong>' + esc(a.nombre) + '</strong>' +
          (np ? '<small class="aviso">' + plural(np, 'actividad', 'actividades') + ' sin presentar</small>' : '') + '</span>' + chip(x.p) + '</a></li>';
      }).join('') + '</ul><p class="ayuda sin-res" hidden>Ningún alumno coincide con la búsqueda.</p>'
      : vacio('Aún no hay alumnos', 'Agregue la lista del salón. Puede pegarla completa desde Excel o WhatsApp.');
    const base = '/salon/' + salon.id;
    return barraCurso(salon, 'alumnos') + tabs(salon.id, 'alumnos') + '<main>' + periodos(salon) + gSalon(salon) + cuerpo +
      '<a class="btn ' + (als.length ? 'btn-sec' : 'btn-pri') + '" href="#' + base + '/alumnos-nuevo">' + I.plus + ' Agregar alumnos</a></main>';
  }
  const faltan = (iso) => { const p = iso.split('-').map(Number), h = S.hoy().split('-').map(Number); const n = Math.round((new Date(p[0], p[1] - 1, p[2]) - new Date(h[0], h[1] - 1, h[2])) / 864e5); return n <= 0 ? 'Hoy' : n === 1 ? 'Mañana' : 'En ' + n + ' días'; };
  const filaAviso = (v, borrar) => '<li class="fila">' + cat(v.tipo) + '<span class="fila-txt"><strong>' + esc(v.nombre) + '</strong><small>' + esc(v.tipo) + ' · ' + fechaLarga(v.fecha) + '</small></span><span class="pronto">' + faltan(v.fecha) + '</span>' +
    (borrar ? '<button class="icon-btn" data-action="borrar-aviso" data-id="' + v.id + '" aria-label="Quitar aviso">' + I.x + '</button>' : '') + '</li>';
  function vAvisos(salon) {
    const lista = S.avisos(salon.id); const man = new Date(); man.setDate(man.getDate() + 1);
    const iso = man.getFullYear() + '-' + String(man.getMonth() + 1).padStart(2, '0') + '-' + String(man.getDate()).padStart(2, '0');
    return barraCurso(salon, 'avisos') + tabs(salon.id, 'mas') + '<main><form data-form="aviso" data-salon="' + salon.id + '" novalidate>' +
      '<fieldset class="tipos"><legend>¿Qué viene?</legend><div class="tipos-g">' + S.tiposDe(salon.id).map((c, i) =>
        '<label><input type="radio" name="tipo" value="' + esc(c) + '"' + (i === 0 ? ' checked' : '') + '><span>' + cat(c) + esc(c) + '</span></label>').join('') +
        '<label><input type="radio" name="tipo" value="__otro"><span>' + cat('') + 'Otro (escribirlo)</span></label></div>' +
        '<label class="campo campo-otro" hidden><span>¿Qué es? Por ejemplo: Proyecto, Maqueta, Lectura</span><input name="tipoOtro" type="text" maxlength="28" autocomplete="off"></label></fieldset>' +
      '<div class="dos"><label class="campo"><span>Tema</span><input name="nombre" type="text" placeholder="Ecuaciones" maxlength="60" autocomplete="off"></label>' +
      '<label class="campo"><span>¿Para cuándo?</span><input name="fecha" type="date" value="' + iso + '" min="' + S.hoy() + '"></label></div>' +
      '<p class="error" role="alert" hidden></p><button class="btn btn-pri" type="submit">' + I.bell + ' Avisar a las familias</button></form>' +
      '<section class="bloque"><h2>Avisos enviados</h2>' + (lista.length ? '<ul class="lista">' + lista.map(v => filaAviso(v, true)).join('') + '</ul>' : '<p class="ayuda">Aquí verá lo que ya avisó. Las familias solo ven el tipo, el tema y la fecha.</p>') + '</section></main>';
  }
  // ---- sorteos: rápido, ruleta y carrera de patitos
  const cortoAl = (n) => { const p = n.split(','); const ap = (p[0] || '').trim(); return p[1] ? p[1].trim().split(/\s+/)[0] + ' ' + ap.charAt(0) + '.' : ap; };
  const fuera = {}; // alumnos que el profesor quitó del sorteo (faltaron, ya participaron…), por salón
  const invitados = {}; // nombres que el profesor suma solo para el sorteo (no son alumnos del registro)
  const gente = (salonId) => S.alumnos(salonId).concat(invitados[salonId] || []);
  const nomDe = (id) => { const a = S.alumno(id); if (a) return a.nombre; for (const k in invitados) { const x = invitados[k].find(y => y.id === id); if (x) return x.nombre; } return ''; };
  const dentro = (salonId) => gente(salonId).filter(a => !(fuera[salonId] && fuera[salonId].has(a.id))).map(a => a.id);
  const restantes = (salonId) => { let q = bolsa[salonId]; if (!q || !q.length) q = bolsa[salonId] = dentro(salonId); return q; };
  const textoQuienes = (salonId) => 'Quitar o agregar participantes · ' + dentro(salonId).length + ' de ' + gente(salonId).length;
  function participantes(salonId) {
    const cortos = cortosDe(salonId);
    return '<details class="quienes"><summary>' + textoQuienes(salonId) + '</summary><p class="ayuda">Toque un nombre para quitarlo del sorteo o volver a ponerlo. ' + 'También puede sumar un nombre que no esté en la lista' + (enPrueba() ? ' (disponible con su cuenta).' : '.') + '</p>' +
      '<div class="quienes-mas"><input type="text" data-invitado' + (enPrueba() ? ' disabled' : '') + ' maxlength="40" placeholder="Otro nombre…" aria-label="Agregar otro nombre" autocomplete="off"><button type="button" class="btn btn-sec" data-action="invitar"' + (enPrueba() ? ' disabled' : '') + ' data-id="' + salonId + '">' + (enPrueba() ? CANDADO : '') + 'Agregar</button></div>' + '<div class="quienes-lista">' +
      gente(salonId).map(a => '<button type="button" data-action="participa" data-id="' + salonId + '" data-al="' + a.id + '" aria-pressed="' + !(fuera[salonId] && fuera[salonId].has(a.id)) + '">' + esc(cortos[a.id]) + '</button>').join('') + '</div></details>';
  }
  // Nombre corto de cada alumno del salón sin repetidos: si dos quedan igual ("Luciana G."), se agrega la
  // inicial del segundo apellido ("Luciana G. C."); si aún coinciden, los apellidos completos, y al final un número
  function cortosDe(salonId) {
    const als = gente(salonId); const partes = (n) => { const p = n.split(','); const aps = (p[0] || '').trim().split(/\s+/).filter(Boolean); return { aps, nom: p[1] ? p[1].trim().split(/\s+/)[0] : '' }; };
    const niveles = [
      (n) => cortoAl(n),
      (n) => { const x = partes(n); return x.nom && x.aps[1] ? x.nom + ' ' + x.aps[0].charAt(0) + '. ' + x.aps[1].charAt(0) + '.' : cortoAl(n); },
      (n) => { const x = partes(n); return x.nom ? x.nom + ' ' + x.aps.join(' ') : n; }
    ];
    const res = {}; let pend = als.slice();
    niveles.forEach((f, k) => {
      const cuenta = {}; pend.forEach(a => { const c = f(a.nombre).toLowerCase(); cuenta[c] = (cuenta[c] || 0) + 1; });
      const usados = new Set(Object.values(res).map(x => x.toLowerCase()));
      pend = pend.filter(a => { const c = f(a.nombre); if (cuenta[c.toLowerCase()] > 1 && k < niveles.length - 1 || usados.has(c.toLowerCase())) return true; res[a.id] = c; return false; });
    });
    // idénticos hasta en los apellidos: se numeran
    const veces = {}; als.forEach(a => { if (!res[a.id]) res[a.id] = niveles[2](a.nombre); });
    const total = {}; als.forEach(a => { const c = res[a.id].toLowerCase(); total[c] = (total[c] || 0) + 1; });
    als.forEach(a => { const c = res[a.id].toLowerCase(); if (total[c] > 1) { veces[c] = (veces[c] || 0) + 1; res[a.id] += ' (' + veces[c] + ')'; } });
    return res;
  }
  const COLORES = ['#FACC15', '#FB7185', '#38BDF8', '#4ADE80', '#FB923C', '#2DD4BF', '#F9A8D4', '#A3E635'];
  // Dieciséis colores bien distintos entre sí (relleno y borde) para que cada pato se reconozca
  const PATOS = [['#FACC15', '#CA8A04'], ['#F9A8D4', '#DB2777'], ['#FFFFFF', '#94A3B8'], ['#86EFAC', '#16A34A'], ['#FDBA74', '#EA580C'], ['#FCA5A5', '#DC2626'], ['#C4B5FD', '#7C3AED'], ['#BEF264', '#65A30D'],
    ['#D6A77A', '#92400E'], ['#475569', '#0F172A'], ['#F0ABFC', '#C026D3'], ['#5EEAD4', '#0D9488'], ['#FDE68A', '#B45309'], ['#E2E8F0', '#475569'], ['#FB7185', '#9F1239'], ['#7DD3FC', '#0369A1']];
  const pato = (i) => { const c = PATOS[i % PATOS.length];
    return '<svg class="pato" viewBox="0 0 36 30" stroke="none" aria-hidden="true"><ellipse cx="15" cy="27.5" rx="13" ry="2" fill="#0369A1" opacity=".25"/><path d="M4 17l-4-6 8 2z" fill="' + c[1] + '"/><ellipse cx="15" cy="19" rx="12.5" ry="8.5" fill="' + c[0] + '" stroke="#0f172a" stroke-width="1.2"/>' +
      '<circle cx="25" cy="10" r="7.5" fill="' + c[0] + '" stroke="#0f172a" stroke-width="1.2"/><path d="M31 9l5 2-5 2.6z" fill="#F97316" stroke="#0f172a" stroke-width="1" stroke-linejoin="round"/><circle cx="27" cy="8.4" r="1.5" fill="#0f172a"/><circle cx="27.5" cy="7.9" r=".5" fill="#fff"/>' +
      '<path d="M8.5 18.5c3 4 9 4 12 0" fill="' + c[1] + '" stroke="#0f172a" stroke-width="1.1" stroke-linejoin="round"/></svg>'; };
  const RULETA = ['#FACC15', '#FB7185', '#38BDF8', '#4ADE80', '#FB923C', '#C4B5FD', '#2DD4BF', '#F9A8D4', '#A3E635', '#FCA5A5', '#7DD3FC', '#FDBA74'];
  function ruedaSvg(nombres) {
    const n = nombres.length; const paso = 360 / n; const fs = n <= 10 ? 9.5 : n <= 18 ? 7 : n <= 28 ? 5.4 : 4.4;
    const pt = (g, r) => { const a = (g - 90) * Math.PI / 180; return (r * Math.cos(a)).toFixed(2) + ' ' + (r * Math.sin(a)).toFixed(2); };
    const rueda = '<svg class="rueda" viewBox="-100 -100 200 200" aria-hidden="true">' + nombres.map((nom, i) => {
      let c = RULETA[i % RULETA.length]; if (i === n - 1 && n > 1 && c === RULETA[0]) c = RULETA[5];
      const forma = n === 1 ? '<circle r="88" fill="' + c + '"/>' : '<path d="M0 0L' + pt(i * paso, 88) + 'A88 88 0 0 1 ' + pt((i + 1) * paso, 88) + 'Z" fill="' + c + '" stroke="#fff" stroke-width="' + (n > 20 ? .6 : 1.1) + '" stroke-linejoin="round"/>';
      return forma + '<text transform="rotate(' + ((i + .5) * paso - 90) + ')" x="82" y="' + (fs * .35) + '" text-anchor="end" stroke="none" font-size="' + fs + '" font-weight="800" fill="#0f172a">' + esc(nom.length > 15 ? nom.slice(0, 14) + '…' : nom) + '</text>';
    }).join('') + '<circle r="24" fill="#0f172a" opacity=".12" stroke="none"/></svg>';
    const focos = Array.from({ length: 24 }, (_, i) => '<circle class="foco' + (i % 2 ? ' par' : '') + '" cx="' + pt(i * 15, 94).replace(' ', '" cy="') + '" r="2.3" fill="' + (i % 2 ? '#FEF9C3' : '#fff') + '" stroke="#92400E" stroke-width=".5"/>').join('');
    return rueda + '<svg class="aro" viewBox="-100 -100 200 200" aria-hidden="true"><defs>' +
      '<linearGradient id="ru-oro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FDE68A"/><stop offset=".5" stop-color="#F59E0B"/><stop offset="1" stop-color="#B45309"/></linearGradient>' +
      '<radialGradient id="ru-brillo" cx=".3" cy=".24" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#0f172a" stop-opacity=".2"/></radialGradient></defs>' +
      '<circle r="88" fill="url(#ru-brillo)" stroke="none"/><circle r="94" fill="none" stroke="#0f172a" stroke-width="13.5"/><circle r="94" fill="none" stroke="url(#ru-oro)" stroke-width="10.5"/>' + focos +
      '<circle r="16" fill="#0f172a" stroke="none"/><circle r="13" fill="url(#ru-oro)" stroke="none"/><circle r="6" fill="#fff" opacity=".9" stroke="none"/><circle r="3" fill="#E11D48" stroke="none"/>' +
      '<g class="puntero"><path d="M0 -74L-9 -96A10.5 10.5 0 1 1 9 -96Z" fill="#E11D48" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/><circle cx="0" cy="-101" r="3.8" fill="#fff" stroke="none"/></g></svg>';
  }
  function confeti(sobre) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !sobre) return;
    const caja = document.createElement('div'); caja.className = 'confeti'; caja.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 28; i++) { const p = document.createElement('i'); const ang = Math.random() * Math.PI * 2; const d = 70 + Math.random() * 130;
      p.style.cssText = 'background:' + COLORES[i % COLORES.length] + ';--x:' + (Math.cos(ang) * d).toFixed(0) + 'px;--y:' + (Math.sin(ang) * d * .7 - 30).toFixed(0) + 'px;--r:' + (Math.random() * 720 - 360).toFixed(0) + 'deg;animation-delay:' + (Math.random() * 120).toFixed(0) + 'ms'; caja.appendChild(p); }
    sobre.appendChild(caja); setTimeout(() => caja.remove(), 1700);
  }
  const MAX_PATOS = 30;
  function escena(salonId) {
    const total = gente(salonId).length; if (!total) return '<p class="ayuda">Este salón todavía no tiene alumnos. Puede sumar nombres abajo.</p>';
    let q = restantes(salonId); const cortos = cortosDe(salonId);
    if (!q.length) return '<p class="ayuda">No hay nadie participando. Abra «Quiénes participan» y vuelva a poner alumnos.</p>';
    const queda = '<small class="sorteo-queda">' + (q.length === dentro(salonId).length ? 'No se repite hasta que salgan todos.' : 'Faltan salir ' + q.length + ' de ' + total) + '</small>';
    // La carrera de patitos es de máximo 30: si hay más, corren 30 elegidos al azar
    let aviso30 = '';
    if (modoSorteo === 'patos' && q.length > MAX_PATOS) {
      aviso30 = '<p class="ayuda patos-max">En la carrera entran máximo ' + MAX_PATOS + ' patitos. Corren ' + MAX_PATOS + ' al azar de los ' + q.length + ' que faltan.</p>';
      q = q.slice(); for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = q[i]; q[i] = q[j]; q[j] = t; }
      const elegidos = new Set(q.slice(0, MAX_PATOS)); q = restantes(salonId).filter(id => elegidos.has(id));
    }
    const nombres = q.map(id => cortos[id]);
    const res = '<div class="sorteo" aria-live="polite"><p class="sorteo-nom">' + (modoSorteo === 'rapido' ? '¿A quién le toca?' : modoSorteo === 'ruleta' ? 'Gire la ruleta' : ganaUltimo() ? '¿Qué patito llega último?' : '¿Qué patito llega primero?') + '</p>' + queda + '</div>';
    if (modoSorteo === 'ruleta') return res + '<div class="ruleta">' + ruedaSvg(nombres) + '</div>' +
      '<button class="btn btn-pri" data-action="girar" data-id="' + salonId + '">' + I.dado + ' Girar</button>';
    if (modoSorteo === 'patos') return res + aviso30 + '<button class="btn btn-pri" data-action="carrera" data-id="' + salonId + '">' + I.dado + ' ¡Largada!</button>' +
      '<div class="dura" role="group" aria-label="Cuánto dura la carrera"><span>Duración</span>' + [5, 10, 20, 40].map(n => '<button type="button" data-action="dura-patos" data-v="' + n + '" aria-pressed="' + (duraPatos() === n) + '">' + n + ' s</button>').join('') + '</div>' +
      '<div class="dura" role="group" aria-label="Quién gana la carrera"><span>Gana</span>' + [['primero', 'El primero'], ['ultimo', 'El último']].map(m => '<button type="button" data-action="gana-patos" data-id="' + salonId + '" data-v="' + m[0] + '" aria-pressed="' + (ganaUltimo() === (m[0] === 'ultimo')) + '">' + m[1] + '</button>').join('') + '</div>' +
      '<div class="rio" style="--carriles:' + nombres.length + '">' + nombres.map((nom, i) => '<div class="carril" data-al="' + q[i] + '" style="--c:' + PATOS[i % PATOS.length][0] + ';--b:' + PATOS[i % PATOS.length][1] + '"><span class="carril-nom">' + esc(nom) + '</span><span class="pista"><span class="nada"><span class="nada-nom">' + esc(nom) + '</span>' + pato(i) + '</span></span></div>').join('') + '</div>';
    return res + '<button class="btn btn-pri" data-action="sortear" data-id="' + salonId + '">' + I.dado + ' Elegir alumno</button>';
  }
  /* Sonidos del sorteo: se fabrican con el propio navegador (sin archivos), y se pueden apagar */
  const Sonido = (() => {
    let ctx = null; let activo = localStorage.getItem('notaclara.sonido') !== 'no';
    let maestro = null, volumen = 1, oyente = null;
    const general = () => { if (!maestro) { maestro = ctx.createGain(); maestro.gain.value = volumen; maestro.connect(ctx.destination); } return maestro; };
    const nota = (frec, ini, dur, tipo, vol) => {
      const o = ctx.createOscillator(); const g = ctx.createGain(); const t = ctx.currentTime + ini;
      o.type = tipo || 'triangle'; o.frequency.setValueAtTime(frec, t);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || .22, t + .015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(general()); o.start(t); o.stop(t + dur + .03); return o;
    };
    let vivos = []; // sonidos de la alarma que todavía no terminan, para poder cortarlos
    const listo = () => {
      if (!activo) return false; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      try { if (!ctx) ctx = new AC(); if (ctx.state !== 'running') ctx.resume(); } catch (e) { return false; } // Safari además lo deja «interrupted»
      return true;
    };
    const cortar = (f) => { try { if (f) f.stop(); } catch (e) { /* ya terminó */ } };
    /* Bolitas de bingo: plástico hueco. Cada golpe es la suma de los tonos propios del cuerpo [frecuencia, fuerza, segundos que dura].
       Hay varias grabadas de cada tipo, y cada choque usa una al azar con otro tono, para que ninguna suene igual. */
    const CUERPOS = {
      bola: [[1, 1, .011], [1.83, .55, .006], [2.71, .35, .0035], [.47, .45, .013]],
      alambre: [[1, .8, .010], [1.83, .4, .005], [.47, .4, .012], [1.96, .10, .05], [2.87, .07, .04], [3.9, .05, .028]],
      canal: [[1, .9, .012], [.47, .6, .016], [.62, .30, .06], [1.43, .18, .05], [2.3, .10, .035]]
    };
    let urna = null, proximo = 0;
    const armarUrna = () => {
      if (urna) return urna; const R = ctx.sampleRate, tomas = {};
      Object.keys(CUERPOS).forEach(tipo => { tomas[tipo] = Array.from({ length: 6 }, () => {
        const b = ctx.createBuffer(1, Math.ceil(.22 * R), R), x = b.getChannelData(0), f0 = 1650 + Math.random() * 500; let max = 0;
        CUERPOS[tipo].forEach(m => { const w = 2 * Math.PI * f0 * m[0] * (.97 + Math.random() * .06) / R, d = m[2] * R; for (let i = 0; i < x.length; i++) x[i] += m[1] * Math.sin(w * i) * Math.exp(-i / d); });
        for (let i = 0; i < R * .0012; i++) x[i] += (Math.random() * 2 - 1) * .5 * (1 - i / (R * .0012)); // el «tic» del contacto
        for (let i = 0; i < x.length; i++) max = Math.max(max, Math.abs(x[i])); for (let i = 0; i < x.length; i++) x[i] *= .95 / max; return b;
      }); });
      const entra = ctx.createGain(), nivel = ctx.createDynamicsCompressor(), sale = ctx.createGain(), sala = ctx.createConvolver(), eco = ctx.createGain();
      nivel.threshold.value = -20; nivel.knee.value = 12; nivel.ratio.value = 4; nivel.attack.value = .002; nivel.release.value = .06; sale.gain.value = 1.15; eco.gain.value = .22;
      const ir = ctx.createBuffer(1, Math.ceil(.16 * R), R), y = ir.getChannelData(0); let ant = 0; for (let i = 0; i < y.length; i++) { ant = ant * .55 + (Math.random() * 2 - 1) * .45; y[i] = ant * Math.exp(-i / (.035 * R)); } sala.buffer = ir; // el salón, muy corto
      entra.connect(nivel); entra.connect(sala); sala.connect(eco); eco.connect(nivel); nivel.connect(sale); sale.connect(general());
      return (urna = { tomas, entra, sale, vivas: new Set() });
    };
    const bolita = (fuerza, tipo, en) => {
      const u = armarUrna(); if (u.vivas.size > 48) return; const f = ctx.createBufferSource(), g = ctx.createGain(), l = u.tomas[tipo];
      f.buffer = l[Math.floor(Math.random() * l.length)]; f.playbackRate.value = .88 + Math.random() * .26; g.gain.value = fuerza; f.connect(g); g.connect(u.entra); u.vivas.add(f); f.onended = () => { u.vivas.delete(f); g.disconnect(); }; f.start(ctx.currentTime + en);
    };
    return {
      get activo() { return activo; },
      contexto() { return listo() ? ctx : null; }, salidaGeneral: general, alCambiar(f) { oyente = f; },
      volumen(v) { volumen = v; if (maestro) maestro.gain.setTargetAtTime(v, ctx.currentTime, .03); },
      // Un choque de verdad dentro de la urna 3D: más velocidad, más fuerte
      // Entre golpe y golpe se deja un respiro desigual: con más de 35 por segundo el oído ya no distingue bolitas, solo ruido.
      choque(v, tipo) {
        const t = performance.now(); if (t < proximo || !listo()) return; proximo = t + (Math.random() < .3 ? 12 : 24 + Math.random() * 34);
        bolita(Math.min(1, .07 + Math.pow(v / 10, 1.4)), tipo, Math.random() * .012);
      },
      // Sin 3D: las bolitas caen en montoncitos, como cuando la urna da la vuelta
      bombo(seg, cuantas) { if (!listo()) return; for (let t = 0; t < seg - .1; t += .16 + Math.random() * .1) for (let i = 0; i < Math.min(6, 1 + cuantas / 4); i++) bolita(.2 + Math.random() * .6, Math.random() < .6 ? 'bola' : 'alambre', t + Math.random() * .15); },
      // La bolita cae en el canal, rebota cada vez más seguido y rueda hasta salir
      canal() { if (!listo()) return; [[0, 1], [.12, .62], [.205, .4], [.265, .27], [.31, .19], [.345, .14]].forEach(x => bolita(x[1], 'canal', x[0])); for (let t = .38; t < .62; t += .028 + Math.random() * .012) bolita(.07 + Math.random() * .05, 'canal', t); },
      callarBingo() { if (urna) urna.vivas.forEach(cortar); },
      cambiar() { activo = !activo; if (oyente) oyente(activo); localStorage.setItem('notaclara.sonido', activo ? 'si' : 'no'); if (activo && listo()) nota(880, 0, .12); return activo; },
      preparar() { listo(); }, // se llama dentro del toque para que el iPhone permita sonar después
      tic() { if (listo()) nota(1250, 0, .045, 'square', .07); },
      chapoteo() { if (listo()) nota(420 + Math.random() * 260, 0, .09, 'sine', .1); },
      ronquido() { if (listo()) { nota(95, 0, .28, 'sawtooth', .05); nota(80, .3, .3, 'sawtooth', .04); } },
      pedo() { if (listo()) { nota(150, 0, .16, 'sawtooth', .16); nota(105, .1, .24, 'sawtooth', .14); nota(80, .28, .18, 'sawtooth', .1); } },
      aviso() { if (listo()) { nota(880, 0, .12, 'square', .1); nota(660, .14, .18, 'square', .1); } },
      golpe() { if (listo()) { nota(180, 0, .07, 'square', .14); nota(110, .05, .12, 'square', .1); } },
      mareo() { if (listo()) { nota(700, 0, .1, 'sine', .09); nota(520, .1, .1, 'sine', .09); nota(380, .2, .16, 'sine', .09); } },
      alarma() { if (listo()) [0, .2, .4, .6].forEach(t => [[988, .5], [1976, .28]].forEach(f => { const o = nota(f[0], t, .14, 'square', f[1]); vivos.push(o); o.onended = () => { vivos = vivos.filter(x => x !== o); }; })); },
      callar() { vivos.forEach(o => { try { o.onended = null; o.stop(); } catch (e) { /* ya terminó */ } }); vivos = []; },
      salida() { if (listo()) { nota(523, 0, .1); nota(659, .1, .1); nota(784, .2, .16); } },
      gana() { if (listo()) { [523, 659, 784, 1047].forEach((f, i) => nota(f, i * .11, .22)); nota(1319, .46, .5, 'triangle', .26); nota(1047, .46, .5, 'sine', .14); } }
    };
  })();
  const botonSonido = () => '<button type="button" class="btn-sonido" data-action="sonido" aria-pressed="' + Sonido.activo + '">' + (Sonido.activo ? I.bell + '<span>Sonido activado</span>' : I.x + '<span>Sonido apagado</span>') + '</button>';
  function anunciar(salonId, alumnoId) {
    const q = bolsa[salonId] || []; const i = q.indexOf(alumnoId); if (i >= 0) q.splice(i, 1);
    const a = { nombre: nomDe(alumnoId) }; const total = dentro(salonId).length;
    const nom = document.querySelector('.sorteo-nom'); if (!nom) return;
    nom.textContent = a.nombre; nom.classList.remove('sale'); void nom.offsetWidth; nom.classList.add('sale');
    document.querySelector('.sorteo-queda').textContent = q.length ? 'Faltan salir ' + q.length + ' de ' + total : 'Ya salieron todos. El siguiente empieza otra ronda.';
    document.querySelector('.sorteo').classList.add('gano'); confeti(document.querySelector('.sorteo')); Sonido.gana();
  }
  /* Podio al terminar la carrera de patitos: aparecen el tercero, el segundo y al final el primero */
  function quitarPodio() { document.querySelectorAll('.podio').forEach(x => x.remove()); document.documentElement.classList.remove('con-podio'); }
  function podio(zona, orden) {
    quitarPodio(); if (!zona || !orden.length) return;
    const col = (i) => orden[i] ? '<div class="podio-col podio-' + (i + 1) + '"><span class="podio-nom">' + esc(orden[i]) + '</span><span class="podio-base"><b>' + (i + 1) + '</b><small>' + ['Primer', 'Segundo', 'Tercer'][i] + ' puesto</small></span></div>' : '';
    zona.insertAdjacentHTML('beforeend', '<div class="podio" data-action="podio-cerrar" role="dialog" aria-label="Podio de la carrera"><div class="podio-caja"><p class="podio-tit">🏆 Podio</p><div class="podio-cols podio-de-' + Math.min(3, orden.length) + '">' + col(1) + col(0) + col(2) + '</div><button class="btn btn-sec" type="button">Cerrar</button></div></div>');
    document.documentElement.classList.add('con-podio'); confeti(zona.querySelector('.podio-caja')); Sonido.gana();
  }
  function escenaGrupos(salonId) {
    return '<p class="ayuda">¿De cuántos alumnos cada grupo?</p><div class="periodos">' + [2, 3, 4, 5, 6].map(n =>
      '<button type="button" data-action="grupos" data-id="' + salonId + '" data-n="' + n + '" aria-pressed="false">' + n + '</button>').join('') + '</div><div class="grupos" aria-live="polite"></div>';
  }
  // Cuánto dura más o menos la carrera de patitos (lo elige el profesor y se recuerda)
  function duraPatos() { const n = Number(localStorage.getItem('notaclara.patos')); return [5, 10, 20, 40].includes(n) ? n : 5; }
  function ganaUltimo() { return localStorage.getItem('notaclara.patos.gana') === 'ultimo'; }
  function sorteoCuerpo(salonId) {
    return modoSorteo === 'grupos' ? '<div class="bloque-grupos">' + escenaGrupos(salonId) + '</div>'
      : '<div class="escena">' + escena(salonId) + '</div><button class="btn btn-link" data-action="sorteo-reiniciar" data-id="' + salonId + '">Empezar de nuevo con todos</button>' + participantes(salonId);
  }
  // Pantalla completa del sorteo, para proyectarlo o usarlo en tablet echada
  const I_COMPLETA = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
  function botonCompleta(si) { return '<button type="button" class="btn-sonido btn-completa" data-action="completa" aria-pressed="' + si + '" title="' + (si ? 'Salir de pantalla completa' : 'Pantalla completa') + '">' + I_COMPLETA + '<span>' + (si ? 'Salir de pantalla completa' : 'Pantalla completa') + '</span></button>'; }
  function ponerCompleta(si) {
    const z = app.querySelector('.sorteo-zona'); if (!z) return;
    z.classList.toggle('completa', si); document.documentElement.classList.toggle('con-completa', si);
    const b = z.querySelector('.btn-completa'); if (b) b.outerHTML = botonCompleta(si);
    // Donde el navegador lo permite se usa su pantalla completa real; en iPhone basta con cubrir la página
    const el = document.fullscreenElement || document.webkitFullscreenElement;
    try {
      if (si && !el) { const f = z.requestFullscreen || z.webkitRequestFullscreen; if (f) { const r = f.call(z); if (r && r.catch) r.catch(() => {}); } }
      if (!si && el) { const f = document.exitFullscreen || document.webkitExitFullscreen; if (f) { const r = f.call(document); if (r && r.catch) r.catch(() => {}); } }
    } catch (e) { /* queda la versión que cubre la página */ }
  }
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(ev => document.addEventListener(ev, () => { if (!(document.fullscreenElement || document.webkitFullscreenElement)) ponerCompleta(false); }));
  const MODOS = { rapido: 'Sorteo rápido', ruleta: 'Ruleta', patos: 'Carrera de patitos', grupos: 'Formar grupos' };
  function vHerramientas(salon) {
    const base = '/salon/' + salon.id; const t = (href, emo, titulo, texto, k) => '<a class="tile tile-' + k + '" href="#' + base + href + '"><span class="tile-emo" aria-hidden="true">' + emo + '</span><strong>' + titulo + '</strong><small>' + texto + '</small></a>';
    return barra('Juegos y herramientas', base + '/mas') + tabs(salon.id, 'mas') + '<main><section class="bloque"><p class="ayuda">Para usar en clase con ' + esc(salon.nombre || 'este salón') + '. Todas se pueden poner en pantalla completa.</p><div class="tiles">' +
      t('/sorteo/ruleta', '🎡', 'Ruleta', 'Gira y sale un alumno', 1) +
      t('/sorteo/patos', '🦆', 'Carrera de patitos', 'Gana el primero o el último', 2) +
      t('/sorteo/rapido', '⚡', 'Sorteo rápido', 'Un nombre al toque', 3) +
      t('/sorteo/grupos', '👥', 'Formar grupos', 'Equipos al azar', 4) +
      t('/ruido', '🔊', 'Ruidómetro', 'Semáforo de ruido', 5) +
      t('/temporizador', '⏱️', 'Temporizador', 'Cuenta regresiva con alarma', 6) +
      t('/dado', '🎲', 'Dado', 'Uno o dos dados', 7) +
      t('/bingo', '🎱', 'Bingo', 'Por temas o con sus palabras', 8) +
      t('/millon', '💰', '¿Quieres ser millonario?', 'Preguntas para un alumno o por grupos', 9) + '</div></section></main>';
  }
  function vSorteo(salon, modo) {
    if (!MODOS[modo]) return vHerramientas(salon);
    modoSorteo = modo; corriendo = false;
    return barra(MODOS[modo], '/salon/' + salon.id + '/herramientas') + '<main>' +
      '<section class="bloque sorteo-zona"><div class="sorteo-cuerpo">' + sorteoCuerpo(salon.id) + '</div><div class="sorteo-pie">' + botonSonido() + botonCompleta(false) + '</div></section></main>';
  }
  /* ---------- Ruidómetro: mide el ruido del salón con el micrófono (nada se graba ni se envía) ---------- */
  const ruido = { ctx: null, flujo: null, cuadro: 0, nivel: 0, veces: 0, desde: 0, contado: false, calma: 0, record: 0 };
  const ruidoActivo = () => !!ruido.flujo;
  const limiteRuido = () => { const n = Number(localStorage.getItem('notaclara.ruido')); return n >= 20 && n <= 95 ? n : 60; };
  function pararRuido(pintar) {
    cancelAnimationFrame(ruido.cuadro);
    if (ruido.flujo) ruido.flujo.getTracks().forEach(t => t.stop());
    if (ruido.ctx) { try { ruido.ctx.close(); } catch (e) { /* ya cerrado */ } }
    ruido.flujo = null; ruido.ctx = null; ruido.nivel = 0;
    if (pintar) pintarRuido(0, 'Medición detenida.');
  }
  const rmPos = (p, r) => { const g = Math.PI * (1 - p / 100); return (100 + r * Math.cos(g)).toFixed(1) + ' ' + (100 - r * Math.sin(g)).toFixed(1); };
  function rmArcos(lim) {
    const arco = (a, b, c) => '<path d="M' + rmPos(a, 80) + 'A80 80 0 0 1 ' + rmPos(b, 80) + '" stroke="' + c + '" stroke-width="16" fill="none"/>';
    return arco(0, lim * .72, '#22C55E') + arco(lim * .72, lim, '#FACC15') + arco(lim, 100, '#EF4444') +
      '<path d="M' + rmPos(lim, 66) + 'L' + rmPos(lim, 94) + '" stroke="#fff" stroke-width="3" stroke-linecap="round"/>';
  }
  const rmReloj = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function pintarRuido(nivel, texto) {
    const caja = app.querySelector('.rm'); if (!caja) return;
    const lim = limiteRuido(); const e = !ruidoActivo() ? 'espera' : nivel >= lim ? 'rojo' : nivel >= lim * .72 ? 'amarillo' : 'verde';
    if (caja.dataset.e !== e) {
      caja.dataset.e = e;
      caja.querySelector('.rm-cara').textContent = e === 'rojo' ? '🙉' : e === 'amarillo' ? '😮' : e === 'verde' ? '😊' : '🎤';
      caja.querySelector('.rm-txt').textContent = texto || (e === 'rojo' ? '¡Mucho ruido!' : e === 'amarillo' ? 'Está subiendo…' : e === 'verde' ? '¡Muy bien, así se trabaja!' : 'Toque «Empezar a medir»');
    } else if (texto) caja.querySelector('.rm-txt').textContent = texto;
    caja.querySelector('.rm-aguja').setAttribute('transform', 'rotate(' + (nivel * 1.8 - 90).toFixed(1) + ' 100 100)');
    caja.querySelectorAll('.rm-ondas i').forEach((x, i) => { x.style.transform = 'scaleY(' + Math.max(.08, Math.min(1, nivel / 100 * (0.55 + ((i * 7) % 5) * .15))).toFixed(2) + ')'; });
    if (ruidoActivo()) { const c = performance.now() - ruido.calma; if (c > ruido.record) ruido.record = c; caja.querySelector('.rm-calma').textContent = rmReloj(c); caja.querySelector('.rm-record').textContent = rmReloj(ruido.record); }
    const b = app.querySelector('[data-action=ruido]'); if (b) b.textContent = ruidoActivo() ? 'Detener' : 'Empezar a medir';
  }
  function empezarRuido() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return pintarRuido(0, 'Este navegador no deja usar el micrófono aquí. Abra CREAPROFE: Notas desde su link normal (https).');
    Sonido.preparar();
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }).then(flujo => {
      if (!app.querySelector('.rm')) { flujo.getTracks().forEach(t => t.stop()); return; }
      ruido.flujo = flujo; ruido.ctx = new AC(); if (ruido.ctx.state === 'suspended') ruido.ctx.resume();
      const an = ruido.ctx.createAnalyser(); an.fftSize = 1024; ruido.ctx.createMediaStreamSource(flujo).connect(an);
      const datos = new Float32Array(an.fftSize); ruido.contado = false; ruido.desde = 0; ruido.calma = performance.now();
      const paso = (t) => {
        if (!ruido.flujo || !app.querySelector('.rm')) return pararRuido(false);
        an.getFloatTimeDomainData(datos); let suma = 0; for (let i = 0; i < datos.length; i++) suma += datos[i] * datos[i];
        const db = 20 * Math.log10(Math.sqrt(suma / datos.length) || 1e-7); const ahora = Math.max(0, Math.min(100, (db + 60) * 2)); // de -60 dB (silencio) a -10 dB (gritos)
        ruido.nivel = ahora > ruido.nivel ? ruido.nivel * .6 + ahora * .4 : ruido.nivel * .92 + ahora * .08; // sube rápido, baja despacio
        const lim = limiteRuido();
        if (ruido.nivel >= lim) { if (!ruido.desde) ruido.desde = t; if (!ruido.contado && t - ruido.desde > 700) { ruido.contado = true; ruido.veces++; ruido.calma = t; const c = app.querySelector('.rm-veces'); if (c) c.textContent = ruido.veces; Sonido.aviso(); } }
        else if (ruido.nivel < lim * .8) { ruido.desde = 0; ruido.contado = false; }
        if (ruido.contado) ruido.calma = t;
        pintarRuido(ruido.nivel); ruido.cuadro = requestAnimationFrame(paso);
      };
      pintarRuido(0); ruido.cuadro = requestAnimationFrame(paso);
    }).catch(() => pintarRuido(0, 'Falta el permiso del micrófono. Actívelo en el navegador y vuelva a tocar «Empezar a medir».'));
  }
  function vRuido(salon) {
    const lim = limiteRuido(); const dato = (cls, valor, nombre) => '<div class="rm-dato"><b class="' + cls + '">' + valor + '</b><small>' + nombre + '</small></div>';
    return barra('Ruidómetro', '/salon/' + salon.id + '/herramientas') + '<main><section class="bloque sorteo-zona ruido-zona">' +
      '<div class="rm" data-e="espera" aria-live="polite"><div class="rm-medidor">' +
        '<svg viewBox="0 0 200 112" aria-hidden="true"><path d="M' + rmPos(0, 80) + 'A80 80 0 0 1 ' + rmPos(100, 80) + '" stroke="rgba(255,255,255,.12)" stroke-width="22" fill="none" stroke-linecap="round"/><g class="rm-arcos">' + rmArcos(lim) + '</g>' +
        '<g class="rm-aguja" transform="rotate(-90 100 100)"><path d="M96.5 100L100 30L103.5 100Z" fill="#fff"/></g><circle cx="100" cy="100" r="9" fill="#fff"/><circle cx="100" cy="100" r="4" fill="#0f172a"/></svg>' +
        '<div class="rm-cara" aria-hidden="true">🎤</div></div>' +
        '<p class="rm-txt">Toque «Empezar a medir»</p>' +
        '<div class="rm-ondas" aria-hidden="true">' + '<i></i>'.repeat(15) + '</div>' +
        '<div class="rm-datos">' + dato('rm-calma', '0:00', 'Tiempo en calma') + dato('rm-record', rmReloj(ruido.record), 'Récord de hoy') + dato('rm-veces', ruido.veces, 'Veces en rojo') + '</div></div>' +
      '<button class="btn btn-pri" data-action="ruido">Empezar a medir</button>' +
      '<label class="campo ruido-limite"><span>Cuánto ruido se permite (la rayita blanca)</span><input type="range" min="20" max="95" step="1" value="' + lim + '" data-ruido-limite aria-label="Límite de ruido"></label>' +
      '<p class="ayuda no-completa">Ponga la pantalla donde la clase la vea. Mueva la rayita hasta que el trabajo normal del salón quede en verde. El reto: ¿cuánto tiempo aguantan en calma? El sonido no se graba ni se envía.</p>' +
      '<div class="sorteo-pie"><button type="button" class="btn-sonido" data-action="ruido-cero">Empezar de cero</button>' + botonSonido() + botonCompleta(false) + '</div></section></main>';
  }
  /* ---------- Dado ---------- */
  const PUNTOS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  const DADO_XY = [23, 50, 77];
  const caraDado = (n) => '<div class="dado" data-n="' + n + '"><svg viewBox="0 0 100 100" aria-hidden="true">' + PUNTOS[n].map(i => '<circle cx="' + DADO_XY[i % 3] + '" cy="' + DADO_XY[Math.floor(i / 3)] + '" r="' + (n === 1 ? 15 : 10.5) + '"/>').join('') + '</svg></div>';
  const cuantosDados = () => localStorage.getItem('notaclara.dados') === '2' ? 2 : 1;
  let lanzando = false;
  function vDado(salon) {
    const n = cuantosDados(); lanzando = false;
    return barra('Dado', '/salon/' + salon.id + '/herramientas') + '<main><section class="bloque sorteo-zona herr-zona">' +
      '<div class="dados" aria-hidden="true">' + caraDado(5) + (n === 2 ? caraDado(2) : '') + '</div><p class="dado-suma" aria-live="polite">Toque «Lanzar»</p>' +
      '<button class="btn btn-pri" data-action="lanzar">' + I.dado + ' Lanzar</button>' +
      '<div class="dura" role="group" aria-label="Cuántos dados">' + [1, 2].map(k => '<button type="button" data-action="cuantos-dados" data-v="' + k + '" aria-pressed="' + (n === k) + '">' + (k === 1 ? '1 dado' : '2 dados') + '</button>').join('') + '</div>' +
      '<div class="sorteo-pie">' + botonSonido() + botonCompleta(false) + '</div></section></main>';
  }
  /* ---------- Temporizador ---------- */
  const tempo = { total: 300, queda: 300, fin: 0, iv: 0, al: 0 };
  // La alarma suena una y otra vez hasta que el profesor la detiene o sale de la pantalla
  function pararAlarma() { if (tempo.al) { clearInterval(tempo.al); tempo.al = 0; } Sonido.callar(); }
  function sonarAlarma() { pararAlarma(); Sonido.alarma(); tempo.al = setInterval(() => Sonido.alarma(), 1150); }
  const tempoTexto = (s) => { s = Math.ceil(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function pausarTempo() { if (tempo.iv) { clearInterval(tempo.iv); tempo.iv = 0; tempo.queda = Math.max(0, (tempo.fin - Date.now()) / 1000); } }
  function pintarTempo() {
    const caja = app.querySelector('.tp'); if (!caja) return;
    const f = tempo.total ? tempo.queda / tempo.total : 0;
    caja.dataset.e = tempo.queda <= 0 ? 'fin' : tempo.queda <= Math.min(10, tempo.total * .2) ? 'poco' : 'bien';
    caja.dataset.suena = tempo.al ? '1' : '';
    caja.querySelector('.tp-num').textContent = tempo.queda <= 0 ? '¡Tiempo!' : tempoTexto(tempo.queda);
    caja.querySelector('.tp-aro').style.strokeDashoffset = (565.5 * (1 - f)).toFixed(1);
    const b = app.querySelector('[data-action=tempo-ir]'); if (b) b.textContent = tempo.al ? 'Detener alarma' : tempo.iv ? 'Pausar' : tempo.queda <= 0 ? 'Otra vez' : tempo.queda < tempo.total ? 'Seguir' : 'Empezar';
  }
  function vTempo(salon) {
    const ch = (min) => '<button type="button" data-action="tempo-min" data-v="' + min + '" aria-pressed="' + (tempo.total === min * 60) + '">' + min + ' min</button>';
    setTimeout(pintarTempo, 0);
    return barra('Temporizador', '/salon/' + salon.id + '/herramientas') + '<main><section class="bloque sorteo-zona herr-zona tempo-zona">' +
      '<div class="tp" data-e="bien"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="90" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="12"/><circle class="tp-aro" cx="100" cy="100" r="90" fill="none" stroke-width="12" stroke-linecap="round" stroke-dasharray="565.5" transform="rotate(-90 100 100)"/></svg><p class="tp-num" role="timer">' + tempoTexto(tempo.queda) + '</p></div>' +
      '<div class="tp-botones"><button class="btn btn-pri" data-action="tempo-ir">Empezar</button><button class="btn btn-sec" data-action="tempo-reset">Reiniciar</button></div>' +
      '<div class="dura tp-min" role="group" aria-label="Cuántos minutos">' + [1, 2, 3, 5, 10, 15, 20, 30].map(ch).join('') + '</div>' +
      '<div class="dura tp-ajuste" role="group" aria-label="Ajustar"><button type="button" data-action="tempo-mas" data-v="-30">− 30 s</button><button type="button" data-action="tempo-mas" data-v="30">+ 30 s</button></div>' +
      '<div class="sorteo-pie">' + botonSonido() + botonCompleta(false) + '</div></section></main>';
  }
  function vAlumnosNuevo(salon) {
    return barra('Agregar alumnos', '/salon/' + salon.id + '/alumnos') + '<main><form data-form="alumnos-nuevo" data-salon="' + salon.id + '" novalidate>' +
      '<label class="btn btn-sec subir">' + I.up + ' Subir lista desde Excel<input type="file" class="oculto" accept=".xlsx,.csv,.txt" data-change="excel-alumnos"></label>' +
      '<button type="button" class="btn btn-link" data-action="plantilla">' + I.down + ' Descargar el formato de Excel para llenar</button>' +
      '<p class="ayuda">Sirve cualquier Excel con los nombres en una columna, o apellidos y nombres en columnas separadas. También puede escribirlos o pegarlos aquí:</p>' +
      '<label class="campo"><span>Un alumno por línea: apellidos, nombres</span>' +
      '<textarea name="lista" rows="9" placeholder="Pérez Quispe, Luis&#10;Rojas Vargas, Ana" required></textarea></label>' +
      '<p class="ayuda">A cada alumno se le crea un usuario y una contraseña para su familia.</p>' +
      '<p class="error" role="alert" hidden></p><button class="btn btn-pri" type="submit">Guardar alumnos</button></form></main>';
  }
  // En la vista de prueba los accesos no se muestran: esas cuentas no existen y no abren nada
  const TAPADO = '**************', accesoDe = (a) => enPrueba() ? { usuario: TAPADO, clave: TAPADO } : a;
  const notaAcceso = () => enPrueba() ? '<p class="prueba-nota no-print">' + CANDADO + '<span><strong>Versión de prueba.</strong> Estos accesos no funcionan. Con su cuenta, cada familia recibe su usuario y contraseña.</span></p>' : '';
  function mensajeAcceso(a) {
    const url = location.origin + location.pathname;
    return 'Buen día. Soy ' + S.profesor().nombre + '. Desde ahora puede ver las notas y la asistencia de ' + nombreCorto(a.nombre) +
      ' en CREAPROFE: Notas.\n\nEntre a: ' + url + '\nUsuario: ' + a.usuario + '\nContraseña: ' + a.clave;
  }
  function vAlumno(a) {
    const salon = S.salon(a.salonId);
    return barra(a.nombre, '/salon/' + salon.id + '/alumnos') + '<main>' + periodos(salon) +
      '<section class="bloque"><div class="resumen">' + chip(S.promedio(a.id)) + '<span>' + esc(salon.nombre) + '</span></div>' +
        '<p class="visto ' + (a.vistoAt ? 'si' : 'no') + '">' + (a.vistoAt ? I.ok + '<span>La familia revisó las notas ' + cuando(a.vistoAt) + '</span>' : I.alert + '<span>La familia todavía no ha entrado</span>') + '</p></section>' +
      '<a class="btn btn-sec" href="#/alumno/' + a.id + '/informe">' + I.print + ' Informe para la familia</a>' +
      estadisticas(a) +
      '<section class="bloque"><h2>Notas</h2>' + notasPorCategoria(a) + '</section>' +
      '<section class="bloque"><h2>Acceso de la familia</h2>' +
        notaAcceso() + '<dl class="acceso"><div><dt>Usuario</dt><dd>' + esc(accesoDe(a).usuario) + '</dd></div><div><dt>Contraseña</dt><dd>' + esc(accesoDe(a).clave) + '</dd></div></dl>' +
        (enPrueba() ? '</section>' : '<div class="fila-btns"><a class="btn btn-pri" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(mensajeAcceso(a)) + '">' + I.send + ' Enviar por WhatsApp</a>' +
        '<button class="btn btn-sec" data-action="copiar-acceso" data-id="' + a.id + '">' + I.copy + ' Copiar</button></div>' +
        '<button class="btn btn-link" data-action="nueva-clave" data-id="' + a.id + '">Cambiar la contraseña</button></section>') +
      '<button class="btn btn-peligro" data-action="borrar-alumno" data-id="' + a.id + '">Retirar alumno del salón</button></main>';
  }
  function vAccesos(salon) {
    const als = S.alumnos(salon.id); const url = location.origin + location.pathname;
    return barra('Accesos para las familias', '/salon/' + salon.id + '/mas') + '<main class="accesos">' + notaAcceso() +
      '<p class="ayuda no-print">Imprima esta hoja, recorte y entregue un papel a cada familia.</p>' +
      '<button class="btn btn-pri no-print" data-action="imprimir">' + I.print + ' Imprimir</button>' +
      '<div class="tiras">' + als.map(a => '<div class="tira"><strong>' + esc(a.nombre) + '</strong><span>' + esc(salon.nombre) + ' · CREAPROFE: Notas</span>' +
        '<span>Entre a: ' + esc(url) + '</span><span>Usuario: <b>' + esc(accesoDe(a).usuario) + '</b></span><span>Contraseña: <b>' + esc(accesoDe(a).clave) + '</b></span></div>').join('') + '</div></main>';
  }
  // Promedio de un alumno en una lista de actividades ("No presentó" cuenta 0)
  function promDe(acts, alumnoId) {
    let suma = 0, n = 0;
    acts.forEach(act => { const x = S.nota(act.id, alumnoId); if (x && (x.np || x.valor !== null)) { suma += x.np ? 0 : x.valor; n++; } });
    return n ? Math.round(suma / n * 10) / 10 : null;
  }
  const celda = (act, alumnoId) => { const n = S.nota(act.id, alumnoId); return !n ? '' : n.np ? 'NP' : n.valor === null ? '' : n.valor; };
  function vRegistro(salon) {
    const per = S.periodo(salon.id); const acts = S.actividades(salon.id).slice().reverse(); const als = S.alumnos(salon.id); const prof = S.profesor(salon.profesorId);
    const tabla = '<div class="reg-scroll"><table class="reg"><thead>' +
      '<tr><th class="reg-n" rowspan="3">N°</th><th class="reg-nom">Fecha</th>' + acts.map(a => '<th>' + fecha(a.fecha) + '</th>').join('') + '<th rowspan="3">Prom.</th><th rowspan="3">Letra</th></tr>' +
      '<tr><th class="reg-nom">Tipo</th>' + acts.map(a => '<th class="reg-tipo">' + esc(a.tipo) + '</th>').join('') + '</tr>' +
      '<tr><th class="reg-nom">Apellidos y nombres <span>/ Tema</span></th>' + acts.map(a => '<th class="reg-tema">' + esc(a.nombre) + '</th>').join('') + '</tr></thead><tbody>' +
      als.map((a, i) => { const p = promDe(acts, a.id);
        return '<tr><td class="reg-n">' + (i + 1) + '</td><td class="reg-nom">' + esc(a.nombre) + '</td>' + acts.map(act => { const v = celda(act, a.id); return '<td' + (v === 'NP' || (typeof v === 'number' && v < 11) ? ' class="baja"' : '') + '>' + v + '</td>'; }).join('') +
          '<td class="reg-p' + (p !== null && p < 11 ? ' baja' : '') + '">' + (p === null ? '' : String(p).replace('.', ',')) + '</td><td class="reg-p">' + (S.letra(p) || '') + '</td></tr>'; }).join('') + '</tbody></table></div>';
    return barra('Registro auxiliar', '/salon/' + salon.id + '/notas') + '<main class="hoja">' +
      '<div class="no-print">' + periodos(salon) + '</div>' +
      '<div class="fila-btns no-print"><button class="btn btn-pri" data-action="imprimir">' + I.print + ' Imprimir</button>' +
        '<button class="btn btn-sec" data-action="excel" data-id="' + salon.id + '">' + I.down + ' Excel</button></div>' +
      '<header class="hoja-cab"><h1>Registro auxiliar de evaluación</h1><p><b>' + esc(salon.nombre) + '</b> · ' + perNombre(salon, per) + (prof ? ' · ' + esc(prof.nombre) : '') + '</p></header>' +
      (acts.length ? tabla + '<p class="hoja-pie">NP = no presentó (cuenta como 0). ' + plural(als.length, 'alumno', 'alumnos') + ' · ' + plural(acts.length, 'actividad', 'actividades') + '.</p>' +
        '<p class="firma"><span>Firma del docente</span></p>'
        : vacio('Sin notas en este periodo', 'Cuando registre actividades en el ' + perNombre(salon, per) + ' aparecerán aquí.')) + '</main>';
  }
  function datosInforme(a) {
    const salon = S.salon(a.salonId); const acts = S.actividades(salon.id).slice().reverse(); const as = S.asistenciaAlumno(a.id);
    const filas = acts.map(act => ({ act, v: celda(act, a.id) })).filter(x => x.v !== '');
    return { salon, per: S.periodo(salon.id), as, filas, np: filas.filter(x => x.v === 'NP').length, prof: S.profesor(salon.profesorId) };
  }
  // El profesor elige cómo va ordenado el informe: por fecha, por tipo de actividad o por tema (se recuerda)
  const ordenInforme = () => { const m = localStorage.getItem('notaclara.informe'); return m === 'tipo' || m === 'tema' || m === 'semana' ? m : 'fecha'; };
  function gruposInforme(d) {
    const modo = ordenInforme(); if (modo === 'fecha') return [{ titulo: '', filas: d.filas }];
    const gs = []; const idx = {};
    d.filas.forEach(x => { const sem = modo === 'semana' ? S.semanaDe(x.act) : 0; const t = modo === 'semana' ? 'Semana ' + sem + ' · ' + semRango(d.salon, x.act.periodo || 1, sem) : modo === 'tipo' ? x.act.tipo : x.act.nombre.trim(); const k = norm(t); if (!(k in idx)) { idx[k] = gs.length; gs.push({ titulo: t, filas: [] }); } gs[idx[k]].filas.push(x); });
    if (modo === 'tipo') { const ts = S.tiposDe(d.salon.id); gs.sort((x, y) => { const i = ts.indexOf(x.titulo), j = ts.indexOf(y.titulo); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j); }); }
    return gs;
  }
  function mensajeInforme(a) {
    const d = datosInforme(a); const modo = ordenInforme();
    return 'Informe de ' + a.nombre + '\n' + d.salon.nombre + ' · ' + perNombre(d.salon, d.per) + '\n\n' +
      'Actividades presentadas: ' + (d.filas.length - d.np) + '\nSin presentar: ' + d.np + '\nFaltas: ' + d.as.F + ' · Tardanzas: ' + d.as.T + '\n\nNotas:\n' +
      gruposInforme(d).map(g => (g.titulo ? g.titulo + ':\n' : '') + g.filas.map(x => '• ' + fecha(x.act.fecha) + (modo === 'tipo' ? '' : ' · ' + x.act.tipo) + (modo === 'tema' ? '' : ' · ' + x.act.nombre) + ': ' + (x.v === 'NP' ? 'No presentó' : x.v)).join('\n')).join('\n\n') +
      '\n\n' + (d.prof ? d.prof.nombre + ' · ' : '') + 'CREAPROFE: Notas';
  }
  function vInforme(a) {
    const d = datosInforme(a); const modo = ordenInforme();
    return barra('Informe del alumno', '/alumno/' + a.id) + '<main class="hoja">' +
      '<div class="no-print">' + periodos(d.salon) + '</div>' +
      '<div class="fila-btns no-print"><a class="btn btn-pri" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(mensajeInforme(a)) + '">' + I.send + ' Enviar por WhatsApp</a>' +
        '<button class="btn btn-sec" data-action="imprimir">' + I.print + ' Imprimir o PDF</button></div>' +
      '<div class="dura inf-orden no-print" role="group" aria-label="Cómo ordenar el informe"><span>Ordenar por</span>' + [['fecha', 'Fecha'], ['semana', 'Semana'], ['tipo', 'Tipo'], ['tema', 'Tema']].map(m => '<button type="button" data-action="orden-informe" data-v="' + m[0] + '" aria-pressed="' + (modo === m[0]) + '">' + m[1] + '</button>').join('') + '</div>' +
      '<header class="hoja-cab"><h1>' + esc(a.nombre) + '</h1><p><b>' + esc(d.salon.nombre) + '</b> · ' + perNombre(d.salon, d.per) + (d.prof ? ' · ' + esc(d.prof.nombre) : '') + '</p></header>' +
      '<div class="inf-res"><div><b>' + (d.filas.length - d.np) + '</b><span>Presentadas</span></div><div' + (d.np ? ' class="baja"' : '') + '><b>' + d.np + '</b><span>Sin presentar</span></div>' +
        '<div' + (d.as.F ? ' class="baja"' : '') + '><b>' + d.as.F + '</b><span>Faltas</span></div><div><b>' + d.as.T + '</b><span>Tardanzas</span></div></div>' +
      (d.filas.length ? '<div class="reg-scroll"><table class="reg inf"><thead><tr><th>Fecha</th><th>Tipo</th><th class="reg-nom">Tema</th><th>Nota</th></tr></thead><tbody>' +
        gruposInforme(d).map(g => (g.titulo ? '<tr class="inf-grupo"><th colspan="4">' + esc(g.titulo) + '</th></tr>' : '') + g.filas.map(x => '<tr><td>' + fecha(x.act.fecha) + '</td><td>' + esc(x.act.tipo) + '</td><td class="reg-nom">' + esc(x.act.nombre) + '</td><td class="reg-p' + (x.v === 'NP' || x.v < 11 ? ' baja' : '') + '">' + (x.v === 'NP' ? 'No presentó' : x.v) + '</td></tr>').join('')).join('') + '</tbody></table></div>'
        : '<p class="ayuda">Todavía no tiene notas en este periodo.</p>') +
      '<p class="firma"><span>Firma del docente</span><span>Firma del padre o madre</span></p></main>';
  }
  function vNotas(salon) {
    const acts = S.actividades(salon.id); const als = S.alumnos(salon.id);
    let semAnt = 0;
    const cuerpo = acts.length ? '<ul class="lista lista-sem">' + acts.map(act => {
      const sem = S.semanaDe(act); const cab = sem !== semAnt ? '<li class="sem-cab"><strong>Semana ' + sem + '</strong><small>' + semRango(salon, act.periodo || 1, sem) + '</small></li>' : ''; semAnt = sem;
      let puestas = 0, np = 0, suma = 0, con = 0;
      als.forEach(a => { const n = S.nota(act.id, a.id); if (n && n.np) { np++; puestas++; } else if (n && n.valor !== null) { puestas++; suma += n.valor; con++; } });
      return cab + '<li><a class="fila" href="#/actividad/' + act.id + '">' + cat(act.tipo) + '<span class="fila-txt"><strong>' + esc(act.nombre) + '</strong><small>' + esc(act.tipo) + ' · ' + fecha(act.fecha) + ' · ' + puestas + ' de ' + als.length + ' con nota' +
        '</small>' + (np ? '<small class="aviso">' + np + ' no ' + (np === 1 ? 'presentó' : 'presentaron') + '</small>' : '') + '</span>' + (con ? chip(suma / con) : '') + '</a></li>';
    }).join('') + '</ul>'
      : vacio('Aún no hay actividades', 'Elija el tipo, escriba el tema y ponga las notas. Las familias reciben el aviso al guardar.');
    return barraCurso(salon, 'notas') + tabs(salon.id, 'notas') + '<main>' + periodos(salon) +
      cuerpo +
      '<a class="btn btn-sec" href="#/salon/' + salon.id + '/semanas">' + I.cal + ' Semanas y capacidades</a>' +
      (acts.length ? '<div class="excel-op"><p>Descargar en Excel</p><button class="btn btn-sec" data-action="excel" data-modo="semana" data-id="' + salon.id + '">' + I.down + ' Por semana y capacidades</button>' +
        '<button class="btn btn-sec" data-action="excel" data-modo="bruto" data-id="' + salon.id + '">' + I.down + ' Simple, por fecha</button></div>' +
        '<a class="btn btn-sec" href="#/salon/' + salon.id + '/registro">' + I.print + ' Registro auxiliar para imprimir</a>' : '') + '</main>';
  }
  /* Semanas del periodo */
  const semRango = (salon, per, n) => { const r = S.rangoSemana(salon.id, per, n); return (r[0].slice(0, 7) === r[1].slice(0, 7) ? Number(r[0].slice(8)) : fecha(r[0])) + ' al ' + fecha(r[1]); };
  const CAP_OPC = [[0, 'Ninguna'], [1, 'Capacidad 1'], [2, 'Capacidad 2'], [3, 'Capacidad 3'], [4, 'Capacidad 4'], [5, 'Capacidad 5'], [6, 'Capacidad 6'], [7, 'Capacidad 7'], [8, 'Capacidad 8']];
  function vSemanas(salon) {
    const f = S.fechasPeriodo(salon.id); const per = perNombre(salon, S.periodo(salon.id));
    return barra('Semanas y capacidades', '/salon/' + salon.id + '/notas') + '<main><form data-form="semanas" data-salon="' + salon.id + '" novalidate>' +
      '<p class="per-actual"><span class="chip">' + per + '</span></p>' +
      '<h2>Semanas</h2><p class="ayuda">Ponga cuándo empieza y termina el ' + per + '. La app cuenta sola Semana 1, Semana 2, Semana 3… de lunes a viernes, y agrupa las notas.</p>' +
      '<div class="dos-iguales"><label class="campo"><span>Empieza</span><input type="date" name="ini" value="' + esc(f.ini || '') + '"></label><label class="campo"><span>Termina</span><input type="date" name="fin" value="' + esc(f.fin || '') + '"></label></div>' +
      '<h2>Capacidades</h2><p class="ayuda">Elija a qué capacidad va cada tipo de actividad. En el Excel, las notas de cada semana salen en ese orden: Capacidad 1, 2, 3… Use las que necesite; si agrega un tipo nuevo con "Otro" al poner notas, aparecerá aquí.</p>' +
      '<div class="caps">' + S.tiposDe(salon.id).map((t, i) => '<label class="cap-fila">' + cat(t) + '<span>' + esc(t) + '</span><select name="cap-' + i + '" data-tipo="' + esc(t) + '">' +
        CAP_OPC.map(o => '<option value="' + o[0] + '"' + (S.capDe(salon.id, t) === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></label>').join('') + '</div>' +
      '<div class="cap-nuevo"><label class="campo"><span>Agregar otro tipo de actividad</span><input type="text" name="nuevo" maxlength="40" autocomplete="off" placeholder="Proyecto, Maqueta, Lectura…"></label>' +
      '<label class="campo"><span>Capacidad</span><select name="nuevoCap">' + CAP_OPC.map(o => '<option value="' + o[0] + '">' + o[1] + '</option>').join('') + '</select></label></div>' +
      '<p class="error" role="alert" hidden></p><button class="btn btn-pri" type="submit">Guardar</button></form></main>';
  }
  /* Temas guardados: se tocan en vez de escribirlos cada vez */
  function temasChips(salon, actual) {
    const ts = S.temasDe(salon.id).slice(0, Math.max(10, S.temasPlan(salon.id).length)); const link = '<a class="temas-editar" href="#/salon/' + salon.id + '/temas">' + (ts.length ? 'Editar mis temas' : I.plus + ' Anotar los temas del ' + S.salon(salon.id).tipoPeriodo.toLowerCase()) + '</a>';
    return '<div class="temas"' + (ts.length ? ' role="group" aria-label="Mis temas"' : '') + '>' + (ts.length ? '<span>Mis temas</span>' : '') +
      ts.map(t => '<button type="button" data-action="elegir-tema" aria-pressed="' + (norm(t) === norm(actual || '')) + '">' + esc(t) + '</button>').join('') + link + '</div>';
  }
  function vTemas(salon) {
    const per = perNombre(salon, S.periodo(salon.id));
    return barra('Mis temas', '/salon/' + salon.id + '/actividad-nueva') + '<main><form data-form="temas" data-salon="' + salon.id + '" novalidate>' +
      '<p class="per-actual"><span class="chip">' + per + '</span></p>' +
      '<label class="campo"><span>Temas que va a trabajar, uno por línea</span><textarea name="lista" rows="10" placeholder="Fracciones&#10;Números decimales&#10;Porcentajes">' + esc(S.temasPlan(salon.id).join('\n')) + '</textarea></label>' +
      '<p class="ayuda">Al poner notas le aparecerán estos temas para tocarlos, junto con los que ya usó. Puede cambiarlos cuando quiera.</p>' +
      '<p class="error" role="alert" hidden></p><button class="btn btn-pri" type="submit">Guardar temas</button></form></main>';
  }
  function vActividad(salon, act) {
    const als = S.alumnos(salon.id); const tipo = act ? act.tipo : S.CATEGORIAS[0];
    const filas = als.map(a => {
      const n = (act && S.nota(act.id, a.id)) || { valor: null, np: false };
      return '<li class="fila fila-nota" data-alumno="' + a.id + '" data-nombre="' + esc(norm(a.nombre)) + '"><label class="fila-txt" for="n-' + a.id + '"><strong>' + esc(a.nombre) + '</strong></label>' +
        '<input id="n-' + a.id + '" class="in-nota" type="text" inputmode="' + (tecHay() ? 'none' : 'numeric') + '" maxlength="2" autocomplete="off" aria-label="Nota de ' + esc(a.nombre) + '" value="' + (n.valor === null ? '' : n.valor) + '"' + (n.np ? ' disabled' : '') + '>' +
        '<label class="np"><input type="checkbox"' + (n.np ? ' checked' : '') + '><span class="np-largo">No presentó</span><span class="np-corto" aria-hidden="true">NP</span></label></li>';
    }).join('');
    return barra(act ? 'Editar notas' : 'Poner notas', '/salon/' + salon.id + '/notas') + '<main class="con-pie">' +
      '<form data-form="notas" data-salon="' + salon.id + '"' + (act ? ' data-act="' + act.id + '"' : '') + ' novalidate>' +
      '<p class="per-actual"><span class="chip">' + perNombre(salon, act ? (act.periodo || 1) : S.periodo(salon.id)) + '</span></p>' +
      '<fieldset class="tipos"><legend>¿Qué va a calificar?</legend><div class="tipos-g">' + S.tiposDe(salon.id).map(c =>
        '<label><input type="radio" name="tipo" value="' + esc(c) + '"' + (c === tipo ? ' checked' : '') + '><span>' + cat(c) + esc(c) + '</span></label>').join('') +
        '<label><input type="radio" name="tipo" value="__otro"><span>' + cat('') + 'Otro (escribirlo)</span></label></div>' +
        '<label class="campo campo-otro" hidden><span>¿Qué es? Por ejemplo: Proyecto, Maqueta, Lectura</span><input name="tipoOtro" type="text" maxlength="28" autocomplete="off"></label></fieldset>' +
      '<div class="dos">' + campo('nombre', 'Tema', 'text', 'placeholder="Porcentajes" autocomplete="off"', act ? act.nombre : '') + campo('fecha', 'Fecha', 'date', 'max="' + S.hoy() + '"', act ? act.fecha : S.hoy()) + '</div>' + temasChips(salon, act ? act.nombre : '') +
      (als.length ? '<div class="herr herr-notas"><div class="herr-fila">' + buscador('Buscar alumno') +
          '<button type="button" class="btn-mic" data-action="dictar" aria-pressed="false">' + I.mic + '<span>Dictar</span></button></div>' +
          '<div class="relleno"><p class="cuenta" aria-live="polite"></p>' +
            '<span class="relleno-caja"><input type="text" class="in-relleno" data-relleno inputmode="numeric" maxlength="2" autocomplete="off" placeholder="15" aria-label="Nota para los que faltan">' +
            '<button type="button" class="btn-relleno" data-action="rellenar">Poner a los que faltan</button></span></div>' +
          '<div class="dictado" hidden><p class="dict-estado"></p><p class="dict-oido"></p>' +
          '<label class="campo"><span>O escríbalo de corrido y pulse Enter</span><input type="text" data-rapido placeholder="Pérez 15, Rojas 18, Soto no presentó" autocomplete="off"></label><ul class="dict-log"></ul></div></div>' +
        '<ul class="lista" data-filtrable>' + filas + '</ul><p class="ayuda sin-res" hidden>Ningún alumno coincide con la búsqueda.</p>' +
        '<details class="rubrica-caja"><summary>' + I.print + '<span>Ver la rúbrica para calificar (opcional)</span></summary><div class="rubrica-cont">' + cajaRubrica(tipo) + '</div></details>' +
        '<p class="error" role="alert" hidden></p>' +
        '<div class="pie' + (tecTactil() ? ' pie-tec' : '') + '">' + (tecTactil() ? '<button type="button" class="btn btn-sec tec-volver" data-action="tec-volver" aria-label="Abrir el teclado de notas">0–20</button>' : '') + '<button class="btn btn-pri" type="submit">Guardar y avisar a las familias</button></div>' + tecladoHtml()
        : vacio('Este salón no tiene alumnos', 'Agregue alumnos antes de poner notas.')) + '</form>' +
      (act ? '<button class="btn btn-peligro" data-action="borrar-actividad" data-id="' + act.id + '">Eliminar esta actividad</button>' : '') + '</main>';
  }
  function vAsistencia(salon, dia) {
    dia = dia || S.hoy(); const als = S.alumnos(salon.id); const reg = S.asistenciaDia(salon.id, dia);
    const filas = als.map(a => {
      const e = (reg && reg[a.id]) || 'P';
      return '<li class="fila fila-asis" data-nombre="' + esc(norm(a.nombre)) + '"><span class="fila-txt"><strong>' + esc(a.nombre) + '</strong></span>' +
        '<span class="opc" role="radiogroup" aria-label="Asistencia de ' + esc(a.nombre) + '">' + Object.keys(ESTADOS).map(k =>
          '<label class="opc-' + k + '"><input type="radio" name="as-' + a.id + '" value="' + k + '"' + (k === e ? ' checked' : '') + '><span title="' + ESTADOS[k] + '">' + (k === 'J' ? 'Justif.' : ESTADOS[k]) + '</span></label>').join('') + '</span></li>';
    }).join('');
    return barraCurso(salon, 'asistencia') + tabs(salon.id, 'asistencia') + '<main class="con-pie">' +
      '<label class="campo campo-fecha"><span>Día</span><input type="date" data-change="dia-asistencia" data-salon="' + salon.id + '" value="' + dia + '" max="' + S.hoy() + '"></label>' +
      (als.length ? '<p class="ayuda">' + (reg ? 'Asistencia ya guardada. Puede corregirla.' : 'Todos empiezan como presentes. Marque solo a quien faltó o llegó tarde.') + '</p>' +
        '<div class="herr"><div class="herr-fila">' + buscador('Buscar alumno') + '</div></div>' +
        '<form data-form="asistencia" data-salon="' + salon.id + '" data-dia="' + dia + '"><ul class="lista" data-filtrable>' + filas + '</ul><p class="ayuda sin-res" hidden>Ningún alumno coincide con la búsqueda.</p>' +
        '<div class="pie"><button class="btn btn-pri" type="submit">Guardar asistencia</button></div></form>'
        : vacio('Este salón no tiene alumnos', 'Agregue alumnos para tomar asistencia.')) + '</main>';
  }
  /* ---------- Rúbricas: una genérica por tipo de actividad, que cada profesor puede cambiar en Ajustes ---------- */
  const NIVELES = [['AD', 'Destacado'], ['A', 'Logrado'], ['B', 'En proceso'], ['C', 'En inicio']];
  const RUB_GENERAL = '__general';
  const RUBRICAS = {
    'Tarea': [
      ['Cumplimiento', 'Entrega la tarea completa y en la fecha indicada.', 'Entrega la tarea completa con un pequeño retraso o un detalle pendiente.', 'Entrega la tarea incompleta o fuera de fecha.', 'No entrega la tarea o entrega muy poco.'],
      ['Contenido', 'Todo el desarrollo es correcto y demuestra que entendió el tema.', 'La mayor parte es correcta; tiene errores menores.', 'Tiene varios errores; entendió solo una parte del tema.', 'Casi todo es incorrecto o no corresponde a lo pedido.'],
      ['Orden y limpieza', 'Trabajo limpio, ordenado y fácil de leer.', 'Trabajo ordenado, con pocos borrones o descuidos.', 'Trabajo poco ordenado; cuesta leerlo.', 'Trabajo desordenado o ilegible.'],
      ['Trabajo propio', 'Se nota su esfuerzo personal y agrega ideas propias.', 'Lo hizo por su cuenta siguiendo las indicaciones.', 'Necesitó mucha ayuda o copió partes.', 'No es un trabajo propio.']],
    'Exposición': [
      ['Dominio del tema', 'Explica con seguridad y sin leer; responde bien las preguntas.', 'Explica el tema con pocas consultas a sus apuntes.', 'Lee la mayor parte; le cuesta responder preguntas.', 'No conoce el tema o solo lee.'],
      ['Expresión oral', 'Habla claro, con buen volumen, y mira a sus compañeros.', 'Se le entiende bien, aunque a ratos baja la voz o la mirada.', 'Habla muy bajo o muy rápido; cuesta seguirlo.', 'Casi no se le entiende o no quiere hablar.'],
      ['Material de apoyo', 'Su material es claro, creativo y ayuda a entender el tema.', 'Su material es correcto y lo usa al exponer.', 'Su material es pobre o casi no lo usa.', 'No trae material de apoyo.'],
      ['Tiempo y organización', 'Presenta en orden (inicio, desarrollo y cierre) y respeta el tiempo.', 'Presenta en orden, con un pequeño desfase de tiempo.', 'Le falta orden o se pasa bastante del tiempo.', 'No se entiende el orden de la exposición.'],
      ['Orden y limpieza', 'Su material y su presentación personal son limpios y ordenados.', 'Su material es ordenado, con pocos descuidos.', 'Su material es poco ordenado o descuidado.', 'Su material es desordenado o está sucio.']],
    'Trabajo en clase': [
      ['Participación', 'Participa con ganas y aporta ideas durante toda la clase.', 'Participa cuando se le pide y aporta algunas ideas.', 'Participa poco; hay que animarlo seguido.', 'No participa en la actividad.'],
      ['Avance del trabajo', 'Termina todo el trabajo en el tiempo dado.', 'Termina casi todo el trabajo en el tiempo dado.', 'Avanza menos de la mitad del trabajo.', 'No avanza o no empieza el trabajo.'],
      ['Calidad', 'El trabajo es correcto y cuidado.', 'El trabajo es correcto, con errores menores.', 'El trabajo tiene varios errores.', 'El trabajo no responde a lo pedido.'],
      ['Convivencia', 'Respeta a todos, ayuda a sus compañeros y cuida los materiales.', 'Respeta las normas del salón.', 'A veces interrumpe o no respeta los turnos.', 'No respeta las normas y dificulta el trabajo de otros.'],
      ['Orden y limpieza', 'Trabajo limpio, ordenado y fácil de leer.', 'Trabajo ordenado, con pocos borrones o descuidos.', 'Trabajo poco ordenado; cuesta leerlo.', 'Trabajo desordenado o ilegible.']],
    'Actividad de refuerzo': [
      ['Esfuerzo', 'Trabaja con constancia y pide ayuda cuando la necesita.', 'Trabaja la mayor parte del tiempo.', 'Trabaja solo cuando se le insiste.', 'No muestra interés en la actividad.'],
      ['Mejora', 'Supera claramente la dificultad que tenía.', 'Mejora en buena parte lo que le costaba.', 'Mejora un poco; todavía necesita apoyo.', 'Aún no se nota mejora.'],
      ['Cumplimiento', 'Termina toda la actividad.', 'Termina casi toda la actividad.', 'Termina una parte de la actividad.', 'No termina la actividad.'],
      ['Orden y limpieza', 'Trabajo limpio, ordenado y fácil de leer.', 'Trabajo ordenado, con pocos borrones o descuidos.', 'Trabajo poco ordenado; cuesta leerlo.', 'Trabajo desordenado o ilegible.']],
    'Práctica calificada': [
      ['Comprensión', 'Entiende todo lo que se pide y lo demuestra en sus respuestas.', 'Entiende la mayoría de lo que se pide.', 'Entiende solo algunas preguntas.', 'No entiende lo que se pide.'],
      ['Procedimiento', 'Muestra todos sus pasos de forma clara y correcta.', 'Muestra sus pasos, con errores menores.', 'Sus pasos están incompletos o confusos.', 'No muestra procedimiento.'],
      ['Resultados', 'Casi todas sus respuestas son correctas.', 'La mayoría de sus respuestas son correctas.', 'Menos de la mitad de sus respuestas son correctas.', 'Muy pocas respuestas correctas.'],
      ['Orden y limpieza', 'Hoja limpia y ordenada.', 'Hoja ordenada con pocos borrones.', 'Hoja poco ordenada.', 'Hoja desordenada o ilegible.']],
    'Examen': [
      ['Comprensión de las preguntas', 'Responde exactamente lo que se pregunta en todo el examen.', 'Responde lo que se pregunta en casi todo el examen.', 'Confunde lo que se pide en varias preguntas.', 'No responde lo que se pregunta.'],
      ['Procedimiento o sustento', 'Explica o desarrolla todas sus respuestas correctamente.', 'Desarrolla la mayoría de sus respuestas.', 'Desarrolla pocas respuestas o lo hace con errores.', 'No desarrolla sus respuestas.'],
      ['Respuestas correctas', 'Casi todas sus respuestas son correctas.', 'La mayoría de sus respuestas son correctas.', 'Menos de la mitad de sus respuestas son correctas.', 'Muy pocas respuestas correctas.'],
      ['Orden y limpieza', 'Examen limpio, ordenado y con letra clara.', 'Examen ordenado, con pocos borrones.', 'Examen poco ordenado.', 'Examen desordenado o ilegible.']]
  };
  RUBRICAS[RUB_GENERAL] = [
    ['Comprensión del tema', 'Demuestra que entendió todo el tema.', 'Demuestra que entendió la mayor parte del tema.', 'Entendió solo una parte del tema.', 'Todavía no entiende el tema.'],
    ['Calidad del trabajo', 'Trabajo completo, correcto y cuidado.', 'Trabajo completo con errores menores.', 'Trabajo incompleto o con varios errores.', 'Trabajo muy incompleto o que no corresponde.'],
    ['Responsabilidad', 'Cumple a tiempo y con todo lo pedido.', 'Cumple con un pequeño retraso o un detalle pendiente.', 'Cumple tarde o le falta buena parte.', 'No cumple con lo pedido.'],
    ['Orden y limpieza', 'Limpio, ordenado y fácil de entender.', 'Ordenado, con pocos descuidos.', 'Poco ordenado.', 'Desordenado o ilegible.']];
  const rubTipo = (tipo) => RUBRICAS[tipo] || S.rubricas[tipo] ? tipo : RUB_GENERAL;
  const rubNombre = (tipo) => tipo === RUB_GENERAL ? 'Otras actividades' : tipo;
  const rubricaDe = (tipo) => { const k = rubTipo(tipo); return S.rubricas[k] || RUBRICAS[k]; };
  // Los puntos de todos los criterios suman 20, la nota máxima
  function puntosRubrica(n) { const b = Math.floor(20 / n); const extra = 20 - b * n; return Array.from({ length: n }, (_, i) => { const m = b + (i < extra ? 1 : 0); return [m, Math.round(m * .8), Math.round(m * .6), Math.max(0, Math.round(m * .6) - 1)]; }); }
  function tablaRubrica(tipo) {
    const r = rubricaDe(tipo); const pts = puntosRubrica(r.length); const pt = (p, i) => i === 3 ? (p[3] > 0 ? '0 a ' + p[3] : '0') + ' pts' : p[i] + (p[i] === 1 ? ' pt' : ' pts');
    return '<div class="rub-scroll"><table class="rub"><thead><tr><th scope="col">Criterio</th>' + NIVELES.map(n => '<th scope="col" class="rub-' + n[0] + '">' + n[1] + ' <b>' + n[0] + '</b></th>').join('') + '</tr></thead><tbody>' +
      r.map((c, k) => '<tr><th scope="row">' + esc(c[0]) + '<small>hasta ' + pts[k][0] + ' pts</small></th>' + [1, 2, 3, 4].map(i => '<td><b class="rub-pts">' + pt(pts[k], i - 1) + '</b>' + esc(c[i] || '') + '</td>').join('') + '</tr>').join('') +
      '</tbody><tfoot><tr><th scope="row" colspan="5">Nota máxima: 20 puntos (suma de todos los criterios)</th></tr></tfoot></table></div>';
  }
  function cajaRubrica(tipo) {
    return '<p class="ayuda">Guía para calificar «' + esc(rubNombre(rubTipo(tipo))) + '». Úsela si le sirve; no cambia ninguna nota.</p>' + tablaRubrica(tipo) +
      '<div class="fila-btns"><button type="button" class="btn btn-pri" data-action="rubrica-pdf">' + I.down + ' Descargar en PDF</button>' +
      '<a class="btn btn-sec" href="#/ajustes/rubrica/' + encodeURIComponent(rubTipo(tipo)) + '">Editar esta rúbrica</a></div>';
  }
  // PDF de la rúbrica hecho aquí mismo (sin librerías ni ventana de imprimir): A4 echada, letra Helvetica
  const PDF_AN = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
  function pdfRubrica(tipo, tema, salon, fecha) {
    const W = 842, H = 595, M = 36; const paginas = []; let c = '';
    const limpio = (t) => String(t == null ? '' : t).replace(/[“”«»]/g, '"').replace(/[‘’]/g, "'").replace(/[–—]/g, '-').replace(/…/g, '...').replace(/[^\x20-\x7e\xa1-\xff]/g, '');
    const ancho = (t, sz, neg) => { let w = 0; for (const ch of t) { const k = ch.normalize('NFD').charCodeAt(0); w += k >= 32 && k <= 126 ? PDF_AN[k - 32] : 556; } return w / 1000 * sz * (neg ? 1.07 : 1); };
    const partir = (t, sz, neg, max) => { const out = []; let lin = ''; limpio(t).split(/\s+/).filter(Boolean).forEach(p => { const pr = lin ? lin + ' ' + p : p; if (ancho(pr, sz, neg) <= max || !lin) lin = pr; else { out.push(lin); lin = p; } }); if (lin) out.push(lin); return out; };
    const col = (hex) => [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(3)).join(' ');
    const cad = (t) => { let o = ''; for (const ch of limpio(t)) { const k = ch.charCodeAt(0); o += k > 126 ? '\\' + k.toString(8) : (ch === '\\' || ch === '(' || ch === ')') ? '\\' + ch : ch; } return o; };
    const caja = (x, y, w, h, fondo, borde) => { c += (fondo ? col(fondo) + ' rg ' : '') + (borde ? col(borde) + ' RG 0.6 w ' : '') + x.toFixed(1) + ' ' + (H - y - h).toFixed(1) + ' ' + w.toFixed(1) + ' ' + h.toFixed(1) + ' re ' + (fondo && borde ? 'B' : fondo ? 'f' : 'S') + '\n'; };
    const linea = (x1, y, x2) => { c += '0.2 0.25 0.33 RG 0.7 w ' + x1.toFixed(1) + ' ' + (H - y).toFixed(1) + ' m ' + x2.toFixed(1) + ' ' + (H - y).toFixed(1) + ' l S\n'; };
    const txt = (x, y, t, sz, neg, hex) => { c += 'BT /F' + (neg ? 2 : 1) + ' ' + sz + ' Tf ' + col(hex || '#0f172a') + ' rg ' + x.toFixed(1) + ' ' + (H - y).toFixed(1) + ' Td (' + cad(t) + ') Tj ET\n'; };
    // Logo γ: los mismos trazos de icon.svg, dibujados en una cuadrícula de 100 x 100
    const logo = (x, y, t) => { const e = t / 100; c += 'q ' + [e, 0, 0, -e, x, H - y].map(n => n.toFixed(3)).join(' ') + ' cm ' + col('#1fa862') + ' rg 22 0 m 78 0 l 90 0 100 10 100 22 c 100 78 l 100 90 90 100 78 100 c 22 100 l 10 100 0 90 0 78 c 0 22 l 0 10 10 0 22 0 c f 1 1 1 RG 8.6 w 1 J 1 j 24 30 m 34 22 42 28 47 42 c 53 60 l S 76 26 m 70 42 58 54 53 66 c 49 76 50 86 54 86 c 59 86 58 74 53 60 c S Q\n'; };
    const r = rubricaDe(tipo); const pts = puntosRubrica(r.length); const nomTipo = tipo || 'Actividad';
    const pt = (p, i) => i === 3 ? (p[3] > 0 ? '0 a ' + p[3] : '0') + ' pts' : p[i] + (p[i] === 1 ? ' pt' : ' pts');
    const wC = 132, wN = (W - 2 * M - wC) / 4; const xs = [M, M + wC, M + wC + wN, M + wC + 2 * wN, M + wC + 3 * wN];
    const COLS = ['#166534', '#1d4ed8', '#92400e', '#991b1b'];
    const cabTabla = (y) => { caja(M, y, wC, 22, '#1e3a8a', '#64748b'); txt(M + 7, y + 14.5, 'Criterio', 9.5, true, '#ffffff'); NIVELES.forEach((n, i) => { caja(xs[i + 1], y, wN, 22, COLS[i], '#64748b'); txt(xs[i + 1] + 7, y + 14.5, n[1] + ' (' + n[0] + ')', 9.5, true, '#ffffff'); }); return y + 22; };
    // Encabezado
    caja(M, M, W - 2 * M, 56, '#1e3a8a'); logo(M + 11, M + 11, 34); txt(M + 52, M + 27, 'CREAPROFE', 12.5, true, '#ffffff'); txt(M + 52, M + 41, 'Notas', 11, false, '#ffffff');
    txt(M + 150, M + 26, 'Rúbrica de evaluación', 18, true, '#ffffff'); txt(M + 150, M + 43, nomTipo + (tema ? '  ·  ' + tema : ''), 11, false, '#ffffff');
    const datos = [['PROFESOR(A)', S.profesor().nombre], ['SALÓN', salon ? salon.nombre : ''], ['FECHA', fecha ? fechaLarga(fecha) : ''], ['ALUMNO(A)', null]]; const wD = (W - 2 * M) / 4; let y = M + 56 + 16;
    datos.forEach((d, i) => { const x = M + i * wD; txt(x, y, d[0], 7, false, '#475569'); if (d[1] === null) linea(x, y + 16, x + wD - 10); else txt(x, y + 14, partir(d[1], 10.5, true, wD - 12)[0] || '', 10.5, true); });
    y = cabTabla(y + 26);
    r.forEach((cr, k) => {
      const nom = partir(cr[0], 9.5, true, wC - 14); const celdas = [1, 2, 3, 4].map(i => partir(cr[i] || '', 8.5, false, wN - 14));
      const alto = Math.max(nom.length * 11.5 + 12, Math.max.apply(null, celdas.map(l => l.length)) * 10.6 + 12) + 14;
      if (y + alto > H - M - 64) { paginas.push(c); c = ''; y = cabTabla(M); }
      caja(M, y, wC, alto, '#f1f5f9', '#94a3b8'); nom.forEach((l, i) => txt(M + 7, y + 15 + i * 11.5, l, 9.5, true)); txt(M + 7, y + 15 + nom.length * 11.5, 'hasta ' + pts[k][0] + ' pts', 7.5, false, '#475569');
      celdas.forEach((ls, i) => { caja(xs[i + 1], y, wN, alto, '#ffffff', '#94a3b8'); txt(xs[i + 1] + 7, y + 14, pt(pts[k], i), 8, true, '#1e3a8a'); ls.forEach((l, j) => txt(xs[i + 1] + 7, y + 26 + j * 10.6, l, 8.5, false)); });
      y += alto;
    });
    caja(M, y, W - 2 * M, 20, '#0f172a'); txt(M + 7, y + 13.5, 'Nota máxima: 20 puntos (suma de todos los criterios)', 9, true, '#ffffff'); y += 20;
    if (y + 50 > H - M) { paginas.push(c); c = ''; y = M; }
    const wP = (W - 2 * M) / 3; ['NIVEL ALCANZADO', 'NOTA (SOBRE 20)', 'FIRMA DEL PROFESOR(A)'].forEach((t, i) => { const x = M + i * wP; linea(x, y + 38, x + wP - 16); txt(x, y + 48, t, 7, false, '#475569'); });
    paginas.push(c);
    // Armado del archivo
    const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];
    const kids = []; paginas.forEach(cont => { const n = objs.length + 1; kids.push(n + ' 0 R');
      objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + (n + 1) + ' 0 R >>'); objs.push('<< /Length ' + cont.length + ' >>\nstream\n' + cont + 'endstream'); });
    objs[1] = '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + kids.length + ' >>';
    let pdf = '%PDF-1.4\n'; const pos = []; objs.forEach((o, i) => { pos.push(pdf.length); pdf += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
    const xref = pdf.length; pdf += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + pos.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
    const bytes = new Uint8Array(pdf.length); for (let i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i) & 255; return bytes;
  }
  function descargarRubrica(tipo, tema, salon, fecha) {
    const f = fecha ? fecha.split('-').reverse().join('-') : ''; const nombre = ['Rúbrica', tipo || 'Actividad', f].filter(Boolean).join(' - ').replace(/[\\/:*?"<>|]/g, ' ') + '.pdf';
    const url = URL.createObjectURL(new Blob([pdfRubrica(tipo, tema, salon, fecha)], { type: 'application/pdf' }));
    const a = document.createElement('a'); a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
    toast('PDF descargado: ' + nombre);
  }
  window.NotaClaraPdf = pdfRubrica;
  function vRubricas() {
    const tipos = Object.keys(CAT).concat(Object.keys(S.rubricas).filter(k => !CAT[k] && k !== RUB_GENERAL), [RUB_GENERAL]);
    return '<section class="bloque"><h2>Mis rúbricas</h2><p class="ayuda">Cada tipo de actividad trae una rúbrica lista. Tóquela para cambiarla a su manera.</p><div class="herrams">' +
      tipos.map(k => '<a class="herram" href="#/ajustes/rubrica/' + encodeURIComponent(k) + '">' + cat(k) + '<span class="fila-txt"><strong>' + esc(rubNombre(k)) + '</strong><small>' + (S.rubricas[k] ? 'Editada por usted' : 'Rúbrica original') + ' · ' + plural(rubricaDe(k).length, 'criterio', 'criterios') + '</small></span>' + I.go + '</a>').join('') + '</div></section>';
  }
  function filaCriterio(c) {
    return '<fieldset class="rub-crit"><label class="campo"><span>Criterio</span><input type="text" data-c="0" maxlength="40" value="' + esc(c[0] || '') + '" placeholder="Por ejemplo: Creatividad"></label>' +
      NIVELES.map((n, i) => '<label class="campo"><span><b class="chip chip-' + n[0] + '">' + n[0] + '</b> ' + n[1] + '</span><textarea data-c="' + (i + 1) + '" rows="2" maxlength="160">' + esc(c[i + 1] || '') + '</textarea></label>').join('') +
      '<button type="button" class="btn btn-link" data-action="rub-quitar">Quitar este criterio</button></fieldset>';
  }
  function vRubricaEditar(tipo) {
    const propia = !!S.rubricas[tipo];
    return barra('Rúbrica: ' + rubNombre(tipo), '/ajustes') + '<main><form data-form="rubrica" data-tipo="' + esc(tipo) + '" novalidate>' +
      '<p class="ayuda">Cambie los textos, quite criterios o agregue los suyos. Se usa en todas sus actividades de este tipo.</p>' +
      '<div class="rub-crits">' + rubricaDe(tipo).map(filaCriterio).join('') + '</div>' +
      '<button type="button" class="btn btn-sec" data-action="rub-agregar">' + I.plus + ' Agregar criterio</button>' +
      '<p class="error" role="alert" hidden></p><button class="btn btn-pri" type="submit">Guardar rúbrica</button></form>' +
      (propia ? '<button class="btn btn-link" data-action="rub-original" data-tipo="' + esc(tipo) + '">Volver a la rúbrica original</button>' : '') + '</main>';
  }
  function vAjustes() {
    const e = S.escala;
    return barra('Ajustes', '/salones') + '<main><form data-form="ajustes" novalidate><h2>Mis datos</h2>' +
      campo('nombre', 'Su nombre', 'text', '', S.profesor().nombre) +
      '<fieldset class="escala"><legend>Promedio en letras</legend><p class="ayuda">Nota mínima para cada letra. Lo demás es C.</p>' +
      ['AD', 'A', 'B'].map(l => '<label><span class="chip chip-' + l + '"><b>' + l + '</b></span> desde <input name="' + l + '" type="number" min="1" max="20" value="' + e[l] + '"></label>').join('') + '</fieldset>' +
      '<p class="error" role="alert" hidden></p><button class="btn btn-pri" type="submit">Guardar cambios</button></form>' +
      vRubricas() + temas() + formClave() +
      '<section class="bloque"><h2>Copia de seguridad</h2><p class="ayuda">Guarde un archivo con todos sus cursos, alumnos, notas y asistencia. Si cambia de celular o se borran los datos, lo restaura desde ese archivo.</p>' +
        '<div class="fila-btns"><button type="button" class="btn btn-pri" data-action="copia-guardar">' + I.down + ' Guardar copia</button>' +
        '<label class="btn btn-sec subir">' + I.up + ' Restaurar una copia<input type="file" class="oculto" accept=".json,application/json" data-change="copia-restaurar"></label></div></section>' +
      '<button class="btn btn-sec" data-action="salir">' + I.out + ' Cerrar sesión</button></main>';
  }

  /* ---------- Familia ---------- */
  function vHijo(a) {
    const salon = S.salon(a.salonId); const prof = S.profesor(salon.profesorId);
    const as = S.asistenciaAlumno(a.id); const nom = nombreCorto(a.nombre); const hijos = S.sesion.hijos;
    const notas = S.actividades(a.salonId).map(act => ({ act, n: S.nota(act.id, a.id) })).filter(x => x.n && (x.n.np || x.n.valor !== null));
    const np = notas.filter(x => x.n.np).length; const si = notas.length - np;
    const nuevas = S.novedades(a.id).filter(n => !n.leida); const idsNuevas = new Set(nuevas.map(n => n.actId));
    const fila = (x, conAviso) => '<li class="fila">' + cat(x.act.tipo) + '<span class="fila-txt"><strong>' + esc(x.act.nombre) + '</strong><small>' + esc(x.act.tipo) + ' · ' + fecha(x.act.fecha) + '</small></span>' +
      (conAviso === true && idsNuevas.has(x.act.id) ? '<span class="nueva">Nuevo</span>' : '') + notaTag(x.n) + '</li>';
    const meses = []; notas.forEach(x => { const k = x.act.fecha.slice(0, 7); let m = meses.find(y => y.k === k); if (!m) meses.push(m = { k, items: [] }); m.items.push(x); });
    const esteMes = S.hoy().slice(0, 7);
    const porMes = meses.map(m => { const sinP = m.items.filter(x => x.n.np).length;
      return '<details class="mes"' + (m.k === esteMes ? ' open' : '') + '><summary><span class="fila-txt"><strong>' + MESES_L[Number(m.k.slice(5)) - 1] + (m.k.slice(0, 4) !== esteMes.slice(0, 4) ? ' ' + m.k.slice(0, 4) : '') + '</strong>' +
        '<small' + (sinP ? ' class="aviso"' : '') + '>' + plural(m.items.length, 'nota', 'notas') + (sinP ? ' · ' + sinP + ' sin presentar' : '') + '</small></span>' + I.go + '</summary>' +
        '<ul class="lista">' + m.items.map(x => fila(x)).join('') + '</ul></details>'; }).join('');
    const frase = !notas.length ? 'Todavía no hay notas registradas.' : np ? nom + ' tiene ' + plural(np, 'actividad', 'actividades') + ' sin presentar.' : nom + ' presentó todas sus actividades.';
    const selector = hijos.length > 1 ? '<nav class="tabs" aria-label="Sus hijos">' + hijos.map(id => { const h = S.alumno(id); return h ? '<a href="#/hijo/' + id + '"' + (id === a.id ? ' aria-current="page"' : '') + '>' + esc(nombreCorto(h.nombre)) + '</a>' : ''; }).join('') + '</nav>' : '';
    return (nuevas.length ? '<div class="noti" role="status"><span class="noti-ico">' + I.bell + '</span><span class="fila-txt"><strong>' + (nuevas.length === 1 ? 'Hay una novedad' : 'Hay ' + nuevas.length + ' novedades') + '</strong><small>' + esc(nuevas[0].texto) + '</small></span><button class="icon-btn" data-action="cerrar-noti" aria-label="Cerrar aviso">' + I.x + '</button></div>' : '') +
      barra('CREAPROFE: Notas', null, '<a class="icon-btn" href="#/cuenta/' + a.id + '" aria-label="Mi cuenta">' + I.user + '</a>') + selector + '<main>' + periodos(salon, true) +
      '<section class="hola ' + (np ? 'hola-mal' : '') + '"><p class="hola-sub">' + esc(salon.nombre) + ' · ' + esc(prof ? prof.nombre : '') + '</p><h2>' + esc(a.nombre) + '</h2><p class="hola-frase">' + esc(frase) + '</p>' +
        '<dl class="hola-datos"><div><dd data-cuenta="' + si + '">' + si + '</dd><dt>Presentadas</dt></div><div class="' + (np ? 'ojo' : '') + '"><dd data-cuenta="' + np + '">' + np + '</dd><dt>Sin presentar</dt></div><div class="' + (as.F ? 'ojo' : '') + '"><dd data-cuenta="' + as.F + '">' + as.F + '</dd><dt>Faltas</dt></div></dl></section>' +
      (S.avisos(salon.id).length ? '<section class="bloque"><h2>Lo que viene</h2><ul class="lista">' + S.avisos(salon.id).map(v => filaAviso(v)).join('') + '</ul></section>' : '') +
      '<section class="bloque"><h2>Últimas 3 notas agregadas</h2>' + (notas.length ? '<ul class="lista">' + notas.slice(0, 3).map(x => fila(x, true)).join('') + '</ul>' : '<p class="ayuda">Cuando el profesor suba una nota, aparecerá aquí.</p>') + '</section>' +
      asistenciaBloque(a) +
      '<section class="bloque"><h2>Notas</h2>' + (notas.length ? porMes : '<p class="ayuda">Todavía no hay notas.</p>') + '</section></main>';
  }
  function vCuenta(a) {
    return barra('Mi cuenta', '/hijo/' + a.id) + '<main><section class="bloque"><h2>' + esc(a.nombre) + '</h2><dl class="acceso"><div><dt>Usuario</dt><dd>' + esc(accesoDe(a).usuario) + '</dd></div></dl></section>' +
      temas() + formClave('data-alumno="' + a.id + '"') +
      '<a class="btn btn-sec" href="#/hijo-agregar">' + I.plus + ' Tengo otro hijo en CREAPROFE: Notas</a>' +
      '<button class="btn btn-sec" data-action="salir">' + I.out + ' Cerrar sesión</button></main>';
  }
  function vHijoAgregar() {
    return barra('Agregar otro hijo', '/') + '<main><form data-form="hijo-agregar" novalidate>' +
      '<p class="ayuda">Escriba el usuario y la contraseña que le dieron para su otro hijo.</p>' +
      campo('usuario', 'Usuario', 'text', 'autocapitalize="none"') + campo('clave', 'Contraseña', 'text', 'autocapitalize="none"') +
      '<p class="error" role="alert" hidden></p><button class="btn btn-pri" type="submit">Agregar</button></form></main>';
  }

  /* ---------- Vista de prueba: dura 10 minutos y no deja poner nombres propios ---------- */
  const PRUEBA_SEG = 600, PRUEBA_CADA = PRUEBA_SEG + 300, PRUEBA_K = 'notaclara.prueba'; // segundos de prueba, y la espera de 5 minutos para volver a entrar
  // En la computadora de desarrollo no hay límite, para poder probar; con ?limite en la dirección sí se aplica.
  const PRUEBA_LIMITE = !/^(localhost|127\.|192\.168\.|\[::1\])/.test(location.hostname) || /[?&]limite\b/.test(location.search);
  const CANDADO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9.5" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  const enPrueba = () => { const x = S.sesion; return !!x && (S.simulando || /^demo-/.test(String(x.id || (x.hijos && x.hijos[0]) || ''))); };
  function pruebaVa() { const i = Number(localStorage.getItem(PRUEBA_K)) || 0, d = (Date.now() - i) / 1000; return i && d >= 0 && d < PRUEBA_CADA ? d : -1; } // segundos desde que empezó; -1 si se puede empezar una nueva
  const pruebaVencida = () => PRUEBA_LIMITE && pruebaVa() >= PRUEBA_SEG;
  const pruebaQueda = () => { const q = Math.max(0, Math.ceil(PRUEBA_SEG - Math.max(0, pruebaVa()))); return Math.floor(q / 60) + ':' + String(q % 60).padStart(2, '0'); };
  let pruebaReloj = 0, pruebaAviso = false;
  function pruebaTerminar() {
    clearInterval(pruebaReloj); pruebaReloj = 0; if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    if (S.simulando) S.salirSimulacion(); else if (enPrueba()) S.salir(); if (location.hash === '#/prueba-fin') render(); else ir('/prueba-fin');
  }
  function pruebaTic() {
    if (!enPrueba()) { clearInterval(pruebaReloj); pruebaReloj = 0; return; } if (pruebaVencida() || pruebaVa() < 0) return pruebaTerminar(); // el -1 es por si el aparato durmió más que la espera
    const q = PRUEBA_SEG - pruebaVa(), z = app.querySelector('.completa'); if (q <= 60 && !pruebaAviso) { pruebaAviso = true; toast('La prueba termina en 1 minuto'); }
    if (z && !z.querySelector('.prueba-mini')) z.insertAdjacentHTML('beforeend', '<span class="prueba-mini">Prueba <b class="prueba-t"></b></span>'); // en pantalla completa la cinta no se ve
    document.querySelectorAll('.prueba-t').forEach(e => { e.textContent = pruebaQueda(); e.classList.toggle('poco', q <= 60); });
  }
  function pruebaEmpezar() { if (!PRUEBA_LIMITE || pruebaReloj) return; if (pruebaVa() < 0) { localStorage.setItem(PRUEBA_K, Date.now()); pruebaAviso = false; } pruebaReloj = setInterval(pruebaTic, 500); }
  const PRUEBA_NO = 'En la vista de prueba solo se usan los alumnos de ejemplo';
  const portada = '<div class="portada"><img src="icon.svg" alt="" width="72" height="72"><strong>CREAPROFE: Notas</strong><span>Notas y asistencia al día</span></div>';
  const pruebaFalta = () => { const q = pruebaVa() < 0 ? 0 : Math.max(0, Math.ceil(PRUEBA_CADA - pruebaVa())); return q && Math.floor(q / 60) + ':' + String(q % 60).padStart(2, '0'); };
  const pruebaOtra = () => { const q = pruebaFalta(); return q ? '<p class="ayuda centro">Podrá volver a entrar a la prueba en <b class="prueba-t">' + q + '</b></p>' : '<a class="btn btn-sec" href="#/simular/profesor">Volver a entrar a la prueba</a>'; };
  function vPruebaFin() {
    const iv = setInterval(() => { const z = app.querySelector('.prueba-otra'); if (location.hash !== '#/prueba-fin') return clearInterval(iv); if (!z) return; const h = pruebaOtra(); if (z.innerHTML !== h) z.innerHTML = h; if (!pruebaFalta()) clearInterval(iv); }, 500);
    return portada + '<main class="entrada"><section class="panel prueba-fin"><h1 tabindex="-1" class="prueba-h">Terminó la vista de prueba</h1><p>Para usar CREAPROFE: Notas con sus propios alumnos, solicite su cuenta a CREAPROFE.</p><a class="btn btn-pri" href="#/entrar/profesor">Ya tengo cuenta</a><div class="prueba-otra">' + pruebaOtra() + '</div></section></main>';
  }
  // La pantalla se ve completa pero apagada: así se sabe que con una cuenta sí se puede
  const vBloqueada = (html) => html.replace(/<(input|textarea|select)\b/g, '<$1 disabled').replace(/<button([^>]*type="submit")/g, '<button disabled$1').replace(/<main([^>]*)>/, '<main$1><p class="prueba-nota">' + CANDADO + '<span><strong>Disponible con su cuenta.</strong> En la prueba solo se usan los alumnos de ejemplo.</span></p>');

  /* ---------- Rutas ---------- */
  function render() {
    guardarBorrador(); if (dlgCurso) dlgCurso.remove();
    document.documentElement.classList.remove('con-completa');
    pararDictado(); pararRuido(false); pausarTempo(); pararAlarma(); Bingo.parar(); Millon.parar(); document.documentElement.classList.remove('con-teclado', 'con-podio');
    const r = (location.hash.replace(/^#/, '') || '/').split('/').filter(Boolean);
    if (r[0] === 'simular' && r[1] !== 'salir' && pruebaVencida()) return pruebaTerminar();
    if (r[0] === 'simular') { r[1] === 'salir' ? S.salirSimulacion() : S.simulando && r[1] ? S.simularRol(r[1]) : S.simular(r[1]); return ir(r[1] === 'salir' || r[1] === 'familia' ? '/' : '/salones'); }
    if (enPrueba()) { if (pruebaVencida()) return pruebaTerminar(); pruebaEmpezar(); }
    let cinta = document.getElementById('cinta-sim'); const conCinta = S.simulando || enPrueba();
    if (conCinta && !cinta) { cinta = document.createElement('div'); cinta.id = 'cinta-sim'; cinta.className = 'cinta-sim'; document.body.appendChild(cinta); }
    if (cinta) { cinta.hidden = !conCinta; cinta.innerHTML = conCinta ? '<details><summary>' + (PRUEBA_LIMITE ? 'Prueba <b class="prueba-t" role="timer">' + pruebaQueda() + '</b>' : 'Prueba') + '</summary><div class="cinta-cont"><span>Demostración: hoy es ' + fechaLarga(S.hoy()) + '</span><a href="#/simular/profesor">Profesor</a><a href="#/simular/familia">Familia</a><a href="#/simular/salir">Salir</a></div></details>' : ''; }
    const ses = S.sesion; let html, despues; document.documentElement.dataset.rol = ses ? ses.rol : '';
    if (!ses) {
      html = r[0] === 'prueba-fin' ? vPruebaFin() : r[0] === RA.slice(1) ? vAdminEntrada() : vEntrada(r[1]);
    } else if (ses.rol === 'admin') {
      html = r[1] === 'nuevo' ? vAdminNuevo() : r[1] === 'prof' && r[2] && S.profesor(r[2]) ? vAdminProf(S.profesor(r[2])) : vAdmin();
    } else if (ses.rol === 'profesor') {
      const salon = r[0] === 'salon' ? S.salon(r[1]) : null;
      const act = r[0] === 'actividad' ? S.actividad(r[1]) : null;
      if (salon && salon.profesorId === ses.id) {
        html = r[2] === 'notas' ? vNotas(salon) : r[2] === 'asistencia' ? vAsistencia(salon, r[3])
          : r[2] === 'alumnos-nuevo' ? (enPrueba() ? vBloqueada(vAlumnosNuevo(salon)) : vAlumnosNuevo(salon)) : r[2] === 'actividad-nueva' ? vActividad(salon, null)
          : r[2] === 'temas' ? vTemas(salon) : r[2] === 'semanas' ? vSemanas(salon) : r[2] === 'accesos' ? vAccesos(salon) : r[2] === 'registro' ? vRegistro(salon) : r[2] === 'mas' ? vMas(salon) : r[2] === 'avisos' ? vAvisos(salon) : r[2] === 'herramientas' ? vHerramientas(salon) : r[2] === 'sorteo' ? vSorteo(salon, r[3]) : r[2] === 'ruido' ? vRuido(salon) : r[2] === 'dado' ? vDado(salon) : r[2] === 'temporizador' ? vTempo(salon) : r[2] === 'bingo' ? Bingo.vista(salon, r[3], r[4]) : r[2] === 'millon' ? Millon.vista(salon, r[3]) : vAlumnos(salon);
      } else if (r[0] === 'salon-nuevo') html = enPrueba() ? vBloqueada(vSalonNuevo()) : vSalonNuevo();
      else if (r[0] === 'ajustes') html = r[1] === 'rubrica' && r[2] ? vRubricaEditar(decodeURIComponent(r[2])) : vAjustes();
      else if (r[0] === 'alumno' && S.alumno(r[1]) && S.salon(S.alumno(r[1]).salonId).profesorId === ses.id) html = r[2] === 'informe' ? vInforme(S.alumno(r[1])) : vAlumno(S.alumno(r[1]));
      else if (act && S.salon(act.salonId).profesorId === ses.id) html = vActividad(S.salon(act.salonId), act);
      else html = vSalones();
    } else {
      ses.hijos = ses.hijos.filter(id => S.alumno(id));
      if (!ses.hijos.length) { S.salir(); return render(); }
      if (r[0] === 'hijo-agregar') html = vHijoAgregar();
      else if (r[0] === 'cuenta' && ses.hijos.includes(r[1])) html = vCuenta(S.alumno(r[1]));
      else {
        const id = r[0] === 'hijo' && ses.hijos.includes(r[1]) ? r[1] : ses.hijos[0];
        html = vHijo(S.alumno(id)); despues = () => S.marcarVisto(id);
      }
    }
    const pintar = () => { app.innerHTML = html; traerBorrador(); window.scrollTo(0, 0); animar(); contar(); if (despues) despues(); };
    if (app.firstChild && document.startViewTransition && !document.hidden && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) { let ya = false; const una = () => { if (!ya) { ya = true; pintar(); } }, vt = document.startViewTransition(una); setTimeout(() => { if (!ya) { una(); vt.skipTransition(); } }, 400); /* si el navegador demora la transición, la pantalla cambia igual */ [vt.ready, vt.finished, vt.updateCallbackDone].forEach(p => p && p.catch(() => {})); } else pintar();
  }
  function animar() {
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fin = () => {
      app.querySelectorAll('[data-arco]').forEach(c => { c.style.strokeDashoffset = 100 - Number(c.dataset.arco); });
      app.querySelectorAll('[data-ancho]').forEach(c => { c.style.transform = 'translateX(' + (Number(c.dataset.ancho) - 100) + '%)'; });
      app.querySelectorAll('.l-alumno').forEach(c => { c.style.strokeDashoffset = 0; });
    };
    app.querySelectorAll('.cols').forEach(c => { c.scrollLeft = c.scrollWidth; }); // lo más reciente a la vista
    if (quieto) return fin();
    app.querySelectorAll('.lista > li, .barras > li, .grupo').forEach((li, i) => { li.style.setProperty('--i', Math.min(i, 10)); });
    requestAnimationFrame(() => requestAnimationFrame(fin));
    app.querySelectorAll('[data-cuenta]').forEach(el => {
      const n = Number(el.dataset.cuenta); if (!n) return;
      const t0 = performance.now(); const dur = 500 + n * 60;
      (function paso(t) { const k = Math.min(1, (t - t0) / dur); el.textContent = Math.round(n * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(paso); })(t0);
    });
  }

  /* ---------- Notas sin guardar: si sale de la pantalla (o se cierra la app) se guardan y vuelven al regresar ---------- */
  let notasBase = '';
  const borrK = (f) => 'notaclara.borrador.' + S.sesion.id + '.' + (f.dataset.act || f.dataset.salon);
  function leerNotas(f) {
    const o = { tipo: (f.querySelector('input[name=tipo]:checked') || {}).value || '', otro: f.elements.tipoOtro.value, nombre: f.elements.nombre.value, fecha: f.elements.fecha.value, n: {} };
    f.querySelectorAll('.fila-nota').forEach(li => { const np = li.querySelector('.np input').checked, v = li.querySelector('.in-nota').value.trim(); if (np || v) o.n[li.dataset.alumno] = np ? 'np' : v; });
    return o;
  }
  function guardarBorrador() {
    const f = app.querySelector('form[data-form=notas]'); if (!f || f.dataset.listo || !S.sesion || S.sesion.rol !== 'profesor' || (f.dataset.act && !S.actividad(f.dataset.act))) return;
    const o = leerNotas(f); if (JSON.stringify(o) === notasBase) return;
    try { localStorage.setItem(borrK(f), JSON.stringify({ t: Date.now(), o })); } catch (e) { /* sin espacio */ }
  }
  function traerBorrador() {
    const f = app.querySelector('form[data-form=notas]'); if (!f || !f.elements.nombre) return;
    notasBase = JSON.stringify(leerNotas(f)); let b; try { b = JSON.parse(localStorage.getItem(borrK(f))); } catch (e) { /* dañado */ }
    if (!b || Date.now() - b.t > 864e5) return localStorage.removeItem(borrK(f));
    const o = b.o, r = [...f.querySelectorAll('input[name=tipo]')].find(x => x.value === o.tipo); if (r) r.checked = true;
    f.elements.tipoOtro.value = o.otro; f.querySelector('.campo-otro').hidden = o.tipo !== '__otro'; f.elements.nombre.value = o.nombre; f.elements.fecha.value = o.fecha;
    f.querySelectorAll('.fila-nota').forEach(li => { const v = o.n[li.dataset.alumno] || '', i = li.querySelector('.in-nota'), np = v === 'np'; li.querySelector('.np input').checked = np; i.disabled = np; i.value = np ? '' : v; });
    f.insertAdjacentHTML('afterbegin', '<p class="recuperado" role="status"><span>Aquí están las notas que dejó <strong>sin guardar</strong>.</span><button type="button" data-action="borrador-no">Descartar</button></p>');
  }
  const quitarBorrador = (f) => { f.dataset.listo = '1'; localStorage.removeItem(borrK(f)); };
  window.addEventListener('pagehide', guardarBorrador);
  document.addEventListener('visibilitychange', () => { if (document.hidden) guardarBorrador(); });

  /* ---------- Poner notas rápido ---------- */
  function contar() {
    const p = app.querySelector('.cuenta'); if (!p) return;
    const filas = Array.from(app.querySelectorAll('.fila-nota'));
    const faltan = filas.filter(li => !li.querySelector('.np input').checked && li.querySelector('.in-nota').value.trim() === '').length;
    p.textContent = faltan ? 'Faltan ' + faltan + ' de ' + filas.length : 'Todos tienen nota';
    p.classList.toggle('lista-ok', !faltan);
  }
  // Deja solo una nota válida (0 a 20) en la casilla
  function topeNota(t) {
    let v = t.value.replace(/\D/g, '').slice(0, 2);
    if (v !== '' && Number(v) > 20) { v = v.slice(0, 1); toast('La nota máxima es 20'); }
    if (t.value !== v) t.value = v;
  }
  function filtrar(input) {
    const q = norm(input.value.trim()); const lista = app.querySelector('[data-filtrable]'); if (!lista) return;
    let visibles = 0;
    lista.querySelectorAll(':scope > li').forEach(li => { const ok = !q || q.split(/\s+/).every(t => li.dataset.nombre.includes(t)); li.hidden = !ok; if (ok) visibles++; });
    const sr = app.querySelector('.sin-res'); if (sr) sr.hidden = visibles > 0;
  }
  /* Como en los programas grandes: una misma nota para todos los que aún no tienen, y luego se corrigen las excepciones */
  function rellenar() {
    const caja = app.querySelector('[data-relleno]'); const v = caja.value.trim();
    if (v === '' || Number(v) > 20) { toast('Escriba una nota del 0 al 20'); caja.focus(); return; }
    let n = 0;
    app.querySelectorAll('.fila-nota').forEach(li => {
      const inp = li.querySelector('.in-nota'); if (inp.disabled || inp.value.trim() !== '') return;
      inp.value = Number(v); n++; li.classList.remove('flash'); void li.offsetWidth; li.classList.add('flash');
    });
    caja.value = ''; contar(); toast(n ? 'Nota ' + Number(v) + ' puesta a ' + plural(n, 'alumno', 'alumnos') : 'No faltaba ninguno');
  }
  /* Pegar una columna copiada de Excel: reparte las notas hacia abajo desde el alumno donde se pega */
  function pegarColumna(inp, texto) {
    const vals = texto.split(/[\r\n\t;]+/).map(x => x.trim()).filter(x => x !== '');
    if (vals.length < 2) return false;
    const filas = Array.from(app.querySelectorAll('.fila-nota:not([hidden])')); let i = filas.indexOf(inp.closest('.fila-nota')); let n = 0;
    vals.forEach(v => {
      const li = filas[i++]; if (!li) return; const campo = li.querySelector('.in-nota'); const cb = li.querySelector('.np input');
      if (/^(np|no present[oó])$/i.test(v)) { cb.checked = true; campo.value = ''; campo.disabled = true; n++; return; }
      const num = Math.round(Number(v.replace(',', '.'))); if (!/^\d+([.,]\d+)?$/.test(v) || num > 20) return;
      cb.checked = false; campo.disabled = false; campo.value = num; n++;
    });
    contar(); toast(plural(n, 'nota pegada', 'notas pegadas')); return true;
  }
  /* Tecladito propio (tablet y celular): se toca un alumno, se toca la nota y pasa solo al siguiente.
     Así no sale el teclado grande del sistema. Con teclado físico se puede seguir escribiendo. */
  let tecOff = false;
  const tecTactil = () => { const p = localStorage.getItem('notaclara.teclado'); return p !== 'no' && (p === 'si' || matchMedia('(pointer: coarse)').matches); };
  const tecHay = () => !tecOff && tecTactil();
  let tecUltimo = ''; // alumno en el que se quedó al cerrarlo
  // Siempre hay un botón para traerlo de vuelta, se haya cerrado con «Listo» o cambiado por el del sistema
  function tecVolver() {
    const a = document.activeElement; if (a && a.blur) a.blur();
    tecOff = false; app.querySelectorAll('.in-nota').forEach(i => i.setAttribute('inputmode', 'none'));
    const filas = Array.from(app.querySelectorAll('.fila-nota:not([hidden])'));
    const vacia = (li) => !li.querySelector('.np input').checked && li.querySelector('.in-nota').value === '';
    const li = filas.find(x => x.dataset.alumno === tecUltimo && vacia(x)) || filas.find(vacia) || filas.find(x => x.dataset.alumno === tecUltimo) || filas[0];
    if (li) tecAbrir(li);
  }
  function tecladoHtml() {
    return '<div class="teclado" role="group" aria-label="Teclado de notas" hidden><div class="tec-cab"><strong class="tec-quien" aria-live="polite"></strong>' +
      '<button type="button" class="tec-sis" data-action="tec-sistema">Teclado normal</button><button type="button" class="tec-listo" data-action="tec-cerrar">Listo</button></div><div class="tec-teclas">' +
      Array.from({ length: 21 }, (_, i) => '<button type="button" data-tec="' + i + '">' + i + '</button>').join('') +
      '<button type="button" class="tec-np" data-tec="np" aria-label="No presentó">NP</button><button type="button" class="tec-borrar" data-tec="borrar">Borrar</button></div></div>';
  }
  function tecAbrir(li) {
    const t = app.querySelector('.teclado'); if (!t || !tecHay()) return; tecUltimo = li.dataset.alumno;
    app.querySelectorAll('.fila-nota.tec-activa').forEach(x => { if (x !== li) x.classList.remove('tec-activa'); });
    li.classList.add('tec-activa'); t.hidden = false; document.documentElement.classList.add('con-teclado');
    const inp = li.querySelector('.in-nota'); const np = li.querySelector('.np input').checked;
    t.querySelector('.tec-quien').textContent = li.querySelector('.fila-txt strong').textContent;
    t.querySelectorAll('[data-tec]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tec === 'np' ? np : !np && inp.value !== '' && b.dataset.tec === String(Number(inp.value))));
    if (!inp.disabled && document.activeElement !== inp) inp.focus({ preventScroll: true });
    // el alumno activo queda al centro del espacio libre entre la barra de arriba y el tecladito
    const bar = app.querySelector('.bar'); const arriba = bar ? bar.getBoundingClientRect().bottom : 0; const abajo = window.innerHeight - t.offsetHeight; const r = li.getBoundingClientRect();
    const mover = r.top + r.height / 2 - (arriba + abajo) / 2;
    if (Math.abs(mover) > 4) window.scrollBy({ top: mover, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches || Math.abs(mover) > 500 ? 'auto' : 'smooth' });
  }
  function tecCerrar() {
    const t = app.querySelector('.teclado'); if (t) t.hidden = true; document.documentElement.classList.remove('con-teclado');
    app.querySelectorAll('.fila-nota.tec-activa').forEach(x => x.classList.remove('tec-activa'));
    const a = document.activeElement; if (a && a.classList && a.classList.contains('in-nota')) a.blur();
  }
  function tecPulsar(k) {
    const li = app.querySelector('.fila-nota.tec-activa'); if (!li) return;
    const inp = li.querySelector('.in-nota'); const cb = li.querySelector('.np input');
    if (k === 'borrar') { cb.checked = false; inp.disabled = false; inp.value = ''; contar(); return tecAbrir(li); }
    if (k === 'np') { cb.checked = true; inp.value = ''; inp.disabled = true; } else { cb.checked = false; inp.disabled = false; inp.value = Math.min(20, Number(k)); }
    li.classList.remove('flash'); void li.offsetWidth; li.classList.add('flash'); contar();
    const b = app.querySelector('[data-buscar]'); if (b && b.value) { b.value = ''; filtrar(b); return tecAbrir(li); }
    const filas = Array.from(app.querySelectorAll('.fila-nota:not([hidden])')); const sig = filas[filas.indexOf(li) + 1];
    if (sig) tecAbrir(sig); else { tecCerrar(); toast('Llegó al final de la lista. Revise y guarde.'); }
  }
  function siguiente(actual) {
    const b = app.querySelector('[data-buscar]');
    if (b && b.value) { b.value = ''; filtrar(b); b.focus(); return; }
    const todos = Array.from(app.querySelectorAll('.fila-nota:not([hidden]) .in-nota:not(:disabled)'));
    const sig = todos.slice(todos.indexOf(actual) + 1).find(i => i.value === '') || todos[todos.indexOf(actual) + 1];
    if (sig) sig.focus(); else actual.blur();
  }

  /* Dictado: "Pérez quince, Rojas 18, Soto no presentó" */
  const NUMS = { cero: 0, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20 };
  const RELLENO = new Set(['y', 'con', 'de', 'del', 'la', 'el', 'tiene', 'nota', 'saco', 'puntos', 'un', 'una', 'alumno', 'alumna', 'coma', 'punto', 'para']);
  function parecido(a, b) {
    if (a === b) return true;
    if (a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a))) return true;
    if (a.length < 5 || Math.abs(a.length - b.length) > 1) return false;
    let i = 0, j = 0, dif = 0;
    while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; } else { if (++dif > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } } }
    return true;
  }
  function interpretar(texto, alumnos) {
    const tk = norm(texto).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
    const fichas = alumnos.map(a => ({ a, t: norm(a.nombre).replace(/[^a-z ]/g, ' ').split(/\s+/).filter(Boolean) }));
    const res = [], dudas = []; let buf = [];
    const aplicar = (val) => {
      if (!buf.length) return;
      const pts = fichas.map(f => ({ a: f.a, p: buf.filter(b => f.t.some(t => parecido(b, t))).length })).sort((x, y) => y.p - x.p);
      if (pts[0] && pts[0].p > 0 && (!pts[1] || pts[1].p < pts[0].p)) res.push({ alumno: pts[0].a, valor: val });
      else dudas.push(pts[0] && pts[0].p > 0 ? 'Hay más de un alumno con «' + buf.join(' ') + '». Diga también el nombre.' : 'No encontré a «' + buf.join(' ') + '».');
      buf = [];
    };
    for (let i = 0; i < tk.length; i++) {
      const t = tk[i];
      if (/^\d+$/.test(t)) { const v = Number(t); if (v <= 20) aplicar(v); else { dudas.push('«' + t + '» no es una nota del 0 al 20.'); buf = []; } }
      else if (t === 'diez' && tk[i + 1] === 'y' && NUMS[tk[i + 2]] >= 6 && NUMS[tk[i + 2]] <= 9) { aplicar(10 + NUMS[tk[i + 2]]); i += 2; }
      else if (t in NUMS) aplicar(NUMS[t]);
      else if (t === 'no' && tk[i + 1] && tk[i + 1].startsWith('present')) { aplicar('np'); i++; }
      else if (!RELLENO.has(t)) buf.push(t);
    }
    return { res, dudas };
  }
  window.NotaClaraInterpretar = interpretar;

  function volcar(texto) {
    const form = app.querySelector('form[data-form=notas]'); if (!form) return;
    const { res, dudas } = interpretar(texto, S.alumnos(form.dataset.salon));
    const log = app.querySelector('.dict-log');
    res.forEach(r => {
      const li = form.querySelector('[data-alumno="' + r.alumno.id + '"]'); if (!li) return;
      const inp = li.querySelector('.in-nota'); const cb = li.querySelector('.np input');
      if (r.valor !== 'np' && !(r.valor >= 0 && r.valor <= 20)) return;
      if (r.valor === 'np') { cb.checked = true; inp.value = ''; inp.disabled = true; } else { cb.checked = false; inp.disabled = false; inp.value = r.valor; }
      li.classList.remove('flash'); void li.offsetWidth; li.classList.add('flash');
      log.insertAdjacentHTML('afterbegin', '<li class="ok">' + I.ok + '<span>' + esc(r.alumno.nombre) + ': <b>' + (r.valor === 'np' ? 'no presentó' : r.valor) + '</b></span></li>');
    });
    dudas.forEach(d => log.insertAdjacentHTML('afterbegin', '<li class="duda">' + I.alert + '<span>' + esc(d) + '</span></li>'));
    contar();
  }
  let rec = null;
  function pararDictado() { if (rec) { try { rec.onend = null; rec.stop(); } catch (e) { /* ya detenido */ } rec = null; } }
  function dictar(btn) {
    const panel = app.querySelector('.dictado'); const estado = panel.querySelector('.dict-estado'); const oido = panel.querySelector('.dict-oido');
    const apagar = (msg) => { pararDictado(); btn.setAttribute('aria-pressed', 'false'); btn.innerHTML = I.mic + '<span>Dictar</span>'; oido.textContent = ''; if (msg) estado.textContent = msg; };
    // Al terminar de dictar el panel se cierra solo; se queda únicamente si hubo algo que no se entendió
    const cerrar = () => {
      apagar(); const log = panel.querySelector('.dict-log'); log.querySelectorAll('.ok').forEach(li => li.remove());
      if (log.children.length) { estado.textContent = 'Dictado detenido. Esto no se entendió:'; return; }
      panel.hidden = true; estado.textContent = ''; toast('Dictado detenido. Revise las notas antes de guardar.');
    };
    if (rec) return cerrar();
    panel.hidden = false; panel.querySelector('.dict-log').innerHTML = '';
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { estado.textContent = 'Este navegador no permite dictar por voz. Escriba las notas de corrido aquí abajo; funciona igual.'; panel.querySelector('[data-rapido]').focus(); return; }
    rec = new SR(); rec.lang = 'es-PE'; rec.continuous = true; rec.interimResults = true;
    rec.onresult = (e) => {
      let parcial = '';
      for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) volcar(t); else parcial += t; }
      oido.textContent = parcial;
    };
    rec.onerror = (e) => apagar(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'Falta el permiso del micrófono. Actívelo en el navegador o escriba las notas de corrido.' : 'No se pudo escuchar. Intente otra vez o escriba las notas de corrido.');
    rec.onend = () => { if (rec) cerrar(); };
    try { rec.start(); } catch (e) { return apagar('No se pudo iniciar el micrófono.'); }
    btn.setAttribute('aria-pressed', 'true'); btn.innerHTML = I.stop + '<span>Detener</span>';
    estado.textContent = 'Escuchando. Diga el apellido y la nota: «Pérez quince, Rojas dieciocho, Soto no presentó».';
  }

  /* ---------- Acciones ---------- */
  function error(form, msg) { const p = form.querySelector('.error'); if (p) { p.textContent = msg; p.hidden = !msg; if (msg) p.scrollIntoView({ block: 'center' }); } }
  const datos = (form) => Object.fromEntries(new FormData(form).entries());

  // Mientras se espera a la nube, el botón queda apagado para que no se pulse dos veces
  function ocupar(boton, promesa) { if (boton) boton.disabled = true; return Promise.resolve(promesa).finally(() => { if (boton && boton.isConnected) boton.disabled = false; }); }
  function salirSeguro(pregunta) {
    if (S.pendiente) return confirm('Hay cambios que todavía no se subieron a la nube (¿está sin internet?). Si cierra sesión ahora se pierden.\n\n¿Cerrar sesión de todos modos?');
    return pregunta ? confirm(pregunta) : true;
  }
  const FORMS = {
    async 'entrar-familia'(f, d) { const r = await S.entrarFamilia(d.usuario, d.clave); r.error ? error(f, r.error) : ir('/'); },
    async 'entrar-profesor'(f, d) { const r = await S.entrarProfesor(d.email, d.clave); r.error ? error(f, r.error) : ir('/salones'); },
    async 'admin-entrar'(f, d) { const r = await S.entrarAdmin(d.email, d.clave); r.error ? error(f, r.error) : ir(RA); },
    async 'admin-nuevo'(f, d) {
      if (!d.nombre.trim()) return error(f, 'Escriba el nombre del profesor.');
      d.email = d.email.trim().toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(d.email) && !/^[a-z0-9][a-z0-9._-]{2,}$/.test(d.email)) return error(f, 'El usuario va en minúsculas, sin espacios ni tildes. Ejemplo: juan.quispe');
      if ((d.clave || '').trim().length < 6) return error(f, 'La contraseña debe tener al menos 6 caracteres.');
      const r = await S.crearProfesor(d.nombre, d.email, d.clave.trim(), Number(d.meses)); if (r.error) return error(f, r.error);
      toast('Cuenta creada'); ir(RA + '/prof/' + r.id);
    },
    async 'clave'(f, d) {
      if (d.nueva.trim().length < 6) return error(f, 'La contraseña nueva debe tener al menos 6 caracteres.');
      const r = await (f.dataset.alumno ? S.cambiarClaveFamilia(f.dataset.alumno, d.actual, d.nueva) : S.cambiarClave(d.actual, d.nueva));
      if (r.error) return error(f, r.error);
      f.reset(); toast('Contraseña cambiada');
    },
    'aviso'(f, d) {
      if (d.tipo === '__otro') { const t = (d.tipoOtro || '').trim().replace(/\s+/g, ' '); if (!t) { error(f, 'Escriba qué es.'); f.elements.tipoOtro.focus(); return; } d.tipo = t.charAt(0).toUpperCase() + t.slice(1); }
      if (!d.nombre.trim()) { error(f, 'Escriba el tema.'); f.elements.nombre.focus(); return; }
      if (!d.fecha || d.fecha < S.hoy()) return error(f, 'Elija una fecha de hoy en adelante.');
      const n = S.crearAviso(f.dataset.salon, d, d.tipo + ' de ' + d.nombre.trim() + ' para el ' + fechaLarga(d.fecha));
      toast('Aviso enviado a ' + plural(n, 'familia', 'familias')); render();
    },
    'salon-nuevo'(f, d) {
      if (!d.nombre.trim()) return error(f, 'Escriba el nombre del curso.');
      if (d.tipoPeriodo === 'Trimestre' && d.actual === '4') return error(f, 'Con trimestres solo hay I, II y III.');
      const s = S.crearSalon(d.nombre, d); const n = S.agregarAlumnos(s.id, d.lista.split('\n'));
      toast('Curso creado' + (n ? ' con ' + plural(n, 'alumno', 'alumnos') : '')); ir('/salon/' + s.id + '/alumnos');
    },
    'temas'(f, d) { const n = S.guardarTemas(f.dataset.salon, d.lista.split('\n')); toast(n ? plural(n, 'tema guardado', 'temas guardados') : 'Lista de temas vacía'); ir('/salon/' + f.dataset.salon + '/actividad-nueva'); },
    'semanas'(f, d) {
      if (d.ini && d.fin && d.fin < d.ini) return error(f, 'La fecha en que termina debe ser posterior a la de inicio.');
      const caps = {}; f.querySelectorAll('select[data-tipo]').forEach(s => { if (Number(s.value)) caps[s.dataset.tipo] = Number(s.value); });
      const nuevo = S.agregarTipo(f.dataset.salon, d.nuevo); if (nuevo && Number(d.nuevoCap)) caps[nuevo] = Number(d.nuevoCap);
      S.guardarSemanas(f.dataset.salon, d.ini, d.fin, caps);
      if (nuevo) { toast('Se agregó ' + nuevo + '. Puede agregar otro.'); render(); } else { toast('Guardado'); ir('/salon/' + f.dataset.salon + '/notas'); }
    },
    'alumnos-nuevo'(f, d) {
      const n = S.agregarAlumnos(f.dataset.salon, d.lista.split('\n'));
      if (!n) return error(f, 'Escriba al menos un alumno.');
      toast(n === 1 ? 'Alumno agregado' : n + ' alumnos agregados'); ir('/salon/' + f.dataset.salon + '/alumnos');
    },
    'notas'(f, d) {
      if (d.tipo === '__otro') {
        const t = (d.tipoOtro || '').trim().replace(/\s+/g, ' ');
        if (!t) { error(f, 'Escriba qué tipo de actividad es.'); f.elements.tipoOtro.focus(); return; }
        d.tipo = t.charAt(0).toUpperCase() + t.slice(1);
      }
      if (!d.nombre.trim()) { error(f, 'Escriba el tema de la actividad.'); f.elements.nombre.focus(); return; }
      const mapa = {}; let mal = null;
      f.querySelectorAll('.fila-nota').forEach(li => {
        const np = li.querySelector('.np input').checked; const txt = li.querySelector('.in-nota').value.trim();
        const v = txt === '' ? null : Number(txt);
        if (!np && v !== null && (!Number.isInteger(v) || v < 0 || v > 20)) mal = mal || li;
        mapa[li.dataset.alumno] = { valor: np ? null : v, np };
      });
      if (mal) { const b = f.querySelector('[data-buscar]'); if (b) { b.value = ''; filtrar(b); } error(f, 'Hay una nota fuera de rango. Use números del 0 al 20.'); mal.querySelector('.in-nota').focus(); return; }
      let act;
      if (f.dataset.act) { S.editarActividad(f.dataset.act, d); act = S.actividad(f.dataset.act); } else act = S.crearActividad(f.dataset.salon, d);
      const n = S.guardarNotas(act.id, mapa); quitarBorrador(f);
      toast(n ? 'Notas guardadas. ' + plural(n, 'familia avisada', 'familias avisadas') : 'Notas guardadas'); ir('/salon/' + act.salonId + '/notas');
    },
    'asistencia'(f) {
      const mapa = {}; f.querySelectorAll('input[type=radio]:checked').forEach(i => { mapa[i.name.slice(3)] = i.value; });
      S.guardarAsistencia(f.dataset.salon, f.dataset.dia, mapa); toast('Asistencia guardada'); render();
    },
    'rubrica'(f) {
      const crits = [...f.querySelectorAll('.rub-crit')].map(x => [0, 1, 2, 3, 4].map(i => x.querySelector('[data-c="' + i + '"]').value.trim())).filter(c => c[0]);
      if (!crits.length) return error(f, 'Deje al menos un criterio con nombre.');
      S.guardarRubrica(f.dataset.tipo, crits); toast('Rúbrica guardada'); ir('/ajustes');
    },
    'ajustes'(f, d) {
      const e = { AD: Number(d.AD), A: Number(d.A), B: Number(d.B) };
      if (!d.nombre.trim()) return error(f, 'Escriba su nombre.');
      if (!(e.AD > e.A && e.A > e.B && e.B > 0 && e.AD <= 20)) return error(f, 'Las letras deben ir de mayor a menor: AD, luego A, luego B.');
      S.renombrarProfesor(d.nombre); S.guardarEscala(e); toast('Cambios guardados'); ir('/salones');
    },
    async 'hijo-agregar'(f, d) { const r = await S.agregarHijo(d.usuario, d.clave); r.error ? error(f, r.error) : ir('/hijo/' + r.id); }
  };
  const ACCIONES = {
    'demo-profesor'() { ir('/simular/profesor'); },
    'salir'() { if (salirSeguro()) { S.salir(); ir('/'); } },
    'copia-guardar'() { Hoja.descargar(new Blob([S.exportar()], { type: 'application/json' }), 'CREAPROFE Notas copia ' + S.hoyReal() + '.json'); toast('Copia guardada. Consérvela en un lugar seguro.'); },
    'rellenar'() { rellenar(); },
    'podio-cerrar'() { quitarPodio(); },
    'elegir-tema'(b) { const f = b.closest('form'); f.elements.nombre.value = b.textContent; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); error(f, ''); },
    'orden-informe'(b) { localStorage.setItem('notaclara.informe', b.dataset.v); render(); },
    'tec-cerrar'() { tecCerrar(); },
    'tec-sistema'() { tecOff = true; tecCerrar(); app.querySelectorAll('.in-nota').forEach(i => i.setAttribute('inputmode', 'numeric')); toast('Ahora se usa el teclado del equipo. Para volver, toque «0–20».'); },
    'borrador-no'(b) { quitarBorrador(b.closest('form')); render(); },
    'cambiar-curso'(b) { abrirCursos(b.dataset.id, b.dataset.sec); },
    'tec-volver'() { tecVolver(); },
    'rubrica-pdf'(b) {
      const f = b.closest('form'); const sel = f.querySelector('input[name=tipo]:checked'); let tipo = sel ? sel.value : ''; if (tipo === '__otro') tipo = f.tipoOtro.value.trim();
      descargarRubrica(tipo, f.nombre.value.trim(), S.salon(f.dataset.salon), f.fecha.value);
    },
    'rub-agregar'() { const c = app.querySelector('.rub-crits'); c.insertAdjacentHTML('beforeend', filaCriterio([])); c.lastElementChild.querySelector('input').focus(); },
    'rub-quitar'(b) { b.closest('.rub-crit').remove(); },
    'rub-original'(b) { S.guardarRubrica(b.dataset.tipo, null); toast('Rúbrica original restaurada'); render(); },
    'cuantos-dados'(b) { if (lanzando) return; localStorage.setItem('notaclara.dados', b.dataset.v); const c = app.querySelector('.dados'); c.innerHTML = caraDado(5) + (b.dataset.v === '2' ? caraDado(2) : ''); b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); app.querySelector('.dado-suma').textContent = 'Toque «Lanzar»'; },
    'lanzar'() {
      if (lanzando) return; Sonido.preparar(); const c = app.querySelector('.dados'); const n = cuantosDados(); const azar = () => 1 + Math.floor(Math.random() * 6);
      const poner = () => { const v = Array.from({ length: n }, azar); c.innerHTML = v.map(caraDado).join(''); return v; };
      const fin = () => { lanzando = false; if (!document.body.contains(c)) return; c.classList.remove('rodando'); const v = poner(); app.querySelector('.dado-suma').textContent = n === 2 ? v[0] + ' + ' + v[1] + ' = ' + (v[0] + v[1]) : 'Salió el ' + v[0]; Sonido.salida(); };
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return fin();
      lanzando = true; c.classList.add('rodando'); app.querySelector('.dado-suma').textContent = '…'; let k = 0;
      const paso = () => { if (!document.body.contains(c)) { lanzando = false; return; } if (++k > 9) return fin(); poner(); Sonido.tic(); setTimeout(paso, 60 + k * 14); }; paso();
    },
    'tempo-ir'() {
      Sonido.preparar();
      if (tempo.al) { pararAlarma(); return pintarTempo(); }
      if (tempo.iv) { pausarTempo(); return pintarTempo(); }
      if (tempo.queda <= 0) tempo.queda = tempo.total;
      tempo.fin = Date.now() + tempo.queda * 1000;
      tempo.iv = setInterval(() => { tempo.queda = Math.max(0, (tempo.fin - Date.now()) / 1000); if (tempo.queda <= 0) { clearInterval(tempo.iv); tempo.iv = 0; sonarAlarma(); } pintarTempo(); }, 200);
      pintarTempo();
    },
    'tempo-reset'() { pararAlarma(); pausarTempo(); tempo.queda = tempo.total; pintarTempo(); },
    'tempo-min'(b) { pararAlarma(); pausarTempo(); tempo.total = tempo.queda = Number(b.dataset.v) * 60; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); pintarTempo(); },
    'tempo-mas'(b) { pararAlarma(); const d = Number(b.dataset.v); const era = !!tempo.iv; tempo.queda = Math.max(0, (era ? (tempo.fin - Date.now()) / 1000 : tempo.queda) + d); tempo.total = Math.max(30, tempo.total + d, tempo.queda); if (era) tempo.fin = Date.now() + tempo.queda * 1000; app.querySelectorAll('.tp-min button').forEach(x => x.setAttribute('aria-pressed', tempo.total === Number(x.dataset.v) * 60)); pintarTempo(); },
    'gana-patos'(b) { if (corriendo) return; localStorage.setItem('notaclara.patos.gana', b.dataset.v); document.querySelector('.escena').innerHTML = escena(b.dataset.id); },
    'ruido'(b) { ruidoActivo() ? pararRuido(true) : empezarRuido(); },
    'ruido-cero'() { ruido.veces = 0; ruido.record = 0; ruido.calma = performance.now(); ['.rm-veces', '0', '.rm-record', '0:00', '.rm-calma', '0:00'].forEach((x, i, l) => { if (i % 2 === 0) { const c = app.querySelector(x); if (c) c.textContent = l[i + 1]; } }); },
    'dura-patos'(b) { if (corriendo) return; localStorage.setItem('notaclara.patos', b.dataset.v); b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); },
    'completa'(b) { ponerCompleta(b.getAttribute('aria-pressed') !== 'true'); },
    'borrar-prof'(b) {
      const p = S.profesor(b.dataset.id); const d = S.datosProfesor(p.id);
      if (!confirm('Se eliminará la cuenta de ' + p.nombre + ' (' + S.usuarioDe(p) + ') con ' + plural(d.salones, 'curso', 'cursos') + ' y ' + plural(d.alumnos, 'alumno', 'alumnos') + ', sus notas y los accesos de las familias.\n\nNo se puede deshacer. ¿Eliminar?')) return;
      ocupar(b, S.borrarProfesor(p.id)).then(r => { if (r && r.error) return toast(r.error); toast('Cuenta eliminada'); ir(RA); });
    },
    'renovar'(b) {
      const m = Number(b.dataset.m);
      if (m === -1 && !confirm('El profesor y sus familias dejarán de poder entrar desde ahora. ¿Terminar el acceso?')) return;
      ocupar(b, S.renovarProfesor(b.dataset.id, m)).then(r => { toast(r && r.error ? r.error : m === -1 ? 'Acceso terminado' : m === 0 ? 'Acceso sin límite' : 'Acceso renovado'); render(); });
    },
    'ojo'(b) { const i = b.parentNode.querySelector('input'); const ver = i.type === 'password'; i.type = ver ? 'text' : 'password'; b.setAttribute('aria-pressed', ver); b.setAttribute('aria-label', ver ? 'Ocultar contraseña' : 'Mostrar contraseña'); i.focus(); },
    'salir-barra'() { if (salirSeguro('¿Cerrar sesión?')) { S.salir(); ir('/'); } },
    'tema'(b) { localStorage.setItem('notaclara.tema', b.dataset.v); document.documentElement.dataset.tema = b.dataset.v; render(); },
    'cerrar-noti'(b) { b.closest('.noti').classList.add('fuera'); },
    'copiar-prof'(b) { (navigator.clipboard ? navigator.clipboard.writeText(mensajeProfesor(S.profesor(b.dataset.id))) : Promise.reject()).then(() => toast('Mensaje copiado'), () => toast('No se pudo copiar. Use el botón de WhatsApp.')); },
    'clave-prof'(b) {
      if (!confirm('La contraseña actual del profesor dejará de funcionar. Sus cursos, notas y accesos de familias se conservan. ¿Reiniciarla?')) return;
      ocupar(b, S.claveProfesor(b.dataset.id)).then(r => {
        toast(r && r.error ? r.error : r && r.correo ? 'El profesor ya había cambiado su contraseña. Le enviamos un correo para que cree otra.' : 'Contraseña reiniciada. Envíele la nueva al profesor.');
        if (r && r.id) ir(RA + '/prof/' + r.id); else render();
      });
    },
    'activar-prof'(b) { const si = b.dataset.v === '1'; if (si || confirm('El profesor no podrá entrar hasta que reactive la cuenta. ¿Suspender?')) { ocupar(b, S.activarProfesor(b.dataset.id, si)).then(r => { toast(r && r.error ? r.error : si ? 'Cuenta reactivada' : 'Cuenta suspendida'); render(); }); } },
    'excel'(b) {
      if (b.dataset.modo) localStorage.setItem('notaclara.excel', b.dataset.modo);
      const porSem = localStorage.getItem('notaclara.excel') !== 'bruto';
      const salon = S.salon(b.dataset.id); const als = S.alumnos(salon.id); const todas = S.actividades(salon.id, true).slice().reverse(); const hojas = [];
      for (let per = 1; per <= (salon.periodos || 4); per++) {
        const acts = todas.filter(a => (a.periodo || 1) === per); if (!acts.length) continue;
        const capO = (a) => S.capDe(salon.id, a.tipo) || 9;
        if (porSem) acts.sort((x, y) => S.semanaDe(x) - S.semanaDe(y) || capO(x) - capO(y) || x.fecha.localeCompare(y.fecha));
        const dm = (iso) => iso.slice(8, 10) + '/' + iso.slice(5, 7);
        const unir = []; if (porSem) { let ini = 0; acts.forEach((a, i) => { if (i + 1 === acts.length || S.semanaDe(acts[i + 1]) !== S.semanaDe(a)) { if (i > ini) unir.push([0, ini + 2, i + 2]); ini = i + 1; } }); }
        const filas = (porSem ? [['', 'Semana'].concat(acts.map((a, i) => i && S.semanaDe(acts[i - 1]) === S.semanaDe(a) ? '' : 'SEMANA ' + S.semanaDe(a))), ['', 'Capacidad'].concat(acts.map(a => S.capDe(salon.id, a.tipo) ? 'C' + S.capDe(salon.id, a.tipo) : ''))] : []).concat([['', 'Fecha'].concat(acts.map(a => dm(a.fecha))), ['', 'Tipo'].concat(acts.map(a => a.tipo)),
          ['N°', 'Apellidos y nombres / Tema'].concat(acts.map(a => a.nombre), ['Promedio', 'Letra'])]);
        als.forEach((a, i) => { const p = promDe(acts, a.id); filas.push([i + 1, a.nombre].concat(acts.map(act => celda(act, a.id)), [p === null ? '' : Math.round(p * 10) / 10, S.letra(p) || ''])); });
        hojas.push({ nombre: 'Notas ' + perNombre(salon, per), filas, unir, altos: porSem ? { 3: 34 } : { 1: 34 }, cab: porSem ? 5 : 3, vertical: porSem ? 4 : 2, alto: Math.round(Math.min(200, Math.max(90, acts.reduce((m, a) => Math.max(m, a.nombre.length), 8) * 4.2))), anchos: [5, 34].concat(acts.map(() => 11), [9, 7]) });
      }
      const dias = S.asistenciaSalon(salon.id); const fechas = Object.keys(dias).sort();
      const asis = [['N°', 'Apellidos y nombres'].concat(fechas.map(fecha), ['Faltas', 'Tardanzas', 'Justificadas'])];
      als.forEach((a, i) => { const r = S.asistenciaAlumno(a.id); asis.push([i + 1, a.nombre].concat(fechas.map(f => dias[f][a.id] || ''), [r.F, r.T, r.J])); });
      hojas.push({ nombre: 'Asistencia', filas: asis, anchos: [5, 34].concat(fechas.map(() => 9), [9, 11, 13]) });
      Hoja.descargar(Hoja.escribir(hojas), 'CREAPROFE Notas - ' + salon.nombre.replace(/[\\/:*?"<>|·]+/g, ' ').replace(/\s+/g, ' ').trim() + '.xlsx'); toast('Excel descargado');
    },
    'imprimir'() { window.print(); },
    'orden'(b) { orden = b.dataset.v; render(); },
    'borrar-aviso'(b) { if (confirm('¿Quitar este aviso? Las familias dejarán de verlo.')) { S.borrarAviso(b.dataset.id); render(); } },
    'modo-sorteo'(b) {
      if (corriendo) return; modoSorteo = b.dataset.v;
      b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
      document.querySelector('.sorteo-cuerpo').innerHTML = sorteoCuerpo(b.dataset.id);
    },
    'sorteo-reiniciar'(b) { if (corriendo) return; delete bolsa[b.dataset.id]; delete fuera[b.dataset.id]; document.querySelector('.sorteo-cuerpo').innerHTML = sorteoCuerpo(b.dataset.id); },
    'invitar'(b) {
      if (corriendo) return; const id = b.dataset.id; const inp = b.parentNode.querySelector('input'); const nombre = inp.value.trim().replace(/\s+/g, ' '); if (!nombre) return inp.focus();
      const x = { id: 'inv-' + Date.now() + '-' + Math.floor(Math.random() * 1000), nombre }; (invitados[id] || (invitados[id] = [])).push(x); if (bolsa[id]) bolsa[id].push(x.id);
      document.querySelector('.sorteo-cuerpo').innerHTML = sorteoCuerpo(id); const d = document.querySelector('.quienes'); d.open = true; d.querySelector('input').focus();
    },
    'participa'(b) {
      if (corriendo) return; const id = b.dataset.id; const al = b.dataset.al; const f = fuera[id] || (fuera[id] = new Set());
      if (f.has(al)) { f.delete(al); if (bolsa[id] && !bolsa[id].includes(al)) bolsa[id].push(al); }
      else { f.add(al); if (bolsa[id]) bolsa[id] = bolsa[id].filter(x => x !== al); }
      b.setAttribute('aria-pressed', !f.has(al)); b.closest('details').querySelector('summary').textContent = textoQuienes(id);
      document.querySelector('.escena').innerHTML = escena(id);
    },
    'sonido'(b) { Sonido.cambiar(); b.outerHTML = botonSonido(); },
    'sortear'(b) { Sonido.preparar(); const q = restantes(b.dataset.id); if (!q.length) return; anunciar(b.dataset.id, q[Math.floor(Math.random() * q.length)]); },
    'girar'(b) {
      if (corriendo) return; const id = b.dataset.id; const caja = document.querySelector('.escena');
      if (caja.querySelector('.sorteo.gano')) caja.innerHTML = escena(id);
      const q = restantes(id).slice(); if (!q.length) return; const w = Math.floor(Math.random() * q.length); const paso = 360 / q.length;
      const rueda = caja.querySelector('.rueda'); const fin = () => { corriendo = false; const ru = caja.querySelector('.ruleta'); if (ru) ru.classList.remove('girando'); anunciar(id, q[w]); const bt = caja.querySelector('[data-action=girar]'); if (bt) bt.disabled = false; };
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) { rueda.style.transform = 'rotate(' + (360 - (w + .5) * paso) + 'deg)'; return fin(); }
      corriendo = true; caja.querySelector('.ruleta').classList.add('girando'); caja.querySelector('[data-action=girar]').disabled = true; caja.querySelector('.sorteo-nom').textContent = 'Girando…';
      const giro = 360 * 6 - (w + .5) * paso + (Math.random() - .5) * paso * .7;
      requestAnimationFrame(() => { rueda.style.transition = 'transform 4.4s cubic-bezier(.12,.62,.08,1)'; rueda.style.transform = 'rotate(' + giro + 'deg)'; });
      // tic-tic que se va frenando junto con la ruleta
      Sonido.salida(); let espera = 70; const tic = () => { if (!corriendo || !document.body.contains(rueda)) return; Sonido.tic(); espera *= 1.09; if (espera < 520) setTimeout(tic, espera); }; setTimeout(tic, 380);
      setTimeout(fin, 4500);
    },
    'carrera'(b) {
      if (corriendo) return; const id = b.dataset.id; const caja = document.querySelector('.escena'); quitarPodio();
      if (caja.querySelector('.sorteo.gano')) caja.innerHTML = escena(id);
      const carriles = [...caja.querySelectorAll('.carril')]; if (!carriles.length) return;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches || carriles.length === 1) { const c = carriles[Math.floor(Math.random() * carriles.length)]; c.classList.add('gana'); return anunciar(id, c.dataset.al); }
      corriendo = true; caja.querySelector('[data-action=carrera]').disabled = true; caja.querySelector('.sorteo-nom').textContent = ganaUltimo() ? '¡Gana el último en llegar!' : '¡Vamos, patitos!'; caja.querySelector('.rio').classList.add('en-carrera');
      const pista = carriles[0].querySelector('.pista'); const ultimo = ganaUltimo(); let llegados = 0;
      const meta = pista.clientWidth - (carriles[0].querySelector('.nada').offsetWidth || 36) - 2; const base = meta / (duraPatos() * 1.3) * (ultimo ? 1.8 : 1);
      const pTurbo = .5 / (carriles.length * Math.max(4, duraPatos() * 1.5)); // más o menos un turbo cada dos carreras
      const ps = carriles.map((c, i) => ({ c, i, el: c.querySelector('.nada'), x: 0, v: base, cambio: 0, hasta: 0 })); let antes = performance.now(); let plop = antes + 400; Sonido.salida();
      const t0 = antes; let anunciado = false; caja.querySelectorAll('.rio-ganador').forEach(x => x.remove());
      // Percances al azar para que la carrera sea divertida: dormirse, desmayarse, frenar o empujar al de al lado
      const globo = (p, cls, emo, ms, t, frena) => { p.hasta = t + ms; if (frena) { p.v = 0; p.cambio = p.hasta; } p.el.className = 'nada ' + cls; p.el.dataset.e = emo; };
      const percance = (p, t) => {
        const r = Math.random();
        if (r < .34) { globo(p, 'duerme', '💤', 1300 + Math.random() * 1300, t, true); Sonido.ronquido(); }
        else if (r < .58) { globo(p, 'desmayo', '💫', 1100 + Math.random() * 900, t, true); Sonido.mareo(); }
        else if (r < .74) globo(p, 'para', '❓', 600 + Math.random() * 700, t, true);
        else {
          const o = [ps[p.i - 1], ps[p.i + 1]].filter(q => q && !q.hasta && q.x < meta * .85 && Math.abs(q.x - p.x) < meta * .14)[0];
          if (!o) return globo(p, 'para', '❓', 500 + Math.random() * 500, t, true);
          o.x = Math.max(0, o.x - meta * .05); globo(o, 'golpe', '💥', 900, t, true); globo(p, 'pega', '😤', 600, t, false); Sonido.golpe();
        }
      };
      const paso = (t) => {
        if (!document.body.contains(pista)) { corriendo = false; return; }
        const dt = Math.min(1000, t - antes) / 1000; antes = t; let gana = null;
        ps.forEach(p => {
          if (p.hasta && t > p.hasta) { p.hasta = 0; p.el.className = 'nada'; delete p.el.dataset.e; }
          if (t > p.cambio) { p.v = base * (anunciado ? 2.4 + Math.random() * 1.6 : .35 + Math.random() * 1.5); p.cambio = t + 350 + Math.random() * 600; if (!anunciado && !p.hasta && !p.fin && t - t0 > 900 && p.x < meta * .8) { const r = Math.random(); if (r < .07) percance(p, t); else if (r < .07 + pTurbo) { p.v = base * 3.4; p.cambio = t + 950; globo(p, 'turbo', '💨', 950, t, false); Sonido.pedo(); } } }
          p.x = Math.min(meta, p.x + p.v * dt); p.el.style.transform = 'translateX(' + p.x.toFixed(1) + 'px)';
          if (p.x >= meta && !p.fin) { p.fin = ++llegados; p.c.querySelector('.pista').insertAdjacentHTML('beforeend', '<b class="puesto puesto-' + Math.min(p.fin, 4) + '">' + p.fin + '</b>'); if (!ultimo) { if (!gana) gana = p; } else { p.c.classList.add('llego'); if (llegados === ps.length) gana = p; } } });
        if (gana && !anunciado) {
          anunciado = true; gana.c.classList.remove('llego'); gana.c.classList.add('gana'); anunciar(id, gana.c.dataset.al);
          // ya hay ganador: los demás terminan rápido para que se vea el orden de llegada completo
          ps.forEach(p => { p.hasta = 0; p.cambio = 0; p.el.className = 'nada'; delete p.el.dataset.e; });
          caja.querySelector('.rio').insertAdjacentHTML('beforeend', '<div class="rio-ganador"><small>' + (ultimo ? '¡Llegó último y ganó!' : '¡Ganó!') + '</small><b>' + esc(nomDe(gana.c.dataset.al)) + '</b></div>');
        }
        if (llegados < ps.length) { if (t > plop) { Sonido.chapoteo(); plop = t + 170 + Math.random() * 260; } return requestAnimationFrame(paso); }
        corriendo = false; caja.querySelector('.rio').classList.remove('en-carrera');
        const bt = caja.querySelector('[data-action=carrera]'); if (bt) { bt.disabled = false; bt.lastChild.textContent = ' Otra carrera'; }
        const orden = ps.slice().sort((x, y) => ultimo ? y.fin - x.fin : x.fin - y.fin).slice(0, 3).map(p => p.c.querySelector('.carril-nom').textContent);
        setTimeout(() => { if (document.body.contains(pista) && !corriendo) podio(caja.closest('.sorteo-zona'), orden); }, 900);
      };
      requestAnimationFrame(paso);
    },
    'grupos'(b) {
      const n = Number(b.dataset.n); const als = S.alumnos(b.dataset.id).map(a => a.nombre);
      for (let i = als.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = als[i]; als[i] = als[j]; als[j] = t; }
      const gs = []; for (let i = 0; i < als.length; i += n) gs.push(als.slice(i, i + n));
      if (gs.length > 1 && gs[gs.length - 1].length === 1) gs[gs.length - 2].push(gs.pop()[0]);
      b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
      const caja = document.querySelector('.grupos'); grupoTexto = gs.map((g, i) => 'Grupo ' + (i + 1) + ':\n' + g.map(x => '• ' + x).join('\n')).join('\n\n');
      caja.innerHTML = gs.map((g, i) => '<div class="grupo" style="animation-delay:' + (i * 50) + 'ms"><strong>Grupo ' + (i + 1) + '</strong><ul>' + g.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>').join('') +
        '<button class="btn btn-sec" data-action="copiar-grupos">' + I.copy + ' Copiar grupos</button><p class="ayuda">Toque otra vez el número para mezclar de nuevo.</p>';
    },
    'copiar-grupos'() { if (navigator.clipboard) navigator.clipboard.writeText(grupoTexto).then(() => toast('Grupos copiados'), () => toast('No se pudo copiar')); },
    'plantilla'() {
      Hoja.descargar(Hoja.escribir([{ nombre: 'Alumnos', filas: [['N°', 'Apellidos', 'Nombres'], [1, 'Pérez Quispe', 'Luis'], [2, 'Rojas Vargas', 'Ana']], anchos: [5, 30, 26] }]), 'CREAPROFE Notas - formato de alumnos.xlsx');
      toast('Formato descargado. Borre los ejemplos y llene su lista.');
    },
    'periodo'(b) { S.verPeriodo(b.dataset.salon, b.dataset.v); render(); },
    'fijar-periodo'(b) { const s = S.salon(b.dataset.salon); if (confirm('Desde ahora las notas nuevas irán al ' + perNombre(s, Number(b.dataset.v)) + ' y las familias verán ese periodo al entrar. ¿Continuar?')) { S.fijarPeriodo(s.id, b.dataset.v); toast(perNombre(s, Number(b.dataset.v)) + ' iniciado'); render(); } },
    'dictar'(b) { dictar(b); },
    'copiar-acceso'(b) {
      const t = mensajeAcceso(S.alumno(b.dataset.id));
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Mensaje copiado'), () => toast('No se pudo copiar. Use el botón de WhatsApp.'));
    },
    'nueva-clave'(b) { if (confirm('La contraseña actual dejará de funcionar. ¿Crear una nueva?')) { ocupar(b, S.nuevaClave(b.dataset.id)).then(r => { toast(r && r.error ? 'No se pudo cambiar. Revise su conexión e inténtelo otra vez.' : 'Contraseña nueva creada'); render(); }); } },
    'borrar-alumno'(b) { const a = S.alumno(b.dataset.id); if (confirm('Se borrarán las notas y la asistencia de ' + a.nombre + '. ¿Retirar del salón?')) { S.borrarAlumno(a.id); ir('/salon/' + a.salonId + '/alumnos'); } },
    'borrar-actividad'(b) { const a = S.actividad(b.dataset.id); if (confirm('Se borrarán todas las notas de «' + a.nombre + '». ¿Eliminar?')) { S.borrarActividad(a.id); ir('/salon/' + a.salonId + '/notas'); } }
  };

  /* ---------- Bingo (vive en bingo.js) ---------- */
  const Bingo = window.Bingo({ enPrueba, S, I, app, esc, barra, campo, toast, ir, error, plural, confeti, Sonido, botonSonido, botonCompleta, PDF_AN });
  Object.assign(ACCIONES, Bingo.acciones); Object.assign(FORMS, Bingo.formularios);
  /* ---------- ¿Quieres ser millonario? (vive en millon.js) ---------- */
  const Millon = window.Millon({ S, I, app, esc, barra, toast, ir, plural, confeti, Sonido, botonSonido, botonCompleta, leer: Bingo.leer, callarVoz: Bingo.callar });
  Object.assign(ACCIONES, Millon.acciones);

  document.addEventListener('submit', e => {
    const f = e.target.closest('form[data-form]'); if (!f) return;
    e.preventDefault(); error(f, ''); const b = f.querySelector('[type=submit]'); if (b && b.disabled) return;
    if (['salon-nuevo', 'alumnos-nuevo'].includes(f.dataset.form) && enPrueba()) return error(f, PRUEBA_NO + '.');
    const r = FORMS[f.dataset.form](f, datos(f));
    if (r && r.then) ocupar(b, r).catch(() => error(f, 'No se pudo completar. Inténtelo otra vez.'));
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-action]'); if (b && ['invitar', 'borrar-alumno', 'nueva-clave', 'copiar-acceso'].includes(b.dataset.action) && enPrueba()) return toast(PRUEBA_NO);
    if (b && ACCIONES[b.dataset.action]) ACCIONES[b.dataset.action](b);
    const k = e.target.closest('[data-tec]'); if (k) return tecPulsar(k.dataset.tec);
    const li = e.target.closest('.fila-nota'); if (li && !e.target.closest('.np')) tecAbrir(li);
  });
  document.addEventListener('focusin', e => { const t = e.target; if (t.classList && t.classList.contains('in-nota')) { const li = t.closest('.fila-nota'); if (!li.classList.contains('tec-activa')) tecAbrir(li); } });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.name === 'tipo' || t.name === 'tipoOtro') { const c = t.form && t.form.querySelector('.rubrica-cont'); if (c) { const sel = t.form.querySelector('input[name=tipo]:checked'); c.innerHTML = cajaRubrica(sel && sel.value !== '__otro' ? sel.value : t.form.tipoOtro.value.trim()); } }
    if (t.dataset.change === 'dia-asistencia' && t.value) ir('/salon/' + t.dataset.salon + '/asistencia/' + t.value);
    if (t.dataset.change === 'copia-restaurar' && t.files[0]) {
      const f = t.files[0]; t.value = '';
      f.text().then(txt => {
        const r = S.revisarCopia(txt); if (r.error) return toast(r.error);
        if (!confirm('La copia es del ' + r.fecha + ' y tiene ' + plural(r.salones, 'curso', 'cursos') + ' y ' + plural(r.alumnos, 'alumno', 'alumnos') + '.\n\nAl restaurarla se reemplaza TODO lo que hay ahora en este dispositivo. ¿Continuar?')) return;
        if (enPrueba()) return toast(PRUEBA_NO); S.importar(txt); toast('Copia restaurada'); ir('/');
      }, () => toast('No se pudo leer el archivo.'));
      return;
    }
    if (t.dataset.change === 'excel-alumnos' && t.files[0]) {
      const area = t.closest('form').elements.lista; const f = t.closest('form');
      Hoja.leer(t.files[0]).then(filas => {
        const ns = Hoja.nombres(filas);
        if (!ns.length) return error(f, 'No encontré nombres en ese archivo. Revise que tenga una columna con los alumnos.');
        error(f, ''); area.value = (area.value.trim() ? area.value.trim() + '\n' : '') + ns.join('\n'); area.dispatchEvent(new Event('input', { bubbles: true })); toast(plural(ns.length, 'alumno encontrado', 'alumnos encontrados') + '. Revise y guarde.');
      }).catch(() => error(f, 'No se pudo leer el archivo. Guárdelo como Excel (.xlsx) o pegue la lista aquí abajo.'));
      t.value = '';
    }
    if (t.name === 'tipo' && t.form.elements.tipoOtro) { const c = t.form.querySelector('.campo-otro'); c.hidden = t.value !== '__otro'; if (!c.hidden) t.form.elements.tipoOtro.focus(); }
    if (t.closest('.np')) { const inp = t.closest('.fila-nota').querySelector('.in-nota'); inp.disabled = t.checked; if (t.checked) inp.value = ''; contar(); }
  });
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.matches('[data-buscar]')) filtrar(t);
    if (t.matches('[data-ruido-limite]')) { localStorage.setItem('notaclara.ruido', t.value); const m = app.querySelector('.rm-arcos'); if (m) m.innerHTML = rmArcos(Number(t.value)); }
    if (t.closest('form[data-form=admin-nuevo]')) {
      const u = t.form.elements.email;
      if (t === u) u.dataset.tocado = '1';
      else if (t.name === 'nombre' && !u.dataset.tocado) u.value = t.value.replace(/^\s*prof(esora?|\.)?\s+/i, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9\s]/g, '').trim().split(/\s+/).slice(0, 2).join('.');
    }
    if (t.name === 'lista') { const c = t.form.querySelector('.cuenta-al'); if (c) c.textContent = plural(t.value.split('\n').filter(l => l.trim()).length, 'alumno', 'alumnos'); }
    if (t.matches('[data-relleno]')) topeNota(t);
    if (t.classList.contains('in-nota')) {
      topeNota(t); contar();
      if ((t.value.length === 2 || /^[3-9]$/.test(t.value)) && Number(t.value) <= 20) siguiente(t);
    }
  });
  document.addEventListener('paste', e => {
    const t = e.target; if (!t.classList || !t.classList.contains('in-nota')) return;
    const txt = (e.clipboardData || window.clipboardData).getData('text'); if (pegarColumna(t, txt)) e.preventDefault();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches && e.target.matches('[data-invitado]')) { e.preventDefault(); e.target.parentNode.querySelector('button').click(); } });
  document.addEventListener('keydown', e => {
    const t = e.target;
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && t.classList.contains('in-nota')) {
      const todos = Array.from(app.querySelectorAll('.fila-nota:not([hidden]) .in-nota:not(:disabled)')); const otro = todos[todos.indexOf(t) + (e.key === 'ArrowDown' ? 1 : -1)];
      if (otro) { e.preventDefault(); otro.focus(); otro.select(); } return;
    }
    if (e.key !== 'Enter') return;
    if (t.matches('[data-relleno]')) { e.preventDefault(); rellenar(); return; }
    if (t.classList.contains('in-nota')) { e.preventDefault(); siguiente(t); }
    else if (t.matches('[data-buscar]')) { e.preventDefault(); const p = app.querySelector('[data-filtrable] > li:not([hidden]) .in-nota:not(:disabled), [data-filtrable] > li:not([hidden]) a'); if (p) p.focus(); }
    else if (t.matches('[data-rapido]')) { e.preventDefault(); if (t.value.trim()) { volcar(t.value); t.value = ''; } }
    else if (t.name === 'nombre' && t.closest('form[data-form=notas]')) { e.preventDefault(); const b = app.querySelector('[data-buscar]'); if (b) b.focus(); }
  });
  window.addEventListener('hashchange', render);
  if (S.simulando) S.reiniciarSimulacion(); // la demostración siempre arranca igual
  render();

  /* ---------- Nube: aviso de guardado y puesta al día ---------- */
  const nubeEl = document.createElement('div'); nubeEl.className = 'nube-estado'; nubeEl.setAttribute('role', 'status'); nubeEl.hidden = true; document.body.appendChild(nubeEl);
  let nubeReloj;
  S.alEstado = (e) => {
    clearTimeout(nubeReloj); nubeEl.hidden = !e; nubeEl.dataset.e = e;
    nubeEl.textContent = e === 'subiendo' ? 'Guardando en la nube…' : e === 'ok' ? 'Guardado en la nube' : e === 'sin-red' ? 'Sin internet. Se subirá al volver la señal.' : e === 'error' ? 'No se pudo subir. Se reintentará.' : '';
    if (e === 'ok') nubeReloj = setTimeout(() => { nubeEl.hidden = true; }, 1800);
  };
  // Si llega algo nuevo de la nube se vuelve a pintar, salvo que la persona esté escribiendo
  S.alCambiar = () => { const a = document.activeElement; if (!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) render(); };
  let ultimaSinc = 0;
  const sincronizar = () => { if (Date.now() - ultimaSinc < 30000) return; ultimaSinc = Date.now(); S.sincronizar(); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sincronizar(); });
  window.addEventListener('online', () => { ultimaSinc = 0; sincronizar(); });
  sincronizar();
})();
