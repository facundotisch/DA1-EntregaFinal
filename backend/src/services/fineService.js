const db = require('../config/db');

async function crearMultaPorImpago({ clienteId, registroId, importe, descripcion }) {
  const monto = Math.round(Number(importe) * 0.1 * 100) / 100;
  
  // Plazo de 72 horas para presentar fondos / abonar la multa
  const fechaLimite = new Date(Date.now() + 72 * 60 * 60 * 1000);

  const [result] = await db.execute(
    `INSERT INTO multas (cliente_id, monto, descripcion, fecha_limite, registro_id)
     VALUES (?, ?, ?, ?, ?)`,
    [clienteId, monto, descripcion, fechaLimite, registroId]
  );

  // NOTA: No bloqueamos el usuario_app a 'blocked' inmediatamente para que pueda iniciar sesión 
  // y pagar la multa/saldo. La participación en subastas queda inhabilitada de forma 
  // automática a través de la validación tieneMultasPendientes(clienteId).
  
  return { id: result.insertId, monto };
}

async function procesarImpagosVencidos() {
  const [registros] = await db.execute(
    `SELECT r.identificador, r.cliente, r.importe, r.fecha_limite_pago
     FROM registroDeSubasta r
     WHERE r.pagado = 0
       AND r.fecha_limite_pago IS NOT NULL
       AND r.fecha_limite_pago < NOW()
       AND NOT EXISTS (
         SELECT 1 FROM multas m
         WHERE m.registro_id = r.identificador AND m.pagada = 0
       )`
  );

  for (const reg of registros) {
    await crearMultaPorImpago({
      clienteId: reg.cliente,
      registroId: reg.identificador,
      importe: reg.importe,
      descripcion: `Multa 10% por impago de puja ganadora (registro #${reg.identificador})`,
    });
    console.log(`[fines] Multa generada para cliente ${reg.cliente}, registro ${reg.identificador}`);
  }

  return registros.length;
}

async function procesarMultasVencidas() {
  // Instancia Judicial: Si pasan las 72 horas de la multa sin abonar, se bloquea por completo de todos los servicios.
  const [rows] = await db.execute(
    `SELECT DISTINCT m.cliente_id
     FROM multas m
     WHERE m.pagada = 0 AND m.fecha_limite < NOW()`
  );

  for (const row of rows) {
    await db.execute(
      `UPDATE usuarios_app SET status = 'blocked' WHERE cliente_id = ?`,
      [row.cliente_id]
    );
    console.log(`[fines:bloqueo] Cliente ${row.cliente_id} bloqueado de todos los servicios (Instancia Judicial)`);
  }

  return rows.length;
}

async function runFineJobs() {
  const impagos = await procesarImpagosVencidos();
  const vencidas = await procesarMultasVencidas();
  return { impagos, multasVencidas: vencidas };
}

module.exports = {
  crearMultaPorImpago,
  procesarImpagosVencidos,
  procesarMultasVencidas,
  runFineJobs,
};
