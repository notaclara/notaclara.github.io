/* CREAPROFE: Notas · capa de datos
   Todo se guarda primero en este dispositivo (localStorage), para que la app responda al
   instante y funcione sin señal. Las cuentas reales viven en la nube (ver nube.js): al
   guardar, lo del profesor se sube solo. Las cuentas de ejemplo y la simulación son locales. */
(function () {
  const KEY = 'notaclara.v5';
  const filtro = {}; // periodo que se está viendo en cada salón (no se guarda)
  const CATEGORIAS = ['Tarea', 'Exposición', 'Trabajo en clase', 'Actividad de refuerzo', 'Práctica calificada', 'Examen'];
  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  const hoy = () => {
    if (db && db.hoySim) return db.hoySim; // simulación: se finge otra fecha
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };
  const diasAtras = (n) => {
    const d = new Date(); d.setDate(d.getDate() - n);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };

  const vacio = () => ({
    admins: [], profesores: [], salones: [], alumnos: [], actividades: [],
    notas: {}, asistencia: {}, novedades: [], avisos: [],
    escala: { AD: 18, A: 14, B: 11 },
    rubricas: {},
    bingos: {}, // bingos hechos por el profesor y la configuración de cada juego
    sesion: null
  });

  const N = window.Nube; const DOMP = '@profesor.notaclara.app'; const DOM = '@familia.notaclara.app'; // las familias entran con usuario; por dentro es un correo
  let db, cambios = 0;
  function nuevoLocal() { db = vacio(); sembrar(); db.avisos.push({ id: 'demo-av-0', salonId: 'demo-salon', tipo: 'Práctica calificada', nombre: 'Ecuaciones', fecha: diasAtras(-3), creado: Date.now() }); return db; }
  try { db = JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { db = null; }
  if (!db) { nuevoLocal(); guardarLocal(); }
  if (!db.avisos) db.avisos = [];

  const profNube = () => !!(db.sesion && db.sesion.rol === 'profesor' && db.sesion.nube);
  function guardarLocal() { localStorage.setItem(KEY, JSON.stringify(db)); }
  // Guarda en el dispositivo al instante y, si la cuenta es de la nube, lo sube enseguida
  function guardar() { cambios++; if (profNube()) { db.pend = true; programar(); } guardarLocal(); }

  function limpiar(s) {
    return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '');
  }
  function crearUsuario(nombre) {
    // "Pérez Quispe, Luis" -> perez.luis.482
    const partes = nombre.split(',');
    const ape = limpiar((partes[0] || '').trim().split(/\s+/)[0] || 'familia');
    const nom = limpiar(((partes[1] || partes[0]).trim().split(/\s+/)[0]) || '');
    let u;
    do { u = ape + (nom && nom !== ape ? '.' + nom : '') + '.' + Math.floor(100 + Math.random() * 900); }
    while (db.alumnos.some(a => a.usuario === u));
    return u;
  }
  function crearClave() {
    const abc = 'abcdefghjkmnpqrstuvwxyz23456789'; // sin letras que se confunden
    let c = ''; for (let i = 0; i < 6; i++) c += abc[Math.floor(Math.random() * abc.length)];
    return c;
  }

  function sembrar() {
    const prof = { id: 'demo-prof', nombre: 'Prof. Rosa Mamani', email: 'profe@demo.pe', clave: 'demo123', activo: true };
    db.profesores.push(prof);
    const salon = { id: 'demo-salon', profesorId: prof.id, nombre: '3ro B · Matemática', periodos: 4, tipoPeriodo: 'Bimestre', actual: 2 };
    db.salones.push(salon);
    const nombres = [
      'Apaza Flores, Camila', 'Condori Ramos, Diego', 'Huanca Ticona, Valeria', 'Mamani Cruz, José',
      'Pérez Quispe, Luis', 'Rojas Vargas, Ana', 'Soto Medina, Mateo', 'Torres Chávez, Lucía'
    ];
    const als = nombres.map((n, i) => {
      const a = { id: 'demo-al-' + i, salonId: salon.id, nombre: n, usuario: '', clave: crearClave(), vistoAt: null };
      a.usuario = crearUsuario(n); db.alumnos.push(a); return a;
    });
    als[4].usuario = 'perez.luis.demo'; als[4].clave = 'demo123';
    const acts = [
      { nombre: 'Fracciones', tipo: 'Tarea', fecha: diasAtras(20), peso: 1, v: [17, 14, 19, 12, 13, 16, 15, 18] },
      { nombre: 'Problemas con fracciones', tipo: 'Trabajo en clase', fecha: diasAtras(17), peso: 1, v: [16, 13, 18, 14, 12, 17, 14, 19] },
      { nombre: 'Números decimales', tipo: 'Exposición', fecha: diasAtras(13), peso: 1, v: [15, 12, 20, 13, 11, 18, 16, 17] },
      { nombre: 'Decimales', tipo: 'Tarea', fecha: diasAtras(10), peso: 1, v: [18, 'np', 20, 14, 'np', 15, 13, 17] },
      { nombre: 'Operaciones combinadas', tipo: 'Práctica calificada', fecha: diasAtras(7), peso: 1, v: [15, 12, 18, 13, 9, 17, 14, 19] },
      { nombre: 'Repaso de decimales', tipo: 'Actividad de refuerzo', fecha: diasAtras(4), peso: 1, v: [null, 13, null, 14, 10, null, null, null] },
      { nombre: 'Porcentajes', tipo: 'Tarea', fecha: diasAtras(2), peso: 1, v: [17, 14, 19, 15, 'np', 16, 12, 18] },
      { nombre: 'Evaluación bimestral', tipo: 'Examen', fecha: diasAtras(1), peso: 1, v: [16, 11, 19, 12, 8, 16, 15, 18] }
    ];
    acts.forEach((x, k) => {
      const act = { id: 'demo-act-' + k, salonId: salon.id, nombre: x.nombre, tipo: x.tipo, fecha: x.fecha, peso: x.peso, periodo: k < 4 ? 1 : 2 };
      db.actividades.push(act); db.notas[act.id] = {};
      als.forEach((a, i) => {
        const v = x.v[i];
        db.notas[act.id][a.id] = v === 'np' ? { valor: null, np: true } : { valor: v, np: false };
        if (v === null) return;
        avisar(a.id, act, db.notas[act.id][a.id], x.fecha);
      });
    });
    db.asistencia[salon.id] = {};
    [6, 5, 4, 1].forEach((d, k) => {
      const f = diasAtras(d); const dia = {};
      als.forEach((a, i) => { dia[a.id] = 'P'; });
      if (k === 0) { dia[als[4].id] = 'F'; }
      if (k === 2) { dia[als[4].id] = 'T'; dia[als[1].id] = 'F'; }
      if (k === 3) { dia[als[3].id] = 'J'; }
      db.asistencia[salon.id][f] = dia;
      als.forEach(a => avisarAsistencia(a.id, dia[a.id], f));
    });
  }

  function avisar(alumnoId, act, n, fecha) {
    const que = act.tipo + ' «' + act.nombre + '»';
    if (n.np) nov(alumnoId, 'alerta', 'No presentó: ' + que, fecha, act.id);
    else if (n.valor !== null) nov(alumnoId, n.valor < db.escala.B ? 'alerta' : 'info', 'Nota de ' + que + ': ' + n.valor, fecha, act.id);
  }
  function avisarAsistencia(alumnoId, estado, fecha) {
    if (estado === 'F') nov(alumnoId, 'alerta', 'Faltó a clase', fecha);
    if (estado === 'T') nov(alumnoId, 'alerta', 'Llegó tarde a clase', fecha);
    if (estado === 'J') nov(alumnoId, 'info', 'Falta justificada', fecha);
  }
  function nov(alumnoId, tipo, texto, fecha, actId) {
    db.novedades.unshift({ id: uid(), alumnoId, actId: actId || null, tipo, texto, fecha: fecha || hoy(), creado: Date.now(), leida: false });
  }

  /* Simulación: un salón aparte con mes y medio de notas (2 por semana, diciembre y enero)
     y la fecha fingida al 15 de enero, para ver cómo se ve la app con el tiempo. */
  const CAPS = { 'Tarea': 1, 'Trabajo en clase': 2, 'Práctica calificada': 3 };
  const lunes = (iso) => { const p = iso.split('-').map(Number); const d = new Date(p[0], p[1] - 1, p[2]); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d; };
  const isoDe = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const SIM_CORREO = 'simulacion@demo.pe'; const SIM_FAMILIA = 'perez.luis.sim'; // cuentas de prueba que abren la simulación
  const esSim = (id) => String(id).indexOf('sim-salon') === 0;
  // Las cuentas de ejemplo no sirven para iniciar sesión: a la prueba solo se entra por su botón
  const deEjemplo = (x) => /^(demo|sim)/.test(x.id);
  function quitarSimulacion() {
    const ids = new Set(db.alumnos.filter(a => esSim(a.salonId)).map(a => a.id));
    db.actividades.filter(a => esSim(a.salonId)).forEach(a => { delete db.notas[a.id]; });
    db.actividades = db.actividades.filter(a => !esSim(a.salonId));
    db.alumnos = db.alumnos.filter(a => !esSim(a.salonId));
    db.salones = db.salones.filter(x => !esSim(x.id));
    db.avisos = db.avisos.filter(a => !esSim(a.salonId));
    db.novedades = db.novedades.filter(n => !ids.has(n.alumnoId));
    Object.keys(db.asistencia).filter(esSim).forEach(k => { delete db.asistencia[k]; }); delete db.hoySim;
    const bg = db.bingos || {}; // lo que se probó en la demostración tampoco se queda
    Object.keys(bg.cfg || {}).filter(esSim).forEach(k => { delete bg.cfg[k]; }); [bg.propios, bg.millon].forEach(m => Object.keys(m || {}).filter(k => m[k].sim).forEach(k => { delete m[k]; }));
  }
  /* Aulas de la simulación con notas variadas (siempre las mismas para todos) */
  function simularGrande() {
    simAula('sim-salon-2', 'sim2', '2do A · Comunicación', 20261201, SIM_NOMBRES_2, SIM_ACTS_2, ['Exposición', 'Mi libro del mes', '2027-01-21'], { base: 12, rango: 8, np: .02, falta: .02 }); // salón que va muy bien
    simAula('sim-salon-3', 'sim3', '5to A · Ciencia y Tecnología', 20270107, SIM_NOMBRES_3, SIM_ACTS_3, ['Práctica calificada', 'El sistema solar', '2027-01-20'], { base: 8, rango: 9, np: .1, falta: .08 }); // salón que necesita apoyo: notas bajas, tareas sin presentar y faltas
  }
  const SIM_NOMBRES_3 = ['Alanoca Pari, Renato', 'Ayala Torres, Camila', 'Bustamante Ríos, Fabián', 'Cárdenas Luna, Zoe', 'Ccori Huanca, Matías', 'Delgado Paz, Valeria', 'Espinoza Jara, Thiago', 'Fernández Colque, Abril',
    'Guzmán Roque, Santiago', 'Herrera Mayta, Luana', 'Jiménez Vera, Gabriel', 'Laura Chura, Micaela', 'Lozano Peña, Bruno', 'Machaca Turpo, Ivanna', 'Navarro Silva, Leonardo', 'Ochoa Rivas, Regina',
    'Paredes Yucra, Emilio', 'Quenta Marca, Ximena', 'Reyes Campos, Alonso', 'Salazar Ortega, Brianna', 'Ticona Arce, Maximiliano', 'Uscamayta León, Samantha', 'Yupanqui Soria, Nicolás'];
  const SIM_ACTS_3 = [['2026-12-01', 'Tarea', 'Los seres vivos'], ['2026-12-03', 'Trabajo en clase', 'Los seres vivos'], ['2026-12-08', 'Exposición', 'Los seres vivos'], ['2026-12-10', 'Tarea', 'Los ecosistemas'],
    ['2026-12-15', 'Práctica calificada', 'Los ecosistemas'], ['2026-12-17', 'Tarea', 'El ciclo del agua'], ['2026-12-22', 'Examen', 'Los seres vivos'], ['2026-12-29', 'Trabajo en clase', 'El ciclo del agua'],
    ['2027-01-05', 'Tarea', 'La materia'], ['2027-01-07', 'Exposición', 'Los ecosistemas'], ['2027-01-12', 'Trabajo en clase', 'La materia'], ['2027-01-14', 'Práctica calificada', 'La materia']];
  const SIM_NOMBRES_2 = ['Aguilar Ccama, Sofía', 'Arias Paredes, Thiago', 'Calderón Ruiz, Mía', 'Castillo Huamán, Gael', 'Chambi Nina, Luciana', 'Choque Limachi, Dylan', 'Cutipa Yapu, Valentina', 'Flores Catacora, Liam',
    'Gutiérrez Salas, Emma', 'Layme Coaquira, Adrián', 'León Zegarra, Ariana', 'Maquera Tapia, Sebastián', 'Mendoza Vilca, Isabella', 'Morales Quenta, Ian', 'Nina Poma, Camila', 'Ortiz Cáceres, Mathías',
    'Pari Ticona, Daniela', 'Quispe Alanoca, Fabricio', 'Ramos Llanos, Antonella', 'Rivera Escobar, Joaquín', 'Sánchez Loza, Kiara', 'Tintaya Mamani, Rodrigo', 'Vargas Pinto, Alessia', 'Velásquez Cruz, Benjamín', 'Zapana Condori, Nicole'];
  const SIM_ACTS_2 = [['2026-12-01', 'Tarea', 'El cuento'], ['2026-12-03', 'Trabajo en clase', 'El cuento'], ['2026-12-08', 'Exposición', 'La leyenda'], ['2026-12-10', 'Tarea', 'Ortografía'],
    ['2026-12-15', 'Práctica calificada', 'El cuento'], ['2026-12-17', 'Tarea', 'La leyenda'], ['2026-12-22', 'Examen', 'Ortografía'], ['2026-12-29', 'Trabajo en clase', 'La leyenda'],
    ['2027-01-05', 'Tarea', 'El texto instructivo'], ['2027-01-07', 'Exposición', 'El texto instructivo'], ['2027-01-12', 'Trabajo en clase', 'Ortografía'], ['2027-01-14', 'Práctica calificada', 'Ortografía']];
  // Alumnos que completan la primera aula (los 8 primeros tienen notas puestas a mano)
  const SIM_NOMBRES_1 = ['Aquino Rivera, Paola', 'Benavides Cano, Marco', 'Cáceres Loayza, Fernanda', 'Chura Apaza, Kevin', 'Díaz Montes, Alexa', 'Gómez Pacheco, Rafael', 'Ibáñez Coila, Jimena', 'Limache Suca, Piero',
    'Medina Zúñiga, Danna', 'Núñez Calla, Esteban', 'Ponce Arias, Milagros', 'Ramírez Tito, Jesús', 'Sucari Lupaca, Noemí', 'Valdivia Rojas, André', 'Yana Cutipa, Briana', 'Zeballos Neira, Franco'];
  function simExtras(salon, acts) {
    let sem = 20261215; const azar = () => { sem = (sem * 1103515245 + 12345) % 2147483648; return sem / 2147483648; };
    SIM_NOMBRES_1.forEach((n, j) => {
      const a = { id: 'sim-al-' + (8 + j), salonId: salon.id, nombre: n, usuario: 'sim.' + (8 + j), clave: 'demo123', vistoAt: null }; db.alumnos.push(a); const nivel = 9 + Math.round(azar() * 10);
      acts.forEach(act => { const np = azar() < (nivel < 12 ? .12 : .03); const v = Math.max(5, Math.min(20, nivel + Math.round((azar() - .5) * 6)));
        db.notas[act.id][a.id] = np ? { valor: null, np: true } : { valor: v, np: false }; avisar(a.id, act, db.notas[act.id][a.id], act.fecha);
        const r = azar(); if (db.asistencia[salon.id] && db.asistencia[salon.id][act.fecha]) db.asistencia[salon.id][act.fecha][a.id] = r < .04 ? 'F' : r < .08 ? 'T' : 'P'; });
    });
    // en la lista del registro los alumnos van por orden alfabético
    const mios = db.alumnos.filter(x => x.salonId === salon.id).sort((x, y) => x.nombre.localeCompare(y.nombre, 'es')); db.alumnos = db.alumnos.filter(x => x.salonId !== salon.id).concat(mios);
  }
  function simAula(salonId, pre, nombreSalon, semilla, nombres, acts, aviso, real) {
    let sem = semilla; const azar = () => { sem = (sem * 1103515245 + 12345) % 2147483648; return sem / 2147483648; };
    const salon = { id: salonId, profesorId: 'sim-prof', nombre: nombreSalon, periodos: 4, tipoPeriodo: 'Bimestre', actual: 1 };
    db.salones.push(salon);
    const nivel = nombres.map(() => real.base + Math.round(azar() * real.rango)); // nivel de cada alumno según la realidad del salón
    const als = nombres.map((n, i) => { const a = { id: pre + '-al-' + i, salonId: salon.id, nombre: n, usuario: pre + '.' + i, clave: 'demo123', vistoAt: null }; db.alumnos.push(a); return a; });
    db.asistencia[salon.id] = {};
    acts.forEach((x, k) => {
      const act = { id: pre + '-act-' + k, salonId: salon.id, nombre: x[2], tipo: x[1], fecha: x[0], peso: 1, periodo: 1 };
      db.actividades.push(act); db.notas[act.id] = {}; const dia = {};
      als.forEach((a, i) => {
        const np = azar() < (nivel[i] < 11 ? real.np : real.np / 5); const v = Math.max(5, Math.min(20, nivel[i] + Math.round((azar() - .5) * 7)));
        db.notas[act.id][a.id] = np ? { valor: null, np: true } : { valor: v, np: false }; avisar(a.id, act, db.notas[act.id][a.id], x[0]);
        const r = azar(); dia[a.id] = r < real.falta ? 'F' : r < real.falta * 2 ? 'T' : r < real.falta * 2 + .01 ? 'J' : 'P';
      });
      db.asistencia[salon.id][x[0]] = dia;
    });
    db.avisos.push({ id: pre + '-av', salonId: salon.id, tipo: aviso[0], nombre: aviso[1], fecha: aviso[2], creado: Date.now() });
  }
  function simular() {
    quitarSimulacion();
    if (!db.profesores.some(p => p.id === 'sim-prof')) db.profesores.push({ id: 'sim-prof', nombre: 'Prof. de simulación', email: SIM_CORREO, clave: 'demo123', activo: true });
    db.hoySim = '2027-01-15';
    const salon = { id: 'sim-salon', profesorId: 'sim-prof', nombre: '3ro B · Matemática', periodos: 4, tipoPeriodo: 'Bimestre', actual: 1 };
    db.salones.push(salon);
    const nombres = ['Apaza Flores, Camila', 'Condori Ramos, Diego', 'Huanca Ticona, Valeria', 'Mamani Cruz, José', 'Pérez Quispe, Luis', 'Rojas Vargas, Ana', 'Soto Medina, Mateo', 'Torres Chávez, Lucía'];
    const als = nombres.map((n, i) => { const a = { id: 'sim-al-' + i, salonId: salon.id, nombre: n, usuario: 'sim.' + i, clave: 'demo123', vistoAt: null }; db.alumnos.push(a); return a; });
    als[4].usuario = SIM_FAMILIA;
    const acts = [
      ['2026-12-01', 'Tarea', 'Fracciones', [17, 14, 19, 12, 13, 16, 15, 18]],
      ['2026-12-03', 'Trabajo en clase', 'Fracciones', [16, 13, 18, 14, 12, 17, 14, 19]],
      ['2026-12-08', 'Exposición', 'Fracciones', [15, 12, 20, 13, 11, 18, 16, 17]],
      ['2026-12-10', 'Tarea', 'Decimales', [18, 'np', 20, 14, 'np', 15, 13, 17]],
      ['2026-12-15', 'Práctica calificada', 'Fracciones', [15, 12, 18, 13, 9, 17, 14, 19]],
      ['2026-12-17', 'Tarea', 'Porcentajes', [17, 14, 19, 15, 10, 16, 12, 18]],
      ['2026-12-22', 'Examen', 'Decimales', [16, 11, 19, 12, 8, 16, 15, 18]],
      ['2026-12-29', 'Actividad de refuerzo', 'Decimales', [null, 13, null, 14, 11, null, null, null]],
      ['2027-01-05', 'Tarea', 'Regla de tres', [17, 13, 20, 14, 'np', 17, 14, 18]],
      ['2027-01-07', 'Trabajo en clase', 'Regla de tres', [16, 14, 19, 15, 12, 18, 13, 19]],
      ['2027-01-12', 'Exposición', 'Porcentajes', [18, 12, 20, 13, 11, 17, 15, 17]],
      ['2027-01-14', 'Práctica calificada', 'Porcentajes', [15, 13, 18, 14, 10, 16, 14, 20]]
    ];
    acts.forEach((x, k) => {
      const act = { id: 'sim-act-' + k, salonId: salon.id, nombre: x[2], tipo: x[1], fecha: x[0], peso: 1, periodo: 1 };
      db.actividades.push(act); db.notas[act.id] = {};
      als.forEach((a, i) => { const v = x[3][i]; db.notas[act.id][a.id] = v === 'np' ? { valor: null, np: true } : { valor: v, np: false }; if (v !== null) avisar(a.id, act, db.notas[act.id][a.id], x[0]); });
    });
    db.asistencia[salon.id] = {};
    ['2026-12-01', '2026-12-03', '2026-12-08', '2026-12-10', '2026-12-15', '2026-12-17', '2026-12-22', '2026-12-29', '2027-01-05', '2027-01-07', '2027-01-12', '2027-01-14'].forEach((f, k) => {
      const dia = {}; als.forEach(a => { dia[a.id] = 'P'; });
      if (k === 3 || k === 8) dia[als[4].id] = 'F';
      if (k === 5) { dia[als[4].id] = 'T'; dia[als[1].id] = 'F'; }
      if (k === 10) dia[als[3].id] = 'J';
      db.asistencia[salon.id][f] = dia;
    });
    db.avisos.push({ id: 'sim-av-0', salonId: salon.id, tipo: 'Examen', nombre: 'Evaluación de enero', fecha: '2027-01-19', creado: Date.now() });
    simExtras(salon, db.actividades.filter(x => x.salonId === salon.id));
    simularGrande(); guardar();
  }


  /* ================= Nube ================= */
  const ENV = 'notaclara.nube.env'; // huella de lo último que se subió de cada documento
  let enviado; try { enviado = JSON.parse(localStorage.getItem(ENV)) || {}; } catch (e) { enviado = {}; }
  const guardarEnv = () => localStorage.setItem(ENV, JSON.stringify(enviado));
  const huella = (t) => { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return t.length + ':' + h; };
  let estadoNube = '', reloj = null, subiendo = false, otra = false;
  function avisarEstado(e) { estadoNube = e; if (S.alEstado) S.alEstado(e); }
  function programar() { clearTimeout(reloj); reloj = setTimeout(subir, 700); }
  // Cuenta aproximada de lo que este profesor gasta hoy del plan gratuito (la ve el administrador)
  function contarUso(w, r) { const d = S.hoyReal(); if (!db.uso || db.uso.dia !== d) db.uso = { dia: d, w: 0, r: 0 }; db.uso.w += w; db.uso.r += r; }
  const ultimas = (lista, n) => lista.slice().sort((a, b) => b.creado - a.creado).slice(0, n);

  // Lo que le toca a la nube de un profesor: su ficha, un documento por curso y uno por alumno (el que lee la familia)
  function docsProfesor() {
    const uid = db.sesion.id; const p = S.profesor(uid); const docs = {};
    docs['profesores/' + uid] = { nombre: p.nombre, json: JSON.stringify({ escala: db.escala, rubricas: db.rubricas || {}, bingos: db.bingos || {}, salones: db.salones.length, alumnos: db.alumnos.length, uso: db.uso || null }) };
    db.salones.forEach(s => {
      const als = db.alumnos.filter(a => a.salonId === s.id);
      const acts = db.actividades.filter(a => a.salonId === s.id);
      const notas = {}; acts.forEach(a => { notas[a.id] = db.notas[a.id] || {}; });
      const avisos = db.avisos.filter(a => a.salonId === s.id); const asis = db.asistencia[s.id] || {};
      const novs = {}; als.forEach(a => { novs[a.id] = ultimas(db.novedades.filter(n => n.alumnoId === a.id), 60); });
      docs['salones/' + s.id] = { profesorId: uid, json: JSON.stringify({ salon: s, alumnos: als.map(a => Object.assign({}, a, { vistoAt: null })), actividades: acts, notas, asistencia: asis, avisos, novedades: [].concat.apply([], als.map(a => novs[a.id])) }) };
      als.forEach(a => {
        if (!a.famUid) return;
        const nn = {}; acts.forEach(x => { const n = (db.notas[x.id] || {})[a.id]; if (n) { nn[x.id] = {}; nn[x.id][a.id] = n; } });
        const aa = {}; Object.keys(asis).forEach(f => { const e = asis[f][a.id]; if (e) { aa[f] = {}; aa[f][a.id] = e; } });
        docs['familias/' + a.famUid] = { profesorId: uid, salonId: s.id, alumnoId: a.id, json: JSON.stringify({ profesor: { id: uid, nombre: p.nombre }, salon: s, alumno: { id: a.id, salonId: s.id, nombre: a.nombre, usuario: a.usuario }, actividades: acts, notas: nn, asistencia: aa, avisos, novedades: novs[a.id].map(n => Object.assign({}, n, { leida: false })), escala: db.escala }) };
      });
    });
    return docs;
  }

  async function subir() {
    if (!profNube()) return;
    if (subiendo) { otra = true; return; }
    subiendo = true; otra = false; avisarEstado('subiendo'); const ses = db.sesion;
    try {
      const t = await N.ficha(ses.nube.rt);
      // accesos de las familias que aún no existen
      for (const a of db.alumnos.filter(x => !x.famUid)) {
        for (let i = 0; i < 4 && !a.famUid; i++) {
          try { a.famUid = (await N.crear(a.usuario + DOM, a.clave)).uid; }
          catch (e) { if (/EMAIL_EXISTS/.test(e.codigo || '')) a.usuario = crearUsuario(a.nombre); else throw e; }
        }
        guardarLocal();
      }
      const docs = docsProfesor(); const hs = {}; Object.keys(docs).forEach(r => { hs[r] = huella(JSON.stringify(docs[r])); });
      const orden = (r) => r.indexOf('profesores/') === 0 ? 0 : r.indexOf('salones/') === 0 ? 1 : 2;
      const rutas = Object.keys(docs).filter(r => enviado[r] !== hs[r]).sort((a, b) => orden(a) - orden(b));
      for (let i = 0; i < rutas.length; i += 6) await Promise.all(rutas.slice(i, i + 6).map(r => N.escribir(t, r, docs[r]).then(() => { enviado[r] = hs[r]; })));
      let borrados = 0; for (const r of Object.keys(enviado).filter(x => !docs[x])) { await N.borrar(t, r); delete enviado[r]; borrados++; }
      guardarEnv(); if (db.sesion === ses) { contarUso(rutas.length + borrados, 0); guardarLocal(); }
      if (db.sesion === ses && !otra) { db.pend = false; guardarLocal(); }
      avisarEstado('ok');
    } catch (e) {
      guardarEnv(); avisarEstado(e && e.red ? 'sin-red' : 'error');
      clearTimeout(reloj); if (profNube()) reloj = setTimeout(subir, 20000);
    } finally { subiendo = false; if (otra && profNube()) programar(); }
  }

  // Trae de la nube lo del profesor (al entrar y al volver a abrir la app)
  async function bajar() {
    if (!profNube() || db.pend || subiendo) return;
    const ses = db.sesion, uid = ses.id, marca = cambios;
    const t = await N.ficha(ses.nube.rt);
    const p = await N.leer(t, 'profesores/' + uid);
    if (!p || p.activo === false || vencido(p)) { S.salir(); if (S.alCambiar) S.alCambiar(); return; }
    const r = await Promise.all([N.buscar(t, 'salones', 'profesorId', uid), N.buscar(t, 'familias', 'profesorId', uid)]);
    if (marca !== cambios || db.sesion !== ses) return; // se editó algo mientras bajaba: manda lo local
    const foto = () => JSON.stringify([db.profesores, db.salones, db.alumnos, db.actividades, db.notas, db.asistencia, db.avisos, db.escala, db.rubricas || {}, db.bingos || {}]);
    const antes = foto(); const n = vacio(); n.sesion = ses;
    n.profesores = [{ id: uid, nombre: p.nombre, email: p.email, activo: true, vence: p.vence || 0 }];
    try { const x = JSON.parse(p.json || '{}'); if (x.escala) n.escala = x.escala; if (x.rubricas) n.rubricas = x.rubricas; if (x.bingos) n.bingos = x.bingos; if (x.uso) n.uso = x.uso; } catch (e) { /* ficha sin datos todavía */ }
    r[0].forEach(d => {
      let j; try { j = JSON.parse(d.json); } catch (e) { return; }
      n.salones.push(j.salon); (j.alumnos || []).forEach(a => n.alumnos.push(a)); (j.actividades || []).forEach(a => n.actividades.push(a));
      Object.assign(n.notas, j.notas || {}); n.asistencia[j.salon.id] = j.asistencia || {};
      (j.avisos || []).forEach(a => n.avisos.push(a)); (j.novedades || []).forEach(a => n.novedades.push(a));
    });
    const fam = {}; r[1].forEach(f => { fam[f._id] = f; });
    n.alumnos.forEach(a => { const f = fam[a.famUid]; if (f) { a.vistoAt = f.visto || null; if (f.clave) a.clave = f.clave; } });
    db = n; enviado = {};
    const docs = docsProfesor(); Object.keys(docs).forEach(x => { if (x.indexOf('familias/') !== 0 || fam[x.slice(9)]) enviado[x] = huella(JSON.stringify(docs[x])); });
    if (Object.keys(docs).some(x => !enviado[x]) || db.alumnos.some(a => !a.famUid)) { db.pend = true; programar(); }
    contarUso(0, 1 + r[0].length + r[1].length); guardarLocal(); guardarEnv();
    if (antes !== foto() && S.alCambiar) S.alCambiar();
  }

  // Si el administrador reinició el acceso, el mismo usuario apunta a una cuenta nueva (accesos/{usuario})
  async function correoVigente(email) {
    if (email.slice(-DOMP.length) !== DOMP) return email;
    try { const a = await N.leer('', 'accesos/' + encodeURIComponent(email.slice(0, -DOMP.length))); return (a && a.correo) || email; }
    catch (e) { if (e && e.red) throw e; return email; }
  }
  async function entrarProfesorNube(email, clave) {
    try {
      const r = await N.entrar(await correoVigente(email), clave);
      const p = await N.leer(r.t, 'profesores/' + r.uid);
      if (!p) return { error: 'Esa cuenta no es de profesor. Si es papá o mamá, entre por «Soy papá o mamá».' };
      if (p.activo === false) return { error: 'Su cuenta está suspendida. Comuníquese con CREAPROFE.' };
      if (vencido(p)) return { error: MSJ_VENCIDO(p) };
      db = vacio(); db.profesores = [{ id: r.uid, nombre: p.nombre, email: p.email, activo: true, vence: p.vence || 0 }];
      db.sesion = { rol: 'profesor', id: r.uid, nube: { rt: r.rt } }; enviado = {};
      await bajar(); guardarLocal(); return { ok: true };
    } catch (e) {
      if (db.sesion && db.sesion.nube) { nuevoLocal(); guardarLocal(); }
      return { error: N.mensaje(e) };
    }
  }

  // ---- familia: lo que ve se arma con el documento de cada hijo
  function armarFamilia() {
    const ses = db.sesion, minis = db.fam || {}; const n = vacio(); n.sesion = ses; n.fam = minis; n.leidas = db.leidas || {};
    ses.hijos.forEach(id => {
      const m = minis[id]; if (!m) return;
      if (!n.profesores.some(p => p.id === m.profesor.id)) n.profesores.push(m.profesor);
      if (!n.salones.some(x => x.id === m.salon.id)) n.salones.push(m.salon);
      n.alumnos.push(Object.assign({ clave: '', vistoAt: null }, m.alumno));
      m.actividades.forEach(a => { if (!n.actividades.some(x => x.id === a.id)) n.actividades.push(a); n.notas[a.id] = Object.assign(n.notas[a.id] || {}, m.notas[a.id] || {}); });
      const as = n.asistencia[m.salon.id] = n.asistencia[m.salon.id] || {};
      Object.keys(m.asistencia || {}).forEach(f => { as[f] = Object.assign(as[f] || {}, m.asistencia[f]); });
      (m.avisos || []).forEach(a => { if (!n.avisos.some(x => x.id === a.id)) n.avisos.push(a); });
      (m.novedades || []).forEach(v => n.novedades.push(Object.assign({}, v, { leida: !!n.leidas[v.id] })));
      if (m.escala) n.escala = m.escala;
    });
    db = n;
  }
  async function entrarFamiliaNube(usuario, clave, agregar) {
    try {
      const r = await N.entrar(usuario + DOM, clave);
      const d = await N.leer(r.t, 'familias/' + r.uid);
      if (!d) return { error: 'Ese acceso ya no está activo. Pídale uno nuevo al profesor.' };
      const m = JSON.parse(d.json);
      if (!agregar) { db = vacio(); db.sesion = { rol: 'familia', hijos: [], nube: {} }; db.fam = {}; db.leidas = {}; }
      if (!db.sesion.hijos.includes(d.alumnoId)) db.sesion.hijos.push(d.alumnoId);
      db.sesion.nube[d.alumnoId] = { uid: r.uid, rt: r.rt }; db.fam[d.alumnoId] = m;
      armarFamilia(); guardarLocal(); return { ok: true, id: d.alumnoId };
    } catch (e) { return { error: e && e.estado === 403 ? 'Este acceso no está activo por ahora. Consulte con el profesor de su hijo.' : N.mensaje(e, 'Usuario o contraseña incorrectos. Revise el mensaje que le envió el profesor.') }; }
  }
  async function refrescarFamilia() {
    const ses = db.sesion; let cambio = false;
    for (const id of ses.hijos.slice()) {
      const c = ses.nube[id]; if (!c) continue;
      let d;
      try { d = await N.leer(await N.ficha(c.rt), 'familias/' + c.uid); }
      catch (e) { if (e.estado !== 400 && e.estado !== 403) return; d = null; } // 400: la contraseña cambió y este acceso ya no vale
      if (db.sesion !== ses) return;
      if (!d) { delete db.fam[id]; delete ses.nube[id]; ses.hijos = ses.hijos.filter(x => x !== id); cambio = true; }
      else if (JSON.stringify(db.fam[id]) !== d.json) { db.fam[id] = JSON.parse(d.json); cambio = true; }
    }
    if (cambio) { armarFamilia(); guardarLocal(); if (S.alCambiar) S.alCambiar(); }
  }

  // ---- administrador
  const adminNube = () => !!(db.sesion && db.sesion.rol === 'admin' && db.sesion.nube);
  async function cargarProfesores() {
    const ses = db.sesion; const l = await N.listar(await N.ficha(ses.nube.rt), 'profesores');
    if (db.sesion !== ses) return;
    // Un reinicio a medias deja la ficha nueva y la vieja: se muestra la vieja hasta que termine
    db.profesores = l.filter(d => !d.previo || !l.some(x => x._id === d.previo)).map(d => { let j = {}; try { j = JSON.parse(d.json || '{}'); } catch (e) { /* sin datos */ } return { id: d._id, nombre: d.nombre, email: d.email, clave: d.clave || '', activo: d.activo !== false, vence: d.vence || 0, cuenta: { salones: j.salones || 0, alumnos: j.alumnos || 0 }, uso: j.uso || null }; });
    guardarLocal();
  }
  async function entrarAdminNube(email, clave) {
    try {
      const r = await N.entrar(email, clave);
      if (!(await N.leer(r.t, 'admins/' + r.uid))) return { error: 'Esa cuenta no es de administrador.' };
      db = vacio(); db.sesion = { rol: 'admin', id: r.uid, email, nube: { rt: r.rt } };
      await cargarProfesores(); guardarLocal(); return { ok: true };
    } catch (e) {
      if (db.sesion && db.sesion.nube) { nuevoLocal(); guardarLocal(); }
      return { error: e && e.estado === 403 ? 'Esa cuenta no es de administrador.' : N.mensaje(e) };
    }
  }
  const vencido = (p) => !!(p && p.vence && p.vence <= Date.now());
  const diaCorto = (ms) => { const d = new Date(ms); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear(); };
  const sumarMeses = (desde, meses) => { const d = new Date(desde); d.setMonth(d.getMonth() + meses); d.setHours(23, 59, 59, 0); return d.getTime(); };
  const MSJ_VENCIDO = (p) => 'Su acceso a CREAPROFE: Notas venció el ' + diaCorto(p.vence) + '. Comuníquese con CREAPROFE para renovarlo.';
  const claveLarga = () => crearClave() + crearClave().slice(0, 2);
  const fichaSesion = () => N.ficha(db.sesion.nube.rt);
  // El profesor olvidó la contraseña que él mismo puso. Firebase no deja cambiarla sin la anterior, así que se crea
  // una cuenta nueva y se le pasa todo. Si se corta a la mitad, al repetirlo continúa donde quedó.
  async function reiniciarAcceso(p) {
    const t = await fichaSesion(), viejo = p.id, usuario = S.usuarioDe(p);
    const ficha = await N.leer(t, 'profesores/' + viejo); if (!ficha) throw {};
    let nuevo = (await N.buscar(t, 'profesores', 'previo', viejo))[0];
    if (!nuevo) {
      const clave = claveLarga(), email = usuario + '--' + Date.now().toString(36) + DOMP; const c = await N.crear(email, clave);
      nuevo = Object.assign({}, ficha, { _id: c.uid, email, clave, previo: viejo });
      const datos = Object.assign({}, nuevo); delete datos._id; await N.escribir(t, 'profesores/' + c.uid, datos);
    }
    const id = nuevo._id;
    const l = await Promise.all(['salones', 'familias'].map(c => N.buscar(t, c, 'profesorId', viejo).then(x => x.map(d => [c + '/' + d._id, { profesorId: id, json: (d.json || '{}').split(viejo).join(id) }]))));
    const docs = l[0].concat(l[1]);
    for (let i = 0; i < docs.length; i += 6) await Promise.all(docs.slice(i, i + 6).map(d => N.escribir(t, d[0], d[1])));
    await N.escribir(t, 'accesos/' + encodeURIComponent(usuario), { correo: nuevo.email });
    await N.borrar(t, 'profesores/' + viejo);
    p.id = id; p.email = nuevo.email; p.clave = nuevo.clave; guardarLocal(); return { ok: true, id };
  }
  const intento = async (f) => { try { return (await f()) || { ok: true }; } catch (e) { return { error: N.mensaje(e, 'La contraseña actual no es correcta.') }; } };

  const S = {
    hoy, uid, CATEGORIAS,
    hoyReal() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); },
    // ---- copia de seguridad (todo lo guardado en este dispositivo)
    exportar() { return JSON.stringify({ app: 'NotaClara', version: KEY, fecha: S.hoyReal(), datos: Object.assign({}, db, { sesion: null, pend: false }) }); },
    revisarCopia(texto) {
      let c; try { c = JSON.parse(texto); } catch (e) { return { error: 'Ese archivo no es una copia de CREAPROFE: Notas.' }; }
      const d = c && c.app === 'NotaClara' && c.datos;
      if (!d || !Array.isArray(d.profesores) || !Array.isArray(d.salones) || !Array.isArray(d.alumnos) || !Array.isArray(d.actividades) || typeof d.notas !== 'object') return { error: 'Ese archivo no es una copia de CREAPROFE: Notas.' };
      return { fecha: String(c.fecha || '').split('-').reverse().join('/'), salones: d.salones.length, alumnos: d.alumnos.length };
    },
    importar(texto) {
      if (S.revisarCopia(texto).error) return false;
      const ses = db.sesion; const d = JSON.parse(texto).datos;
      if (profNube()) {
        // En la nube la copia entra a ESTA cuenta: sus cursos pasan a ser de este profesor
        const yo = S.profesor(); const n = Object.assign(vacio(), d); const de = (id) => !/^(demo|sim)-/.test(String(id));
        n.salones = d.salones.filter(x => de(x.id)); n.salones.forEach(x => { x.profesorId = yo.id; });
        const sal = new Set(n.salones.map(x => x.id));
        n.alumnos = d.alumnos.filter(a => sal.has(a.salonId)); const als = new Set(n.alumnos.map(a => a.id));
        n.actividades = d.actividades.filter(a => sal.has(a.salonId)); n.avisos = (d.avisos || []).filter(a => sal.has(a.salonId));
        n.novedades = (d.novedades || []).filter(v => als.has(v.alumnoId));
        n.profesores = [yo]; n.sesion = ses; delete n.hoySim; db = n; guardar(); return true;
      }
      db = Object.assign(vacio(), d);
      // la sesión sigue abierta solo si esa cuenta existe en la copia
      db.sesion = ses && ses.rol === 'profesor' && db.profesores.some(p => p.id === ses.id) ? ses : null;
      guardar(); return true;
    },
    get simulando() { return !!db.hoySim; },
    simular(rol) { simular(); db.sesion = rol === 'familia' ? { rol: 'familia', hijos: ['sim-al-4'] } : { rol: 'profesor', id: 'sim-prof' }; guardar(); },
    simularRol(rol) { db.sesion = rol === 'familia' ? { rol: 'familia', hijos: ['sim-al-4'] } : { rol: 'profesor', id: 'sim-prof' }; guardar(); },
    // La simulación es solo de muestra: cada vez que se abre la app vuelve a empezar igual, sin guardar lo que se cambió
    reiniciarSimulacion() { const ses = db.sesion; simular(); db.sesion = ses; guardar(); },
    salirSimulacion() { quitarSimulacion(); db.sesion = null; guardar(); },
    get sesion() { return db.sesion; },
    // ---- nube
    alCambiar: null, alEstado: null,
    get enNube() { return !!(db.sesion && db.sesion.nube); },
    get pendiente() { return !!db.pend; },
    get estadoNube() { return estadoNube; },
    claveNueva() { return crearClave(); },
    usuarioDe(p) { return p.email.slice(-DOMP.length) === DOMP ? p.email.slice(0, -DOMP.length).replace(/--[a-z0-9]+$/, '') : p.email; },
    // Resumen para el administrador: cuentas y gasto aproximado de hoy frente al límite gratis de Firebase
    usoHoy() {
      const d = S.hoyReal(); const r = { profesores: db.profesores.length, salones: 0, alumnos: 0, guardados: 0, lecturas: 0, limiteGuardados: 20000, limiteLecturas: 50000 };
      db.profesores.forEach(p => { const c = p.cuenta || {}; r.salones += c.salones || 0; r.alumnos += c.alumnos || 0; if (p.uso && p.uso.dia === d) { r.guardados += p.uso.w; r.lecturas += p.uso.r; } });
      r.lecturas += r.alumnos * 2 + r.profesores; // familias que abren la app y esta misma pantalla
      return r;
    },
    // Al abrir la app o volver a ella: sube lo que falte y trae lo nuevo
    sincronizar() {
      const s = db.sesion; if (!s || !s.nube) return Promise.resolve();
      const p = s.rol === 'profesor' ? (db.pend ? subir() : bajar()) : s.rol === 'familia' ? refrescarFamilia() : cargarProfesores().then(() => { if (S.alCambiar) S.alCambiar(); });
      return p.catch(() => {});
    },
    get escala() { return db.escala; },

    // ---- cuentas
    // Las cuentas de profesor solo las crea el administrador
    entrarAdmin(email, clave) {
      const a = db.admins.find(x => x.email === email.trim().toLowerCase() && x.clave === clave);
      if (!a) { email = email.trim().toLowerCase(); return entrarAdminNube(email.indexOf('@') < 0 ? email + '@notaclara.app' : email, clave); }
      db.sesion = { rol: 'admin', id: a.id }; guardar(); return { ok: true };
    },
    profesores() { return db.profesores.slice().sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')); },
    crearProfesor(nombre, email, claveDada, meses) {
      email = email.trim().toLowerCase(); if (email.indexOf('@') < 0) email += DOMP;
      if (db.profesores.some(p => p.email === email || S.usuarioDe(p) + DOMP === email)) return { error: 'Ya existe una cuenta con ese correo.' };
      if (adminNube()) return intento(async () => {
        const clave = claveDada || claveLarga(); const t = await fichaSesion(); const r = await N.crear(email, clave);
        const vence = meses ? sumarMeses(Date.now(), meses) : 0;
        await N.escribir(t, 'profesores/' + r.uid, { nombre: nombre.trim(), email, activo: true, clave, vence, json: '{}' });
        db.profesores.push({ id: r.uid, nombre: nombre.trim(), email, clave, activo: true, vence, cuenta: { salones: 0, alumnos: 0 } }); guardarLocal();
        return { ok: true, id: r.uid };
      });
      const p = { id: uid(), nombre: nombre.trim(), email, clave: crearClave() + crearClave().slice(0, 2), activo: true };
      db.profesores.push(p); guardar(); return { ok: true, id: p.id };
    },
    claveProfesor(id) {
      const p = S.profesor(id);
      if (adminNube()) return (async () => {
        // Si sigue con la contraseña que le dimos, se cambia y ya. Si puso otra: correo, o acceso nuevo si entra con usuario
        try {
          const nueva = claveLarga(); const r = await N.entrar(p.email, p.clave || '-'); await N.cambiarClave(r.t, nueva);
          await N.escribir(await fichaSesion(), 'profesores/' + id, { clave: nueva }); p.clave = nueva; guardarLocal(); return { ok: true };
        } catch (e) {
          if (e && e.red) return { error: N.mensaje(e) };
          if (p.email.slice(-DOMP.length) === DOMP) return intento(() => reiniciarAcceso(p));
          try { await N.correoParaClave(p.email); return { correo: true }; } catch (e2) { return { error: N.mensaje(e2) }; }
        }
      })();
      p.clave = claveLarga(); guardar();
    },
    activarProfesor(id, si) {
      if (adminNube()) return intento(async () => { await N.escribir(await fichaSesion(), 'profesores/' + id, { activo: si }); S.profesor(id).activo = si; guardarLocal(); });
      S.profesor(id).activo = si; guardar();
    },
    vencido,
    // meses > 0: suma desde hoy o desde su vencimiento (lo que sea más tarde); 0: sin límite; -1: termina ahora
    renovarProfesor(id, meses) {
      const p = S.profesor(id); const vence = meses === 0 ? 0 : meses < 0 ? Date.now() - 1000 : sumarMeses(Math.max(Date.now(), p.vence || 0), meses);
      return intento(async () => { await N.escribir(await fichaSesion(), 'profesores/' + id, { vence }); p.vence = vence; guardarLocal(); });
    },
    // Borra la cuenta del profesor con todos sus cursos y los accesos de sus familias. No se puede deshacer.
    borrarProfesor(id) {
      return intento(async () => {
        const t = await fichaSesion();
        const docs = [].concat((await N.buscar(t, 'salones', 'profesorId', id)).map(d => 'salones/' + d._id), (await N.buscar(t, 'familias', 'profesorId', id)).map(d => 'familias/' + d._id));
        for (let i = 0; i < docs.length; i += 6) await Promise.all(docs.slice(i, i + 6).map(r => N.borrar(t, r)));
        const p = S.profesor(id); if (p && /--[a-z0-9]+@/.test(p.email)) await N.borrar(t, 'accesos/' + encodeURIComponent(S.usuarioDe(p)));
        await N.borrar(t, 'profesores/' + id);
        db.profesores = db.profesores.filter(p => p.id !== id); guardarLocal();
      });
    },
    datosProfesor(id) { const c = (S.profesor(id) || {}).cuenta; if (c) return c; const ss = db.salones.filter(x => x.profesorId === id); return { salones: ss.length, alumnos: db.alumnos.filter(a => ss.some(x => x.id === a.salonId)).length }; },
    cambiarClave(actual, nueva) {
      if (adminNube()) return intento(async () => { const r = actual ? await N.entrar(db.sesion.email, actual) : { t: await fichaSesion() }; const n = await N.cambiarClave(r.t, nueva); db.sesion.nube.rt = n.rt; guardarLocal(); });
      const p = S.profesor();
      if (profNube()) return intento(async () => {
        const r = await N.entrar(p.email, actual); const n = await N.cambiarClave(r.t, nueva);
        db.sesion.nube.rt = n.rt; guardarLocal();
        await N.escribir(n.t, 'profesores/' + p.id, { clave: '' }).catch(() => {});
      });
      if (p.clave !== actual) return { error: 'La contraseña actual no es correcta.' };
      p.clave = nueva; guardar(); return { ok: true };
    },
    cambiarClaveFamilia(alumnoId, actual, nueva) {
      const a = S.alumno(alumnoId); const c = db.sesion.nube && db.sesion.nube[alumnoId];
      if (c) return intento(async () => {
        nueva = nueva.trim().toLowerCase();
        const r = await N.entrar(a.usuario + DOM, actual.trim().toLowerCase()); const n = await N.cambiarClave(r.t, nueva);
        c.rt = n.rt; guardarLocal(); await N.escribir(n.t, 'familias/' + c.uid, { clave: nueva });
      });
      if (a.clave !== actual.trim().toLowerCase()) return { error: 'La contraseña actual no es correcta.' };
      a.clave = nueva.trim().toLowerCase(); guardar(); return { ok: true };
    },
    entrarProfesor(email, clave) {
      email = email.trim().toLowerCase(); if (email.indexOf('@') < 0) email += DOMP;
      const p = db.profesores.find(x => !deEjemplo(x) && x.email === email.trim().toLowerCase() && x.clave === clave);
      if (!p) return entrarProfesorNube(email.trim().toLowerCase(), clave);
      if (p.activo === false) return { error: 'Su cuenta está suspendida. Comuníquese con CREAPROFE.' };
      db.sesion = { rol: 'profesor', id: p.id }; guardar(); return { ok: true };
    },
    entrarFamilia(usuario, clave) {
      const a = db.alumnos.find(x => !deEjemplo(x) && x.usuario === usuario.trim().toLowerCase() && x.clave === clave.trim().toLowerCase());
      if (!a) return entrarFamiliaNube(usuario.trim().toLowerCase(), clave.trim().toLowerCase(), false);
      db.sesion = { rol: 'familia', hijos: [a.id] }; guardar(); return { ok: true };
    },
    agregarHijo(usuario, clave) {
      if (db.sesion.nube) return entrarFamiliaNube(usuario.trim().toLowerCase(), clave.trim().toLowerCase(), true);
      const a = db.alumnos.find(x => !deEjemplo(x) && x.usuario === usuario.trim().toLowerCase() && x.clave === clave.trim().toLowerCase());
      if (!a) return { error: 'Usuario o contraseña incorrectos.' };
      if (!db.sesion.hijos.includes(a.id)) db.sesion.hijos.push(a.id);
      guardar(); return { ok: true, id: a.id };
    },
    salir() {
      const nube = db.sesion && db.sesion.nube; if (db.hoySim) quitarSimulacion(); db.sesion = null;
      if (nube) { clearTimeout(reloj); nuevoLocal(); enviado = {}; guardarEnv(); avisarEstado(''); }
      guardar();
    },
    profesor(id) { return db.profesores.find(p => p.id === (id || (db.sesion && db.sesion.id))); },
    renombrarProfesor(nombre) { S.profesor().nombre = nombre.trim(); guardar(); },

    // ---- salones y alumnos
    salones() { return db.salones.filter(s => s.profesorId === db.sesion.id); },
    salon(id) { return db.salones.find(s => s.id === id); },
    crearSalon(nombre, d) {
      d = d || {}; const trim = d.tipoPeriodo === 'Trimestre';
      const s = { id: uid(), profesorId: db.sesion.id, nombre: nombre.trim(), periodos: trim ? 3 : 4, tipoPeriodo: trim ? 'Trimestre' : 'Bimestre', actual: Math.min(Number(d.actual) || 1, trim ? 3 : 4) };
      db.salones.push(s); guardar(); return s;
    },
    periodo(salonId) { const s = S.salon(salonId); return filtro[salonId] || (s && s.actual) || 1; },
    verPeriodo(salonId, n) { filtro[salonId] = Number(n); },
    fijarPeriodo(salonId, n) { S.salon(salonId).actual = Number(n); guardar(); },
    alumnos(salonId) { return db.alumnos.filter(a => a.salonId === salonId).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')); },
    alumno(id) { return db.alumnos.find(a => a.id === id); },
    agregarAlumnos(salonId, lista) {
      let n = 0;
      lista.forEach(nombre => {
        nombre = nombre.replace(/^\s*\d+[.)\-\s]+/, '').trim();
        if (!nombre) return;
        db.alumnos.push({ id: uid(), salonId, nombre, usuario: crearUsuario(nombre), clave: crearClave(), vistoAt: null }); n++;
      });
      guardar(); return n;
    },
    borrarAlumno(id) {
      db.alumnos = db.alumnos.filter(a => a.id !== id);
      db.novedades = db.novedades.filter(n => n.alumnoId !== id);
      Object.values(db.notas).forEach(m => delete m[id]);
      Object.values(db.asistencia).forEach(s => Object.values(s).forEach(d => delete d[id]));
      guardar();
    },
    nuevaClave(id) {
      const a = S.alumno(id);
      if (profNube() && a.famUid) return intento(async () => {
        const nueva = crearClave(); const r = await N.entrar(a.usuario + DOM, a.clave); await N.cambiarClave(r.t, nueva);
        await N.escribir(await fichaSesion(), 'familias/' + a.famUid, { clave: nueva }); a.clave = nueva; guardar();
      });
      a.clave = crearClave(); guardar(); return a.clave;
    },

    // ---- actividades y notas
    actividades(salonId, todos) {
      const per = todos ? null : S.periodo(salonId);
      return db.actividades.filter(a => a.salonId === salonId && (!per || (a.periodo || 1) === per)).sort((a, b) => b.fecha.localeCompare(a.fecha));
    },
    actividad(id) { return db.actividades.find(a => a.id === id); },
    crearActividad(salonId, d) {
      const a = { id: uid(), salonId, nombre: d.nombre.trim(), tipo: d.tipo, fecha: d.fecha || hoy(), peso: 1, periodo: S.periodo(salonId) };
      db.actividades.push(a); db.notas[a.id] = {}; guardar(); return a;
    },
    editarActividad(id, d) { const a = S.actividad(id); a.nombre = d.nombre.trim(); a.tipo = d.tipo; a.fecha = d.fecha || a.fecha; guardar(); },
    borrarActividad(id) { db.actividades = db.actividades.filter(a => a.id !== id); delete db.notas[id]; guardar(); },
    nota(actId, alumnoId) { return (db.notas[actId] || {})[alumnoId] || null; },
    guardarNotas(actId, mapa) {
      const act = S.actividad(actId); const prev = db.notas[actId] || {}; let avisos = 0;
      Object.keys(mapa).forEach(alId => {
        const n = mapa[alId]; const p = prev[alId];
        if (n.valor !== null) n.valor = Math.max(0, Math.min(20, Math.round(Number(n.valor)) || 0)); // la nota nunca pasa de 20
        const cambio = !p || p.np !== n.np || p.valor !== n.valor;
        if (cambio && (n.np || n.valor !== null)) { avisar(alId, act, n, hoy()); avisos++; }
      });
      db.notas[actId] = mapa; guardar(); return avisos;
    },
    promedio(alumnoId) {
      const a = S.alumno(alumnoId); if (!a) return null;
      let suma = 0, pesos = 0;
      S.actividades(a.salonId).forEach(act => {
        const n = S.nota(act.id, alumnoId); if (!n) return;
        if (n.np) { pesos += act.peso; }
        else if (n.valor !== null) { suma += n.valor * act.peso; pesos += act.peso; }
      });
      return pesos ? suma / pesos : null;
    },
    letra(v) {
      if (v === null || v === undefined) return null;
      const r = Math.round(v);
      return r >= db.escala.AD ? 'AD' : r >= db.escala.A ? 'A' : r >= db.escala.B ? 'B' : 'C';
    },
    noPresentadas(alumnoId) {
      const a = S.alumno(alumnoId);
      return S.actividades(a.salonId).filter(act => { const n = S.nota(act.id, alumnoId); return n && n.np; }).length;
    },
    guardarEscala(e) { db.escala = e; guardar(); },
    get bingos() { const b = db.bingos || (db.bingos = {}); if (!b.propios) b.propios = {}; if (!b.cfg) b.cfg = {}; if (!b.millon) b.millon = {}; return b; },
    guardarBingos() { guardar(); },
    get rubricas() { return db.rubricas || {}; },
    guardarRubrica(tipo, r) { if (!db.rubricas) db.rubricas = {}; if (r) db.rubricas[tipo] = r; else delete db.rubricas[tipo]; guardar(); },

    // Tipos de actividad: los fijos más los que el profesor haya escrito en "Otro"
    /* Semanas: se cuentan de lunes a viernes desde el inicio del periodo (o desde la primera nota si no se puso fecha) */
    fechasPeriodo(salonId, per) { const s = S.salon(salonId); return ((s && s.fechas) || {})[per || S.periodo(salonId)] || {}; },
    inicioPeriodo(salonId, per) {
      const f = S.fechasPeriodo(salonId, per); if (f.ini) return f.ini;
      const fs = db.actividades.filter(a => a.salonId === salonId && (a.periodo || 1) === per).map(a => a.fecha).sort(); return fs[0] || hoy();
    },
    semanaDe(act) { return Math.max(1, Math.round((lunes(act.fecha) - lunes(S.inicioPeriodo(act.salonId, act.periodo || 1))) / 6048e5) + 1); },
    rangoSemana(salonId, per, n) { const l = lunes(S.inicioPeriodo(salonId, per)); l.setDate(l.getDate() + (n - 1) * 7); const v = new Date(l); v.setDate(v.getDate() + 4); return [isoDe(l), isoDe(v)]; },
    // Capacidades: a qué columna (1, 2 o 3) va cada tipo de actividad en el Excel
    capDe(salonId, tipo) { const s = S.salon(salonId); return ((s && s.caps) || CAPS)[tipo] || 0; },
    guardarSemanas(salonId, ini, fin, caps) { const s = S.salon(salonId); s.fechas = s.fechas || {}; s.fechas[S.periodo(salonId)] = { ini: ini || '', fin: fin || '' }; s.caps = caps; guardar(); },
    agregarTipo(salonId, tipo) { const s = S.salon(salonId); tipo = String(tipo || '').trim().replace(/\s+/g, ' ').slice(0, 40); if (!tipo) return ''; const ya = S.tiposDe(salonId).find(t => t.toLowerCase() === tipo.toLowerCase()); if (ya) return ya; s.tiposExtra = (s.tiposExtra || []).concat(tipo); guardar(); return tipo; },
    // Temas del periodo: los que el profesor anotó por adelantado y los que ya usó en sus actividades
    temasPlan(salonId) { const s = S.salon(salonId); return ((s && s.temas) || {})[S.periodo(salonId)] || []; },
    temasDe(salonId) {
      const per = S.periodo(salonId); const vistos = {}; const sale = [];
      const usados = db.actividades.filter(a => a.salonId === salonId && (a.periodo || 1) === per).sort((a, b) => b.fecha.localeCompare(a.fecha)).map(a => a.nombre);
      S.temasPlan(salonId).concat(usados).forEach(t => { t = String(t || '').trim(); const k = t.toLowerCase(); if (t && !vistos[k]) { vistos[k] = 1; sale.push(t); } });
      return sale;
    },
    guardarTemas(salonId, lista) {
      const s = S.salon(salonId); const vistos = {}; const limpio = [];
      lista.forEach(t => { t = String(t || '').trim().replace(/\s+/g, ' ').slice(0, 60); const k = t.toLowerCase(); if (t && !vistos[k]) { vistos[k] = 1; limpio.push(t); } });
      s.temas = s.temas || {}; s.temas[S.periodo(salonId)] = limpio; guardar(); return limpio.length;
    },
    tiposDe(salonId) {
      const s = S.salon(salonId); const mios = db.salones.filter(x => x.profesorId === s.profesorId).map(x => x.id);
      const extra = []; db.actividades.forEach(a => { if (mios.includes(a.salonId) && !CATEGORIAS.includes(a.tipo) && !extra.includes(a.tipo)) extra.push(a.tipo); });
      (s.tiposExtra || []).forEach(t => { if (!CATEGORIAS.includes(t) && !extra.includes(t)) extra.push(t); });
      return CATEGORIAS.concat(extra);
    },

    // ---- estadísticas
    porCategoria(alumnoId) {
      const a = S.alumno(alumnoId); const acts = S.actividades(a.salonId);
      return S.tiposDe(a.salonId).map(tipo => {
        const items = acts.filter(x => x.tipo === tipo).map(act => ({ act, n: S.nota(act.id, alumnoId) })).filter(x => x.n && (x.n.np || x.n.valor !== null));
        const suma = items.reduce((t, x) => t + (x.n.np ? 0 : x.n.valor), 0);
        return { tipo, items, prom: items.length ? suma / items.length : null, np: items.filter(x => x.n.np).length };
      }).filter(c => c.items.length);
    },
    serie(alumnoId) {
      const a = S.alumno(alumnoId); const als = S.alumnos(a.salonId);
      return S.actividades(a.salonId).slice().reverse().map(act => {
        const n = S.nota(act.id, alumnoId); if (!n || (!n.np && n.valor === null)) return null;
        const vs = als.map(x => S.nota(act.id, x.id)).filter(x => x && (x.np || x.valor !== null)).map(x => x.np ? 0 : x.valor);
        return { act, valor: n.np ? 0 : n.valor, np: n.np, salon: vs.length ? vs.reduce((t, v) => t + v, 0) / vs.length : null };
      }).filter(Boolean);
    },
    resumenSalon(salonId) {
      const als = S.alumnos(salonId); const r = { AD: 0, A: 0, B: 0, C: 0, sin: 0, total: als.length, prom: null, np: 0 };
      let suma = 0, n = 0;
      als.forEach(a => { const p = S.promedio(a.id); const l = S.letra(p); if (l) { r[l]++; suma += p; n++; } else r.sin++; r.np += S.noPresentadas(a.id); });
      r.prom = n ? suma / n : null; return r;
    },

    // ---- asistencia
    asistenciaSalon(salonId) { return db.asistencia[salonId] || {}; },
    asistenciaDia(salonId, fecha) { return ((db.asistencia[salonId] || {})[fecha]) || null; },
    guardarAsistencia(salonId, fecha, mapa) {
      db.asistencia[salonId] = db.asistencia[salonId] || {};
      const prev = db.asistencia[salonId][fecha] || {};
      Object.keys(mapa).forEach(alId => { if (prev[alId] !== mapa[alId] && mapa[alId] !== 'P') avisarAsistencia(alId, mapa[alId], fecha); });
      db.asistencia[salonId][fecha] = mapa; guardar();
    },
    asistenciaAlumno(alumnoId) {
      const a = S.alumno(alumnoId); const dias = db.asistencia[a.salonId] || {};
      const r = { P: 0, T: 0, F: 0, J: 0, detalle: [] };
      Object.keys(dias).sort().reverse().forEach(f => {
        const e = dias[f][alumnoId]; if (!e) return;
        r[e]++; if (e !== 'P') r.detalle.push({ fecha: f, estado: e });
      });
      return r;
    },

    // ---- avisos de lo que viene (examen, tarea, exposición...)
    avisos(salonId) { const h = hoy(); return db.avisos.filter(a => a.salonId === salonId && a.fecha >= h).sort((a, b) => a.fecha.localeCompare(b.fecha)); },
    crearAviso(salonId, d, texto) {
      db.avisos.push({ id: uid(), salonId, tipo: d.tipo, nombre: d.nombre.trim(), fecha: d.fecha, creado: Date.now() });
      const als = S.alumnos(salonId);
      als.forEach(a => db.novedades.unshift({ id: uid(), alumnoId: a.id, actId: null, tipo: 'aviso', texto, fecha: hoy(), creado: Date.now(), leida: false }));
      guardar(); return als.length;
    },
    borrarAviso(id) { db.avisos = db.avisos.filter(a => a.id !== id); guardar(); },
    hoy,

    // ---- novedades
    novedades(alumnoId) { return db.novedades.filter(n => n.alumnoId === alumnoId).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado - a.creado); },
    marcarVisto(alumnoId) {
      const a = S.alumno(alumnoId); a.vistoAt = Date.now();
      const nuevas = db.novedades.some(n => n.alumnoId === alumnoId && !n.leida);
      db.novedades.forEach(n => { if (n.alumnoId === alumnoId) { n.leida = true; if (db.leidas) db.leidas[n.id] = 1; } });
      guardar();
      // En la nube: avisa al profesor que la familia ya lo vio (sin repetirlo a cada rato)
      const c = db.sesion && db.sesion.rol === 'familia' && db.sesion.nube && db.sesion.nube[alumnoId];
      if (c && (nuevas || !c.visto || Date.now() - c.visto > 30 * 60000)) {
        c.visto = Date.now(); guardarLocal();
        N.ficha(c.rt).then(t => N.escribir(t, 'familias/' + c.uid, { visto: Date.now() })).catch(() => { c.visto = 0; });
      }
    }
  };

  window.Store = S;
})();
