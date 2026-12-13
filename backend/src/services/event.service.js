const prisma = require('../utils/prisma');

function throwP2002() {
  const e = new Error('Event code already exists');
  e.status = 400;
  return e;
}

function throwNotFound() {
  const e = new Error('Event not found');
  e.status = 404;
  return e;
}

async function create(data) {
  try {
    return await prisma.event.create({ data });
  } catch (err) {
    if (err.code === 'P2002') throw throwP2002();
    throw err;
  }
}

async function listUpcoming() {
  return prisma.event.findMany({
    where: { dateTime: { gt: new Date() } },
    orderBy: { dateTime: 'asc' },
  });
}

async function search(filters) {
  const where = {};

  if (filters.name) where.name = { contains: filters.name };
  if (filters.venue) where.venue = { contains: filters.venue };
  if (filters.category) where.category = filters.category;

  if (filters.minPrice || filters.maxPrice) {
    where.ticketPrice = {};
    if (filters.minPrice) where.ticketPrice.gte = Number(filters.minPrice);
    if (filters.maxPrice) where.ticketPrice.lte = Number(filters.maxPrice);
  }

  const dateFilter = {};
  if (filters.fromDate) dateFilter.gte = new Date(filters.fromDate);
  if (filters.toDate) dateFilter.lte = new Date(filters.toDate);
  if (!filters.fromDate && !filters.toDate) dateFilter.gt = new Date();
  where.dateTime = dateFilter;

  return prisma.event.findMany({ where, orderBy: { dateTime: 'asc' } });
}

async function update(id, data) {
  try {
    return await prisma.event.update({ where: { id }, data });
  } catch (err) {
    if (err.code === 'P2025') throw throwNotFound();
    if (err.code === 'P2002') throw throwP2002();
    throw err;
  }
}

async function remove(id) {
  try {
    await prisma.event.delete({ where: { id } });
  } catch (err) {
    if (err.code === 'P2025') throw throwNotFound();
    throw err;
  }
}

async function addSeats(id, seats) {
  if (!Number.isInteger(seats) || seats < 1) {
    const e = new Error('Seats must be a positive integer');
    e.status = 400;
    throw e;
  }
  try {
    return await prisma.event.update({
      where: { id },
      data: { seatsAvailable: { increment: seats } },
    });
  } catch (err) {
    if (err.code === 'P2025') throw throwNotFound();
    throw err;
  }
}

module.exports = { create, listUpcoming, search, update, remove, addSeats };
