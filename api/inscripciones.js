import { list, get } from '@vercel/blob';
import { timingSafeEqual } from 'node:crypto';
import { CAMPOS } from './_campos.js';

function autorizado(clave) {
  const real = process.env.ADMIN_PASSWORD || '';
  const a = Buffer.from(String(clave || '')), b = Buffer.from(real);
  return real.length > 0 && a.length === b.length && timingSafeEqual(a, b);
}

async function leer(pathname) {
  const r = await get(pathname, { access: 'private', useCache: false });
  if (!r) return null;
  return JSON.parse(await new Response(r.stream).text());
}

const fechaChile = iso => new Date(iso).toLocaleString('es-CL', { timeZone: 'America/Santiago' });

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  if (!autorizado(req.headers['x-clave'] || req.query.clave)) return res.status(401).json({ ok: false, error: 'Contraseña incorrecta' });

  const blobs = [];
  let cursor;
  do {
    const r = await list({ prefix: 'inscripciones/', cursor, limit: 1000 });
    blobs.push(...r.blobs);
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);

  const filas = [];
  for (let i = 0; i < blobs.length; i += 20) {
    const parte = await Promise.all(blobs.slice(i, i + 20).map(b => leer(b.pathname).catch(() => null)));
    filas.push(...parte.filter(Boolean));
  }
  filas.sort((a, b) => a.fecha.localeCompare(b.fecha));

  if (req.query.formato === 'csv') {
    const esc = v => { let t = String(v ?? ''); if (/^[=+\-@]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
    const lineas = [['Fecha y hora', ...CAMPOS.map(c => c[1])].map(esc).join(';')]
      .concat(filas.map(f => [fechaChile(f.fecha), ...CAMPOS.map(([k]) => f[k])].map(esc).join(';')));
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="inscripciones-verano-kids-2027.csv"');
    return res.status(200).send('﻿' + lineas.join('\r\n'));
  }
  return res.status(200).json({ ok: true, campos: CAMPOS, filas: filas.map(f => ({ ...f, fechaTexto: fechaChile(f.fecha) })) });
}
