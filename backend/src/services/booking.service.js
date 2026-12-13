const prisma = require('../utils/prisma');

function err(msg, status) {
  const e = new Error(msg);
  e.status = status;
  return e;
}

async function book(userId, eventId, tickets) {
  if (!Number.isInteger(tickets) || tickets < 1) {
    throw err('Tickets must be a positive integer', 400);
  }

  return prisma.$transaction(async (tx) => {
    const event = await tx.event.findUnique({ where: { id: eventId } });
    if (!event) throw err('Event not found', 404);
    if (event.dateTime <= new Date()) throw err('Cannot book a past event', 400);
    if (tickets > event.seatsAvailable) throw err('Not enough seats available', 400);

    const booking = await tx.booking.create({
      data: {
        userId,
        eventId,
        tickets,
        totalPrice: event.ticketPrice * tickets,
        status: 'CONFIRMED',
      },
    });

    await tx.event.update({
      where: { id: eventId },
      data: { seatsAvailable: { decrement: tickets } },
    });

    return booking;
  });
}

async function myBookings(userId) {
  return prisma.booking.findMany({
    where: { userId },
    include: { event: true },
    orderBy: { bookedAt: 'desc' },
  });
}

async function cancel(bookingId, userId) {
  return prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
      include: { event: true },
    });
    if (!booking) throw err('Booking not found', 404);
    if (booking.userId !== userId) throw err('You can only cancel your own bookings', 403);
    if (booking.status === 'CANCELLED') throw err('Booking is already cancelled', 400);
    if (booking.event.dateTime <= new Date()) throw err('Cannot cancel after event started', 400);

    const updated = await tx.booking.update({
      where: { id: bookingId },
      data: { status: 'CANCELLED' },
    });

    await tx.event.update({
      where: { id: booking.eventId },
      data: { seatsAvailable: { increment: booking.tickets } },
    });

    return updated;
  });
}

module.exports = { book, myBookings, cancel };
