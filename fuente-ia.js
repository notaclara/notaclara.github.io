/* CREAPROFE: Notas · de dónde salen las preguntas al crear un bingo o un «¿Quieres ser millonario?» con una IA.
   Lo comparten bingo.js y millon.js: las opciones, los campos de cada una y lo que cambia en el mensaje. */
window.FuenteIA = {
  opciones: [['ia', 'Que las haga la IA'], ['mias', 'Yo doy mis preguntas'], ['libro', 'De mi libro o archivo']],
  valida: (v) => ['ia', 'mias', 'libro'].includes(v) ? v : 'ia',
  // atr: nombre del atributo con el que cada juego escucha sus campos (data-ml-ia o data-bg-ia)
  campos(d, atr, esc) {
    return '<div class="campo" data-fuente="mias"' + (d.fuente === 'mias' ? '' : ' hidden') + '><label class="campo"><span>Escriba o pegue sus preguntas</span><textarea ' + atr + '="mias" rows="6" maxlength="8000" placeholder="¿Quién fundó el Cusco?&#10;¿Qué eran los quipus? Cuerdas con nudos para contar">' + esc(d.mias) + '</textarea></label><p class="ayuda">Puede ponerlas con o sin respuesta. La IA completa lo que falte y las ordena para el juego.</p></div>' +
      '<div class="campo" data-fuente="libro"' + (d.fuente === 'libro' ? '' : ' hidden') + '><label class="campo"><span>¿Qué páginas o capítulo? (opcional)</span><input type="text" ' + atr + '="paginas" maxlength="120" autocomplete="off" placeholder="Ej.: páginas 40 a 52" value="' + esc(d.paginas) + '"></label><p class="ayuda">Al pegar el mensaje en su IA, adjunte ahí mismo el PDF, Word o las fotos de las páginas.</p></div>';
  },
  mostrar(z, v) { z.querySelectorAll('[data-fuente]').forEach(e => { e.hidden = e.dataset.fuente !== v; }); z.querySelectorAll('[data-solo-cantidad]').forEach(e => { e.hidden = v === 'mias'; }); },
  // Lo que falta para poder copiar: [nombre del campo, aviso] o null
  falta(d) { const no = (x) => !String(x || '').trim(); return d.fuente === 'mias' && no(d.mias) ? ['mias', 'Primero escriba sus preguntas'] : (d.fuente || 'ia') === 'ia' && no(d.tema) ? ['tema', 'Primero escriba el tema'] : null; },
  mensaje(d) {
    if (d.fuente === 'mias') return ['MIS PREGUNTAS', 'Usa solo estas preguntas, todas, y no inventes otras. Corrige la ortografía sin cambiar lo que preguntan. Si ya traen respuesta, respétala; si ves un error en ella, avísame después del bloque de código. Si falta la respuesta, ponla tú.', '"""', String(d.mias || '').trim() || '[PEGA AQUÍ TUS PREGUNTAS]', '"""'];
    if (d.fuente === 'libro') return ['MATERIAL', 'Te adjunto mi libro o archivo (PDF, Word o fotos). Haz todo solo con lo que dice ese material' + (String(d.paginas || '').trim() ? ', en esta parte: ' + String(d.paginas).trim() : '') + '. No agregues datos de otro lado. Si no puedes ver o leer el archivo, dímelo y no inventes nada.'];
    return [];
  }
};
