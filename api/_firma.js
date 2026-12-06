// Lógica compartida de firma y verificación de códigos de certificado.
// Un "código" es autosuficiente: lleva los datos del certificado + una firma
// HMAC-SHA256 calculada con FIRMA_SECRET. No se necesita base de datos.
//
// Formato del código:   <cuerpo>.<firma>
//   cuerpo = base64url( JSON del payload )
//   firma  = base64url( HMAC-SHA256(cuerpo, secreto) truncado a 16 bytes )
//
// Los archivos de /api que empiezan con "_" NO son tratados por Vercel como
// endpoints; sirven como módulo compartido.

const crypto = require('crypto');

function b64url(buf) {
  return Buffer.from(buf)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function b64urlToBuf(str) {
  let s = String(str).replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  return Buffer.from(s, 'base64');
}

function firmar(cuerpoB64, secreto) {
  const h = crypto.createHmac('sha256', secreto).update(cuerpoB64).digest();
  return b64url(h.subarray(0, 16)); // 128 bits: suficiente contra falsificación
}

function generarCodigo(payload, secreto) {
  const cuerpoB64 = b64url(JSON.stringify(payload));
  return cuerpoB64 + '.' + firmar(cuerpoB64, secreto);
}

function verificarCodigo(codigo, secreto) {
  if (typeof codigo !== 'string') return null;
  const partes = codigo.trim().split('.');
  if (partes.length !== 2) return null;
  const [cuerpoB64, firma] = partes;
  if (!cuerpoB64 || !firma) return null;

  const esperada = firmar(cuerpoB64, secreto);
  const a = Buffer.from(firma);
  const b = Buffer.from(esperada);
  if (a.length !== b.length) return null;
  if (!crypto.timingSafeEqual(a, b)) return null;

  try {
    return JSON.parse(b64urlToBuf(cuerpoB64).toString('utf8'));
  } catch {
    return null;
  }
}

// Comparación de contraseña en tiempo constante.
function passwordOk(entrada, esperada) {
  if (typeof entrada !== 'string' || typeof esperada !== 'string') return false;
  const a = Buffer.from(entrada);
  const b = Buffer.from(esperada);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

module.exports = { generarCodigo, verificarCodigo, passwordOk, b64url };
