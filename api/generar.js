// Endpoint protegido: genera un código firmado para un certificado nuevo.
// POST { password, n, td, doc, m, e, t, fe, fv, p, reg, id? }
// Requiere ADMIN_PASSWORD. Solo lo usa el panel /admin.html.

const { generarCodigo, passwordOk } = require('./_firma');

function nuevoId() {
  const y = new Date().getFullYear();
  const r = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `MT-${y}-${r}`;
}

function recortar(v, max) {
  return v ? String(v).slice(0, max) : undefined;
}

module.exports = (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'method' });
    return;
  }

  const secreto = process.env.FIRMA_SECRET;
  const adminPass = process.env.ADMIN_PASSWORD;
  if (!secreto || !adminPass) {
    res.status(500).json({ ok: false, error: 'config' });
    return;
  }

  const body = req.body || {};
  if (!passwordOk(String(body.password || ''), adminPass)) {
    res.status(401).json({ ok: false, error: 'auth' });
    return;
  }

  // Campos obligatorios.
  for (const f of ['n', 't', 'fe', 'fv']) {
    if (!body[f]) {
      res.status(400).json({ ok: false, error: 'campos', campo: f });
      return;
    }
  }

  const payload = {
    id: recortar(body.id, 24) || nuevoId(),
    n: recortar(body.n, 80),
    td: recortar(body.td, 12),
    doc: recortar(body.doc, 24),
    m: recortar(body.m, 40),
    e: recortar(body.e, 24),
    t: recortar(body.t, 48),
    fe: recortar(body.fe, 10),
    fv: recortar(body.fv, 10),
    p: recortar(body.p, 80),
    reg: recortar(body.reg, 40),
  };
  Object.keys(payload).forEach((k) => payload[k] === undefined && delete payload[k]);

  const codigo = generarCodigo(payload, secreto);
  res.status(200).json({ ok: true, id: payload.id, codigo });
};
