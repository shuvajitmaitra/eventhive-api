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

export const eventService = { createEventIntoDB, getAllEventsFromDB, getEventByIdFromDB };
