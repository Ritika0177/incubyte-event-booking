const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/utils/prisma');

let adminToken;
let userToken;

beforeAll(async () => {
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();

  // Create admin
  await request(app)
    .post('/api/auth/register')
    .send({ email: 'admin@test.com', password: 'AdminPass123!' });
  await prisma.user.update({
    where: { email: 'admin@test.com' },
    data: { role: 'ADMIN' },
  });
  const adminLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin@test.com', password: 'AdminPass123!' });
  adminToken = adminLogin.body.token;

  // Create regular user
  const userRegister = await request(app)
    .post('/api/auth/register')
    .send({ email: 'user@test.com', password: 'UserPass123!' });
  userToken = userRegister.body.token;
});

afterAll(async () => {
  await prisma.$disconnect();
});

function validEvent(overrides = {}) {
  return {
    eventCode: 'EVT-' + Math.random().toString(36).slice(2, 10).toUpperCase(),
    name: 'Test Event',
    venue: 'Test Venue',
    category: 'concert',
    dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    ticketPrice: 100,
    seatsAvailable: 50,
    ...overrides,
  };
}

describe('Events API', () => {
  describe('POST /api/events', () => {
    it('returns 401 without auth', async () => {
      const res = await request(app).post('/api/events').send(validEvent());
      expect(res.statusCode).toBe(401);
    });

    it('returns 403 for USER role', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send(validEvent());
      expect(res.statusCode).toBe(403);
    });

    it('creates event with ADMIN token', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validEvent({ eventCode: 'EVT-CREATE-001', name: 'Created Event' }));
      expect(res.statusCode).toBe(201);
      expect(res.body).toHaveProperty('id');
      expect(res.body.eventCode).toBe('EVT-CREATE-001');
      expect(res.body.name).toBe('Created Event');
    });

    it('rejects duplicate eventCode with clear error', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validEvent({ eventCode: 'EVT-DUP-001' }));
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validEvent({ eventCode: 'EVT-DUP-001' }));
      expect(res.statusCode).toBe(400);
      expect(res.body.error).toMatch(/event ?code|already/i);
    });
  });

  describe('GET /api/events', () => {
    it('returns 401 without auth', async () => {
      const res = await request(app).get('/api/events');
      expect(res.statusCode).toBe(401);
    });

    it('returns only upcoming events', async () => {
      await prisma.event.create({
        data: {
          eventCode: 'EVT-PAST-001',
          name: 'Past Event',
          venue: 'Old Venue',
          category: 'concert',
          dateTime: new Date(Date.now() - 24 * 60 * 60 * 1000),
          ticketPrice: 50,
          seatsAvailable: 10,
        },
      });
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validEvent({ eventCode: 'EVT-FUTURE-001', name: 'Future Event' }));

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.statusCode).toBe(200);
      const codes = res.body.map((e) => e.eventCode);
      expect(codes).toContain('EVT-FUTURE-001');
      expect(codes).not.toContain('EVT-PAST-001');
    });
  });

  describe('GET /api/events/search', () => {
    const day = 24 * 60 * 60 * 1000;

    beforeAll(async () => {
      await prisma.event.deleteMany();
      const now = Date.now();
      await Promise.all([
        prisma.event.create({
          data: { eventCode: 'S1', name: 'Rock Concert', venue: 'Stadium A', category: 'concert',
            dateTime: new Date(now + 7 * day), ticketPrice: 100, seatsAvailable: 100 },
        }),
        prisma.event.create({
          data: { eventCode: 'S2', name: 'Tech Conference', venue: 'Convention Center', category: 'conference',
            dateTime: new Date(now + 14 * day), ticketPrice: 500, seatsAvailable: 200 },
        }),
        prisma.event.create({
          data: { eventCode: 'S3', name: 'Jazz Night', venue: 'Stadium A', category: 'concert',
            dateTime: new Date(now + 21 * day), ticketPrice: 75, seatsAvailable: 50 },
        }),
      ]);
    });

    it('filters by name', async () => {
      const res = await request(app)
        .get('/api/events/search?name=Rock')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].eventCode).toBe('S1');
    });

    it('filters by venue', async () => {
      const res = await request(app)
        .get('/api/events/search?venue=Stadium')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveLength(2);
    });

    it('filters by category', async () => {
      const res = await request(app)
        .get('/api/events/search?category=concert')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveLength(2);
    });

    it('filters by price range', async () => {
      const res = await request(app)
        .get('/api/events/search?minPrice=200&maxPrice=1000')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].eventCode).toBe('S2');
    });

    it('filters by date range', async () => {
      const from = new Date(Date.now() + 10 * day).toISOString();
      const to = new Date(Date.now() + 30 * day).toISOString();
      const res = await request(app)
        .get(`/api/events/search?fromDate=${encodeURIComponent(from)}&toDate=${encodeURIComponent(to)}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.statusCode).toBe(200);
      expect(res.body.map((e) => e.eventCode).sort()).toEqual(['S2', 'S3']);
    });
  });

  describe('PUT /api/events/:id', () => {
    let eventId;

    beforeAll(async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validEvent({ eventCode: 'EVT-PUT-001' }));
      eventId = res.body.id;
    });

    it('returns 403 for USER role', async () => {
      const res = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hacked' });
      expect(res.statusCode).toBe(403);
    });

    it('updates event with ADMIN', async () => {
      const res = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Updated Name' });
      expect(res.statusCode).toBe(200);
      expect(res.body.name).toBe('Updated Name');
    });

    it('rejects duplicate eventCode on update', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validEvent({ eventCode: 'EVT-CONFLICT-001' }));
      const res = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EVT-CONFLICT-001' });
      expect(res.statusCode).toBe(400);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('returns 403 for USER role', async () => {
      const create = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validEvent());
      const res = await request(app)
        .delete(`/api/events/${create.body.id}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.statusCode).toBe(403);
    });

    it('deletes event with ADMIN', async () => {
      const create = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validEvent());
      const eventId = create.body.id;
      const res = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect([200, 204]).toContain(res.statusCode);
      const check = await prisma.event.findUnique({ where: { id: eventId } });
      expect(check).toBeNull();
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    let eventId;

    beforeAll(async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validEvent({ eventCode: 'EVT-SEATS-001', seatsAvailable: 100 }));
      eventId = res.body.id;
    });

    it('returns 403 for USER role', async () => {
      const res = await request(app)
        .post(`/api/events/${eventId}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 50 });
      expect(res.statusCode).toBe(403);
    });

    it('increases seatsAvailable with ADMIN', async () => {
      const res = await request(app)
        .post(`/api/events/${eventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });
      expect(res.statusCode).toBe(200);
      expect(res.body.seatsAvailable).toBe(150);
    });
  });
});
