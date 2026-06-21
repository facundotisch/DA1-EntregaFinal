const db = require('../config/db');
const { sendLiquidacionEmail } = require('./emailService');

/**
 * Cierra subastas vencidas. Si una pieza no tuvo pujas, la empresa la compra al precio base (TPO).
 */
async function cerrarSubastasVencidas() {
  const [subastas] = await db.execute(
    `SELECT identificador, pieza_actual_id FROM subastas
     WHERE estado = 'abierta' AND fecha_cierre IS NOT NULL AND fecha_cierre <= NOW()`
  );

  for (const subasta of subastas) {
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      const [items] = await conn.execute(
        `SELECT ic.identificador, ic.precioBase, ic.comision, ic.subastado, p.duenio, ic.producto, p.titulo
         FROM catalogos c
         JOIN itemsCatalogo ic ON ic.catalogo = c.identificador
         JOIN productos p ON p.identificador = ic.producto
         WHERE c.subasta = ?`,
        [subasta.identificador]
      );

      for (const item of items) {
        if (item.subastado === 'si') continue;

        // 1. Obtener la mayor puja
        const [pujas] = await conn.execute(
          `SELECT pj.identificador AS puja_id, pj.importe,
                  u.id AS user_id, u.email,
                  c.identificador AS cliente_id,
                  pers.nombre, pers.apellido, pers.direccion
           FROM pujos pj
           JOIN asistentes a ON a.identificador = pj.asistente
           JOIN clientes c ON c.identificador = a.cliente
           JOIN usuarios_app u ON u.cliente_id = c.identificador
           LEFT JOIN personas pers ON pers.identificador = c.identificador
           WHERE pj.item = ?
           ORDER BY pj.importe DESC, pj.creado_en ASC
           LIMIT 1`,
          [item.identificador]
        );

        if (pujas.length > 0) {
          const winner = pujas[0];
          // Ganador adjudicado
          await conn.execute(
            "UPDATE pujos SET ganador = 'si' WHERE identificador = ?",
            [winner.puja_id]
          );

          await conn.execute(
            "UPDATE productos SET disponible = 'no' WHERE identificador = ?",
            [item.producto]
          );

          await conn.execute(
            `INSERT INTO registroDeSubasta (
               subasta, duenio, producto, cliente, importe, comision,
               pagado, fecha_limite_pago, estado_entrega
             ) VALUES (?, ?, ?, ?, ?, ?, 0, DATE_ADD(NOW(), INTERVAL 72 HOUR), 'pendiente')`,
            [
              subasta.identificador,
              item.duenio,
              item.producto,
              winner.cliente_id,
              winner.importe,
              item.comision,
            ]
          );

          // Enviar liquidación
          const costoEnvio = winner.direccion ? 1500 : 0;
          const total = Number(winner.importe) + Number(item.comision) + costoEnvio;
          const fechaLimite = new Date(Date.now() + 72 * 60 * 60 * 1000);
          
          try {
            await sendLiquidacionEmail(winner.email, {
              piezaTitulo: item.titulo,
              importe: winner.importe,
              comision: item.comision,
              costoEnvio,
              total,
              direccion: winner.direccion,
              fechaLimite,
            });
          } catch (emailErr) {
            console.error('[auctions.close] Failed to send email:', emailErr);
          }
        } else {
          // Subasta desierta: la empresa compra por defecto
          const [empresa] = await conn.execute(
            'SELECT identificador FROM clientes WHERE identificador = 99 LIMIT 1'
          );
          const compradorId = empresa[0]?.identificador;
          if (compradorId) {
            await conn.execute(
              `INSERT INTO registroDeSubasta (
                 subasta, duenio, producto, cliente, importe, comision,
                 pagado, fecha_limite_pago, metodo_entrega, estado_entrega
               ) VALUES (?, ?, ?, ?, ?, ?, 1, NOW(), 'retiro', 'retirado')`,
              [
                subasta.identificador,
                item.duenio,
                item.producto,
                compradorId,
                item.precioBase,
                item.comision,
              ]
            );
            await conn.execute(
              "UPDATE productos SET disponible = 'no' WHERE identificador = ?",
              [item.producto]
            );
          }
        }

        await conn.execute(
          "UPDATE itemsCatalogo SET subastado = 'si' WHERE identificador = ?",
          [item.identificador]
        );
      }

      await conn.execute(
        "UPDATE subastas SET estado = 'cerrada' WHERE identificador = ?",
        [subasta.identificador]
      );

      await conn.commit();
      console.log(`[auctions] Subasta ${subasta.identificador} cerrada`);
    } catch (err) {
      await conn.rollback();
      console.error(`[auctions] Error cerrando subasta ${subasta.identificador}`, err);
    } finally {
      conn.release();
    }
  }

  return subastas.length;
}

module.exports = { cerrarSubastasVencidas };
