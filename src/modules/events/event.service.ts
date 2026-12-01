import { pool } from "../../db";

const createEventIntoDB = async (
  payload: {
    title: string;
    description: string;
    category: string;
    date: string;
    location: string;
    total_seats: number;
    price: number;
  },
  organizerId: number,
) => {
  const { title, description, category, date, location, total_seats, price } = payload;

  const result = await pool.query(
    `
    INSERT INTO events (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
    VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
    RETURNING *;
    `,
    [title, description, category, date, location, total_seats, price, organizerId],
  );

  return result.rows[0];
};

const getAllEventsFromDB = async (search?: string) => {
  if (search) {
    const value = `%${search}%`;
    const result = await pool.query(
      `
      SELECT * FROM events
      WHERE title ILIKE $1 OR description ILIKE $1
      ORDER BY created_at DESC;
      `,
      [value],
    );
    return result.rows;
  }

  const result = await pool.query(
    `
    SELECT * FROM events
    ORDER BY created_at DESC;
    `,
  );
  return result.rows;
};

const getEventByIdFromDB = async (id: number) => {
  const eventResult = await pool.query(
    `
    SELECT * FROM events WHERE id = $1;
    `,
    [id],
  );

  const event = eventResult.rows[0];
  if (!event) {
    throw Object.assign(new Error("Event not found"), { status: 404 });
  }

  const organizerResult = await pool.query(
    `
    SELECT id, name, email FROM users WHERE id = $1;
    `,
    [event.organizer_id],
  );

  return {
    ...event,
    organizer: organizerResult.rows[0],
  };
};

const updateEventInDB = async (
  id: number,
  organizerId: number,
  payload: {
    title?: string;
    description?: string;
    category?: string;
    date?: string;
    location?: string;
    total_seats?: number;
    price?: number;
  },
) => {
  const eventResult = await pool.query(`SELECT * FROM events WHERE id = $1;`, [id]);
  const event = eventResult.rows[0];
  if (!event) {
    throw Object.assign(new Error("Event not found"), { status: 404 });
  }
  if (event.organizer_id !== organizerId) {
    throw Object.assign(new Error("Forbidden"), { status: 403 });
  }

  const fields: string[] = [];
  const values: any[] = [];
  let idx = 1;

  const pushField = (column: string, value: any) => {
    fields.push(`${column} = $${idx++}`);
    values.push(value);
  };

  if (payload.title !== undefined) pushField("title", payload.title);
  if (payload.description !== undefined) pushField("description", payload.description);
  if (payload.category !== undefined) pushField("category", payload.category);
  if (payload.date !== undefined) pushField("date", payload.date);
  if (payload.location !== undefined) pushField("location", payload.location);
  if (payload.price !== undefined) pushField("price", payload.price);

  if (payload.total_seats !== undefined) {
    const soldResult = await pool.query(
      `
      SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
      FROM bookings
      WHERE event_id = $1 AND status = 'confirmed';
      `,
      [id],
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
    values,
  );

  return result.rows[0];
};

const deleteEventFromDB = async (id: number, organizerId: number) => {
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
    [id],
  );
  if (bookedResult.rowCount !== 0) {
    throw Object.assign(new Error("Event has confirmed bookings"), { status: 400 });
  }

  await pool.query(`DELETE FROM events WHERE id = $1;`, [id]);
  return null;
};

export const eventService = { createEventIntoDB, getAllEventsFromDB, getEventByIdFromDB, updateEventInDB, deleteEventFromDB };
