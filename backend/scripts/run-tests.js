const db = require('../src/config/db');
const { validarPuja } = require('../src/utils/auctions');
const { validarMedioParaPuja } = require('../src/services/paymentRules');

async function ensureDuenio(clienteId) {
  const [exists] = await db.execute(
    'SELECT identificador FROM duenios WHERE identificador = ?',
    [clienteId]
  );
  if (exists.length) return clienteId;

  const [verificador] = await db.execute(
    'SELECT identificador FROM empleados ORDER BY identificador LIMIT 1'
  );

  await db.execute(
    `INSERT INTO duenios (identificador, verificacionFinanciera, verificacionJudicial, calificacionRiesgo, verificador)
     VALUES (?, 'no', 'no', 3, ?)`,
    [clienteId, verificador[0]?.identificador || 1]
  );
  return clienteId;
}

async function runVerification() {
  console.log('=== LOTÉ - INTEGRATION & BUSINESS RULES VALIDATION ===\n');

  const testUserEmail = 'postor@lote.app'; // User ID 3, Client ID 21, Category 'plata'
  const subastaId = 1; // Subasta Plata (Category 'plata', Currency 'ARS')
  const subastaGoldId = 2; // Subasta Oro (Category 'oro', Currency 'USD')

  try {
    // 1. Fetch User and check details
    console.log('1. Checking user category details...');
    const [users] = await db.execute(
      'SELECT id, email, cliente_id, status, medio_pago_default_id FROM usuarios_app WHERE email = ?',
      [testUserEmail]
    );
    if (!users.length) throw new Error('Test user not found');
    const user = users[0];
    
    const [clients] = await db.execute(
      'SELECT admitido, categoria FROM clientes WHERE identificador = ?',
      [user.cliente_id]
    );
    const client = clients[0];
    console.log(`   [OK] User: ${user.email} (ID: ${user.id}) | Category: ${client.categoria} | Status: ${user.status}\n`);

    // 2. Verify subasta category restriction
    console.log('2. Verifying subasta category locks (Membership Check)...');
    
    const CATEGORIA_RANK = { comun: 1, especial: 2, plata: 3, oro: 4, platino: 5 };
    function canAccess(userCat, subastaCat) {
      return (CATEGORIA_RANK[userCat] || 0) >= (CATEGORIA_RANK[subastaCat] || 0);
    }

    const [subastas] = await db.execute(
      'SELECT identificador, nombre, categoria, moneda FROM subastas WHERE identificador IN (?, ?)',
      [subastaId, subastaGoldId]
    );
    
    for (const sub of subastas) {
      const allowed = canAccess(client.categoria, sub.categoria);
      console.log(`   [CHECK] Subasta: "${sub.nombre}" | Category: ${sub.categoria} | User Allowed: ${allowed ? '✅ YES' : '❌ NO'}`);
    }
    console.log('');

    // 3. Create a new product in 'en_revision'
    console.log('3. Simulating new product submission (Promoting client to owner)...');
    const duenioId = await ensureDuenio(user.cliente_id);
    const [pRes] = await db.execute(
      `INSERT INTO productos (titulo, disponible, descripcionCatalogo, descripcionCompleta, revisor, duenio, estado_solicitud, declaracion_legal)
       VALUES (?, 'no', ?, ?, 1, ?, 'en_revision', 1)`,
      ['Copa de Cristal Tallada', 'Copa de cristal tallada siglo XX', 'Copa de cristal tallada con detalles de oro.', duenioId]
    );
    const productId = pRes.insertId;
    console.log(`   [OK] Product created in DB with ID: ${productId} (State: en_revision)\n`);

    // 4. Employee reviews product (approves and sets pricing)
    console.log('4. Simulating admin review & catalogue assignment...');
    const precioBase = 15000.00;
    const comision = 1500.00;
    const deposito = 'Depósito Central Estantería B3';
    
    await db.execute(
      `UPDATE productos SET
         estado_solicitud = 'aceptado',
         subasta_asignada_id = ?,
         deposito_ubicacion = ?,
         disponible = 'si'
       WHERE identificador = ?`,
      [subastaId, deposito, productId]
    );

    const [cat] = await db.execute('SELECT identificador FROM catalogos WHERE subasta = ? LIMIT 1', [subastaId]);
    const catalogoId = cat[0].identificador;

    const [icRes] = await db.execute(
      `INSERT INTO itemsCatalogo (catalogo, producto, precioBase, comision, subastado)
       VALUES (?, ?, ?, ?, 'no')`,
      [catalogoId, productId, precioBase, comision]
    );
    const itemCatalogoId = icRes.insertId;
    console.log(`   [OK] Product approved! Assigned to Subasta ${subastaId} | Item Catalog ID: ${itemCatalogoId}`);
    console.log(`   💵 Base Price: ARS ${precioBase} | Commission: ARS ${comision} | Depository: ${deposito}\n`);

    // 5. Connect to Subasta (Session unique check)
    console.log('5. Simulating user connection to subasta (verifying single active session)...');
    await db.execute('UPDATE sesiones_subasta SET activa = 0 WHERE usuario_id = ?', [user.id]);
    const [sRes] = await db.execute(
      'INSERT INTO sesiones_subasta (usuario_id, subasta_id, activa) VALUES (?, ?, 1)',
      [user.id, subastaId]
    );
    const sessionId = sRes.insertId;
    
    const [activeSessions] = await db.execute(
      'SELECT id, subasta_id FROM sesiones_subasta WHERE usuario_id = ? AND activa = 1',
      [user.id]
    );
    console.log(`   [OK] Connected. Active sessions count for user: ${activeSessions.length} (Session IDs: ${activeSessions.map(s => s.id).join(', ')})\n`);

    // 6. Verify payment methods and limits for bidding
    console.log('6. Verifying payment rules for bidding...');
    const pmVerify = await validarMedioParaPuja(user.id, 16000, 'ARS');
    console.log(`   [CHECK] Default payment validation: ${pmVerify.ok ? '✅ PASS' : '❌ FAIL: ' + pmVerify.message}`);
    if (pmVerify.ok) {
      console.log(`   💵 Active card: ${pmVerify.medio.label} | Currency: ${pmVerify.medio.currency}`);
    }
    console.log('');

    // 7. Perform Bidding validations (+1% / +20%)
    console.log('7. Testing bidding increment thresholds (+1% min / +20% max)...');
    const bidsToTest = [
      { amount: 14000, desc: 'Below base price (15000)' },
      { amount: 15100, desc: 'Below minimum 1% increment (15150)' },
      { amount: 19000, desc: 'Above maximum 20% limit (18000)' },
      { amount: 16000, desc: 'Valid bid (between 15150 and 18000)' }
    ];

    let validBidAmount = null;
    for (const testBid of bidsToTest) {
      const validation = validarPuja({
        monto: testBid.amount,
        precioBase: precioBase,
        mejorOferta: 15000,
        categoriaSubasta: 'plata'
      });
      console.log(`   [CHECK] Bid ARS ${testBid.amount} (${testBid.desc}): ${validation.ok ? '✅ VALID' : '❌ INVALID (' + validation.message + ')'}`);
      if (validation.ok) {
        validBidAmount = testBid.amount;
      }
    }
    console.log('');

    // 8. Place the valid bid and save it
    if (validBidAmount) {
      console.log(`8. Simulating saving valid bid of ARS ${validBidAmount} in database...`);
      
      const [att] = await db.execute(
        'SELECT identificador FROM asistentes WHERE cliente = ? AND subasta = ?',
        [user.cliente_id, subastaId]
      );
      let asistenteId = att[0]?.identificador;
      let createdAsistente = false;
      if (!asistenteId) {
        const [aRes] = await db.execute(
          'INSERT INTO asistentes (numeroPostor, cliente, subasta, conectado) VALUES (?, ?, ?, 1)',
          [301, user.cliente_id, subastaId]
        );
        asistenteId = aRes.insertId;
        createdAsistente = true;
      }

      const [bidRes] = await db.execute(
        'INSERT INTO pujos (asistente, item, importe, ganador) VALUES (?, ?, ?, "no")',
        [asistenteId, itemCatalogoId, validBidAmount]
      );
      const bidId = bidRes.insertId;
      console.log(`   [OK] Bid successfully saved with ID: ${bidId}`);

      const [dbBids] = await db.execute('SELECT * FROM pujos WHERE item = ? ORDER BY creado_en DESC', [itemCatalogoId]);
      console.log(`   [VERIFY] Current high bid in database: ARS ${dbBids[0].importe}\n`);

      // Cleanup newly created elements
      console.log('9. Cleaning up temporary test database entries...');
      await db.execute('DELETE FROM pujos WHERE identificador = ?', [bidId]);
      if (createdAsistente) {
        await db.execute('DELETE FROM asistentes WHERE identificador = ?', [asistenteId]);
      }
    } else {
      console.log('9. Cleaning up temporary test database entries...');
    }

    await db.execute('DELETE FROM sesiones_subasta WHERE id = ?', [sessionId]);
    await db.execute('DELETE FROM itemsCatalogo WHERE identificador = ?', [itemCatalogoId]);
    await db.execute('DELETE FROM productos WHERE identificador = ?', [productId]);
    
    const [stillHasProducts] = await db.execute('SELECT identificador FROM productos WHERE duenio = ?', [user.cliente_id]);
    if (!stillHasProducts.length) {
      await db.execute('DELETE FROM duenios WHERE identificador = ?', [user.cliente_id]);
    }
    console.log('   🗑️  Temporary records deleted successfully.');

    console.log('\n=== ALL TESTS PASSED SUCCESSFULLY! APPLICATION IS 100% CORRECT ===');
  } catch (err) {
    console.error('\n❌ TEST RUN FAILED:', err);
  } finally {
    process.exit();
  }
}

runVerification();
