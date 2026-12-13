require('dotenv').config();
const { PrismaClient } = require('@prisma/client');

// Singleton so Jest doesn't open dozens of connections across test files
const prisma = new PrismaClient();

module.exports = prisma;
