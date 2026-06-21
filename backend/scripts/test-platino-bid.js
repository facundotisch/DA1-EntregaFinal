const db = require('../src/config/db');
const { getUsuarioConCliente } = require('../src/utils/userContext');
const { validarPuja } = require('../src/utils/auctions');
const { joinAuction, placeBid } = require('../src/controllers/auctionController');

async function run() {
  console.log('=== SIMULATING PLATINUM USER BIDDING ON COMMON SUBASTA ===');
  
  // 1. Get the Platinum user
  const [userRows] = await db.execute('SELECT id FROM usuarios_app WHERE email = "platino_pago@lote.app"');
  if (!userRows.length) {
    console.error('Platinum user not found in DB!');
    process.exit(1);
  }
  const userId = userRows[0].id;
  const user = await getUsuarioConCliente(userId);
  console.log(`User: ${user.email} (ID: ${user.id}), Category: ${user.categoria}`);

  // 2. Get Subasta 1 (Common category)
  const [subRows] = await db.execute('SELECT * FROM subastas WHERE identificador = 1');
  const subasta = subRows[0];
  console.log(`Subasta: "${subasta.nombre}" (ID: ${subasta.identificador}), Category: ${subasta.categoria}`);

  // 3. Get item details
  const [itemRows] = await db.execute(
    'SELECT ic.identificador, ic.precioBase FROM itemsCatalogo ic WHERE ic.identificador = ?',
    [subasta.pieza_actual_id || 1]
  );
  const item = itemRows[0];
  console.log(`Item ID: ${item.identificador}, Base Price: ${item.precioBase}`);

  // 4. Check current highest bid
  const [pujas] = await db.execute(
    'SELECT importe FROM pujos WHERE item = ? ORDER BY importe DESC LIMIT 1',
    [item.identificador]
  );
  const highestBid = pujas.length ? Number(pujas[0].importe) : 0;
  console.log(`Current highest bid in DB: ${highestBid}`);

  // 5. Let's run the backend validation for a bid of 5000 (which is less than base 10000 and highest bid)
  const monto = 5000;
  const mejorOferta = highestBid > 0 ? highestBid : Number(item.precioBase);
  console.log(`Evaluating validation for bid of ${monto}...`);
  const validation = validarPuja({
    monto,
    precioBase: item.precioBase,
    mejorOferta,
    categoriaSubasta: subasta.categoria,
    categoriaUsuario: user.categoria
  });

  console.log('Validation result:', validation);
  if (!validation.ok) {
    console.log(`✅ Success: The lower bid was correctly REJECTED: "${validation.message}"`);
  } else {
    console.log('❌ Error: The lower bid was ALLOWED! This is a bug!');
  }

  // Close connection
  await db.end();
}

run().catch(console.error);
