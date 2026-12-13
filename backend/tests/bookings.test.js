const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/utils/prisma');

let userToken, otherToken;
let user, otherUser;

function uniq() {
  return Math.random().toString(36).slice(2, 10).toUpperCase();
}

async function createEvent(overrides = {}) {
  return prisma.event.create({
    data: {
      eventCode: 'EVT-' + uniq(),
      name: 'Booking Event',
      venue: 'Booking Venue',
      category: 'concert',
      dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      ticketPrice: 100,
      seatsAvailable: 50,
      ...overrides,
    },
  });
}

beforeAll(async () => {
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();

  await request(app)
    .post('/api/auth/register')
    .send({ email: 'admin-b@test.com', password: 'AdminPass123!' });
  await prisma.user.update({
    where: { email: 'admin-b@test.com' },
    data: { role: 'ADMIN' },
  });

  const u1 = await request(app)
    .post('/api/auth/register')
    .send({ email: 'user-b@test.com', password: 'UserPass123!' });
  userToken = u1.body.token;
  user = await prisma.user.findUnique({ where: { email: 'user-b@test.com' } });

  const u2 = await request(app)
    .post('/api/auth/register')
    .send({ email: 'other-b@test.com', password: 'OtherPass123!' });
  otherToken = u2.body.token;
  otherUser = await prisma.user.findUnique({ where: { email: 'other-b@test.com' } });
});

afterAll(async () => {
  await prisma.$disconnect();
});

beforeEach(async () => {
  await prisma.booking.deleteMany();
});

describe('Bookings API', () => {
  describe('POST /api/events/:id/book', () => {
    it('returns 401 without auth', async () => {
      const event = await createEvent();
      const res = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 2 });
      expect(res.statusCode).toBe(401);
    });

    it('books tickets and decrements seats', async () => {
      const event = await createEvent({ seatsAvailable: 50 });
      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });
      expect(res.statusCode).toBe(201);
      expect(res.body.tickets).toBe(2);
      expect(res.body.totalPrice).toBe(200);
      expect(res.body.status).toBe('CONFIRMED');

      const updated = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updated.seatsAvailable).toBe(48);
    });

    it('rejects zero tickets and leaves seats unchanged', async () => {
      const event = await createEvent({ seatsAvailable: 50 });
      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 0 });
      expect(res.statusCode).toBe(400);
      const updated = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updated.seatsAvailable).toBe(50);
    });

    it('rejects negative tickets', async () => {
      const event = await createEvent({ seatsAvailable: 50 });
      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: -1 });
      expect(res.statusCode).toBe(400);
    });

    it('rejects non-integer tickets', async () => {
      const event = await createEvent({ seatsAvailable: 50 });
      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1.5 });
      expect(res.statusCode).toBe(400);
    });

    it('rejects tickets exceeding seats and leaves seats unchanged', async () => {
      const event = await createEvent({ seatsAvailable: 5 });
      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 10 });
      expect(res.statusCode).toBe(400);
      const updated = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updated.seatsAvailable).toBe(5);
    });

    it('rejects booking a past event', async () => {
      const pastEvent = await createEvent({ dateTime: new Date(Date.now() - 1000) });
      const res = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });
      expect(res.statusCode).toBe(400);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('returns 401 without auth', async () => {
      const res = await request(app).get('/api/bookings/me');
      expect(res.statusCode).toBe(401);
    });

    it('returns only the logged-in user bookings', async () => {
      const event = await createEvent();
      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });
      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${otherToken}`)
        .send({ tickets: 1 });

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].tickets).toBe(2);
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('returns 401 without auth', async () => {
      const event = await createEvent();
      const book = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });
      const res = await request(app).post(`/api/bookings/${book.body.id}/cancel`);
      expect(res.statusCode).toBe(401);
    });

    it('owner cancels, seats returned, status CANCELLED', async () => {
      const event = await createEvent({ seatsAvailable: 50 });
      const book = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });
      expect((await prisma.event.findUnique({ where: { id: event.id } })).seatsAvailable).toBe(47);

      const res = await request(app)
        .post(`/api/bookings/${book.body.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.statusCode).toBe(200);
      expect(res.body.status).toBe('CANCELLED');

      const updated = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updated.seatsAvailable).toBe(50);
    });

    it('non-owner cannot cancel', async () => {
      const event = await createEvent();
      const book = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });
      const res = await request(app)
        .post(`/api/bookings/${book.body.id}/cancel`)
        .set('Authorization', `Bearer ${otherToken}`);
      expect(res.statusCode).toBe(403);
    });

    it('cannot cancel twice', async () => {
      const event = await createEvent();
      const book = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });
      await request(app)
        .post(`/api/bookings/${book.body.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      const res = await request(app)
        .post(`/api/bookings/${book.body.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.statusCode).toBe(400);
    });

    it('cannot cancel after event started', async () => {
      const event = await createEvent();
      const book = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });
      await prisma.event.update({
        where: { id: event.id },
        data: { dateTime: new Date(Date.now() - 1000) },
      });
      const res = await request(app)
        .post(`/api/bookings/${book.body.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.statusCode).toBe(400);

      const unchanged = await prisma.event.findUnique({ where: { id: event.id } });
      expect(unchanged.seatsAvailable).toBe(48);
      const unchangedBooking = await prisma.booking.findUnique({ where: { id: book.body.id } });
      expect(unchangedBooking.status).toBe('CONFIRMED');
    });
  });
});
