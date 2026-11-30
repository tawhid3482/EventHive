import { pool } from '../../config/db';
import { AppError } from '../../utils/app-error';

type BookableEvent = {
  organizer_id: number;
  date: Date;
  available_seats: number;
  price: string;
};

type BookingRecord = {
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  status: 'confirmed' | 'cancelled';
  date: Date;
};

export async function create(
  eventId: number,
  attendeeId: number,
  ticketsBooked: number,
) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const eventResult = await client.query(
      'SELECT * FROM events WHERE id = $1 FOR UPDATE',
      [eventId],
    );

    if (eventResult.rowCount === 0) {
      throw new AppError(404, 'Event not found');
    }

    const event = eventResult.rows[0] as BookableEvent;

    if (Number(event.organizer_id) === attendeeId) {
      throw new AppError(403, 'Organizers cannot book their own events');
    }

    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(400, 'Event has already passed');
    }

    if (Number(event.available_seats) < ticketsBooked) {
      throw new AppError(400, 'Insufficient available seats for this event');
    }

    await client.query(
      `
        UPDATE events
        SET available_seats = available_seats - $1, updated_at = NOW()
        WHERE id = $2
      `,
      [ticketsBooked, eventId],
    );

    const bookingResult = await client.query(
      `
        WITH booking_input AS (
          SELECT
            $1::integer AS event_id,
            $2::integer AS attendee_id,
            $3::integer AS tickets_booked,
            $4::numeric AS ticket_price
        )
        INSERT INTO bookings (
          event_id, attendee_id, tickets_booked, total_price, status
        )
        SELECT
          event_id,
          attendee_id,
          tickets_booked,
          ticket_price * tickets_booked,
          'confirmed'
        FROM booking_input
        RETURNING *
      `,
      [eventId, attendeeId, ticketsBooked, event.price],
    );

    await client.query('COMMIT');
    return bookingResult.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function list(attendeeId: number) {
  const result = await pool.query(
    `
      SELECT
        b.id,
        json_build_object(
          'id', e.id,
          'title', e.title,
          'date', e.date,
          'location', e.location
        ) AS event,
        b.tickets_booked,
        b.total_price,
        b.status,
        b.created_at
      FROM bookings AS b
      JOIN events AS e ON e.id = b.event_id
      WHERE b.attendee_id = $1
      ORDER BY b.created_at DESC
    `,
    [attendeeId],
  );

  return result.rows;
}

export async function cancel(id: number, attendeeId: number) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const bookingResult = await client.query(
      `
        SELECT b.*, e.date
        FROM bookings AS b
        JOIN events AS e ON e.id = b.event_id
        WHERE b.id = $1
        FOR UPDATE OF b
      `,
      [id],
    );

    if (bookingResult.rowCount === 0) {
      throw new AppError(404, 'Booking not found');
    }

    const booking = bookingResult.rows[0] as BookingRecord;

    if (Number(booking.attendee_id) !== attendeeId) {
      throw new AppError(403, 'Forbidden');
    }

    if (booking.status === 'cancelled') {
      throw new AppError(409, 'Booking is already cancelled');
    }

    if (new Date(booking.date).getTime() <= Date.now()) {
      throw new AppError(400, 'Event has already passed');
    }

    const updatedResult = await client.query(
      `
        UPDATE bookings
        SET status = 'cancelled', updated_at = NOW()
        WHERE id = $1
        RETURNING
          id, event_id, attendee_id, tickets_booked,
          total_price, status, created_at, updated_at
      `,
      [id],
    );

    await client.query(
      `
        UPDATE events
        SET available_seats = available_seats + $1, updated_at = NOW()
        WHERE id = $2
      `,
      [booking.tickets_booked, booking.event_id],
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
