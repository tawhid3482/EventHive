import { pool } from '../../config/db';
import { AppError } from '../../utils/app-error';
import type { ApiUser } from '../../utils/types';

export type EventInput = {
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  price: number;
};

export type EventPatch = Partial<EventInput>;

export async function create(input: EventInput, organizerId: number) {
  const result = await pool.query(
    `
      INSERT INTO events (
        title, description, category, date, location,
        total_seats, available_seats, price, organizer_id
      )
      VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
      RETURNING *
    `,
    [
      input.title,
      input.description,
      input.category,
      input.date,
      input.location,
      input.total_seats,
      input.price,
      organizerId,
    ],
  );

  return result.rows[0];
}

export async function list(search?: string) {
  const result = search === undefined
    ? await pool.query('SELECT * FROM events ORDER BY created_at DESC')
    : await pool.query(
      `
        SELECT *
        FROM events
        WHERE title ILIKE $1 OR description ILIKE $1
        ORDER BY created_at DESC
      `,
      [`%${search}%`],
    );

  return result.rows;
}

export async function get(id: number) {
  const result = await pool.query(
    `
      SELECT
        e.*,
        json_build_object('id', u.id, 'name', u.name, 'email', u.email) AS organizer
      FROM events AS e
      JOIN users AS u ON u.id = e.organizer_id
      WHERE e.id = $1
    `,
    [id],
  );

  if (result.rowCount === 0) {
    throw new AppError(404, 'Event not found');
  }

  return result.rows[0];
}

export async function assertOwner(id: number, user: ApiUser): Promise<void> {
  const result = await pool.query(
    'SELECT organizer_id FROM events WHERE id = $1',
    [id],
  );

  if (result.rowCount === 0) {
    throw new AppError(404, 'Event not found');
  }

  if (
    user.role !== 'organizer' ||
    Number(result.rows[0].organizer_id) !== user.id
  ) {
    throw new AppError(403, 'Forbidden');
  }
}

export async function update(id: number, user: ApiUser, input: EventPatch) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const eventResult = await client.query(
      'SELECT organizer_id FROM events WHERE id = $1 FOR UPDATE',
      [id],
    );

    if (eventResult.rowCount === 0) {
      throw new AppError(404, 'Event not found');
    }

    if (
      user.role !== 'organizer' ||
      Number(eventResult.rows[0].organizer_id) !== user.id
    ) {
      throw new AppError(403, 'Forbidden');
    }

    const assignments: string[] = [];
    const values: unknown[] = [];
    const columns: Record<keyof EventInput, string> = {
      title: 'title',
      description: 'description',
      category: 'category',
      date: 'date',
      location: 'location',
      total_seats: 'total_seats',
      price: 'price',
    };

    for (const key of Object.keys(input) as Array<keyof EventInput>) {
      values.push(input[key]);
      assignments.push(`${columns[key]} = $${values.length}`);
    }

    if (input.total_seats !== undefined) {
      const soldResult = await client.query(
        `
          SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
          FROM bookings
          WHERE event_id = $1 AND status = 'confirmed'
        `,
        [id],
      );
      const availableSeats = input.total_seats - Number(soldResult.rows[0].sold);

      if (availableSeats < 0) {
        throw new AppError(400, 'Total seats cannot be less than tickets already sold');
      }

      values.push(availableSeats);
      assignments.push(`available_seats = $${values.length}`);
    }

    values.push(id);
    const updatedResult = await client.query(
      `
        UPDATE events
        SET ${assignments.join(', ')}, updated_at = NOW()
        WHERE id = $${values.length}
        RETURNING *
      `,
      values,
    );

    await client.query('COMMIT');
    return updatedResult.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function remove(id: number, user: ApiUser): Promise<void> {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const eventResult = await client.query(
      'SELECT organizer_id FROM events WHERE id = $1 FOR UPDATE',
      [id],
    );

    if (eventResult.rowCount === 0) {
      throw new AppError(404, 'Event not found');
    }

    if (
      user.role !== 'organizer' ||
      Number(eventResult.rows[0].organizer_id) !== user.id
    ) {
      throw new AppError(403, 'Forbidden');
    }

    const bookingResult = await client.query(
      `
        SELECT id
        FROM bookings
        WHERE event_id = $1 AND status = 'confirmed'
        LIMIT 1
      `,
      [id],
    );

    if (bookingResult.rowCount !== 0) {
      throw new AppError(400, 'Event has confirmed bookings');
    }

    await client.query('DELETE FROM events WHERE id = $1', [id]);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
