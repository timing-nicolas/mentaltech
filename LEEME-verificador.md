# Verificador de certificados — guía rápida

Sistema para verificar la autenticidad de los certificados de acompañamiento
emocional. Usa **códigos firmados** (HMAC): cada código lleva los datos del
certificado + una firma. **No hay base de datos** y **ningún dato de clientes
se guarda en este repositorio** (que es público). La seguridad depende de un
secreto que vive solo en Vercel.

## Archivos nuevos

| Archivo | Para qué |
|---|---|
| `verificar.html` | Página pública donde el cliente/arrendador valida un código. URL: **mentaltech.cl/verificar** |
| `admin.html` | Panel privado donde TÚ generas el código + QR de cada certificado. URL: **mentaltech.cl/admin.html** |
| `api/verificar.js` | Función que valida un código (no expone la lista). |
| `api/generar.js` | Función que crea un código (pide contraseña). |
| `api/_firma.js` | Lógica compartida de firma. |
| `lib/qrcode.min.js` | Librería para dibujar el QR (sin enviar datos a terceros). |
| `vercel.json` | Activa URLs limpias (`/verificar` sin `.html`). |
| `scripts/dev.mjs` | Servidor local solo para pruebas (no se publica). |

---

## 1) Configurar las variables en Vercel (una sola vez)

En **vercel.com → proyecto `mentaltech` → Settings → Environment Variables**,
agrega estas variables (para *Production*, *Preview* y *Development*):

| Nombre | Valor |
|---|---|
| `FIRMA_SECRET` | Un texto largo y secreto (ver abajo). |
| `ADMIN_PASSWORD` | La contraseña que usarás tú para generar códigos. |
| `REVOCADOS` | *(opcional)* IDs a anular, separados por coma. Puede quedar vacío. |

> ⚠️ **MUY IMPORTANTE sobre `FIRMA_SECRET`:**
> - Debe ser largo y aleatorio. Nunca lo subas a GitHub ni lo pongas en un archivo.
> - **No lo cambies nunca** una vez que empieces a emitir certificados: si lo
>   cambias, *todos los códigos ya impresos dejan de validar*.

Después de agregar o cambiar una variable, Vercel vuelve a publicar el sitio
(o lo haces tú con *Redeploy*).

---

## 2) Emitir un certificado

1. Entra a **mentaltech.cl/admin.html**.
2. Escribe tu `ADMIN_PASSWORD`.
3. Completa los datos (titular, mascota, tipo, fechas, etc.).
4. **Generar código**. Obtienes:
   - un **QR** (botón *Descargar QR*),
   - el **código** de texto,
   - un **enlace** directo de verificación.
5. Pega el **QR** y/o el **código** en el PDF del certificado.
   Quien lo reciba podrá escanear el QR (abre la verificación directo) o
   entrar a `mentaltech.cl/verificar` y pegar el código.

El panel `admin.html` es una página pública, pero **no sirve de nada sin la
contraseña** (la validación ocurre en el servidor). Usa una contraseña fuerte.

---

## 3) Revocar un certificado

Cada certificado tiene un **ID** (ej: `MT-2026-GFQL6`). Para anularlo:

1. En Vercel, edita la variable `REVOCADOS` y agrega el ID
   (ej: `MT-2026-GFQL6,MT-2026-E3OHU`).
2. Guarda. Al republicarse, ese código mostrará **"Certificado revocado"**.

Los certificados también dejan de estar "vigentes" solos cuando pasa su
*fecha de vencimiento* (aparecen como "válido, pero vencido").

---

## 4) Probar en tu computador (opcional)

```bash
cd mentaltech
FIRMA_SECRET="loquesea" ADMIN_PASSWORD="prueba" node scripts/dev.mjs
# abre http://localhost:4321/admin.html  y  http://localhost:4321/verificar
```

---

## 5) Publicar los cambios

El sitio se publica solo cuando el repositorio `timing-nicolas/mentaltech` en
GitHub se actualiza (Vercel está conectado). Sube los archivos nuevos al repo
(por la web de GitHub o con git) y Vercel publica en segundos.
Recuerda tener configuradas las variables del paso 1 **antes** de que alguien
use el verificador, o las funciones responderán con error de configuración.
