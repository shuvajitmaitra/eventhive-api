
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    

// src/app.ts
import "dotenv/config";
import express from "express";

// src/middleware/error.middleware.ts
var globalErrorHandler = (err, _req, res, next) => {
  let statusCode = err.status || 500;
  let message = err.message || "Internal Server Error";
  let formattedError = [];
  if (err.name === "ValidationError" && err.errors) {
    statusCode = 400;
    message = "Invalid data provided";
    formattedError = Object.values(err.errors).map((val) => ({
      field: val.path,
      message: val.message
    }));
  }
  res.status(statusCode).json({
    success: false,
    error: message,
    ...formattedError.length > 0 && { errors: formattedError }
  });
};
var error_middleware_default = globalErrorHandler;

// src/modules/auth/auth.route.ts
import { Router } from "express";

// src/db/index.ts
import { Pool } from "pg";

// src/config/index.ts
var config = {
  connection_string: process.env.DATABASE_URL,
  port: process.env.PORT,
  jwt_secret: process.env.JWT_SECRET,
  jwt_expires_in: process.env.JWT_EXPIRES_IN
};
var config_default = config;

// src/db/index.ts
var pool = new Pool({ connectionString: config_default.connection_string });
var initDB = async () => {
  try {
    await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(20) NOT NULL DEFAULT 'attendee' CHECK (role IN ('attendee', 'organizer')),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
         );
         
        `);
    await pool.query(`
    CREATE TABLE IF NOT EXISTS events (
        id SERIAL PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        category VARCHAR(255) NOT NULL,
        date TIMESTAMP NOT NULL,
        location TEXT NOT NULL,
        total_seats INT NOT NULL CHECK (total_seats > 0),
        available_seats INT NOT NULL CHECK (available_seats >= 0 AND available_seats <= total_seats),
        price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
        organizer_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
        );
        `);
    await pool.query(`
    CREATE TABLE IF NOT EXISTS bookings (
        id SERIAL PRIMARY KEY,
        event_id INT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
        attendee_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        tickets_booked INT NOT NULL CHECK (tickets_booked > 0),
        total_price NUMERIC(10, 2) NOT NULL CHECK (total_price >= 0),
        status VARCHAR(20) NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
        );
        `);
    console.log("Database connected!!");
  } catch (error) {
    console.log(error);
  }
};

// src/modules/auth/auth.service.ts
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
var createUserIntoDB = async (payload) => {
  const { name, email, password, role } = payload;
  const user = await pool.query(
    `
      SELECT * FROM users WHERE email=$1
      `,
    [email]
  );
  if (user.rowCount !== 0) {
    throw Object.assign(new Error("Email already registered"), { status: 409 });
  }
  const hashPassword = await bcrypt.hash(password, 10);
  const columns = role ? "name, email, password, role" : "name, email, password";
  const placeholders = role ? "$1, $2, $3, $4" : "$1, $2, $3";
  const values = role ? [name, email, hashPassword, role] : [name, email, hashPassword];
  const result = await pool.query(` INSERT INTO users(${columns}) VALUES(${placeholders}) RETURNING *; `, values);
  delete result.rows[0].password;
  return result;
};
var loginUserIntoDB = async (payload) => {
  const { email, password } = payload;
  const { rows } = await pool.query(
    `
    SELECT id, name, email, role, password FROM users WHERE email=$1
    `,
    [email]
  );
  const user = rows[0];
  if (!user || !await bcrypt.compare(password, user.password)) {
    throw Object.assign(new Error("Invalid email or password"), { status: 401 });
  }
  const jwtPayload = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role
  };
  const token = jwt.sign(jwtPayload, config_default.jwt_secret, { expiresIn: config_default.jwt_expires_in });
  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  };
};
var authService = {
  createUserIntoDB,
  loginUserIntoDB
};

// src/utils/sendSuccess.ts
var sendSuccess = (res, data, message = "Operation Success!!", statusCode = 200) => {
  res.status(statusCode).json({
    success: true,
    message,
    data
  });
};

// src/modules/auth/auth.controller.ts
var createUser = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body ?? {};
    if (!name || !email || !password) {
      throw Object.assign(new Error("Validation failed"), { status: 400 });
    }
    if (role !== void 0 && role !== "organizer" && role !== "attendee") {
      throw Object.assign(new Error("Validation failed"), { status: 400 });
    }
    const result = await authService.createUserIntoDB({ name, email, password, role });
    sendSuccess(res, result.rows[0], "User registered successfully", 201);
  } catch (error) {
    next(error);
  }
};
var loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body ?? {};
    if (!email || !password) {
      throw Object.assign(new Error("Validation failed"), { status: 400 });
    }
    const result = await authService.loginUserIntoDB({ email, password });
    sendSuccess(res, result, "Login successful", 200);
  } catch (error) {
    next(error);
  }
};
var authController = { createUser, loginUser };

// src/modules/auth/auth.route.ts
var router = Router();
router.post("/signup", authController.createUser);
router.post("/login", authController.loginUser);
var authRouter = router;

// src/modules/events/event.route.ts
import { Router as Router2 } from "express";

// src/modules/events/event.service.ts
var createEventIntoDB = async (payload, organizerId) => {
  const { title, description, category, date, location, total_seats, price } = payload;
  const result = await pool.query(
    `
    INSERT INTO events (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
    VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
    RETURNING *;
    `,
    [title, description, category, date, location, total_seats, price, organizerId]
  );
  return result.rows[0];
};
var getAllEventsFromDB = async (search) => {
  if (search) {
    const value = `%${search}%`;
    const result2 = await pool.query(
      `
      SELECT * FROM events
      WHERE title ILIKE $1 OR description ILIKE $1
      ORDER BY created_at DESC;
      `,
      [value]
    );
    return result2.rows;
  }
  const result = await pool.query(
    `
    SELECT * FROM events
    ORDER BY created_at DESC;
    `
  );
  return result.rows;
};
var getEventByIdFromDB = async (id) => {
  const eventResult = await pool.query(
    `
    SELECT * FROM events WHERE id = $1;
    `,
    [id]
  );
  const event = eventResult.rows[0];
  if (!event) {
    throw Object.assign(new Error("Event not found"), { status: 404 });
  }
  const organizerResult = await pool.query(
    `
    SELECT id, name, email FROM users WHERE id = $1;
    `,
    [event.organizer_id]
  );
  return {
    ...event,
    organizer: organizerResult.rows[0]
  };
};
var updateEventInDB = async (id, organizerId, payload) => {
  const eventResult = await pool.query(`SELECT * FROM events WHERE id = $1;`, [id]);
  const event = eventResult.rows[0];
  if (!event) {
    throw Object.assign(new Error("Event not found"), { status: 404 });
  }
  if (event.organizer_id !== organizerId) {
    throw Object.assign(new Error("Forbidden"), { status: 403 });
  }
  const fields = [];
  const values = [];
  let idx = 1;
  const pushField = (column, value) => {
    fields.push(`${column} = $${idx++}`);
    values.push(value);
  };
  if (payload.title !== void 0) pushField("title", payload.title);
  if (payload.description !== void 0) pushField("description", payload.description);
  if (payload.category !== void 0) pushField("category", payload.category);
  if (payload.date !== void 0) pushField("date", payload.date);
  if (payload.location !== void 0) pushField("location", payload.location);
  if (payload.price !== void 0) pushField("price", payload.price);
  if (payload.total_seats !== void 0) {
    const soldResult = await pool.query(
      `
      SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
      FROM bookings
      WHERE event_id = $1 AND status = 'confirmed';
      `,
      [id]
    );
    const sold = Number(soldResult.rows[0].sold);
    const availableSeats = payload.total_seats - sold;
    if (availableSeats < 0) {
      throw Object.assign(new Error("total_seats cannot be lower than tickets already sold"), { status: 400 });
    }
    pushField("total_seats", payload.total_seats);
    pushField("available_seats", availableSeats);
  }
  fields.push(`updated_at = NOW()`);
  values.push(id);
  const result = await pool.query(
    `
    UPDATE events
    SET ${fields.join(", ")}
    WHERE id = $${idx}
    RETURNING *;
    `,
    values
  );
  return result.rows[0];
};
var deleteEventFromDB = async (id, organizerId) => {
  const eventResult = await pool.query(`SELECT * FROM events WHERE id = $1;`, [id]);
  const event = eventResult.rows[0];
  if (!event) {
    throw Object.assign(new Error("Event not found"), { status: 404 });
  }
  if (event.organizer_id !== organizerId) {
    throw Object.assign(new Error("Forbidden"), { status: 403 });
  }
  const bookedResult = await pool.query(
    `
    SELECT 1 FROM bookings WHERE event_id = $1 AND status = 'confirmed' LIMIT 1;
    `,
    [id]
  );
  if (bookedResult.rowCount !== 0) {
    throw Object.assign(new Error("Event has confirmed bookings"), { status: 400 });
  }
  await pool.query(`DELETE FROM events WHERE id = $1;`, [id]);
  return null;
};
var eventService = { createEventIntoDB, getAllEventsFromDB, getEventByIdFromDB, updateEventInDB, deleteEventFromDB };

// src/modules/events/event.controller.ts
var createEvent = async (req, res, next) => {
  try {
    const { title, description, category, date, location, total_seats, price } = req.body ?? {};
    if (!title || !description || !category || !date || !location || !total_seats || price === void 0) {
      throw Object.assign(new Error("Validation failed"), { status: 400 });
    }
    const result = await eventService.createEventIntoDB(
      { title, description, category, date, location, total_seats, price },
      req.user.id
    );
    sendSuccess(res, result, "Event created successfully", 201);
  } catch (error) {
    next(error);
  }
};
var getAllEvents = async (req, res, next) => {
  try {
    const search = typeof req.query.search === "string" ? req.query.search : void 0;
    const result = await eventService.getAllEventsFromDB(search);
    sendSuccess(res, result, "Events retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
};
var getEventById = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw Object.assign(new Error("Invalid event id"), { status: 400 });
    }
    const result = await eventService.getEventByIdFromDB(id);
    sendSuccess(res, result, "Event retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
};
var updateEvent = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw Object.assign(new Error("Invalid event id"), { status: 400 });
    }
    const body = req.body ?? {};
    const allowed = ["title", "description", "category", "date", "location", "total_seats", "price"];
    const payload = {};
    for (const key of allowed) {
      if (body[key] !== void 0) payload[key] = body[key];
    }
    if (Object.keys(payload).length === 0) {
      throw Object.assign(new Error("Validation failed"), { status: 400 });
    }
    if (payload.total_seats !== void 0) {
      const totalSeats = Number(payload.total_seats);
      if (!Number.isInteger(totalSeats) || totalSeats <= 0) {
        throw Object.assign(new Error("Validation failed"), { status: 400 });
      }
      payload.total_seats = totalSeats;
    }
    if (payload.price !== void 0) {
      const price = Number(payload.price);
      if (!Number.isFinite(price) || price < 0) {
        throw Object.assign(new Error("Validation failed"), { status: 400 });
      }
      payload.price = price;
    }
    const result = await eventService.updateEventInDB(id, req.user.id, payload);
    sendSuccess(res, result, "Event updated successfully", 200);
  } catch (error) {
    next(error);
  }
};
var deleteEvent = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw Object.assign(new Error("Invalid event id"), { status: 400 });
    }
    const result = await eventService.deleteEventFromDB(id, req.user.id);
    sendSuccess(res, result, "Event deleted successfully", 200);
  } catch (error) {
    next(error);
  }
};
var eventController = { createEvent, getAllEvents, getEventById, updateEvent, deleteEvent };

// src/middleware/auth.middleware.ts
import jwt2 from "jsonwebtoken";
var verifyToken = (req, _res, next) => {
  try {
    const authHeader = req.header("Authorization");
    const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : authHeader;
    if (!token) {
      throw Object.assign(new Error("Missing or invalid token"), { status: 401 });
    }
    req.user = jwt2.verify(token, config_default.jwt_secret);
    next();
  } catch {
    next(Object.assign(new Error("Missing or invalid token"), { status: 401 }));
  }
};
var requireOrganizer = (req, _res, next) => {
  try {
    if (req.user?.role !== "organizer") {
      throw Object.assign(new Error("Caller is not an organizer"), { status: 403 });
    }
    next();
  } catch (error) {
    next(error);
  }
};
var requireAttendee = (req, _res, next) => {
  try {
    if (req.user?.role !== "attendee") {
      throw Object.assign(new Error("Forbidden"), { status: 403 });
    }
    next();
  } catch (error) {
    next(error);
  }
};
var requireAttendeeOrOrganizer = (req, _res, next) => {
  try {
    if (req.user?.role !== "attendee" && req.user?.role !== "organizer") {
      throw Object.assign(new Error("Forbidden"), { status: 403 });
    }
    next();
  } catch (error) {
    next(error);
  }
};
var authMiddleware = { verifyToken, requireOrganizer, requireAttendee, requireAttendeeOrOrganizer };

// src/modules/events/event.route.ts
var router2 = Router2();
router2.get("/", eventController.getAllEvents);
router2.get("/:id", eventController.getEventById);
router2.post("/", authMiddleware.verifyToken, authMiddleware.requireOrganizer, eventController.createEvent);
router2.patch("/:id", authMiddleware.verifyToken, authMiddleware.requireOrganizer, eventController.updateEvent);
router2.delete("/:id", authMiddleware.verifyToken, authMiddleware.requireOrganizer, eventController.deleteEvent);
var eventRouter = router2;

// src/modules/bookings/booking.route.ts
import { Router as Router3 } from "express";

// src/modules/bookings/booking.service.ts
var createBookingIntoDB = async (payload, userId) => {
  const { event_id, tickets_booked } = payload;
  const eventResult = await pool.query(
    `
    SELECT * FROM events WHERE id = $1
    `,
    [event_id]
  );
  const event = eventResult.rows[0];
  if (!event) {
    throw Object.assign(new Error("Event not found"), { status: 404 });
  }
  if (event.organizer_id === userId) {
    throw Object.assign(new Error("Organizers cannot book their own events"), { status: 403 });
  }
  if (new Date(event.date).getTime() < Date.now()) {
    throw Object.assign(new Error("Event date has already passed"), { status: 400 });
  }
  if (event.available_seats < tickets_booked) {
    throw Object.assign(new Error("Insufficient seats available"), { status: 400 });
  }
  const totalPrice = Number(event.price) * tickets_booked;
  await pool.query(
    `
    UPDATE events
    SET available_seats = available_seats - $1, updated_at = NOW()
    WHERE id = $2;
    `,
    [tickets_booked, event_id]
  );
  const bookingResult = await pool.query(
    `
    INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
    VALUES ($1, $2, $3, $4, 'confirmed')
    RETURNING *;
    `,
    [event_id, userId, tickets_booked, totalPrice]
  );
  return bookingResult.rows[0];
};
var getUserBookingsFromDB = async (userId) => {
  const bookingsResult = await pool.query(
    `
    SELECT * FROM bookings
    WHERE attendee_id = $1
    ORDER BY created_at DESC;
    `,
    [userId]
  );
  const bookings = bookingsResult.rows;
  const bookingsWithEvents = [];
  for (const booking of bookings) {
    const eventResult = await pool.query(
      `
      SELECT id, title, date, location FROM events WHERE id = $1;
      `,
      [booking.event_id]
    );
    const event = eventResult.rows[0];
    bookingsWithEvents.push({
      id: booking.id,
      event: {
        id: event.id,
        title: event.title,
        date: event.date,
        location: event.location
      },
      tickets_booked: booking.tickets_booked,
      total_price: booking.total_price,
      status: booking.status,
      created_at: booking.created_at
    });
  }
  return bookingsWithEvents;
};
var cancelBookingInDB = async (bookingId, userId) => {
  const bookingResult = await pool.query(
    `
    SELECT * FROM bookings WHERE id = $1;
    `,
    [bookingId]
  );
  const booking = bookingResult.rows[0];
  if (!booking) {
    throw Object.assign(new Error("Booking not found"), { status: 404 });
  }
  if (booking.attendee_id !== userId) {
    throw Object.assign(new Error("Forbidden"), { status: 403 });
  }
  if (booking.status === "cancelled") {
    throw Object.assign(new Error("Booking is already cancelled"), { status: 409 });
  }
  const eventResult = await pool.query(
    `
    SELECT * FROM events WHERE id = $1;
    `,
    [booking.event_id]
  );
  const event = eventResult.rows[0];
  if (!event) {
    throw Object.assign(new Error("Event not found"), { status: 404 });
  }
  if (new Date(event.date).getTime() < Date.now()) {
    throw Object.assign(new Error("Event has already passed"), { status: 400 });
  }
  const updatedBookingResult = await pool.query(
    `
    UPDATE bookings
    SET status = 'cancelled', updated_at = NOW()
    WHERE id = $1
    RETURNING *;
    `,
    [bookingId]
  );
  await pool.query(
    `
    UPDATE events
    SET available_seats = available_seats + $1, updated_at = NOW()
    WHERE id = $2;
    `,
    [booking.tickets_booked, booking.event_id]
  );
  return updatedBookingResult.rows[0];
};
var bookingService = {
  createBookingIntoDB,
  getUserBookingsFromDB,
  cancelBookingInDB
};

// src/modules/bookings/booking.controller.ts
var createBooking = async (req, res, next) => {
  try {
    const { event_id, tickets_booked } = req.body ?? {};
    if (event_id === void 0 || tickets_booked === void 0) {
      throw Object.assign(new Error("Validation failed"), { status: 400 });
    }
    const eventId = Number(event_id);
    const ticketsBooked = Number(tickets_booked);
    if (!Number.isInteger(eventId) || eventId <= 0) {
      throw Object.assign(new Error("Invalid event id"), { status: 400 });
    }
    if (!Number.isInteger(ticketsBooked) || ticketsBooked <= 0) {
      throw Object.assign(new Error("Validation failed"), { status: 400 });
    }
    const result = await bookingService.createBookingIntoDB(
      { event_id: eventId, tickets_booked: ticketsBooked },
      req.user.id
    );
    sendSuccess(res, result, "Tickets booked successfully", 201);
  } catch (error) {
    next(error);
  }
};
var getUserBookings = async (req, res, next) => {
  try {
    const result = await bookingService.getUserBookingsFromDB(req.user.id);
    sendSuccess(res, result, "Bookings retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
};
var cancelBooking = async (req, res, next) => {
  try {
    const bookingId = Number(req.params.id);
    if (!Number.isInteger(bookingId) || bookingId <= 0) {
      throw Object.assign(new Error("Invalid booking id"), { status: 400 });
    }
    const result = await bookingService.cancelBookingInDB(bookingId, req.user.id);
    sendSuccess(res, result, "Booking cancelled successfully", 200);
  } catch (error) {
    next(error);
  }
};
var bookingController = { createBooking, getUserBookings, cancelBooking };

// src/modules/bookings/booking.route.ts
var router3 = Router3();
router3.get("/", authMiddleware.verifyToken, bookingController.getUserBookings);
router3.patch("/:id/cancel", authMiddleware.verifyToken, bookingController.cancelBooking);
router3.post(
  "/",
  authMiddleware.verifyToken,
  authMiddleware.requireAttendeeOrOrganizer,
  bookingController.createBooking
);
var bookingRouter = router3;

// src/app.ts
var app = express();
app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));
app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "This is form the root route"
  });
});
app.get("/health", (_req, res) => {
  res.status(200).json({ success: true, status: "ok", uptime: process.uptime() });
});
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/events", eventRouter);
app.use("/api/v1/bookings", bookingRouter);
app.use(error_middleware_default);
var app_default = app;

// src/server.ts
var main = () => {
  initDB();
  app_default.listen(config_default.port, () => {
    console.log(`Express is running in the server ${config_default.port}`);
  });
};
main();
//# sourceMappingURL=server.js.map