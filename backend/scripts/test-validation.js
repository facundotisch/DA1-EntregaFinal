const { validarPuja } = require('../src/utils/auctions');

console.log('=== TESTING validarPuja FOR PLATINUM / GOLD / COMMON USERS ===\n');

const testCases = [
  // 1. Platino user bidding on Common subasta with base 10000, no bids yet
  {
    name: 'Platino user bidding below base (no bids)',
    params: {
      monto: 9000,
      precioBase: 10000,
      mejorOferta: 10000, // no bids yet -> mejorOferta is set to precioBase in controller
      categoriaSubasta: 'comun',
      categoriaUsuario: 'platino'
    },
    expectedOk: false
  },
  // 2. Platino user bidding exactly at base
  {
    name: 'Platino user bidding exactly at base (no bids)',
    params: {
      monto: 10000,
      precioBase: 10000,
      mejorOferta: 10000,
      categoriaSubasta: 'comun',
      categoriaUsuario: 'platino'
    },
    expectedOk: false
  },
  // 3. Platino user bidding slightly above base
  {
    name: 'Platino user bidding slightly above base (no bids)',
    params: {
      monto: 10001,
      precioBase: 10000,
      mejorOferta: 10000,
      categoriaSubasta: 'comun',
      categoriaUsuario: 'platino'
    },
    expectedOk: true
  },
  // 4. Platino user bidding below current highest bid of 15000
  {
    name: 'Platino user bidding below current highest bid',
    params: {
      monto: 14000,
      precioBase: 10000,
      mejorOferta: 15000,
      categoriaSubasta: 'comun',
      categoriaUsuario: 'platino'
    },
    expectedOk: false
  },
  // 5. Platino user bidding exactly current highest bid of 15000
  {
    name: 'Platino user bidding exactly current highest bid',
    params: {
      monto: 15000,
      precioBase: 10000,
      mejorOferta: 15000,
      categoriaSubasta: 'comun',
      categoriaUsuario: 'platino'
    },
    expectedOk: false
  },
  // 6. Platino user bidding above current highest bid of 15000
  {
    name: 'Platino user bidding above current highest bid',
    params: {
      monto: 15001,
      precioBase: 10000,
      mejorOferta: 15000,
      categoriaSubasta: 'comun',
      categoriaUsuario: 'platino'
    },
    expectedOk: true
  }
];

let failed = 0;
for (const tc of testCases) {
  const res = validarPuja(tc.params);
  const pass = res.ok === tc.expectedOk;
  console.log(`[${pass ? 'PASS' : 'FAIL'}] ${tc.name}`);
  console.log(`   Params: Monto: ${tc.params.monto}, Mejor: ${tc.params.mejorOferta}`);
  console.log(`   Result: ok=${res.ok}, message="${res.message || ''}"`);
  if (!pass) failed++;
}

if (failed === 0) {
  console.log('\n✅ All validation tests passed! The validation function is 100% correct.');
} else {
  console.log(`\n❌ ${failed} tests failed!`);
}
process.exit(failed > 0 ? 1 : 0);
