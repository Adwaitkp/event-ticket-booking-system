import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { app } from '../src/app';
import { User } from '../src/models';

let db: MongoMemoryReplSet;
beforeAll(async () => { db = await MongoMemoryReplSet.create({ binary: { version: '7.0.14' }, replSet: { count: 1 } }); await mongoose.connect(db.getUri()); await User.init(); });
afterAll(async () => { await mongoose.disconnect(); await db?.stop(); });
beforeEach(async () => { await User.deleteMany({}); });

describe('authentication', () => {
  it('registers and logs in with a signed token', async () => {
    const user = { name: 'Ada', email: 'ada@example.com', password: 'secret123' };
    const registered = await request(app).post('/api/auth/register').send(user);
    expect(registered.status).toBe(201);
    expect(registered.body.token).toBeTruthy();
    expect(registered.body.user.password).toBeUndefined();
    const login = await request(app).post('/api/auth/login').send({ email: user.email, password: user.password });
    expect(login.status).toBe(200);
    expect(login.body.token).toBeTruthy();
  });
  it('rejects invalid, duplicate and incorrect credentials', async () => {
    const user = { name: 'Ada', email: 'ada@example.com', password: 'secret123' };
    expect((await request(app).post('/api/auth/register').send({ ...user, email: 'wrong' })).status).toBe(400);
    await request(app).post('/api/auth/register').send(user);
    expect((await request(app).post('/api/auth/register').send(user)).status).toBe(409);
    expect((await request(app).post('/api/auth/login').send({ email: user.email, password: 'wrong' })).status).toBe(401);
    expect((await request(app).get('/api/events')).status).toBe(401);
  });
});
