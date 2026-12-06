// Endpoint público: valida un código de certificado y devuelve sus datos.
// GET  /api/verificar?codigo=XXX   o   POST { codigo: "XXX" }
// Nunca expone la lista completa: solo responde por un código concreto.

const { verificarCodigo } = require('./_firma');

module.exports = (req, res) => {
  const secreto = process.env.FIRMA_SECRET;
  if (!secreto) {
    res.status(500).json({ ok: false, error: 'config' });
    return;
  }

  const codigo =
    req.method === 'POST'
      ? (req.body && req.body.codigo) || ''
      : (req.query && req.query.codigo) || '';

  const payload = verificarCodigo(String(codigo), secreto);
  if (!payload) {
    res.status(200).json({ ok: true, valido: false });
    return;
  }

  // Lista de revocados (env var REVOCADOS = "id1,id2,..."), opcional.
  const revocados = (process.env.REVOCADOS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const revocado = payload.id && revocados.includes(payload.id);

  // Estado según vigencia.
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const fv = payload.fv ? new Date(payload.fv + 'T00:00:00') : null;
  const vencido = fv && !isNaN(fv) && fv < hoy;

  let estado = 'vigente';
  if (revocado) estado = 'revocado';
  else if (vencido) estado = 'vencido';

  res.status(200).json({
    ok: true,
    valido: true,
    estado,
    id: payload.id || null,
    titular: payload.n || null,
    docTipo: payload.td || null,
    doc: payload.doc || null,
    mascota: payload.m || null,
    especie: payload.e || null,
    tipo: payload.t || null,
    emision: payload.fe || null,
    vencimiento: payload.fv || null,
    profesional: payload.p || null,
    registro: payload.reg || null,
  });
};
