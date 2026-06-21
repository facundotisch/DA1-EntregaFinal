const db = require('../src/config/db');
const bcrypt = require('bcryptjs');

async function main() {
  console.log('Verifying connection...');
  const newHash = await bcrypt.hash('Demo1234!', 10);
  console.log('New hash generated:', newHash);
  
  const [res] = await db.execute(
    'UPDATE usuarios_app SET password = ? WHERE email IN (?, ?)',
    [newHash, 'postor@lote.app', 'pendiente@lote.app']
  );
  console.log('Update completed. Affected rows:', res.affectedRows);
  process.exit(0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
