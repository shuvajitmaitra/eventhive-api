import { pool } from "../../db";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import config from "../../config";

const createUserIntoDB = async (payload: { name: string; email: string; password: string; role?: "organizer" | "attendee" }) => {
  const { name, email, password, role } = payload;
  const user = await pool.query(
    `
      SELECT * FROM users WHERE email=$1
      `,
    [email],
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
const loginUserIntoDB = async (payload: { email: string; password: string }) => {
  const { email, password } = payload;

  const { rows } = await pool.query(
    `
    SELECT id, name, email, role, password FROM users WHERE email=$1
    `,
    [email],
  );

  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw Object.assign(new Error("Invalid email or password"), { status: 401 });
  }

  const jwtPayload = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };

  const token = jwt.sign(jwtPayload, config.jwt_secret, { expiresIn: config.jwt_expires_in });
  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};
export const authService = {
  createUserIntoDB,
  loginUserIntoDB,
};
