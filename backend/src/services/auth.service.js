const bcrypt = require('bcryptjs');
const prisma = require('../utils/prisma');
const { signToken } = require('../utils/jwt');

const SALT_ROUNDS = 10;

function toPublicUser(user) {
  return { id: user.id, email: user.email, role: user.role };
}

async function register(email, password) {
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  try {
    const user = await prisma.user.create({
      data: { email, passwordHash },
    });
    const token = signToken({ userId: user.id, role: user.role });
    return { token, user: toPublicUser(user) };
  } catch (err) {
    if (err.code === 'P2002') {
      // Prisma unique constraint violation — email already exists
      const e = new Error('Email already registered');
      e.status = 400;
      throw e;
    }
    throw err;
  }
}

async function login(email, password) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    const e = new Error('Invalid credentials');
    e.status = 401;
    throw e;
  }
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    const e = new Error('Invalid credentials');
    e.status = 401;
    throw e;
  }
  const token = signToken({ userId: user.id, role: user.role });
  return { token, user: toPublicUser(user) };
}

module.exports = { register, login };
