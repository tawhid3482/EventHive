import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { pool } from '../../config/db';
import { env } from '../../config/env';
import { AppError } from '../../utils/app-error';
import type { Role } from '../../utils/types';

type SignupInput = {
  name: string;
  email: string;
  password: string;
  role?: Role;
};

type UserRecord = {
  id: number;
  name: string;
  email: string;
  password: string;
  role: Role;
};

export async function signup(input: SignupInput) {
  const hashedPassword = await bcrypt.hash(input.password, 10);

  try {
    const result = await pool.query(
      `
        INSERT INTO users (name, email, password, role)
        VALUES ($1, $2, $3, $4)
        RETURNING id, name, email, role, created_at, updated_at
      `,
      [input.name, input.email, hashedPassword, input.role ?? 'attendee'],
    );

    return result.rows[0];
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === '23505'
    ) {
      throw new AppError(409, 'Email already registered');
    }

    throw error;
  }
}

export async function login(email: string, password: string) {
  const result = await pool.query(
    `
      SELECT id, name, email, password, role
      FROM users
      WHERE email = $1
    `,
    [email],
  );

  const user = result.rows[0] as UserRecord | undefined;
  const passwordIsValid = user && await bcrypt.compare(password, user.password);

  if (!user || !passwordIsValid) {
    throw new AppError(401, 'Invalid email or password');
  }

  const token = jwt.sign(
    { id: user.id, role: user.role },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] },
  );

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
}
