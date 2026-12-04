/**
 * Recibe las inscripciones de veranoaccionfutbol.vercel.app y las guarda en la planilla
 * "INSCRIPCIONES WEB - VERANO ALTO RENDIMIENTO 2027".
 * Publicar: Implementar → Nueva implementación → Aplicación web
 *   Ejecutar como: Yo · Quién tiene acceso: Cualquier persona
 */

const PLANILLA_ID = '1Oa4dTwtVPZL-nHjzVQUL8S7trT_lc4FUIrt4mC3KcYU';
const AVISAR_POR_CORREO = true; // envía un correo a la cuenta dueña por cada inscripción

const CAMPOS = [
  ['email', 'Correo electrónico'],
  ['nombre', 'Nombre y Apellido (Del Jugador o Arquero)'],
  ['edad', 'Edad (Del Jugador o Arquero)'],
  ['anio', 'Año de Nacimiento (Del Jugador o Arquero)'],
  ['telefono', 'Teléfono de Apoderado/a'],
  ['sede', 'Sede'],
  ['dudas', 'Dudas o consultas']
];

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.website) return responder({ ok: true }); // trampa anti-spam

  const faltan = CAMPOS.filter(c => !String(p[c[0]] || '').trim()).map(c => c[1]);
  if (faltan.length) return responder({ ok: false, error: 'Faltan datos: ' + faltan.join(', ') });

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const hoja = SpreadsheetApp.openById(PLANILLA_ID).getSheets()[0];
    if (hoja.getLastRow() === 0) hoja.appendRow(['Fecha y hora'].concat(CAMPOS.map(c => c[1])));
    const fila = [new Date()].concat(CAMPOS.map(c => limpiar(p[c[0]])));
    hoja.appendRow(fila);
  } finally {
    lock.releaseLock();
  }

  if (AVISAR_POR_CORREO) {
    try {
      const cuerpo = CAMPOS.map(c => c[1] + ': ' + limpiar(p[c[0]])).join('\n');
      MailApp.sendEmail(Session.getEffectiveUser().getEmail(),
        'Nueva inscripción Verano 2027: ' + limpiar(p.nombre), cuerpo);
    } catch (err) {}
  }
  return responder({ ok: true });
}

function doGet() {
  return responder({ ok: true, info: 'Servicio de inscripciones activo' });
}

function limpiar(v) {
  let t = String(v == null ? '' : v).trim().slice(0, 500);
  if (/^[=+\-@]/.test(t)) t = "'" + t; // evita fórmulas
  return t;
}

function responder(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
