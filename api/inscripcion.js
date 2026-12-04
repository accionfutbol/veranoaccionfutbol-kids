import { put } from '@vercel/blob';
import { randomUUID } from 'node:crypto';
import { CAMPOS } from './_campos.js';

const limpiar = v => String(v == null ? '' : v).trim().slice(0, 500);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Método no permitido' });
  let b = req.body || {};
  if (typeof b === 'string') b = Object.fromEntries(new URLSearchParams(b));
  if (b.website) return res.status(200).json({ ok: true }); // trampa anti-spam

  const datos = {};
  for (const [k] of CAMPOS) datos[k] = limpiar(b[k]);
  const faltan = CAMPOS.filter(([k]) => !datos[k]).map(([, t]) => t);
  if (faltan.length) return res.status(400).json({ ok: false, error: 'Faltan datos: ' + faltan.join(', ') });
  if (!/^\S+@\S+\.\S+$/.test(datos.email)) return res.status(400).json({ ok: false, error: 'Correo inválido' });
  if (!/^\d{8,9}$/.test(datos.telefono)) return res.status(400).json({ ok: false, error: 'Teléfono inválido' });

  const fecha = new Date().toISOString();
  const registro = { fecha, ...datos };
  await put(`inscripciones/${fecha.replace(/[:.]/g, '-')}-${randomUUID().slice(0, 8)}.json`,
    JSON.stringify(registro), { access: 'private', contentType: 'application/json', addRandomSuffix: false });
  return res.status(200).json({ ok: true });
}
