const prisma = require('../src/utils/prisma');

beforeAll(async () => {
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});


const request = require('supertest');
const app = require('../src/app');

describe('Auth API', () => {
  describe('POST /api/auth/register', () => {
    it('should register a new user and return a token', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ email: 'newuser@example.com', password: 'Password123!' });

      expect(res.statusCode).toBe(201);
      expect(res.body).toHaveProperty('token');
      expect(res.body.user).toHaveProperty('email', 'newuser@example.com');
      expect(res.body.user.role).toBe('USER');
    });

    it('should reject duplicate email registration with a clear error', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({ email: 'duplicate@example.com', password: 'Password123!' });

      const res = await request(app)
        .post('/api/auth/register')
        .send({ email: 'duplicate@example.com', password: 'Password123!' });

      expect(res.statusCode).toBe(400);
      expect(res.body.error).toMatch(/email.*already|already.*registered/i);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app)
        .post('/api/auth/register')
        .send({ email: 'login@example.com', password: 'Password123!' });
    });

    it('should return a valid JWT for correct credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'login@example.com', password: 'Password123!' });

      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('token');
    });

    it('should reject login with wrong password', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'login@example.com', password: 'WrongPassword!' });

      expect(res.statusCode).toBe(401);
      expect(res.body.error).toMatch(/invalid.*credentials|password/i);
    });
  });
});
