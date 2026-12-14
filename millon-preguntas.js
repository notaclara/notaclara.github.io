/* CREAPROFE: Notas · preguntas propias de «¿Quieres ser millonario?», para 1.° de secundaria. No se comparten con el bingo.
   Cada línea: pregunta | respuesta correcta | incorrecta | incorrecta | incorrecta
   El ORDEN importa: en cada tema van de la más fácil a la más difícil. La app mezcla las alternativas al mostrarlas. */
(function () {
  const T = (id, curso, emo, nombre, txt) => ({ id, curso, emo, nombre, items: txt.trim().split('\n').map(l => { const x = l.split('|').map(s => s.trim()); return { p: x[0], r: x[1], m: x.slice(2, 5) }; }) });

  /* ---------- Matemática: ejercicios armados con números que van creciendo (siempre los mismos, para poder continuar una partida).
     Los moldes van del más fácil al más difícil. Cada uno da la pregunta (p), el resultado (r), errores comunes (m) y la unidad (u). ---------- */
  const azar = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const num = (v) => v < 0 ? '−' + -v : String(v), par = (v) => v < 0 ? '(−' + -v + ')' : String(v);
  const mcd = (a, b) => b ? mcd(b, a % b) : a, mcm = (a, b) => a * b / mcd(a, b), sube = (f, a, b) => Math.round(a + (b - a) * f);
  function armar(id, emo, nombre, semilla, moldes, n, negativos) {
    const rnd = azar(semilla), ent = (a, b) => a + Math.floor(rnd() * (b - a + 1)), items = [], vistas = new Set();
    for (let k = 0; items.length < n && k < 4000; k++) {
      const f = items.length / (n - 1), x = moldes[Math.min(moldes.length - 1, Math.floor(f * (moldes.length - 2)) + ent(0, 2))](f, ent); if (!x || vistas.has(x.p)) continue;
      const r = x.r, dar = (v) => x.u === 'S/' ? 'S/ ' + num(v) : num(v) + (x.u || ''), mal = new Set();
      const cerca = (Math.abs(r) < 15 ? [r + 1, r - 1, r + 2, r - 2, r + 3] : [r + 10, r - 10, r + 1, r - 1, r + 2, r - 2, r + 5, r - 5]).sort(() => rnd() - .5);
      (x.m || []).concat(cerca).forEach(v => { if (mal.size < 3 && v !== r && Number.isInteger(v) && (negativos || v > 0)) mal.add(v); });
      if (mal.size < 3) continue; vistas.add(x.p); items.push({ p: x.p, r: dar(r), m: Array.from(mal).map(dar) });
    }
    return { id, curso: 'Matemática', emo, nombre, items };
  }
  const enteros = armar('m-enteros', '🌡️', 'Números enteros', 11, [
    (f, e) => { const a = e(3, 15), b = e(2, 12); return { p: '¿Cuánto es ' + a + ' − ' + (a + b) + '?', r: -b, m: [b, 2 * a + b] }; },
    (f, e) => { const a = -e(2, 12), b = -e(2, 12); return { p: '¿Cuánto es ' + par(a) + ' + ' + par(b) + '?', r: a + b, m: [-(a + b), a - b] }; },
    (f, e) => { const a = -e(2, 9), b = e(a * -1 + 1, 20); return { p: 'En Puno la temperatura era de ' + num(a) + ' °C y subió ' + b + ' °C. ¿Cuánto marca ahora?', r: a + b, u: ' °C', m: [b - a, -(a + b)] }; },
    (f, e) => { const a = e(2, 14), b = -e(2, 14); return { p: '¿Cuánto es ' + a + ' − ' + par(b) + '?', r: a - b, m: [a + b, -(a - b)] }; },
    (f, e) => { const a = -e(2, 12), b = (e(0, 1) ? 1 : -1) * e(2, 9); return { p: '¿Cuánto es ' + par(a) + ' × ' + par(b) + '?', r: a * b, m: [-a * b, a + b] }; },
    (f, e) => { const b = -e(2, 9), q = (e(0, 1) ? 1 : -1) * e(2, 12); return { p: '¿Cuánto es ' + par(b * q) + ' ÷ ' + par(b) + '?', r: q, m: [-q, b * q - b] }; },
    (f, e) => { const a = -e(3, 15), b = e(2, 7), d = -e(2, 6); return { p: '¿Cuánto es ' + num(a) + ' + ' + b + ' × ' + par(d) + '?', r: a + b * d, m: [(a + b) * d, a - b * d] }; },
    (f, e) => { const a = e(2, 9), b = e(10, 18), d = -e(2, 6); return { p: '¿Cuánto es (' + a + ' − ' + b + ') × ' + par(d) + '?', r: (a - b) * d, m: [-(a - b) * d, a - b * d] }; }
  ], 36, true);
  const ecuaciones = armar('m-ecuaciones', '⚖️', 'Ecuaciones', 23, [
    (f, e) => { const x = e(3, 25), a = e(4, 30); return { p: 'Si x + ' + a + ' = ' + (x + a) + ', ¿cuánto vale x?', r: x, m: [x + 2 * a] }; },
    (f, e) => { const x = e(3, 15), a = e(2, 9); return { p: 'Si ' + a + 'x = ' + a * x + ', ¿cuánto vale x?', r: x, m: [a * x - a, a * x + a] }; },
    (f, e) => { const x = e(2, 12), a = e(2, 8); return { p: 'Si x ÷ ' + a + ' = ' + x + ', ¿cuánto vale x?', r: x * a, m: [x + a, x] }; },
    (f, e) => { const x = e(2, 12), a = e(2, 7), b = e(1, 20); return { p: 'Si ' + a + 'x + ' + b + ' = ' + (a * x + b) + ', ¿cuánto vale x?', r: x, m: [a * x, x + b] }; },
    (f, e) => { const x = e(4, 15), a = e(2, 8), b = e(1, 20); return { p: 'Si ' + a + 'x − ' + b + ' = ' + num(a * x - b) + ', ¿cuánto vale x?', r: x, m: [a * x, x + 2] }; },
    (f, e) => { const x = e(4, 30), b = e(3, 20); return { p: 'El doble de un número, más ' + b + ', es ' + (2 * x + b) + '. ¿Cuál es el número?', r: x, m: [2 * x, x + b] }; },
    (f, e) => { const x = e(2, 10), a = e(2, 6), b = e(1, 8); return { p: 'Si ' + a + '(x + ' + b + ') = ' + a * (x + b) + ', ¿cuánto vale x?', r: x, m: [x + b, x + 2 * b] }; },
    (f, e) => { const x = e(2, 12), d = e(2, 4), a = d + e(1, 4), b = e(1, 15); const k = (a - d) * x + b; return { p: 'Si ' + a + 'x + ' + b + ' = ' + d + 'x + ' + k + ', ¿cuánto vale x?', r: x, m: [(a - d) * x, x + 1] }; },
    (f, e) => { const x = e(8, 40); return { p: 'Tres números seguidos suman ' + (3 * x + 3) + '. ¿Cuál es el menor?', r: x, m: [x + 1, x + 2] }; }
  ], 36);
  const proporcion = armar('m-porcentajes', '🏷️', 'Porcentajes y proporciones', 37, [
    (f, e) => { const a = e(2, 30) * 10, q = [10, 50][e(0, 1)]; return { p: '¿Cuánto es el ' + q + '% de ' + a + '?', r: a * q / 100, m: [a * q / 1000, a - q] }; },
    (f, e) => { const a = e(2, 6), u = e(2, 9), b = a + e(1, 6); return { p: 'Si ' + a + ' cuadernos cuestan S/ ' + a * u + ', ¿cuánto cuestan ' + b + '?', r: b * u, u: 'S/', m: [a * u + b, b * u + u] }; },
    (f, e) => { const a = e(2, 15) * 20, q = [25, 20, 75][e(0, 2)]; return { p: '¿Cuánto es el ' + q + '% de ' + a + '?', r: a * q / 100, m: [a - a * q / 100, a - q] }; },
    (f, e) => { const a = e(3, 20) * 20, q = [10, 20, 25, 30][e(0, 3)]; return { p: 'Una mochila de S/ ' + a + ' tiene ' + q + '% de descuento. ¿Cuánto se paga?', r: a - a * q / 100, u: 'S/', m: [a * q / 100, a - q] }; },
    (f, e) => { const d = [2, 3, 4][e(0, 2)], o = e(2, 5), t = d * e(2, 5), k = o * d; return { p: o + ' obreros hacen una pared en ' + t + ' días. ¿En cuántos días la hacen ' + k + ' obreros al mismo ritmo?', r: t / d, u: ' días', m: [t * d, t] }; },
    (f, e) => { const t = [20, 25, 40, 50][e(0, 3)], q = e(1, 9) * 100 / t > 95 ? 20 : e(1, 9), v = q * 100 / t; return Number.isInteger(v) && q < t ? { p: 'En un salón de ' + t + ' alumnos faltaron ' + q + '. ¿Qué porcentaje faltó?', r: v, u: '%', m: [q, 100 - v] } : null; },
    (f, e) => { const t = e(2, 12) * 20, q = [10, 20, 25, 40][e(0, 3)]; return { p: 'El ' + q + '% de un número es ' + t * q / 100 + '. ¿Cuál es el número?', r: t, m: [t * q / 100 + q, t * q / 50] }; },
    (f, e) => { const a = e(2, 10) * 100; return { p: 'Un precio de S/ ' + a + ' sube 10% y luego baja 10%. ¿Cuánto queda?', r: a * 99 / 100, u: 'S/', m: [a, a * 101 / 100, a * 90 / 100] }; }
  ], 36);
  const potencias = armar('m-potencias', '🧮', 'Potencias, divisores y múltiplos', 41, [
    (f, e) => { const a = e(4, 12); return { p: '¿Cuánto es ' + a + '²?', r: a * a, m: [a * 2, a * a + a] }; },
    (f, e) => { const a = e(4, 15); return { p: '¿Cuál es la raíz cuadrada de ' + a * a + '?', r: a, m: [a * 2, a + 2] }; },
    (f, e) => { const a = e(2, 6); return { p: '¿Cuánto es ' + a + '³?', r: a * a * a, m: [a * 3, a * a] }; },
    (f, e) => { const g = e(2, 8), a = g * e(2, 6), b = g * e(2, 7), r = mcd(a, b); return a !== b && r > 1 ? { p: '¿Cuál es el máximo común divisor de ' + a + ' y ' + b + '?', r, m: [mcm(a, b), r * 2] } : null; },
    (f, e) => { const a = e(4, 15), b = e(4, 18), r = mcm(a, b); return a !== b && r !== a && r !== b ? { p: '¿Cuál es el mínimo común múltiplo de ' + a + ' y ' + b + '?', r, m: [a * b, mcd(a, b), r * 2] } : null; },
    (f, e) => { const a = e(2, 4), m = e(2, 4), n = e(2, 3); return { p: '¿A qué exponente queda elevado el ' + a + ' en ' + a + sup(m) + ' × ' + a + sup(n) + '?', r: m + n, m: [m * n, Math.abs(m - n)] }; },
    (f, e) => { const a = e(2, 6), b = e(2, 5), d = e(2, 9); return { p: '¿Cuánto es ' + a + '² + ' + b + ' × ' + d + '?', r: a * a + b * d, m: [(a * a + b) * d, a * 2 + b * d] }; },
    (f, e) => { const a = [6, 8, 10, 12, 15][e(0, 4)], b = [9, 14, 18, 20][e(0, 3)], r = mcm(a, b); return { p: 'Dos buses salen juntos. Uno sale cada ' + a + ' minutos y el otro cada ' + b + '. ¿En cuántos minutos volverán a salir juntos?', r, u: ' min', m: [a * b, a + b, r * 2] }; }
  ], 36);
  function sup(n) { return ['⁰', '¹', '²', '³', '⁴', '⁵'][n]; }

  window.MILLON_CURSOS = ['Matemática', 'Comunicación', 'Ciencia y Tecnología', 'Ciencias Sociales', 'Inglés', 'Cultura general'];
  window.MILLON_TEMAS = [enteros, ecuaciones, proporcion, potencias,
    T('m-fracciones', 'Matemática', '🍕', 'Fracciones y decimales', `
¿Qué decimal es igual a 1/2? | 0,5 | 0,2 | 1,2 | 0,05
¿Qué fracción es equivalente a 2/3? | 4/6 | 3/4 | 4/9 | 2/6
¿Cuánto es 1/2 + 1/4? | 3/4 | 2/6 | 1/6 | 2/4
¿Cuál es el mayor? | 0,7 | 0,65 | 0,07 | 0,569
¿Qué fracción es igual a 0,25? | 1/4 | 1/25 | 2/5 | 1/2
¿Cuánto es 3/5 de 40? | 24 | 15 | 8 | 30
Simplifica 18/24. | 3/4 | 2/3 | 1/2 | 4/3
¿Cuánto es 1,2 + 0,35? | 1,55 | 0,47 | 1,235 | 4,7
¿Qué fracción es igual a «2 enteros y 1/4»? | 9/4 | 7/4 | 3/4 | 5/4
¿Cuánto es 2,5 × 4? | 10 | 8,5 | 6,5 | 100
¿Cuánto es 2/3 + 1/6? | 5/6 | 1/3 | 1/2 | 2/9
¿Cuánto es 3/4 − 1/3? | 5/12 | 2/1 | 1/2 | 7/12
¿Cuánto es 2/5 × 15/4? | 3/2 | 17/9 | 3/4 | 6/5
¿Cuánto es 0,3 × 0,2? | 0,06 | 0,6 | 0,5 | 0,006
¿Cuánto es 3/4 ÷ 1/2? | 3/2 | 3/8 | 2/3 | 1/2
¿Qué fracción está entre 1/3 y 1/2? | 2/5 | 1/4 | 3/5 | 2/3
¿Cuánto es 6 ÷ 0,5? | 12 | 3 | 30 | 1,2
¿Qué fracción es igual a 0,333…? | 1/3 | 3/10 | 33/100 | 3/100
Comes 1/3 de una torta y luego la mitad de lo que quedaba. ¿Cuánto queda? | 1/3 | 1/6 | 1/2 | 2/3
Un tanque tiene 24 litros y está a 3/8 de su capacidad. ¿Cuánto le entra en total? | 64 litros | 72 litros | 48 litros | 40 litros`),
    T('m-geometria', 'Matemática', '📐', 'Geometría', `
¿Cómo se llama un ángulo de 90°? | Recto | Agudo | Obtuso | Llano
¿Cómo se llama el triángulo con sus tres lados iguales? | Equilátero | Isósceles | Escaleno | Rectángulo
¿Cuánto suman los ángulos interiores de un triángulo? | 180° | 90° | 360° | 270°
¿Cuál es el perímetro de un rectángulo de 8 cm por 5 cm? | 26 cm | 40 cm | 13 cm | 21 cm
Una circunferencia tiene 14 cm de diámetro. ¿Cuánto mide su radio? | 7 cm | 28 cm | 14 cm | 3,5 cm
¿Cuál es el área de un triángulo de base 10 cm y altura 6 cm? | 30 cm² | 60 cm² | 16 cm² | 32 cm²
¿Cuál es el complemento de un ángulo de 35°? | 55° | 145° | 65° | 45°
¿Cuál es el suplemento de un ángulo de 110°? | 70° | 20° | 250° | 80°
Dos ángulos de un triángulo miden 50° y 60°. ¿Cuánto mide el tercero? | 70° | 80° | 60° | 110°
Un cuadrado tiene 64 cm² de área. ¿Cuánto mide su lado? | 8 cm | 16 cm | 32 cm | 4 cm
¿Cuánto suman los ángulos interiores de un cuadrilátero? | 360° | 180° | 540° | 270°
¿Cuál es el volumen de un cubo de 3 cm de arista? | 27 cm³ | 9 cm³ | 18 cm³ | 12 cm³
¿Cuántas aristas tiene un cubo? | 12 | 8 | 6 | 10
Un cuadrado tiene 36 cm de perímetro. ¿Cuál es su área? | 81 cm² | 36 cm² | 18 cm² | 72 cm²
¿Cuál es el volumen de una caja de 5 cm × 4 cm × 3 cm? | 60 cm³ | 12 cm³ | 47 cm³ | 94 cm³
Con π = 3,14, ¿cuánto mide una circunferencia de 5 cm de radio? | 31,4 cm | 15,7 cm | 78,5 cm | 62,8 cm
¿Cuántas diagonales tiene un pentágono? | 5 | 10 | 3 | 7
Un trapecio tiene bases de 6 cm y 10 cm, y 4 cm de altura. ¿Cuál es su área? | 32 cm² | 64 cm² | 40 cm² | 24 cm²
Con π = 3,14, ¿cuál es el área de un círculo de 10 cm de radio? | 314 cm² | 31,4 cm² | 62,8 cm² | 100 cm²
¿Cuánto suman los ángulos interiores de un hexágono? | 720° | 540° | 360° | 900°`),

    T('m-ortografia', 'Comunicación', '✍️', 'Ortografía y tildes', `
¿Cuál está bien escrita? | excelente | exelente | ecselente | escelente
¿Cuál lleva tilde? | camión | reloj | papel | feliz
¿Qué clase de palabra es «música» por su acento? | Esdrújula | Grave | Aguda | Sobresdrújula
¿Qué clase de palabra es «árbol» por su acento? | Grave | Aguda | Esdrújula | Sobresdrújula
¿Cuál NO lleva tilde? | examen | exámenes | lápiz | fácil
¿Cuál está bien escrita? | había | abía | habia | avía
«Tuvimos que ___ la puerta». ¿Cuál completa bien? | abrir | habrir | avrir | havrir
«Ayer yo ___ por el parque». ¿Cuál completa bien? | anduve | andé | andube | andí
¿Cuál oración está bien escrita? | Ojalá haya clases | Ojalá halla clases | Ojalá allá clases | Ojalá haiga clases
«No sé ___ llegaste tarde». ¿Cuál completa bien? | por qué | porque | porqué | por que
«Vamos ___ ver el partido». ¿Cuál completa bien? | a | ha | ah | á
¿Cuál oración lleva bien las tildes? | Él tomó té | El tomó té | Él tomó te | Él tomo té
¿Cuál está bien escrita? | absorber | absorver | adsorver | abzorber
¿Qué signo separa los elementos de una enumeración? | La coma | El punto | Los dos puntos | El guion
¿En cuál palabra hay un hiato? | poeta | causa | peine | ciudad
¿Cuál es el plural de «carácter»? | caracteres | carácteres | caractéres | carácters
¿En cuál «más» está bien usado? | Quiero más pan | Vine, más no te vi | Es tarde, más iré | Lo busqué, más no estaba
«No fue a Ica, ___ a Nasca». ¿Cuál completa bien? | sino | si no | sinó | sí no
¿Cuál está bien escrita? | exhibición | exibición | excibición | ehibición
¿Cuál palabra lleva tilde por tener hiato? | baúl | camión | también | avión`),
    T('m-gramatica', 'Comunicación', '🔤', 'Gramática', `
¿Qué clase de palabra es «saltar»? | Verbo | Sustantivo | Adjetivo | Adverbio
En «Las flores rojas», ¿cuál es el adjetivo? | rojas | flores | las | ninguno
En «María compró pan», ¿cuál es el predicado? | compró pan | María | pan | María compró
¿Qué clase de palabra es «lentamente»? | Adverbio | Adjetivo | Verbo | Sustantivo
En «Los niños de mi barrio juegan», ¿cuál es el núcleo del sujeto? | niños | barrio | juegan | mi
¿Cuál es un sustantivo abstracto? | libertad | mesa | perro | montaña
¿Cuál es un sustantivo colectivo? | jauría | perro | lobo | cachorro
¿Qué clase de palabra es «desde»? | Preposición | Conjunción | Adverbio | Pronombre
¿Qué clase de palabra es «nosotros»? | Pronombre | Sustantivo | Artículo | Preposición
En «Llegamos tarde», ¿cuál es el sujeto? | Nosotros (tácito) | tarde | Llegamos | Ellos (tácito)
¿Cuál es el participio de «escribir»? | escrito | escribido | escribiendo | escribir
¿Qué palabra es una conjunción? | pero | sobre | muy | aquel
¿En qué tiempo está «Ellos habían llegado»? | Pretérito pluscuamperfecto | Pretérito imperfecto | Futuro simple | Presente
En «Le di un regalo a mi madre», ¿cuál es el objeto directo? | un regalo | a mi madre | le | di
En «Le di un regalo a mi madre», ¿cuál es el objeto indirecto? | a mi madre | un regalo | di | regalo
¿En qué modo está «Ojalá llueva»? | Subjuntivo | Indicativo | Imperativo | Condicional
¿Qué oración tiene verbo copulativo? | El cielo está azul | El cielo truena | Miro el cielo | Llueve mucho
¿Cuál es la raíz de «panadería»? | pan | panad | ería | panader
¿Qué tipo de palabra es «sacacorchos»? | Compuesta | Derivada | Simple | Primitiva
En «La puerta fue abierta por Juan», ¿en qué voz está el verbo? | Pasiva | Activa | Media | Refleja`),
    T('m-vocabulario', 'Comunicación', '💬', 'Vocabulario y expresiones', `
¿Cuál es el sinónimo de «veloz»? | rápido | fuerte | lento | alto
¿Cuál es el antónimo de «escaso»? | abundante | poco | pequeño | raro
Si algo «cuesta un ojo de la cara», es… | muy caro | muy feo | muy fácil | doloroso
¿Qué significa «perseverar»? | Seguir intentando | Rendirse pronto | Conservar comida | Mirar de lejos
¿Cuál es el antónimo de «generoso»? | egoísta | amable | bondadoso | valiente
«Más vale pájaro en mano que cien volando» aconseja… | cuidar lo seguro | cazar aves | soñar en grande | viajar lejos
¿Qué significa «empatía»? | Entender lo que siente otro | Ganar por igual | Tener mucha energía | Hablar en público
¿Cuál es el sinónimo de «obsequio»? | regalo | deuda | insulto | pedido
¿Cómo se llaman las palabras que suenan igual y se escriben distinto? | Homófonas | Sinónimas | Antónimas | Parónimas
¿Qué significa el prefijo «sub-» en «submarino»? | Debajo | Encima | Dentro | Contra
¿Qué significa «efímero»? | Que dura muy poco | Que huele bien | Que es enorme | Que nunca termina
¿Cuál es el antónimo de «innato»? | aprendido | natural | nacido | propio
¿Qué significa «austero»? | Sencillo, sin lujos | Del sur | Muy ruidoso | Lleno de adornos
¿Qué significa «ambiguo»? | Que se entiende de varias formas | Que es muy antiguo | Que está en el aire | Que tiene lados iguales
¿Qué significa la raíz «hidro» en «hidrosfera»? | Agua | Aire | Tierra | Fuego
¿Qué significa «elocuente»? | Que habla de forma convincente | Que está loco | Que escucha poco | Que cuenta dinero
Médico es a hospital como juez es a… | juzgado | ley | abogado | cárcel
¿Cuál es el sinónimo de «ocaso»? | atardecer | amanecer | casualidad | mediodía
¿Qué significa «inexorable»? | Que no se puede evitar | Que no se puede ver | Que no tiene precio | Que no se sabe
¿Cuál es el sinónimo de «lacónico»? | breve | triste | largo | lechoso`),
    T('m-literatura', 'Comunicación', '📖', 'Literatura', `
¿Cómo se llama cada línea de un poema? | Verso | Párrafo | Capítulo | Estrofa
¿Cómo se llama un grupo de versos? | Estrofa | Rima | Párrafo | Acto
¿Cuáles son las tres partes de la narración? | Inicio, nudo y desenlace | Verso, rima y estrofa | Sujeto, verbo y objeto | Título, lema y final
¿Qué relato corto deja una moraleja, muchas veces con animales? | Fábula | Novela | Noticia | Crónica
¿A qué género pertenece una obra de teatro? | Dramático | Narrativo | Lírico | Periodístico
¿Qué figura literaria hay en «Tus ojos son como el mar»? | Símil | Hipérbole | Metáfora | Anáfora
¿Qué figura hay en «Te lo dije un millón de veces»? | Hipérbole | Símil | Anáfora | Onomatopeya
¿Qué figura hay en «El viento me susurra»? | Personificación | Símil | Hipérbole | Anáfora
¿Quién escribió «Don Quijote de la Mancha»? | Miguel de Cervantes | Pablo Neruda | William Shakespeare | César Vallejo
¿Quién escribió «Paco Yunque»? | César Vallejo | Ricardo Palma | Ciro Alegría | José Santos Chocano
¿Quién escribió «El Caballero Carmelo»? | Abraham Valdelomar | César Vallejo | Ricardo Palma | Julio Ramón Ribeyro
¿Quién escribió las «Tradiciones peruanas»? | Ricardo Palma | Mario Vargas Llosa | José María Arguedas | Abraham Valdelomar
¿Quién escribió «Los gallinazos sin plumas»? | Julio Ramón Ribeyro | César Vallejo | Abraham Valdelomar | Mario Vargas Llosa
¿Qué figura hay en «Las perlas de tu boca», por los dientes? | Metáfora | Símil | Hipérbole | Onomatopeya
¿Cómo se llama el narrador que sabe todo de los personajes? | Omnisciente | Protagonista | Testigo | Personaje secundario
¿A quién se atribuye «La Ilíada»? | Homero | Sófocles | Virgilio | Platón
¿Quién escribió «Los ríos profundos»? | José María Arguedas | Ciro Alegría | Manuel Scorza | Alfredo Bryce Echenique
¿Quién escribió «Los perros hambrientos»? | Ciro Alegría | José María Arguedas | Ricardo Palma | José Carlos Mariátegui
¿Cuántos versos tiene un soneto? | 14 | 10 | 12 | 16
¿En qué libro de Vallejo está el verso «Hay golpes en la vida, tan fuertes»? | Los heraldos negros | Trilce | Poemas humanos | España, aparta de mí este cáliz`),
    T('m-textos', 'Comunicación', '📰', 'Comprensión y tipos de texto', `
¿Qué texto da instrucciones para cocinar? | Receta | Noticia | Cuento | Poema
¿Qué texto informa un hecho reciente? | Noticia | Fábula | Novela | Receta
¿Cómo se llama lo más importante que dice un texto? | Idea principal | Título | Ejemplo | Dato curioso
¿Qué busca un texto argumentativo? | Convencer | Contar un cuento | Dar instrucciones | Describir un paisaje
¿Qué busca un texto expositivo? | Informar o explicar | Hacer reír | Vender algo | Narrar una historia
¿Cuál es una opinión y no un hecho? | El ceviche es el mejor plato | Lima es la capital del Perú | El agua hierve a 100 °C | El Perú limita con Chile
¿Qué texto dice cómo es una persona o un lugar? | Descriptivo | Argumentativo | Instructivo | Narrativo
¿Qué expresa el conector «sin embargo»? | Contraste | Causa | Tiempo | Conclusión
¿Qué indica el conector «porque»? | Causa | Contraste | Adición | Orden
¿Qué indica el conector «por lo tanto»? | Consecuencia | Contraste | Ejemplo | Tiempo
¿Qué es inferir? | Deducir algo que no está dicho | Copiar el texto | Leer en voz alta | Subrayar todo
¿Qué contiene un buen resumen? | Las ideas principales | Todos los ejemplos | Mi opinión | Los diálogos completos
«Salió con paraguas y botas». ¿Qué se puede inferir? | Que llovía | Que era verano | Que iba a nadar | Que era de noche
¿Cómo se llama la postura que defiende un texto argumentativo? | Tesis | Verso | Nudo | Titular
¿Qué parte de la noticia resume lo más importante debajo del titular? | La bajada | El cuerpo | La firma | El pie de foto
¿Qué organizador muestra hechos en orden de tiempo? | Línea de tiempo | Mapa conceptual | Cuadro comparativo | Diagrama de Venn
¿Qué organizador muestra semejanzas y diferencias con círculos? | Diagrama de Venn | Línea de tiempo | Espina de pescado | Mapa mental
¿Qué texto periodístico expresa la opinión del diario? | Editorial | Noticia | Entrevista | Reportaje
¿Qué función del lenguaje domina en «¡Cierra la puerta!»? | Apelativa | Poética | Referencial | Metalingüística
¿Qué función del lenguaje domina en un diccionario? | Metalingüística | Emotiva | Apelativa | Fática`),

    T('m-celula', 'Ciencia y Tecnología', '🔬', 'Célula y seres vivos', `
¿Cuál es la unidad básica de los seres vivos? | La célula | El átomo | El tejido | El órgano
¿Con qué instrumento se observan las células? | Microscopio | Telescopio | Termómetro | Periscopio
¿Qué parte de la célula guarda el ADN? | El núcleo | La membrana | El citoplasma | La pared celular
¿Qué proceso usan las plantas para fabricar su alimento? | Fotosíntesis | Respiración | Digestión | Fermentación
¿Qué cubre y protege a toda célula? | La membrana | El núcleo | La vacuola | El cloroplasto
¿Qué pigmento verde capta la luz en las plantas? | Clorofila | Hemoglobina | Melanina | Caroteno
¿Qué gas toman las plantas para la fotosíntesis? | Dióxido de carbono | Oxígeno | Nitrógeno | Helio
¿Qué tienen las células vegetales y no las animales? | Cloroplastos | Núcleo | Membrana | Citoplasma
¿Qué organelo produce la energía de la célula? | La mitocondria | El ribosoma | La vacuola | El lisosoma
¿Cómo se llama un grupo de células con la misma función? | Tejido | Órgano | Sistema | Organismo
¿Cómo se llaman las células sin núcleo definido? | Procariotas | Eucariotas | Vegetales | Animales
¿Cuál es un ser vivo unicelular? | La bacteria | El helecho | La lombriz | El musgo
¿A qué reino pertenecen los champiñones? | Fungi | Plantas | Animal | Monera
¿Qué parte de la célula vegetal le da rigidez? | La pared celular | La membrana | El núcleo | La mitocondria
¿Qué organelo fabrica las proteínas? | El ribosoma | El cloroplasto | El lisosoma | La vacuola
¿A qué reino pertenecen las bacterias? | Monera | Protista | Fungi | Animal
¿Cómo se llama la división que da dos células iguales? | Mitosis | Meiosis | Ósmosis | Simbiosis
¿Quién vio y nombró las células por primera vez, en un corcho? | Robert Hooke | Louis Pasteur | Charles Darwin | Gregor Mendel
¿Cómo se llama el paso del agua por la membrana celular? | Ósmosis | Mitosis | Fagocitosis | Fotólisis
¿Quién creó el sistema de dos nombres para las especies? | Carlos Linneo | Charles Darwin | Isaac Newton | Robert Hooke`),
    T('m-cuerpo', 'Ciencia y Tecnología', '🫀', 'Cuerpo humano', `
¿Qué órgano bombea la sangre? | El corazón | El hígado | El pulmón | El riñón
¿A qué sistema pertenecen los pulmones? | Respiratorio | Digestivo | Circulatorio | Nervioso
¿Qué protege al cerebro? | El cráneo | Las costillas | La columna | La pelvis
¿Dónde empieza la digestión? | En la boca | En el estómago | En el intestino | En el hígado
¿Qué órganos filtran la sangre y forman la orina? | Los riñones | Los pulmones | El páncreas | El bazo
¿Cómo se llaman las células del sistema nervioso? | Neuronas | Plaquetas | Glóbulos rojos | Miocitos
¿Cuál es el órgano más grande del cuerpo? | La piel | El hígado | El cerebro | El pulmón
¿Qué mineral falta en la anemia más común? | Hierro | Calcio | Yodo | Flúor
¿Dónde se absorben la mayoría de los nutrientes? | En el intestino delgado | En el estómago | En el esófago | En el intestino grueso
¿Qué células transportan el oxígeno? | Glóbulos rojos | Glóbulos blancos | Plaquetas | Neuronas
¿Cuál es el hueso más largo del cuerpo? | Fémur | Húmero | Tibia | Radio
¿Qué células defienden al cuerpo de infecciones? | Glóbulos blancos | Glóbulos rojos | Plaquetas | Neuronas
¿Cuántos huesos tiene un adulto? | 206 | 106 | 306 | 180
¿Qué vasos llevan la sangre desde el corazón? | Arterias | Venas | Bronquios | Nervios
¿Qué ayuda a que la sangre coagule? | Las plaquetas | Los glóbulos rojos | La saliva | La bilis
¿Cuántas cavidades tiene el corazón humano? | 4 | 2 | 3 | 6
¿Qué hormona regula el azúcar en la sangre? | Insulina | Adrenalina | Melatonina | Estrógeno
¿Qué órgano produce la bilis? | El hígado | El páncreas | El estómago | El riñón
¿Dónde ocurre el intercambio de gases en los pulmones? | En los alvéolos | En la tráquea | En la laringe | En la faringe
¿Qué parte del encéfalo controla el equilibrio? | El cerebelo | El bulbo raquídeo | El hipotálamo | El nervio óptico`),
    T('m-materia', 'Ciencia y Tecnología', '🧪', 'Materia y energía', `
¿Cómo se llama el paso de líquido a gas? | Vaporización | Solidificación | Fusión | Condensación
¿Cómo se llama el paso de sólido a líquido? | Fusión | Evaporación | Condensación | Solidificación
¿Cuál es la fórmula del agua? | H₂O | CO₂ | O₂ | NaCl
¿Cuál es una fuente de energía renovable? | El viento | El petróleo | El carbón | El gas natural
¿Qué material conduce mejor la electricidad? | Cobre | Madera | Plástico | Vidrio
¿Cuál es una mezcla homogénea? | Agua con sal disuelta | Agua con arena | Ensalada | Agua con aceite
¿Con qué se mide la masa? | Balanza | Termómetro | Regla | Cronómetro
¿Cuál es un cambio químico? | Quemar papel | Derretir hielo | Romper un vidrio | Cortar madera
¿Qué partícula tiene carga negativa? | El electrón | El protón | El neutrón | El núcleo
¿Cómo se separa la arena del agua? | Por filtración | Por destilación | Con un imán | Por fusión
¿Qué partículas están en el núcleo del átomo? | Protones y neutrones | Solo electrones | Electrones y protones | Moléculas
¿Cómo se llama el paso directo de sólido a gas? | Sublimación | Fusión | Condensación | Solidificación
¿Cuál es el símbolo químico del hierro? | Fe | Hi | Ir | H
¿Qué energía tiene un cuerpo en movimiento? | Cinética | Potencial | Química | Nuclear
¿Cómo se calcula la densidad? | Masa ÷ volumen | Volumen ÷ masa | Masa × volumen | Masa + volumen
¿Con qué unidad se mide la fuerza? | Newton | Vatio | Litro | Voltio
¿Qué dice la ley de conservación de la energía? | No se crea ni se destruye | Siempre aumenta | Se acaba con el uso | Solo viene del Sol
¿Qué indica el número atómico? | La cantidad de protones | La cantidad de neutrones | El peso total | El tamaño del átomo
Un cuerpo tiene 60 g y ocupa 20 cm³. ¿Cuál es su densidad? | 3 g/cm³ | 40 g/cm³ | 80 g/cm³ | 1200 g/cm³
¿Cuál es el símbolo químico del sodio? | Na | So | S | Sd`),
    T('m-ecosistemas', 'Ciencia y Tecnología', '🌿', 'Ecosistemas y ambiente', `
¿Qué come un animal herbívoro? | Plantas | Carne | Insectos | Peces
¿Qué seres vivos son productores? | Las plantas | Los leones | Los hongos | Las aves
¿Cómo se llama el lugar donde vive una especie? | Hábitat | Nicho | Bioma | Población
En pasto → conejo → zorro, ¿cuál es el consumidor primario? | El conejo | El pasto | El zorro | El Sol
¿Qué seres descomponen la materia muerta? | Hongos y bacterias | Las plantas | Los herbívoros | Las aves
¿Qué es un factor abiótico? | La temperatura | Un árbol | Una bacteria | Un puma
¿Cómo se llama el paso del polen de una flor a otra? | Polinización | Germinación | Digestión | Evaporación
¿Cuál es el principal gas del efecto invernadero que produce el ser humano? | Dióxido de carbono | Oxígeno | Nitrógeno | Helio
¿Qué son las tres erres? | Reducir, reutilizar, reciclar | Regar, rezar, reciclar | Romper, reparar, regalar | Recoger, repartir, revisar
¿Cómo se llama la pérdida de bosques por la tala? | Deforestación | Erosión | Sequía | Extinción
¿Qué es una especie endémica? | La que vive en un solo lugar | La que ya no existe | La que vive en todo el mundo | La que causa enfermedades
¿Qué relación hay cuando las dos especies se benefician? | Mutualismo | Parasitismo | Depredación | Competencia
¿Qué relación hay entre la pulga y el perro? | Parasitismo | Mutualismo | Comensalismo | Depredación
¿Qué capa nos protege de los rayos ultravioleta? | La capa de ozono | La corteza | La hidrosfera | La troposfera
¿De dónde viene casi toda la energía de los ecosistemas? | Del Sol | Del suelo | Del viento | De la lluvia
¿Qué contamina los ríos en la minería ilegal de oro? | Mercurio | Calcio | Cloro | Yodo
¿Cómo se llama un conjunto de individuos de la misma especie en un lugar? | Población | Comunidad | Bioma | Biosfera
¿Qué área protegida peruana está en Madre de Dios? | Parque Nacional del Manu | Reserva de Paracas | Parque Huascarán | Lomas de Lachay
¿Qué fenómeno calienta el mar peruano cada ciertos años? | El Niño | La Niña | La corriente de Humboldt | El tsunami
¿Qué parte de la energía pasa de un nivel trófico al siguiente, más o menos? | 10% | 50% | 90% | 100%`),
    T('m-universo', 'Ciencia y Tecnología', '🪐', 'La Tierra y el universo', `
¿Cuántos planetas tiene el sistema solar? | 8 | 9 | 7 | 10
¿Qué causa el día y la noche? | La rotación de la Tierra | Las nubes | La Luna | La traslación
¿Cómo se llama nuestra galaxia? | Vía Láctea | Andrómeda | Osa Mayor | Orión
¿Cuál es el planeta más cercano al Sol? | Mercurio | Venus | Marte | Tierra
¿Cuál es el planeta más grande del sistema solar? | Júpiter | Saturno | Neptuno | Tierra
¿Cuánto dura la traslación de la Tierra? | Unos 365 días | 24 horas | 28 días | 100 años
¿Cómo se llama la capa de aire que rodea la Tierra? | Atmósfera | Corteza | Manto | Núcleo
¿Con qué se registran los sismos? | Sismógrafo | Termómetro | Barómetro | Balanza
¿Qué es el Sol? | Una estrella | Un planeta | Un satélite | Un cometa
¿Qué ocurre cuando la Luna se pone entre el Sol y la Tierra? | Eclipse solar | Eclipse lunar | Luna llena | Solsticio
¿Cuál es la capa más interna de la Tierra? | El núcleo | La corteza | El manto | La litosfera
¿Qué fuerza mantiene a los planetas en órbita? | La gravedad | El magnetismo | El viento solar | La fricción
¿Qué teoría explica el origen del universo? | Big Bang | Geocéntrica | Celular | Evolución
¿Qué causa las estaciones del año? | La inclinación del eje de la Tierra | La distancia a la Luna | Las manchas solares | El viento
¿Qué placa choca con la Sudamericana y causa sismos en el Perú? | La placa de Nazca | La placa Africana | La placa del Pacífico | La placa Euroasiática
¿Cuál es el gas más abundante en el aire? | Nitrógeno | Oxígeno | Dióxido de carbono | Hidrógeno
¿Quién propuso que la Tierra gira alrededor del Sol, en 1543? | Nicolás Copérnico | Ptolomeo | Aristóteles | Isaac Newton
¿Cuánto tarda en llegar la luz del Sol a la Tierra? | Unos 8 minutos | 1 segundo | 1 hora | 1 día
¿Cómo se llamaba el antiguo continente único? | Pangea | Atlántida | Oceanía | Beringia
¿Cuál es la capa de la atmósfera donde ocurre el clima? | Troposfera | Estratosfera | Mesosfera | Termosfera`),

    T('m-antiguo', 'Ciencias Sociales', '🏺', 'Primeras civilizaciones', `
¿En qué país están las pirámides de Guiza? | Egipto | Grecia | Irak | India
¿Junto a qué río creció Egipto? | Nilo | Tigris | Ganges | Amazonas
¿Cómo se llamaba el gobernante de Egipto? | Faraón | Emperador | Inca | Cónsul
¿Qué descubrimiento permitió cocinar y calentarse en la Prehistoria? | El fuego | La rueda | El hierro | La escritura
¿Qué actividad hizo sedentario al ser humano? | La agricultura | La caza | La pesca | La guerra
¿Entre qué ríos estaba Mesopotamia? | Tigris y Éufrates | Nilo y Congo | Indo y Ganges | Rin y Danubio
¿Cómo se llama la escritura de los egipcios? | Jeroglífica | Cuneiforme | Alfabética | Gótica
¿En qué continente apareció el ser humano? | África | Asia | Europa | América
¿Qué período va primero? | Paleolítico | Neolítico | Edad de los Metales | Edad Media
¿Cómo se llama la escritura de Mesopotamia? | Cuneiforme | Jeroglífica | Latina | Quipu
¿Qué invento marca el fin de la Prehistoria? | La escritura | La rueda | El arco | La brújula
¿En qué ciudad griega nació la democracia? | Atenas | Esparta | Troya | Corinto
¿Qué ciudad griega era famosa por sus guerreros? | Esparta | Atenas | Delfos | Olimpia
¿Qué lengua hablaban los antiguos romanos? | Latín | Griego | Árabe | Italiano
¿Por dónde se cree que llegaron los primeros pobladores a América? | El estrecho de Bering | El canal de Panamá | El cabo de Hornos | El estrecho de Gibraltar
¿Cómo se llama el código de leyes más famoso de Babilonia? | Código de Hammurabi | Las Doce Tablas | La Carta Magna | Código Justiniano
¿Quién fue el primer emperador de Roma? | Augusto | Julio César | Nerón | Constantino
¿En qué año cayó el Imperio romano de Occidente? | 476 | 1492 | 1453 | 776
¿Qué piedra permitió descifrar los jeroglíficos? | La piedra de Rosetta | La piedra del Sol | La estela Raimondi | La piedra negra
¿Qué filósofo fue maestro de Alejandro Magno? | Aristóteles | Sócrates | Platón | Pitágoras`),
    T('m-preinca', 'Ciencias Sociales', '🗿', 'Culturas del antiguo Perú', `
¿Qué cultura hizo las famosas líneas en el desierto? | Nasca | Chavín | Chimú | Wari
¿Cuál es la civilización más antigua de América? | Caral | Inca | Moche | Tiahuanaco
¿En qué departamento está Chavín de Huántar? | Áncash | Ica | Puno | Cusco
¿Qué cultura hizo mantos muy finos y trepanaciones? | Paracas | Moche | Chimú | Lima
¿Qué cultura hizo los huacos retratos? | Moche | Nasca | Wari | Paracas
¿Cuál era la capital de los chimúes? | Chan Chan | Caral | Kuélap | Sipán
¿De qué material es la ciudad de Chan Chan? | Adobe | Piedra | Madera | Ladrillo
¿En qué departamento está Chan Chan? | La Libertad | Lambayeque | Piura | Áncash
¿A qué cultura perteneció el Señor de Sipán? | Moche | Chimú | Nasca | Chavín
¿Qué cultura construyó Kuélap? | Chachapoyas | Wari | Paracas | Tiahuanaco
¿Qué arqueólogo descubrió la tumba del Señor de Sipán? | Walter Alva | Julio C. Tello | Max Uhle | Hiram Bingham
¿Quién es llamado padre de la arqueología peruana? | Julio C. Tello | Walter Alva | Federico Kauffmann | Ruth Shady
¿Qué arqueóloga dirige las investigaciones en Caral? | Ruth Shady | María Reiche | Rebeca Carrión | Martha Hildebrandt
¿Quién dedicó su vida a estudiar las líneas de Nasca? | María Reiche | Ruth Shady | Julio C. Tello | Max Uhle
¿En qué región actual tuvo su capital el Imperio wari? | Ayacucho | Cusco | Arequipa | Junín
¿Junto a qué lago creció Tiahuanaco? | Titicaca | Junín | Parinacochas | Llanganuco
¿En qué valle está la ciudad de Caral? | Supe | Rímac | Moche | Chicama
¿Cómo llamó John Rowe al período de unidad cultural de Chavín? | Horizonte Temprano | Horizonte Tardío | Intermedio Tardío | Arcaico
¿Qué personaje gobernó la cultura Lambayeque, según la leyenda? | Naylamp | Tacaynamo | Manco Cápac | Aia Paec
¿Cuál era el dios principal de los moches? | Aia Paec | Wiracocha | Pachacámac | Kon`),
    T('m-incas', 'Ciencias Sociales', '🏯', 'El Tahuantinsuyo', `
¿Cuál era la capital del Tahuantinsuyo? | Cusco | Lima | Cajamarca | Quito
¿En cuántos suyos se dividía el Tahuantinsuyo? | 4 | 2 | 3 | 8
¿Cómo se llamaban los mensajeros de los incas? | Chasquis | Curacas | Amautas | Mitimaes
¿Con qué registraban cantidades los incas? | Quipus | Papiros | Monedas | Tablillas
Según la leyenda, ¿quién fundó el Cusco? | Manco Cápac | Pachacútec | Atahualpa | Huáscar
¿Cuál era el idioma oficial de los incas? | Quechua | Aimara | Muchik | Puquina
¿Qué dios era el principal del culto oficial inca? | Inti | Kon | Aia Paec | Naylamp
¿Cómo se llamaba la red de caminos incas? | Qhapaq Ñan | Coricancha | Collasuyo | Acllahuasi
¿Qué inca expandió el imperio y venció a los chancas? | Pachacútec | Huayna Cápac | Sinchi Roca | Huáscar
¿Cómo se llamaba la base de la sociedad inca, formada por familias? | Ayllu | Suyo | Panaca | Mita
¿Quiénes pelearon en la guerra civil antes de la conquista? | Huáscar y Atahualpa | Pachacútec y Túpac | Manco y Ayar | Pizarro y Almagro
¿En qué ciudad fue capturado Atahualpa? | Cajamarca | Cusco | Jauja | Tumbes
¿Cómo se llamaba el trabajo por turnos para el Estado? | Mita | Ayni | Minka | Ayllu
¿Cómo se llamaba la ayuda mutua entre familias? | Ayni | Mita | Yana | Tributo
¿Cómo se llamaban los jefes de los ayllus? | Curacas | Chasquis | Yanaconas | Aravicus
¿Dónde estudiaban los hijos de los nobles? | Yachayhuasi | Acllahuasi | Coricancha | Tambo
¿Qué suyo iba hacia el lago Titicaca? | Collasuyo | Chinchaysuyo | Antisuyo | Contisuyo
¿Cómo se llamaban los grupos trasladados a otras tierras? | Mitimaes | Yanaconas | Panacas | Orejones
¿En qué año fue capturado Atahualpa? | 1532 | 1492 | 1535 | 1572
¿Quién fue el último inca de Vilcabamba? | Túpac Amaru I | Manco Inca | Sayri Túpac | Titu Cusi Yupanqui`),
    T('m-geografia', 'Ciencias Sociales', '🏔️', 'Geografía del Perú y del mundo', `
¿Cuál es el océano más grande? | Pacífico | Atlántico | Índico | Ártico
¿Qué lago comparten Perú y Bolivia? | Titicaca | Junín | Parón | Huacachina
¿Cuál es el departamento más grande del Perú? | Loreto | Ucayali | Puno | Lima
¿Cuál es la montaña más alta del Perú? | Huascarán | Misti | Ausangate | Coropuna
¿Con cuántos países limita el Perú? | 5 | 4 | 3 | 6
¿Qué línea imaginaria divide la Tierra en norte y sur? | El ecuador | El meridiano de Greenwich | El trópico | El eje
¿Qué mide la latitud? | La distancia al ecuador | La altura sobre el mar | La distancia a Greenwich | La temperatura
¿Qué cordillera cruza el Perú? | Los Andes | Los Alpes | El Himalaya | Los Pirineos
¿Qué país limita con el Perú por el norte, además de Ecuador? | Colombia | Brasil | Venezuela | Bolivia
¿En qué departamento está el cañón del Colca? | Arequipa | Cusco | Ayacucho | Moquegua
¿En cuántos departamentos se divide el Perú? | 24 | 20 | 12 | 30
¿Qué corriente enfría el mar peruano? | Humboldt | El Niño | Del Golfo | De Brasil
¿Cuál es el país más grande del mundo? | Rusia | China | Canadá | Brasil
¿Cuántas regiones naturales propuso Javier Pulgar Vidal? | 8 | 3 | 11 | 5
¿Qué región está entre los 500 y 2300 metros de altura? | Yunga | Quechua | Suni | Puna
¿En qué región natural viven las vicuñas? | Puna | Chala | Yunga | Omagua
¿Cuál es la capital de Madre de Dios? | Puerto Maldonado | Pucallpa | Moyobamba | Iquitos
¿Cuántas millas mide el mar del Perú, según la Constitución? | 200 | 100 | 12 | 300
En un mapa de escala 1:100 000, ¿cuánto vale 1 cm? | 1 km | 100 m | 10 km | 100 km
¿Cuál es la capital de Australia? | Canberra | Sídney | Melbourne | Perth`),
    T('m-ciudadania', 'Ciencias Sociales', '🤝', 'Ciudadanía y convivencia', `
¿A qué edad se puede votar en el Perú? | 18 años | 16 años | 21 años | 15 años
¿Qué documento identifica a los peruanos? | DNI | RUC | Partida de bautismo | Recibo de luz
¿Quién dirige un distrito? | El alcalde | El gobernador | El juez | El congresista
¿Cómo se llama la ley más importante del país? | Constitución | Reglamento | Código Penal | Ordenanza
¿Qué debes hacer si ves ciberacoso? | Guardar pruebas y avisar a un adulto | Compartirlo | Responder con insultos | Ignorarlo siempre
¿Qué poder del Estado hace las leyes? | Legislativo | Ejecutivo | Judicial | Electoral
¿Qué poder del Estado administra justicia? | Judicial | Legislativo | Ejecutivo | Municipal
¿Quién dirige el Poder Ejecutivo? | El presidente | El alcalde | El fiscal de la Nación | El defensor
¿Cada cuántos años se elige presidente en el Perú? | 5 | 4 | 6 | 10
¿Qué significa «democracia»? | Gobierno del pueblo | Gobierno de uno solo | Gobierno de los ricos | Sin gobierno
¿Qué es la discriminación? | Tratar mal a alguien por ser diferente | Tener otra opinión | Elegir a un amigo | Cumplir una norma
¿Qué es ser asertivo? | Decir lo que piensas con respeto | Quedarte callado | Gritar para ganar | Decir siempre que sí
¿Cómo se llama el impuesto que pagamos al comprar? | IGV | DNI | AFP | CTS
¿Qué institución recauda los impuestos? | SUNAT | ONPE | RENIEC | INDECOPI
¿Qué institución defiende al consumidor? | INDECOPI | SUNAT | ONPE | RENIEC
¿Qué institución organiza las elecciones en el Perú? | ONPE | SUNAT | RENIEC | INDECOPI
¿En qué año se aprobó la Declaración Universal de los Derechos Humanos? | 1948 | 1821 | 1914 | 1993
¿Quién compuso la música del Himno Nacional? | José Bernardo Alcedo | Daniel Alomía Robles | José de la Torre Ugarte | Chabuca Granda
¿De qué año es la Constitución vigente del Perú? | 1993 | 1979 | 1821 | 2001
¿En qué año votaron por primera vez las peruanas para elegir presidente? | 1956 | 1931 | 1980 | 1821`),

    T('m-english', 'Inglés', '👋', 'Vocabulary', `
¿Qué significa «breakfast»? | Desayuno | Cena | Almuerzo | Recreo
¿Qué preguntas con «How old are you?»? | La edad | El nombre | La hora | El precio
¿Qué hora es «half past three»? | 3:30 | 3:15 | 2:30 | 3:45
¿Cómo se dice «tengo hambre»? | I'm hungry | I'm angry | I'm thirsty | I'm tired
¿Quién es tu «aunt»? | Mi tía | Mi abuela | Mi prima | Mi hermana
¿Qué preguntas con «How much is it?»? | El precio | La distancia | La edad | El tamaño
¿Qué significa «library»? | Biblioteca | Librería | Libro | Libertad
¿Cuál es lo contrario de «cheap»? | expensive | small | easy | empty
¿Qué hace un «nurse»? | Cuida enfermos | Enseña | Cocina | Maneja
¿Qué hora es «a quarter to five»? | 4:45 | 5:15 | 4:15 | 5:45
¿Qué significa «I get up at six»? | Me levanto a las seis | Me acuesto a las seis | Llego a las seis | Como a las seis
¿Qué significa «kitchen»? | Cocina | Pollo | Cochera | Gatito
¿Qué significa «never»? | Nunca | Siempre | A veces | Todavía
¿Cuál es lo contrario de «early»? | late | fast | soon | before
¿Qué significa «weather»? | Clima | Si acaso | Agua | Semana
¿Qué significa «I'm looking for my keys»? | Busco mis llaves | Miro mis llaves | Perdí mis lentes | Cuido mis llaves
¿Qué significa «borrow»? | Pedir prestado | Borrar | Regalar | Vender
¿Qué significa «It's raining cats and dogs»? | Llueve muchísimo | Hay muchos animales | Hace calor | Los perros ladran
¿Qué significa «actually»? | En realidad | Actualmente | Ahora mismo | Activamente
¿Qué significa «to give up»? | Rendirse | Regalar | Subir | Devolver`),
    T('m-grammar', 'Inglés', '🧩', 'Grammar', `
They ___ from Peru. | are | is | am | be
This is ___ apple. | an | a | the a | any
He ___ football every day. | plays | play | playing | to play
¿Cuál es el plural de «child»? | children | childs | childrens | childes
She ___ like coffee. | doesn't | don't | isn't | not
Maria is my sister. ___ name is Maria. | Her | His | Their | She
They are ___ TV now. | watching | watch | watches | watched
There ___ three books on the table. | are | is | am | be
My birthday is ___ May. | in | on | at | to
The class starts ___ eight o'clock. | at | in | on | for
¿Cuál es el plural de «tooth»? | teeth | tooths | teeths | toothes
I ___ to school yesterday. | went | go | goed | gone
My house is ___ than yours. | bigger | big | biggest | more big
___ did you go? To the park. | Where | Who | When | What
She can ___ very fast. | run | runs | running | to run
He is the ___ student in the class. | best | better | good | goodest
How ___ water do you drink? | much | many | any | lot
We ___ at home last night. | were | was | are | be
She ___ studying when I called. | was | were | is | did
If it rains, we ___ at home. | will stay | stayed | staying | stays`),

    T('m-mundo', 'Cultura general', '🗺️', 'Países y lugares', `
¿Qué idioma se habla en Brasil? | Portugués | Español | Inglés | Francés
¿En qué país está la Gran Muralla? | China | Japón | Rusia | India
¿Cuál es la capital de Italia? | Roma | Milán | Venecia | Atenas
¿En qué ciudad está la Estatua de la Libertad? | Nueva York | Londres | París | Washington
¿Cuál es la capital de Argentina? | Buenos Aires | Córdoba | Montevideo | Santiago
¿En qué continente está el desierto del Sahara? | África | Asia | Oceanía | América
¿Cuál es la montaña más alta del mundo? | Everest | Huascarán | Aconcagua | Kilimanjaro
¿Cuál es la capital de Japón? | Tokio | Pekín | Seúl | Bangkok
¿En qué país está el Taj Mahal? | India | Irán | Turquía | Pakistán
¿Cuál es la moneda de Japón? | Yen | Yuan | Won | Dólar
¿En qué país está Chichén Itzá? | México | Guatemala | Perú | Honduras
¿Cuál es el país más pequeño del mundo? | Ciudad del Vaticano | Mónaco | San Marino | Andorra
¿Qué canal une el Atlántico con el Pacífico? | Canal de Panamá | Canal de Suez | Canal de la Mancha | Canal de Corinto
¿Cuál es la capital de Canadá? | Ottawa | Toronto | Montreal | Vancouver
¿En qué país está la ciudad de Petra? | Jordania | Egipto | Grecia | Marruecos
¿Cuál es la capital de Brasil? | Brasilia | Río de Janeiro | São Paulo | Salvador
¿Qué país tiene forma de bota? | Italia | Grecia | Noruega | Chile
¿Cuál es la capital de Turquía? | Ankara | Estambul | Esmirna | Bagdad
¿Qué mar separa Europa de África? | Mediterráneo | Báltico | Caribe | Negro
¿En qué país está Angkor Wat? | Camboya | Tailandia | Vietnam | Nepal`),
    T('m-general', 'Cultura general', '🎲', 'De todo un poco', `
¿Cada cuántos años es el Mundial de fútbol? | 4 | 2 | 5 | 3
¿Cuántos jugadores tiene un equipo de vóley en la cancha? | 6 | 5 | 7 | 11
¿Quién pintó «La Gioconda»? | Leonardo da Vinci | Pablo Picasso | Vincent van Gogh | Miguel Ángel
¿En qué año llegó Colón a América? | 1492 | 1532 | 1821 | 1392
¿Cuántas piezas tiene cada jugador al empezar el ajedrez? | 16 | 12 | 8 | 20
¿Qué peruano ganó el Nobel de Literatura? | Mario Vargas Llosa | César Vallejo | Ricardo Palma | Julio Ramón Ribeyro
¿Quién pintó «La noche estrellada»? | Vincent van Gogh | Claude Monet | Salvador Dalí | Frida Kahlo
¿Quién fue la primera persona en pisar la Luna? | Neil Armstrong | Yuri Gagarin | Buzz Aldrin | John Glenn
¿En qué ciudad es el Concurso Nacional de Marinera? | Trujillo | Cusco | Iquitos | Tacna
¿Quién desarrolló la teoría de la relatividad? | Albert Einstein | Isaac Newton | Galileo Galilei | Nikola Tesla
¿Qué científica descubrió el radio y el polonio? | Marie Curie | Rosalind Franklin | Ada Lovelace | Jane Goodall
¿Qué país ganó el primer Mundial de fútbol, en 1930? | Uruguay | Brasil | Argentina | Italia
¿Qué peruano compuso «El cóndor pasa»? | Daniel Alomía Robles | Chabuca Granda | José Bernardo Alcedo | Felipe Pinglo
¿Qué significan las siglas ONU? | Organización de las Naciones Unidas | Oficina Nacional Universal | Orden de Naciones Unidas | Organización Nacional Única
¿En qué ciudad fueron los primeros Juegos Olímpicos modernos? | Atenas | París | Londres | Roma
¿Quién pintó el «Guernica»? | Pablo Picasso | Salvador Dalí | Francisco de Goya | Joan Miró
¿Qué compositor siguió creando música aun estando sordo? | Beethoven | Mozart | Bach | Vivaldi
¿Cuántos kilómetros tiene una maratón, más o menos? | 42 | 21 | 50 | 10
¿En qué año terminó la Segunda Guerra Mundial? | 1945 | 1918 | 1939 | 1950
¿Quién inventó la imprenta de tipos móviles en Europa? | Johannes Gutenberg | Thomas Edison | Leonardo da Vinci | Alexander G. Bell`)
  ];
})();
