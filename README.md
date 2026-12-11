# Gather — Event Ticket Booking

A React and Express application for discovering events, booking tickets and administering events. The API uses MongoDB, Mongoose, JWT and TypeScript. Booking and cancellation use MongoDB transactions; the capacity decrement is conditional and atomic. Event deletion is a soft delete and is refused while confirmed bookings exist, preserving booking history. Event codes remain reserved after deletion.

## Project structure

The backend is organised by responsibility under `backend/src`: `routes/` maps URLs, `controllers/` validates HTTP requests and returns responses, `services/` contains application and transaction logic, `models/` defines MongoDB documents, and `middleware/` handles authentication and errors. `app.ts` wires those pieces together.

The frontend uses `pages/` for authentication, event discovery, bookings and administration; `components/` for reusable interface elements; `services/` for API access; and `types/` for shared data types. `App.tsx` holds the session and page navigation.

## Requirements

- Node.js 20 or newer and npm.
- MongoDB 7 or newer configured as a replica set (a single local member is sufficient). Transactions do not work on a standalone server.
- A MongoDB shell, or the Node command below, to initialise the replica set.

### Local MongoDB on Windows

Install [MongoDB Community Server](https://www.mongodb.com/try/download/community) and start `mongod` with a data directory and replica set enabled, for example:

```powershell
New-Item -ItemType Directory -Force C:\data\tickets | Out-Null
mongod --dbpath C:\data\tickets --replSet rs0 --bind_ip 127.0.0.1 --port 27017
```

On the development machine used for this project, the MongoDB 7.0.14 binary downloaded for the tests is also available at `%USERPROFILE%\.cache\mongodb-binaries\mongod-x64-win32-7.0.14.exe`; use that executable in place of `mongod` if it is not on PATH. In a second terminal, after installing backend dependencies, initialise a new replica set once:

```powershell
cd backend
node -e "const m=require('mongoose'); (async()=>{await m.connect('mongodb://127.0.0.1:27017/?directConnection=true'); console.log(await m.connection.db.admin().command({replSetInitiate:{_id:'rs0',members:[{_id:0,host:'127.0.0.1:27017'}]}})); await m.disconnect()})().catch(console.error)"
```

Wait a few seconds for the replica set to elect a primary. The data directory is persistent; the test suite uses isolated, temporary MongoDB instances.

## Run locally

```powershell
cd backend
npm ci
Copy-Item .env.example .env
# Set a long random JWT_SECRET in .env before starting.
npm run dev
```

In a second terminal:

```powershell
cd frontend
npm ci
npm run dev
```

Open the Vite URL (normally http://localhost:5173). The API defaults to http://localhost:3000/api. Set `VITE_API_URL` in `frontend/.env` if the API runs elsewhere. `MONGO_URI`, `JWT_SECRET`, and optional `PORT` configure the backend. Never use the example secret in production.

Register a normal account first. To make that account an administrator, run the following in `backend` with your MongoDB URI and email substituted, then sign in again:

```powershell
node -e "const m=require('mongoose'); (async()=>{await m.connect('mongodb://127.0.0.1:27017/tickets?replicaSet=rs0'); const r=await m.connection.collection('users').updateOne({email:'YOUR_EMAIL'}, {'`$set':{role:'admin'}}); console.log(r.modifiedCount); await m.disconnect()})().catch(console.error)"
```

The backtick escapes `$set` for PowerShell. Self-registration always creates a normal user; it cannot grant admin rights.

## API

All event and booking routes require `Authorization: Bearer <token>`. Registration and login are `POST /api/auth/register` and `POST /api/auth/login`. Authenticated users can list `GET /api/events`, search `GET /api/events/search` with `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, and `maxPrice`, book with `POST /api/events/:id/book` (`{"tickets":2}`), list `GET /api/bookings/me`, and cancel with `POST /api/bookings/:id/cancel`. Admins can `POST /api/events`, `PUT /api/events/:id`, `DELETE /api/events/:id`, and `POST /api/events/:id/add-seats` (`{"seats":50}`).

Event fields are `code`, `name`, `venue`, `category`, `date` (ISO date-time), `price` (number), and `seatsAvailable` (non-negative integer). Prices are displayed in euros. Booking responses contain the stored price at booking time and timestamps. Invalid input, duplicate codes, unavailable seats, started events, and unauthorized actions return errors.

## Tests and build

```powershell
cd backend
npm run coverage
npm run build
cd ../frontend
npm run build
```

The first backend test run downloads MongoDB 7.0.14 for a temporary replica set and requires network access; Windows may need the Microsoft Visual C++ Redistributable. See [test-results.txt](test-results.txt) for the actual run and `backend/coverage/lcov-report/index.html` after running coverage for the detailed report. A browser check covered sign-in, browsing, booking, booking history, admin navigation and a phone viewport.

## Screenshots

![Discover events](screenshots/discover.png)
![My bookings](screenshots/bookings.png)
![Admin](screenshots/admin.png)
![Mobile](screenshots/mobile.png)

## My AI Usage

OpenAI Codex was used to read the assessment, design and implement the API and React interface, write and run tests, investigate dependency and environment problems, and prepare documentation and screenshots. Tests and commits were actually run and recorded as work progressed; the backend history contains RED, GREEN and readability refactoring commits. AI accelerated scaffolding and debugging, but its output still needs human review, especially around security, operational deployment, and assessment compliance. The requested complete conversation exports are a separate submission requirement; see [prompts/README.md](prompts/README.md).

## Known limitations

`npm audit` reports critical advisories affecting the MongoDB driver versions used by the tested Mongoose 8 dependency, including SRV and OIDC scenarios, and moderate advisories in Jest's development dependency tree. Use a trusted, locally configured connection URI and do not deploy this version until dependencies have been upgraded and revalidated. Currency is currently fixed to euros. The app uses browser storage for the JWT and is intended as an assessment implementation, not a hardened production deployment.
