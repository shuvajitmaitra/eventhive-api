const config = {
  connection_string: process.env.DATABASE_URL,
  port: process.env.PORT,
  jwt_secrete: process.env.JWT_SECRET,
  jwt_expires_in: process.env.JWT_EXPIRES_IN,
};
export default config;
