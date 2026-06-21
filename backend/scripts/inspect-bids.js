const db = require('../src/config/db');

async function run() {
  console.log('=== LISTING ALL BIDS IN THE DATABASE ===\n');
  const [bids] = await db.execute(`
    SELECT p.identificador AS bid_id, p.item AS item_id, p.importe, p.ganador, p.creado_en,
           a.numeroPostor, c.categoria AS user_cat,
           ic.precioBase AS base_price, s.nombre AS subasta_nombre
    FROM pujos p
    JOIN asistentes a ON a.identificador = p.asistente
    JOIN clientes c ON c.identificador = a.cliente
    JOIN itemsCatalogo ic ON ic.identificador = p.item
    JOIN subastas s ON s.identificador = a.subasta
    ORDER BY p.item, p.importe DESC, p.identificador DESC
  `);

  console.log(`Total bids in DB: ${bids.length}`);
  for (const b of bids) {
    console.log(`Bid ID: ${b.bid_id} | Item: ${b.item_id} | Importe: ${b.importe} | Winner: ${b.ganador} | User Cat: ${b.user_cat} | Base Price: ${b.base_price} | Subasta: "${b.subasta_nombre}"`);
  }

  await db.end();
}

run().catch(console.error);
