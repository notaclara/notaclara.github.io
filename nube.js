/* CREAPROFE: Notas · conexión con la nube (Firebase, por su API web; sin librerías)
   Cuentas: Firebase Authentication con correo y contraseña.
   Datos:   Cloud Firestore. Cada documento guarda su contenido como texto JSON en el campo "json".
   Las reglas de quién puede leer y escribir están en ../firestore.rules */
(function () {
  const CFG = { apiKey: 'AIzaSyAh2f7iFnBnlYk-TDBLbg3DjQ6IBfXNDvg', projectId: 'notaclara-1bca5' };
  const AUTH = 'https://identitytoolkit.googleapis.com/v1/accounts:';
  const DOCS = 'https://firestore.googleapis.com/v1/projects/' + CFG.projectId + '/databases/(default)/documents';
  const fichas = {}; // refreshToken -> { t, vence }

  async function pedir(url, opt) {
    let r;
    try { r = await fetch(url, opt); } catch (e) { throw { red: true }; }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const er = Array.isArray(j) ? (j[0] || {}).error : j.error; throw { estado: r.status, codigo: String((er && (er.message || er.status)) || r.status) }; }
    return j;
  }
  const cab = (t) => Object.assign({ 'Content-Type': 'application/json' }, t ? { Authorization: 'Bearer ' + t } : {});
  const cuenta = (accion, cuerpo) => pedir(AUTH + accion + '?key=' + CFG.apiKey, { method: 'POST', headers: cab(), body: JSON.stringify(cuerpo) });
  const recordar = (r) => { fichas[r.refreshToken] = { t: r.idToken, vence: Date.now() + (Number(r.expiresIn) - 120) * 1000 }; return { uid: r.localId, rt: r.refreshToken, t: r.idToken }; };

  const enc = (o) => {
    const f = {};
    Object.keys(o).forEach(k => { const v = o[k]; f[k] = typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) : { stringValue: String(v) }; });
    return { fields: f };
  };
  const dec = (d) => {
    const o = { _id: d.name.split('/').pop() };
    Object.keys(d.fields || {}).forEach(k => { const v = d.fields[k]; o[k] = 'booleanValue' in v ? v.booleanValue : 'doubleValue' in v ? v.doubleValue : 'integerValue' in v ? Number(v.integerValue) : v.stringValue; });
    return o;
  };

  window.Nube = {
    // ---- cuentas
    async entrar(correo, clave) { return recordar(await cuenta('signInWithPassword', { email: correo, password: clave, returnSecureToken: true })); },
    async crear(correo, clave) { return recordar(await cuenta('signUp', { email: correo, password: clave, returnSecureToken: true })); },
    async cambiarClave(t, nueva) { return recordar(await cuenta('update', { idToken: t, password: nueva, returnSecureToken: true })); },
    correoParaClave(correo) { return cuenta('sendOobCode', { requestType: 'PASSWORD_RESET', email: correo }); },
    // Ficha vigente para una sesión guardada (se renueva sola cada hora)
    async ficha(rt) {
      const f = fichas[rt]; if (f && f.vence > Date.now()) return f.t;
      const r = await pedir('https://securetoken.googleapis.com/v1/token?key=' + CFG.apiKey, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(rt) });
      fichas[rt] = { t: r.id_token, vence: Date.now() + (Number(r.expires_in) - 120) * 1000 };
      return r.id_token;
    },
    // ---- documentos
    async leer(t, ruta) {
      try { return dec(await pedir(DOCS + '/' + ruta, { headers: cab(t) })); }
      catch (e) { if (e.estado === 404) return null; throw e; }
    },
    // Escribe solo los campos que se pasan; los demás quedan como estaban
    escribir(t, ruta, obj) {
      const m = Object.keys(obj).map(k => 'updateMask.fieldPaths=' + encodeURIComponent(k)).join('&');
      return pedir(DOCS + '/' + ruta + '?' + m, { method: 'PATCH', headers: cab(t), body: JSON.stringify(enc(obj)) });
    },
    borrar(t, ruta) { return pedir(DOCS + '/' + ruta, { method: 'DELETE', headers: cab(t) }); },
    async buscar(t, coleccion, campo, valor) {
      const r = await pedir(DOCS + ':runQuery', { method: 'POST', headers: cab(t), body: JSON.stringify({ structuredQuery: { from: [{ collectionId: coleccion }], where: { fieldFilter: { field: { fieldPath: campo }, op: 'EQUAL', value: { stringValue: valor } } } } }) });
      return r.filter(x => x.document).map(x => dec(x.document));
    },
    async listar(t, coleccion) {
      const todos = []; let pag = '';
      do {
        const r = await pedir(DOCS + '/' + coleccion + '?pageSize=300' + (pag ? '&pageToken=' + encodeURIComponent(pag) : ''), { headers: cab(t) });
        (r.documents || []).forEach(d => todos.push(dec(d))); pag = r.nextPageToken || '';
      } while (pag);
      return todos;
    },
    // Mensaje para la persona a partir de un error de la nube
    mensaje(e, credenciales) {
      if (e && e.red) return 'No hay conexión a internet. Inténtelo otra vez.';
      const c = (e && e.codigo) || '';
      if (/INVALID_LOGIN_CREDENTIALS|INVALID_PASSWORD|EMAIL_NOT_FOUND|INVALID_EMAIL/.test(c)) return credenciales || 'Correo o contraseña incorrectos.';
      if (/TOO_MANY_ATTEMPTS/.test(c)) return 'Demasiados intentos. Espere unos minutos e inténtelo otra vez.';
      if (/USER_DISABLED/.test(c)) return 'Esta cuenta está desactivada.';
      if (/EMAIL_EXISTS/.test(c)) return 'Ya existe una cuenta con ese correo.';
      if (/WEAK_PASSWORD/.test(c)) return 'La contraseña debe tener al menos 6 caracteres.';
      if (e && e.estado === 403) return 'No tiene permiso para hacer eso. Si su cuenta fue suspendida, comuníquese con CREAPROFE.';
      return 'No se pudo completar. Inténtelo otra vez.';
    }
  };
})();
