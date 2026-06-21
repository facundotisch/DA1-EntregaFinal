const crypto = require('crypto');

let transporter = null;

async function getTransporter() {
  if (transporter) return transporter;

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER) {
    return null;
  }

  const nodemailer = require('nodemailer');
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  return transporter;
}

function resolveFromAddress() {
  const configured = process.env.EMAIL_FROM?.trim();
  if (configured && configured !== 'noreply@lote.app') {
    return configured;
  }
  return process.env.SMTP_USER || 'noreply@lote.app';
}

async function sendMail({ to, subject, text, html }) {
  const from = resolveFromAddress();
  const transport = await getTransporter();

  if (!transport) {
    console.log(`[email:mock] To: ${to}\nSubject: ${subject}\n${text}`);
    return { mocked: true };
  }

  await transport.sendMail({ from, to, subject, text, html });
  return { mocked: false };
}

function generateToken() {
  return crypto.randomBytes(32).toString('hex');
}

async function sendProvisionalPasswordEmail(email, password) {
  return sendMail({
    to: email,
    subject: 'Loté — Contraseña provisoria',
    text:
      `Completá tu registro en Loté.\n\n` +
      `Tu contraseña provisoria es: ${password}\n\n` +
      `Ingresá a la app, reingresala y definí tu contraseña definitiva.`,
    html: `<p>Completá tu registro en <strong>Loté</strong>.</p>` +
      `<p>Tu contraseña provisoria es: <code>${password}</code></p>` +
      `<p>Ingresá a la app, reingresala y definí tu contraseña definitiva.</p>`,
  });
}

async function sendKycApprovedEmail(email, categoria, token = null) {
  if (token) {
    const base = process.env.APP_PUBLIC_URL || 'http://localhost:3006';
    const link = `${base}/activar-cuenta/?token=${token}`;
    return sendMail({
      to: email,
      subject: 'Loté — Registro aprobado (Completá tu cuenta)',
      text:
        `¡Tu solicitud de registro en Loté fue aprobada! Tu categoría asignada es: ${categoria}.\n\n` +
        `Para poder ingresar a la aplicación, completá tu registro y generá tu clave personal haciendo clic en el siguiente enlace:\n` +
        `${link}\n\n` +
        `Este enlace es válido por 24 horas.`,
      html:
        `<p>¡Tu solicitud de registro en <strong>Loté</strong> fue aprobada! Tu categoría asignada es: <strong>${categoria}</strong>.</p>` +
        `<p>Para poder ingresar a la aplicación, completá tu registro y generá tu clave personal haciendo clic en el siguiente enlace:</p>` +
        `<p><a href="${link}">${link}</a></p>` +
        `<p>Este enlace es válido por 24 horas.</p>`,
    });
  }

  return sendMail({
    to: email,
    subject: 'Loté — Registro aprobado',
    text: `Tu verificación fue aprobada. Categoría asignada: ${categoria}.`,
    html: `<p>Tu verificación fue aprobada. Categoría asignada: <strong>${categoria}</strong>.</p>`,
  });
}

async function sendPasswordResetEmail(email, token) {
  const base = process.env.APP_PUBLIC_URL || 'http://localhost:3006';
  const link = `${base}/activar-cuenta/?token=${token}`;
  return sendMail({
    to: email,
    subject: 'Loté — Restablecer contraseña',
    text: `Usá este enlace para restablecer tu contraseña (válido 1 hora):\n${link}`,
    html: `<p>Usá este enlace para restablecer tu contraseña (válido 1 hora):</p><p><a href="${link}">${link}</a></p>`,
  });
}

async function sendLiquidacionEmail(to, { piezaTitulo, importe, comision, costoEnvio, total, direccion, fechaLimite }) {
  const formattedLimite = new Date(fechaLimite).toLocaleString('es-AR');
  return sendMail({
    to,
    subject: 'Loté — Liquidación de Pieza Adjudicada',
    text:
      `¡Felicitaciones! Ganaste la subasta de la pieza "${piezaTitulo}".\n\n` +
      `Desglose del pago:\n` +
      `- Importe ofertado: $${importe}\n` +
      `- Comisión: $${comision}\n` +
      `- Costo de envío: $${costoEnvio}\n` +
      `---------------------------------\n` +
      `Total a pagar: $${total}\n\n` +
      `Dirección de envío declarada: ${direccion || 'Retiro en sucursal'}\n` +
      `Plazo límite para abonar (72 hs): ${formattedLimite}\n\n` +
      `Ingresá a la app Loté, sección "Mis Pujas" para realizar el pago.`,
    html:
      `<h3>¡Felicitaciones! Ganaste la subasta de la pieza "${piezaTitulo}".</h3>` +
      `<p><strong>Desglose del pago:</strong></p>` +
      `<ul>` +
      `<li>Importe ofertado: <strong>$${importe}</strong></li>` +
      `<li>Comisión: <strong>$${comision}</strong></li>` +
      `<li>Costo de envío: <strong>$${costoEnvio}</strong></li>` +
      `</ul>` +
      `<hr/>` +
      `<p>Total a pagar: <strong>$${total}</strong></p>` +
      `<p>Dirección de envío declarada: <strong>${direccion || 'Retiro en sucursal'}</strong></p>` +
      `<p>Plazo límite para abonar (72 hs): <strong>${formattedLimite}</strong></p>` +
      `<p>Ingresá a la app Loté, sección "Mis Pujas" para realizar el pago.</p>`,
  });
}

module.exports = {
  sendMail,
  generateToken,
  sendProvisionalPasswordEmail,
  sendKycApprovedEmail,
  sendPasswordResetEmail,
  sendLiquidacionEmail,
};
