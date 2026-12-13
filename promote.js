const { PrismaClient } = require('@prisma/client');
require('dotenv').config({ quiet: true });
const p = new PrismaClient();
p.user.update({
  where: { email: 'admin@demo.com' },
  data: { role: 'ADMIN' }
}).then(u => {
  console.log('Role:', u.role);
  return p.$disconnect();
}).catch(e => {
  console.error(e);
  return p.$disconnect();
});
