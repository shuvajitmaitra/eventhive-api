# EventHive API

Simple event booking API made with Node.js, Express, TypeScript and PostgreSQL.

## Live Deployment URL

[event-hive-api-two.vercel.app](https://event-hive-api-two.vercel.app/)

## Interview Video Link

[Interview video (Google Drive)](https://drive.google.com/drive/folders/1jYWeNlaVoE8ExRizviQlSU7lPqDuzZ7_?usp=sharing)

## Setup

```bash
git clone https://github.com/shuvajitmaitra/eventhive-api.git
cd eventhive-api
npm install
```

Create `.env` (or copy `.env.example`):

```env
DATABASE_URL=postgresql_connection_string
JWT_SECRET=jwt_secret
JWT_EXPIRES_IN=7d
PORT=8000
```

Run:

```bash
npm run dev    # development
npm run build  # build
npm start      # production
```

## API Endpoints

Base URL: `/api/v1`  
Auth header for protected routes: `Authorization: Bearer <token>`

### Auth

- `POST /api/v1/auth/signup` - register user  
  Body: `{ "name", "email", "password", "role?" }` (`role`: `attendee`/`organizer`, default `attendee`)
- `POST /api/v1/auth/login` - login user  
  Body: `{ "email", "password" }` → returns token + user

### Events

- `GET /api/v1/events` - get all events (`?search=` optional)
- `GET /api/v1/events/:id` - get event by id
- `POST /api/v1/events` - create event (Organizer)  
  Body: `{ "title", "description", "category", "date", "location", "total_seats", "price" }`
- `PATCH /api/v1/events/:id` - update event (Organizer, owner)  
  Body: any of `title, description, category, date, location, total_seats, price`
- `DELETE /api/v1/events/:id` - delete event (Organizer, owner; fails if confirmed bookings exist)

### Bookings

- `POST /api/v1/bookings` - book ticket (Auth)  
  Body: `{ "event_id", "tickets_booked" }`
- `GET /api/v1/bookings` - get my bookings (Auth)
- `PATCH /api/v1/bookings/:id/cancel` - cancel booking (Auth, own booking)
