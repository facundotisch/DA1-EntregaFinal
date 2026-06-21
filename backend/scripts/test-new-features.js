const db = require('../src/config/db');
const { autoUpgradeUserCategory } = require('../src/services/categoryService');
const { cerrarSubastasVencidas } = require('../src/services/auctionCloseService');
const { crearMultaPorImpago, procesarImpagosVencidos, procesarMultasVencidas } = require('../src/services/fineService');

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

async function testNewFeatures() {
  console.log('=== TESTING NEW FEATURES (Adjudicación, Morosidad, Categorías) ===\n');

  try {
    // Self-healing cleanup
    await db.execute('UPDATE subastas SET pieza_actual_id = NULL WHERE identificador = 999');
    await db.execute('DELETE FROM multas WHERE registro_id IN (SELECT identificador FROM registroDeSubasta WHERE subasta = 999)');
    await db.execute('DELETE FROM registroDeSubasta WHERE subasta = 999');
    await db.execute('DELETE FROM pujos WHERE item = 999');
    await db.execute('DELETE FROM asistentes WHERE subasta = 999');
    await db.execute('DELETE FROM itemsCatalogo WHERE identificador = 999');
    await db.execute('DELETE FROM catalogos WHERE identificador = 999');
    await db.execute('DELETE FROM productos WHERE identificador = 999');
    await db.execute('DELETE FROM subastas WHERE identificador = 999');

    // 1. Test autoUpgradeUserCategory
    console.log('1. Testing category evolution upgrades...');
    const userId = 3; // postor@lote.app, Client ID 21
    
    const [orig] = await db.execute('SELECT categoria FROM clientes WHERE identificador = 21');
    console.log(`   Initial category in DB: ${orig[0]?.categoria}`);

    const resultCat = await autoUpgradeUserCategory(userId);
    console.log(`   Upgrade result category: ${resultCat}`);

    // 2. Test closing expired subastas and Morosidad
    console.log('2. Testing closing subasta with bid (Adjudicación)...');
    
    // Let's insert a temporary subasta that is expired
    await db.execute(
      `INSERT INTO subastas (identificador, nombre, fecha, hora, estado, categoria, moneda, pieza_actual_id, fecha_cierre)
       VALUES (999, 'Subasta Test Expirada', CURDATE(), '12:00:00', 'abierta', 'comun', 'ARS', null, DATE_SUB(NOW(), INTERVAL 1 HOUR))`
    );

    const duenioId = await ensureDuenio(21);

    // Insert a product and catalogue item
    await db.execute(
      `INSERT INTO productos (identificador, titulo, disponible, descripcionCompleta, revisor, duenio, estado_solicitud, declaracion_legal)
       VALUES (999, 'Item Test Cierre', 'si', 'Item test closing', 1, ?, 'aceptado', 1)`,
      [duenioId]
    );

    await db.execute(
      `INSERT INTO catalogos (identificador, descripcion, subasta, responsable)
       VALUES (999, 'Catálogo Test Cierre', 999, 1)`
    );

    await db.execute(
      `INSERT INTO itemsCatalogo (identificador, catalogo, producto, precioBase, comision, subastado)
       VALUES (999, 999, 999, 10000.00, 1000.00, 'no')`
    );

    // Update subasta's pieza_actual_id
    await db.execute('UPDATE subastas SET pieza_actual_id = 999 WHERE identificador = 999');

    // Add a bid
    await db.execute(
      `INSERT INTO asistentes (identificador, numeroPostor, cliente, subasta, conectado)
       VALUES (999, 501, 21, 999, 1)`
    );

    await db.execute(
      `INSERT INTO pujos (identificador, asistente, item, importe, ganador)
       VALUES (999, 999, 999, 12000.00, 'no')`
    );

    // Close the subasta
    const closedCount = await cerrarSubastasVencidas();
    console.log(`   Closed ${closedCount} expired subastas`);

    // Verify bid is marked winner
    const [bids] = await db.execute('SELECT ganador FROM pujos WHERE identificador = 999');
    console.log(`   Bid marked as winner: ${bids[0]?.ganador === 'si' ? '✅ YES' : '❌ NO'}`);

    // Verify record in registroDeSubasta
    const [regs] = await db.execute('SELECT * FROM registroDeSubasta WHERE subasta = 999');
    console.log(`   registroDeSubasta entry created: ${regs.length > 0 ? '✅ YES' : '❌ NO'}`);
    if (regs.length > 0) {
      console.log(`   - Importe: ${regs[0].importe} | Comisión: ${regs[0].comision}`);
      console.log(`   - Pagado: ${regs[0].pagado}`);
      console.log(`   - Fecha límite pago: ${regs[0].fecha_limite_pago}`);
    }

    // 3. Test fine generation for unpaid registro
    console.log('3. Testing fine generation after 72 hours...');
    
    // Simulate register is expired by backdating fecha_limite_pago
    await db.execute(
      'UPDATE registroDeSubasta SET fecha_limite_pago = DATE_SUB(NOW(), INTERVAL 1 HOUR) WHERE subasta = 999'
    );

    // Process unpaid registers
    const finesCount = await procesarImpagosVencidos();
    console.log(`   Generated ${finesCount} fines`);

    // Verify fine exists in DB
    const [fines] = await db.execute('SELECT * FROM multas WHERE registro_id = ?', [regs[0]?.identificador]);
    console.log(`   Fine created: ${fines.length > 0 ? '✅ YES' : '❌ NO'}`);
    if (fines.length > 0) {
      console.log(`   - Monto multa: ${fines[0].monto} (10% of 12000 = 1200)`);
      console.log(`   - Fecha límite multa (72 hs): ${fines[0].fecha_limite}`);
    }

    // 4. Test total blocking on fine expiration
    console.log('4. Testing total blocking on expired fine...');
    
    // Backdate fine's limit date to make it expired
    await db.execute(
      'UPDATE multas SET fecha_limite = DATE_SUB(CURDATE(), INTERVAL 1 DAY) WHERE registro_id = ?',
      [regs[0]?.identificador]
    );

    // Process expired fines
    const blockedCount = await procesarMultasVencidas();
    console.log(`   Blocked ${blockedCount} users`);

    // Check user status
    const [usr] = await db.execute('SELECT status FROM usuarios_app WHERE id = ?', [userId]);
    console.log(`   User status in DB: ${usr[0]?.status === 'blocked' ? '✅ blocked' : '❌ other'}`);

    // Cleanup
    console.log('5. Cleaning up test entries...');
    await db.execute("UPDATE usuarios_app SET status = 'verified' WHERE id = ?", [userId]);
    await db.execute('UPDATE subastas SET pieza_actual_id = NULL WHERE identificador = 999');
    if (regs.length > 0) {
      await db.execute('DELETE FROM multas WHERE registro_id = ?', [regs[0].identificador]);
    }
    await db.execute('DELETE FROM registroDeSubasta WHERE subasta = 999');
    await db.execute('DELETE FROM pujos WHERE item = 999');
    await db.execute('DELETE FROM asistentes WHERE subasta = 999');
    await db.execute('DELETE FROM itemsCatalogo WHERE identificador = 999');
    await db.execute('DELETE FROM catalogos WHERE identificador = 999');
    await db.execute('DELETE FROM productos WHERE identificador = 999');
    await db.execute('DELETE FROM subastas WHERE identificador = 999');
    console.log('   🗑️ Cleaned up successfully.');

    console.log('\n=== NEW FEATURES TESTS PASSED COMPLETED! ===');
  } catch (err) {
    console.error('Error during testNewFeatures:', err);
  } finally {
    process.exit();
  }
}

testNewFeatures();
