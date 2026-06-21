const db = require('../config/db');

const CATEGORIA_RANK = {
  comun: 1,
  especial: 2,
  plata: 3,
  oro: 4,
  platino: 5,
};

async function autoUpgradeUserCategory(userId) {
  if (!userId) return null;

  try {
    // 1. Obtener la categoría actual del cliente
    const [userRows] = await db.execute(
      `SELECT c.identificador, c.categoria
       FROM clientes c
       JOIN usuarios_app u ON u.cliente_id = c.identificador
       WHERE u.id = ?`,
      [userId]
    );

    if (userRows.length === 0) return null;
    const client = userRows[0];
    const currentCategory = client.categoria || 'comun';

    // 2. Diversidad de medios de pago verificados
    const [mediosRows] = await db.execute(
      `SELECT COUNT(DISTINCT tipo) AS tipos_count, COUNT(*) AS total_verificados
       FROM medios_pago
       WHERE usuario_id = ? AND is_active = 1 AND verificado = 1`,
      [userId]
    );
    const tiposCount = Number(mediosRows[0]?.tipos_count || 0);
    const totalVerificados = Number(mediosRows[0]?.total_verificados || 0);

    // 3. Actividad: Subastas pujadas y total de pujas
    const [pujasRows] = await db.execute(
      `SELECT COUNT(DISTINCT a.subasta) AS subastas_pujadas, COUNT(p.identificador) AS total_pujas
       FROM pujos p
       JOIN asistentes a ON a.identificador = p.asistente
       JOIN usuarios_app u ON u.cliente_id = a.cliente
       WHERE u.id = ?`,
      [userId]
    );
    const subastasPujadas = Number(pujasRows[0]?.subastas_pujadas || 0);
    const totalPujas = Number(pujasRows[0]?.total_pujas || 0);

    // 4. Actividad: Subastas ganadas
    const [ganadasRows] = await db.execute(
      `SELECT COUNT(DISTINCT r.producto) AS total_ganadas
       FROM registroDeSubasta r
       JOIN usuarios_app u ON u.cliente_id = r.cliente
       WHERE u.id = ?`,
      [userId]
    );
    const ganadas = Number(ganadasRows[0]?.total_ganadas || 0);

    // 5. Determinar categoría calificada
    let target = 'comun';
    if (tiposCount >= 3 && ganadas >= 3) {
      target = 'platino';
    } else if (tiposCount >= 3 && (subastasPujadas >= 5 || ganadas >= 1)) {
      target = 'oro';
    } else if (tiposCount >= 2 && subastasPujadas >= 3) {
      target = 'plata';
    } else if (totalVerificados >= 1 && totalPujas >= 1) {
      target = 'especial';
    }

    // 6. Aplicar ascenso si califica para una categoría superior
    if (CATEGORIA_RANK[target] > CATEGORIA_RANK[currentCategory]) {
      await db.execute(
        `UPDATE clientes SET categoria = ? WHERE identificador = ?`,
        [target, client.identificador]
      );
      console.log(`[category:upgrade] Usuario ID ${userId} ascendido de '${currentCategory}' a '${target}'`);
      return target;
    }

    return currentCategory;
  } catch (err) {
    console.error('[categoryService.autoUpgradeUserCategory] Error:', err);
    return null;
  }
}

module.exports = { autoUpgradeUserCategory };
