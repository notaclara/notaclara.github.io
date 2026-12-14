/* CREAPROFE: Notas · bombo del bingo en 3D (modelo hecho en Blender: ../blender/bombo.py).
   Un solo canvas cubre todo el escenario: la jaula gira, las bolitas chocan adentro, una cae por el canal,
   rueda y vuela hacia el frente hasta quedar grande. Solo se dibuja mientras algo se mueve. */
import * as T from './vendor/three/three.module.min.js';
import { GLTFLoader } from './vendor/three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from './vendor/three/addons/environments/RoomEnvironment.js';

const PX = 100, FOV = 22, RB = .168, RJ = .975, CUANTAS = 22, GAJO = Math.PI * 2 / 16;
// Momentos del sorteo, en milisegundos
const GIRA = 1500, CAE = 260, RUEDA = 620, VUELA = 760;
export const DURACION = GIRA + CAE + RUEDA + VUELA;
export const CAIDA = GIRA + CAE;
// Centro de la bolita a lo largo del canal (sale de bombo.py)
const CANAL = new T.CatmullRomCurve3([[0, -1.13, 0], [-.003, -1.166, .207], [.02, -1.2, .42], [.096, -1.227, .616], [.22, -1.25, .78], [.405, -1.271, .886], [.62, -1.29, .95], [.865, -1.313, .976], [1.06, -1.33, .98]].map(p => new T.Vector3(...p)));
const suave = (k) => 1 - Math.pow(1 - k, 4), tope = (k) => Math.max(0, Math.min(1, k));
let modelo; // se carga una sola vez
const cargar = () => modelo || (modelo = new GLTFLoader().loadAsync(new URL('./modelos/bombo.glb', import.meta.url).href).catch(e => { modelo = null; throw e; }));

// Esfera con la etiqueta proyectada de frente por los dos lados, como las bolitas de verdad
function esfera(a, b) {
  const g = new T.SphereGeometry(1, a, b).toNonIndexed(), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i += 3) { const s = p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2) >= 0 ? 1 : -1; for (let j = i; j < i + 3; j++) uv.setXY(j, p.getX(j) * s / 2 + .5, p.getY(j) / 2 + .5); }
  return g;
}
function etiqueta(d, lado) {
  const cv = document.createElement('canvas'); cv.width = cv.height = lado; const x = cv.getContext('2d'), m = lado / 2, R = lado * .365;
  x.fillStyle = d.color; x.fillRect(0, 0, lado, lado); x.fillStyle = '#fff'; x.beginPath(); x.arc(m, m, R, 0, 7); x.fill();
  x.lineWidth = lado * .009; x.strokeStyle = d.color; x.beginPath(); x.arc(m, m, R * .93, 0, 7); x.stroke();
  x.textAlign = 'center'; x.textBaseline = 'alphabetic'; const fuente = (s) => { x.font = '800 ' + s + 'px Figtree, system-ui, sans-serif'; };
  let cy = m; if (d.letra) { fuente(R * .46); x.fillStyle = d.color; x.fillText(d.letra, m, m - R * .42); cy = m + R * .2; }
  x.fillStyle = '#0f172a'; const ps = d.texto.split(' '); let s = d.letra ? R * .98 : R * (d.texto.length < 4 ? 1.05 : .62), ls;
  for (; s > lado * .02; s *= .96) { // la letra más grande que entra en el disco
    fuente(s); let bien = false;
    for (let n = 1; n <= Math.min(6, ps.length) && !bien; n++) { const max = x.measureText(d.texto).width / n * 1.22; ls = []; let l = '';
      ps.forEach(p => { const q = l ? l + ' ' + p : p; if (l && n > 1 && x.measureText(q).width > max) { ls.push(l); l = p; } else l = q; }); ls.push(l);
      const al = s * 1.06; bien = ls.length * al < R * 1.62 && ls.every((t, i) => { const y = Math.abs((i + .5 - ls.length / 2) * al) + al * .42 + (d.letra ? R * .05 : 0); return y < R * .86 && x.measureText(t).width / 2 < Math.sqrt(R * R * .74 - y * y); }); }
    if (bien) break;
  }
  ls.forEach((t, i) => x.fillText(t, m, cy + (i - (ls.length - 1) / 2) * s * 1.06 + s * .355));
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}

// El brillo va solo en el borde de color: el disco blanco queda mate para que el texto se lea siempre
function mascara() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d'); x.fillStyle = 'rgb(255,70,0)'; x.fillRect(0, 0, 256, 256);
  const g = x.createRadialGradient(128, 128, 88, 128, 128, 100); g.addColorStop(0, 'rgb(0,255,0)'); g.addColorStop(1, 'rgb(255,70,0)'); x.fillStyle = g; x.beginPath(); x.arc(128, 128, 100, 0, 7); x.fill(); return new T.CanvasTexture(cv);
}

export async function crear(escena, op) {
  await Promise.all([cargar(), document.fonts.load('800 40px Figtree').catch(() => {})]);
  const tactil = matchMedia('(pointer: coarse)').matches, gltf = await cargar();
  const r = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio || 1, tactil ? 1.5 : 2)); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = .95;
  r.shadowMap.enabled = !tactil; r.shadowMap.type = T.PCFSoftShadowMap;
  const cv = r.domElement; cv.className = 'bg-3d'; cv.setAttribute('aria-hidden', 'true');
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(FOV, 1, .1, 200), pm = new T.PMREMGenerator(r), sala = new RoomEnvironment(r); sc.environment = pm.fromScene(sala, .03).texture; pm.dispose();
  const sol = new T.DirectionalLight('#fff3dd', 2.1); sol.position.set(-3, 6, 7); sc.add(sol, sol.target); const borde = new T.DirectionalLight('#a9c6ff', 1.3); borde.position.set(5, 2, -4); sc.add(borde);
  if (!tactil) { sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); sol.shadow.bias = -.0006; sol.shadow.normalBias = .02; sol.shadow.radius = 5; }
  const todo = new T.Group(), m = gltf.scene.clone(true), giro = m.getObjectByName('giro'); todo.add(m); sc.add(todo); todo.rotation.set(.2, -.3, 0);
  m.traverse(o => { if (o.isMesh) { o.material.envMapIntensity = o.material.metalness > .5 ? .72 : .3; o.castShadow = o.receiveShadow = !tactil; } });
  // sombra de contacto en el piso
  const sv = document.createElement('canvas'); sv.width = sv.height = 128; const sx = sv.getContext('2d'), gr = sx.createRadialGradient(64, 64, 8, 64, 64, 64); gr.addColorStop(0, 'rgba(2,6,23,.62)'); gr.addColorStop(.55, 'rgba(2,6,23,.3)'); gr.addColorStop(1, 'rgba(2,6,23,0)'); sx.fillStyle = gr; sx.fillRect(0, 0, 128, 128);
  const piso = new T.Mesh(new T.PlaneGeometry(4.5, 3.3), new T.MeshBasicMaterial({ map: new T.CanvasTexture(sv), transparent: true, depthWrite: false, toneMapped: false })); piso.rotation.x = -Math.PI / 2; piso.position.set(0, -1.875, .12); todo.add(piso);

  const gChica = esfera(26, 18), gGrande = esfera(72, 48), mate = mascara(), mats = new Map(); let chicas = [], grande = null, vieja = null, sorteo = null;
  const material = (i) => { if (!mats.has(i)) mats.set(i, new T.MeshStandardMaterial({ map: etiqueta(op.dato(i), 256), roughness: .24, envMapIntensity: .6 })); return mats.get(i); };
  const V = () => new T.Vector3(), Q = () => new T.Quaternion(), n = V(), a1 = V(), a2 = V(), q1 = Q(), q2 = Q(), EJE = new T.Vector3(1, 0, 0);
  function nueva(i, p) {
    const o = new T.Mesh(gChica, material(i)); o.scale.setScalar(RB); o.castShadow = o.receiveShadow = !tactil; o.quaternion.setFromEuler(new T.Euler(Math.random() * 1.2 - .6, Math.random() * 1.2 - .6, Math.random() * 6));
    o.position.copy(p); todo.add(o); const b = { i, o, p: o.position, v: V(), w: V(), nace: 1 }; chicas.push(b); return b;
  }
  function llenar(resto, poco) { // hasta 22 a la vista; cuando quedan menos, el bombo se va vaciando
    const ya = new Set(chicas.map(b => b.i)); resto.filter(i => !ya.has(i)).slice(0, Math.max(0, Math.min(CUANTAS, resto.length) - chicas.length)).forEach((i, k) => { const b = nueva(i, new T.Vector3((k % 4 - 1.5) * .34, (Math.floor(k / 12)) * .36 - .2, (Math.floor(k / 4) % 3 - 1) * .36)); if (poco) b.nace = 0; });
  }
  let om = 0, ang = GAJO / 2;
  let choques = []; // los golpes de este cuadro, para que suene justo lo que se ve
  function fisica(dt, gira) {
    for (const b of chicas) {
      if (b.sale) continue; b.v.y -= 21 * dt; b.v.multiplyScalar(1 - .25 * dt); b.p.addScaledVector(b.v, dt); if (b.nace < 1) { b.nace = Math.min(1, b.nace + dt * 4); b.o.scale.setScalar(RB * b.nace); }
      const w = b.w.length(); if (w > .01) { q1.setFromAxisAngle(a1.copy(b.w).divideScalar(w), w * dt); b.o.quaternion.premultiply(q1); } b.w.multiplyScalar(1 - .6 * dt);
    }
    for (let k = 0; k < 4; k++) {
      for (let i = 0; i < chicas.length; i++) { const a = chicas[i]; if (a.sale) continue; for (let j = i + 1; j < chicas.length; j++) {
        const b = chicas[j]; if (b.sale) continue; n.subVectors(b.p, a.p); const d = n.lengthSq(); if (d >= 4 * RB * RB || d < 1e-9) continue; const l = Math.sqrt(d); n.divideScalar(l);
        const e = (2 * RB - l) / 2; a.p.addScaledVector(n, -e); b.p.addScaledVector(n, e); const v = a1.subVectors(b.v, a.v).dot(n); if (v < 0) { if (v < -.9) choques.push([-v, 'bola']); const f = v * (v < -.6 ? .82 : .5); a.v.addScaledVector(n, f); b.v.addScaledVector(n, -f); }
      } }
      for (const b of chicas) {
        if (b.sale) continue; const l = b.p.length(); if (l + RB <= RJ) continue; n.copy(b.p).divideScalar(l); b.p.copy(n).multiplyScalar(RJ - RB); const v = b.v.dot(n); if (v > 1.1) choques.push([v, 'alambre']); if (v > 0) b.v.addScaledVector(n, -v * (v > .6 ? 1.45 : 1));
        if (k) continue; a1.set(0, -om * b.p.z, om * b.p.y).sub(b.v); a1.addScaledVector(n, -a1.dot(n)); b.v.addScaledVector(a1, 1 - Math.exp(-(gira ? 16 : 2.2) * dt)); b.w.crossVectors(n, a1).divideScalar(RB);
        if (gira && Math.random() < dt * 11) b.v.addScaledVector(n, -(2 + Math.random() * 4.6)).add(a2.set((Math.random() - .5) * 3.4, .8 + Math.random() * 2, 0)); // el alambre la empuja hacia adentro
      }
    }
  }

  /* Lugar de cada cosa: se lee de la página, así sirve igual en celular y en pantalla completa */
  let D = 10, fin = { p: V(), s: 1, q: Q() }, W = 0, H = 0;
  function medir() {
    const e = escena.getBoundingClientRect(); if (!e.width) return; W = e.width; H = e.height; r.setSize(W, H, false); cam.aspect = W / H; D = H / PX / 2 / Math.tan(FOV * Math.PI / 360); cam.position.set(0, 0, D); cam.far = D * 3; cam.updateProjectionMatrix();
    const caja = escena.querySelector('.bg-bombo').getBoundingClientRect(), s = Math.min(caja.width / 3.45, caja.height / 3.5) / PX;
    todo.scale.setScalar(s); todo.position.set((caja.left + caja.width / 2 - e.left - W / 2) / PX - .08 * s, (H / 2 - (caja.top + caja.height / 2 - e.top)) / PX + .46 * s, 0);
    if (!tactil) { const c = sol.shadow.camera, k = 2.6 * s; c.left = c.bottom = -k; c.right = c.top = k; c.near = .1; c.far = 40; c.updateProjectionMatrix(); sol.target.position.copy(todo.position); sol.position.copy(todo.position).add(a1.set(-3, 6, 7)); }
    const g = escena.querySelector('.bg-caja').getBoundingClientRect(), z = Math.min(D * .3, 1.6 + s), f = (D - z) / D;
    fin.p.set((g.left + g.width / 2 - e.left - W / 2) / PX * f, (H / 2 - (g.top + g.height / 2 - e.top)) / PX * f, z); fin.s = g.width * .48 / PX * f;
    fin.q.setFromUnitVectors(a1.set(0, 0, 1), a2.copy(cam.position).sub(fin.p).normalize());
    if (grande && !sorteo) { grande.position.copy(fin.p); grande.scale.setScalar(fin.s); grande.quaternion.copy(fin.q); } pedir();
  }
  function hacerGrande(i) { const t = etiqueta(op.dato(i), tactil ? 768 : 1024), o = new T.Mesh(gGrande, new T.MeshPhysicalMaterial({ map: t, emissiveMap: t, emissive: '#fff', emissiveIntensity: .42, roughnessMap: mate, roughness: 1, clearcoat: .8, clearcoatMap: mate, clearcoatRoughness: .12, envMapIntensity: .5 })); o.position.copy(fin.p); o.scale.setScalar(fin.s); o.quaternion.copy(fin.q); sc.add(o); return o; }
  const borrar = (o) => { if (o) { sc.remove(o); o.material.map.dispose(); o.material.dispose(); } };

  let raf = 0, antes = 0, vivo = true, hasta = 0;
  const pedir = () => { if (!raf && vivo) { antes = performance.now(); raf = requestAnimationFrame(cuadro); } };
  function cuadro(t) {
    raf = 0; if (!vivo) return; if (!cv.isConnected) return destruir(); const dt = Math.min(.034, Math.max(0, (t - antes) / 1000)); antes = t; let sigue = t < hasta;
    const S = sorteo, e = S ? t - S.t0 : 0, gira = !!S && e < GIRA;
    if (gira) { om += (4.3 - om) * Math.min(1, dt * 4); ang += om * dt; }
    else if (S && !S.freno) { S.freno = { de: ang, a: (Math.ceil((ang + .5) / GAJO) + .5) * GAJO }; om = 0; }
    if (S && S.freno) ang = S.freno.de + (S.freno.a - S.freno.de) * suave(tope((e - GIRA) / 600));
    giro.rotation.x = ang; if (S || sigue) { choques = []; fisica(dt / 2, gira); fisica(dt / 2, gira); if (op.choque && sorteo) choques.sort((a, b) => b[0] - a[0]).slice(0, 2).forEach(x => op.choque(x[0], x[1])); }
    if (vieja) { const k = tope((t - vieja.t0) / 480), j = k * k * k; vieja.o.position.copy(vieja.p); vieja.o.position[W > 620 ? 'x' : 'y'] += (W > 620 ? 1 : -1) * j * (W > 620 ? W : H) / PX * .8; vieja.o.rotateZ(-dt * 9 * k); if (k >= 1) { borrar(vieja.o); vieja = null; } sigue = true; }
    if (S) { sigue = true;
      if (e >= GIRA) {
        if (!S.b) { // sale la más cercana a la abertura de abajo, ya con la etiqueta que tocó
          let b = chicas.find(x => x.i === S.i); const cerca = chicas.slice().sort((x, y) => x.p.distanceToSquared(a1.set(0, -.8, 0)) - y.p.distanceToSquared(a1))[0];
          if (!b) { b = cerca; b.i = S.i; b.o.material = material(S.i); } else if (b !== cerca) { const i = cerca.i; cerca.i = b.i; b.i = i; cerca.o.material = material(cerca.i); b.o.material = material(b.i); b = cerca; }
          b.sale = true; S.b = b; S.de = b.p.clone(); S.q = b.o.quaternion.clone();
        }
        const b = S.b, c = (e - GIRA) / CAE, u = (e - GIRA - CAE) / RUEDA;
        if (c < 1) { const k = tope(c); b.p.lerpVectors(S.de, CANAL.getPoint(0), k * k); }
        else if (u < 1) { const k = Math.pow(tope(u), 1.5), p = CANAL.getPointAt(k), tg = CANAL.getTangentAt(k); p.y += Math.abs(Math.sin(u * 9)) * .06 * Math.max(0, 1 - u * 2.2); const rec = p.distanceTo(b.p); b.p.copy(p); n.set(tg.z, 0, -tg.x).normalize(); q1.setFromAxisAngle(n, rec / RB); b.o.quaternion.premultiply(q1); }
        else {
          if (!S.g) { todo.updateMatrixWorld(); S.g = hacerGrande(S.i); b.o.matrixWorld.decompose(a1, q2, a2); S.p0 = a1.clone(); S.q0 = q2.clone(); S.s0 = a2.x; todo.remove(b.o); chicas = chicas.filter(x => x !== b); grande = S.g; }
          const k = tope((e - GIRA - CAE - RUEDA) / VUELA), h = suave(k), g = S.g; g.position.lerpVectors(S.p0, fin.p, h); g.position.y += Math.sin(Math.PI * Math.min(1, h)) * .42; g.scale.setScalar(S.s0 + (fin.s - S.s0) * h);
          q1.slerpQuaternions(S.q0, fin.q, tope(h * 1.15)); q2.setFromAxisAngle(a1.set(.25, 1, 0).normalize(), (1 - h) * Math.PI * 2); g.quaternion.copy(q2).multiply(q1);
          if (k >= 1) { sorteo = null; hasta = t + 1600; }
        }
      }
    }
    r.render(sc, cam); if (sigue || sorteo) raf = requestAnimationFrame(cuadro);
  }
  function destruir() { if (!vivo) return; vivo = false; cancelAnimationFrame(raf); ob.disconnect(); mats.forEach(x => { x.map.dispose(); x.dispose(); }); borrar(grande); if (vieja) borrar(vieja.o); gChica.dispose(); gGrande.dispose(); mate.dispose(); sc.environment.dispose(); r.dispose(); r.forceContextLoss(); cv.remove(); }

  llenar(op.resto); for (let i = 0; i < 260; i++) fisica(1 / 90, false); chicas.forEach(b => { b.v.set(0, 0, 0); b.w.set(0, 0, 0); });
  escena.prepend(cv); const ob = new ResizeObserver(medir); ob.observe(escena); ob.observe(escena.querySelector('.bg-caja')); medir(); if (op.grande >= 0) grande = hacerGrande(op.grande); cuadro(performance.now());
  return {
    destruir,
    // i = la que toca; resto = las que siguen en el bombo, incluida ella
    sacar(i, resto) { if (sorteo) return; if (grande) { vieja = { o: grande, p: grande.position.clone(), t0: performance.now() }; grande = null; } llenar([i].concat(resto.filter(x => x !== i)), true); sorteo = { i, t0: performance.now() }; pedir(); },
    poner(i, resto) { // sin animación: juego nuevo o cambio de lo que muestra la bolita
      sorteo = null; borrar(grande); grande = null; if (vieja) { borrar(vieja.o); vieja = null; } mats.forEach(x => { x.map.dispose(); x.dispose(); }); mats.clear(); chicas.forEach(b => todo.remove(b.o)); chicas = [];
      llenar(resto); for (let k = 0; k < 260; k++) fisica(1 / 90, false); if (i >= 0) grande = hacerGrande(i); hasta = performance.now() + 300; pedir();
    }
  };
}
