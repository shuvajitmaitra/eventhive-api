import type { SignOptions } from "jsonwebtoken";

const config = {
  connection_string: process.env.DATABASE_URL,
  port: process.env.PORT,
  jwt_secret: process.env.JWT_SECRET as string,
  jwt_expires_in: process.env.JWT_EXPIRES_IN as NonNullable<SignOptions["expiresIn"]>,
};
export default config;
