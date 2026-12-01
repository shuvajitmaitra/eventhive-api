import { pool } from "../../db";

const createBookingIntoDB = async (
  payload: { event_id: number; tickets_booked: number },
  userId: number,
) => {
  const { event_id, tickets_booked } = payload;

  const eventResult = await pool.query(
    `
    SELECT * FROM events WHERE id = $1
    `,
    [event_id],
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
    [tickets_booked, event_id],
  );

  const bookingResult = await pool.query(
    `
    INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
    VALUES ($1, $2, $3, $4, 'confirmed')
    RETURNING *;
    `,
    [event_id, userId, tickets_booked, totalPrice],
  );

  return bookingResult.rows[0];
};

const getUserBookingsFromDB = async (userId: number) => {
  const bookingsResult = await pool.query(
    `
    SELECT * FROM bookings
    WHERE attendee_id = $1
    ORDER BY created_at DESC;
    `,
    [userId],
  );

  const bookings = bookingsResult.rows;
  const bookingsWithEvents = [];

  for (const booking of bookings) {
    const eventResult = await pool.query(
      `
      SELECT id, title, date, location FROM events WHERE id = $1;
      `,
      [booking.event_id],
    );

    const event = eventResult.rows[0];

    bookingsWithEvents.push({
      id: booking.id,
      event: {
        id: event.id,
        title: event.title,
        date: event.date,
        location: event.location,
      },
      tickets_booked: booking.tickets_booked,
      total_price: booking.total_price,
      status: booking.status,
      created_at: booking.created_at,
    });
  }

  return bookingsWithEvents;
};

const cancelBookingInDB = async (bookingId: number, userId: number) => {
  const bookingResult = await pool.query(
    `
    SELECT * FROM bookings WHERE id = $1;
    `,
    [bookingId],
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
    [booking.event_id],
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
    [bookingId],
  );

  await pool.query(
    `
    UPDATE events
    SET available_seats = available_seats + $1, updated_at = NOW()
    WHERE id = $2;
    `,
    [booking.tickets_booked, booking.event_id],
  );

  return updatedBookingResult.rows[0];
};

export const bookingService = {
  createBookingIntoDB,
  getUserBookingsFromDB,
  cancelBookingInDB,
};
