/* CREAPROFE: Notas · leer y escribir archivos de Excel (.xlsx) sin librerías externas */
(function () {
  const enc = new TextEncoder(); const dec = new TextDecoder();
  const TABLA = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (u8) => { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = TABLA[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const x = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  const col = (i) => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = (i - m - 1) / 26; } return s; };

  function zip(files) {
    const partes = [], central = []; let pos = 0;
    files.forEach(f => {
      const nombre = enc.encode(f.nombre); const datos = enc.encode(f.texto); const crc = crc32(datos);
      const cab = new DataView(new ArrayBuffer(30));
      cab.setUint32(0, 0x04034b50, true); cab.setUint16(4, 20, true); cab.setUint16(6, 0x0800, true); cab.setUint16(8, 0, true);
      cab.setUint32(14, crc, true); cab.setUint32(18, datos.length, true); cab.setUint32(22, datos.length, true); cab.setUint16(26, nombre.length, true);
      const cen = new DataView(new ArrayBuffer(46));
      cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 20, true); cen.setUint16(6, 20, true); cen.setUint16(8, 0x0800, true);
      cen.setUint32(16, crc, true); cen.setUint32(20, datos.length, true); cen.setUint32(24, datos.length, true); cen.setUint16(28, nombre.length, true); cen.setUint32(42, pos, true);
      partes.push(cab.buffer, nombre, datos); central.push(cen.buffer, nombre);
      pos += 30 + nombre.length + datos.length;
    });
    const tamCentral = central.reduce((t, p) => t + (p.byteLength || p.length), 0);
    const fin = new DataView(new ArrayBuffer(22));
    fin.setUint32(0, 0x06054b50, true); fin.setUint16(8, files.length, true); fin.setUint16(10, files.length, true); fin.setUint32(12, tamCentral, true); fin.setUint32(16, pos, true);
    return new Blob(partes.concat(central, [fin.buffer]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  /* hojas: [{ nombre, filas: [[celda, ...]], anchos: [n, ...] }] · la primera fila va en negrita */
  function escribir(hojas) {
    const cabXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const files = [
      { nombre: '[Content_Types].xml', texto: cabXml + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + hojas.map((h, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('') + '</Types>' },
      { nombre: '_rels/.rels', texto: cabXml + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { nombre: 'xl/workbook.xml', texto: cabXml + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + hojas.map((h, i) => '<sheet name="' + x(h.nombre.slice(0, 31)) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets></workbook>' },
      { nombre: 'xl/_rels/workbook.xml.rels', texto: cabXml + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + hojas.map((h, i) => '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join('') + '<Relationship Id="rId' + (hojas.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
      { nombre: 'xl/styles.xml', texto: cabXml + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="bottom" textRotation="90" wrapText="1"/></xf><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf></cellXfs></styleSheet>' }
    ];
    hojas.forEach((h, i) => {
      /* h.vertical: número de fila (desde 0) cuyos títulos van girados a partir de la tercera columna */
      const filas = h.filas.map((f, r) => '<row r="' + (r + 1) + '"' + (r === h.vertical ? ' ht="' + (h.alto || 120) + '" customHeight="1"' : h.altos && h.altos[r] ? ' ht="' + h.altos[r] + '" customHeight="1"' : '') + '>' + f.map((v, c) => {
        const ref = col(c) + (r + 1); const s = r === h.vertical && c > 1 ? ' s="2"' : r < (h.cab || 1) ? (h.vertical !== undefined && c > 1 ? ' s="3"' : ' s="1"') : '';
        if (v === null || v === undefined || v === '') return '';
        return typeof v === 'number' ? '<c r="' + ref + '"' + s + '><v>' + v + '</v></c>' : '<c r="' + ref + '"' + s + ' t="inlineStr"><is><t xml:space="preserve">' + x(v) + '</t></is></c>';
      }).join('') + '</row>').join('');
      const cols = h.anchos ? '<cols>' + h.anchos.map((w, c) => '<col min="' + (c + 1) + '" max="' + (c + 1) + '" width="' + w + '" customWidth="1"/>').join('') + '</cols>' : '';
      files.push({ nombre: 'xl/worksheets/sheet' + (i + 1) + '.xml', texto: cabXml + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane xSplit="2" ySplit="' + (h.cab || 1) + '" topLeftCell="C' + ((h.cab || 1) + 1) + '" activePane="bottomRight" state="frozen"/></sheetView></sheetViews>' + cols + '<sheetData>' + filas + '</sheetData>' + (h.unir && h.unir.length ? '<mergeCells count="' + h.unir.length + '">' + h.unir.map(u => '<mergeCell ref="' + col(u[1]) + (u[0] + 1) + ':' + col(u[2]) + (u[0] + 1) + '"/>').join('') + '</mergeCells>' : '') + '</worksheet>' });
    });
    return zip(files);
  }

  async function inflar(u8, metodo) {
    if (metodo === 0) return u8;
    if (typeof DecompressionStream === 'undefined') throw new Error('sin-soporte');
    const buf = await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
    return new Uint8Array(buf);
  }
  async function leerXlsx(buf) {
    const dv = new DataView(buf); const u8 = new Uint8Array(buf);
    let fin = -1; for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { fin = i; break; }
    if (fin < 0) throw new Error('no-es-excel');
    const total = dv.getUint16(fin + 10, true); let p = dv.getUint32(fin + 16, true); const entradas = {};
    for (let i = 0; i < total; i++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      const metodo = dv.getUint16(p + 10, true), tam = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), el = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
      entradas[dec.decode(u8.subarray(p + 46, p + 46 + nl))] = { metodo, tam, off }; p += 46 + nl + el + cl;
    }
    const texto = async (nombre) => {
      const e = entradas[nombre]; if (!e) return null;
      const ini = e.off + 30 + dv.getUint16(e.off + 26, true) + dv.getUint16(e.off + 28, true);
      return dec.decode(await inflar(u8.subarray(ini, ini + e.tam), e.metodo));
    };
    const xml = (t) => new DOMParser().parseFromString(t, 'application/xml');
    const ss = await texto('xl/sharedStrings.xml');
    const compartidos = ss ? Array.from(xml(ss).getElementsByTagName('si')).map(si => Array.from(si.getElementsByTagName('t')).filter(t => t.parentNode.nodeName !== 'rPh').map(t => t.textContent).join('')) : [];
    const hoja = Object.keys(entradas).filter(n => /^xl\/worksheets\/[^/]+\.xml$/.test(n)).sort()[0];
    if (!hoja) throw new Error('no-es-excel');
    return Array.from(xml(await texto(hoja)).getElementsByTagName('row')).map(row => {
      const fila = [];
      Array.from(row.getElementsByTagName('c')).forEach(c => {
        const letras = (c.getAttribute('r') || '').replace(/\d/g, ''); let idx = 0; for (const ch of letras) idx = idx * 26 + (ch.charCodeAt(0) - 64);
        const t = c.getAttribute('t'); const v = c.getElementsByTagName('v')[0];
        fila[Math.max(0, idx - 1)] = t === 's' ? (compartidos[Number(v && v.textContent)] || '') : t === 'inlineStr' ? Array.from(c.getElementsByTagName('t')).map(n => n.textContent).join('') : (v ? v.textContent : '');
      });
      return Array.from(fila, v => v == null ? '' : String(v));
    });
  }
  async function leer(file) {
    const buf = await file.arrayBuffer();
    if (/\.(csv|txt)$/i.test(file.name)) return dec.decode(buf).split(/\r?\n/).map(l => l.split(/[;\t]|,(?=\S)/));
    return leerXlsx(buf);
  }
  /* Convierte las filas de una hoja en nombres "Apellidos, Nombres" */
  function nombres(filas) {
    const cab = /^(n[°ºo.]*|nro\.?|orden|c[oó]digo|dni|apellidos?( y nombres?)?|apellido (paterno|materno)|nombres?( y apellidos?)?|alumnos?|estudiantes?|secci[oó]n|grado)$/i;
    return filas.map(f => f.map(c => String(c).trim()).filter(c => c && !/^[\d.,\s-]+$/.test(c)))
      .filter(c => c.length && !c.every(v => cab.test(v)))
      .map(c => c.length === 1 ? c[0] : c.length === 2 ? c[0] + ', ' + c[1] : c[0] + ' ' + c[1] + ', ' + c[2]);
  }
  function descargar(blob, nombre) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  window.Hoja = { escribir, leer, nombres, descargar };
})();
