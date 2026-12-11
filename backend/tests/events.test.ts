import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { app } from '../src/app';
import { User } from '../src/models';
let db: MongoMemoryReplSet; let admin: string; let member: string;
const event = { code:'GATHER-1', name:'Night music', venue:'Berlin', category:'concert', date: new Date(Date.now()+86400000).toISOString(), price:25, seatsAvailable:5 };
beforeAll(async()=>{db=await MongoMemoryReplSet.create({binary:{version:'7.0.14'},replSet:{count:1}});await mongoose.connect(db.getUri());await User.init();});
afterAll(async()=>{await mongoose.disconnect();await db?.stop();});
beforeEach(async()=>{for(const c of Object.values(mongoose.connection.collections)) await c.deleteMany({}); const a=await request(app).post('/api/auth/register').send({name:'Admin',email:'admin@example.com',password:'secret123'}); await User.updateOne({_id:a.body.user.id},{$set:{role:'admin'}}); admin=(await request(app).post('/api/auth/login').send({email:'admin@example.com',password:'secret123'})).body.token; member=(await request(app).post('/api/auth/register').send({name:'Member',email:'member@example.com',password:'secret123'})).body.token;});
const as = (token:string) => ({Authorization:`Bearer ${token}`});
test('admin creates, updates, searches and deletes events; users cannot administer',async()=>{
 expect((await request(app).post('/api/events').set(as(member)).send(event)).status).toBe(403);
 const made=await request(app).post('/api/events').set(as(admin)).send(event); expect(made.status).toBe(201);
 expect((await request(app).post('/api/events').set(as(admin)).send(event)).status).toBe(409);
 expect((await request(app).get('/api/events/search?venue=berlin&minPrice=20&maxPrice=30').set(as(member))).body).toHaveLength(1);
 expect((await request(app).put(`/api/events/${made.body._id}`).set(as(admin)).send({name:'New name'})).body.name).toBe('New name');
 expect((await request(app).delete(`/api/events/${made.body._id}`).set(as(admin))).status).toBe(200);
});
test('bookings enforce capacity, preserve price and can be cancelled once by their owner',async()=>{
 const made=await request(app).post('/api/events').set(as(admin)).send(event); const id=made.body._id;
 expect((await request(app).post(`/api/events/${id}/book`).set(as(member)).send({tickets:1.5})).status).toBe(400);
 const booking=await request(app).post(`/api/events/${id}/book`).set(as(member)).send({tickets:2}); expect(booking.status).toBe(201); expect(booking.body.totalPrice).toBe(50);
 expect((await request(app).post(`/api/events/${id}/book`).set(as(member)).send({tickets:4})).status).toBe(400);
 expect((await request(app).get('/api/bookings/me').set(as(member))).body).toHaveLength(1);
 expect((await request(app).post(`/api/bookings/${booking.body._id}/cancel`).set(as(admin))).status).toBe(403);
 expect((await request(app).post(`/api/bookings/${booking.body._id}/cancel`).set(as(member))).status).toBe(200);
 expect((await request(app).post(`/api/bookings/${booking.body._id}/cancel`).set(as(member))).status).toBe(400);
 expect((await request(app).get('/api/events').set(as(member))).body[0].seatsAvailable).toBe(5);
});
test('concurrent bookings cannot oversell',async()=>{
 const made=await request(app).post('/api/events').set(as(admin)).send({...event,seatsAvailable:1});
 const attempts=await Promise.all(Array.from({length:8},()=>request(app).post(`/api/events/${made.body._id}/book`).set(as(member)).send({tickets:1})));
 expect(attempts.filter(r=>r.status===201)).toHaveLength(1);
 expect((await request(app).get('/api/events').set(as(member))).body[0].seatsAvailable).toBe(0);
});
test('deleting an event preserves its cancelled booking history',async()=>{
 const made=await request(app).post('/api/events').set(as(admin)).send(event);
 const booking=await request(app).post(`/api/events/${made.body._id}/book`).set(as(member)).send({tickets:1});
 await request(app).post(`/api/bookings/${booking.body._id}/cancel`).set(as(member));
 expect((await request(app).delete(`/api/events/${made.body._id}`).set(as(admin))).status).toBe(200);
 const history=await request(app).get('/api/bookings/me').set(as(member));
 expect(history.body[0].event.name).toBe(event.name);
 expect((await request(app).get('/api/events').set(as(member))).body).toHaveLength(0);
});
test('rejects duplicate event codes on update and enforces seat administration',async()=>{
 const first=await request(app).post('/api/events').set(as(admin)).send(event);
 const second=await request(app).post('/api/events').set(as(admin)).send({...event,code:'OTHER'});
 expect((await request(app).put(`/api/events/${second.body._id}`).set(as(admin)).send({code:event.code})).status).toBe(409);
 expect((await request(app).post(`/api/events/${first.body._id}/add-seats`).set(as(member)).send({seats:2})).status).toBe(403);
 expect((await request(app).post(`/api/events/${first.body._id}/add-seats`).set(as(admin)).send({seats:-1})).status).toBe(400);
 expect((await request(app).post(`/api/events/${first.body._id}/add-seats`).set(as(admin)).send({seats:2})).body.seatsAvailable).toBe(7);
});
test('past events cannot be booked or cancelled',async()=>{
 const made=await request(app).post('/api/events').set(as(admin)).send(event);
 const booked=await request(app).post(`/api/events/${made.body._id}/book`).set(as(member)).send({tickets:1});
 await request(app).put(`/api/events/${made.body._id}`).set(as(admin)).send({date:new Date(Date.now()-10000).toISOString()});
 expect((await request(app).post(`/api/events/${made.body._id}/book`).set(as(member)).send({tickets:1})).status).toBe(400);
 expect((await request(app).post(`/api/bookings/${booked.body._id}/cancel`).set(as(member))).status).toBe(400);
});
