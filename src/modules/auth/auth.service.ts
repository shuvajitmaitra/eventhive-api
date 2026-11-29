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
    throw new Error("User already exist!!");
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

  const { rowCount, rows } = await pool.query(
    `
    SELECT * FROM users WHERE email=$1
    `,
    [email],
  );

  const user = rows[0];
  if (rowCount === 0) {
    throw new Error("Invalid credentials");
  }

  const matchPassword = await bcrypt.compare(password, user.password);
  if (!matchPassword) {
    throw new Error("Invalid credentials!!");
  }
  if (!user.is_active) {
    throw new Error("User is not active!!");
  }

  const jwtPayload = {
    id: user.id,
    name: user.name,
    email: user.email,
  };

  const token = jwt.sign(jwtPayload, config.jwt_secret, { expiresIn: config.jwt_expires_in });
  delete user.password;
  return {
    access_token: token,
    user: user,
  };
};
export const authService = {
  createUserIntoDB,
  loginUserIntoDB,
};
