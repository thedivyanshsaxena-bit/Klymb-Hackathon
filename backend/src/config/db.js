import fs from "fs";
import mysql from "mysql2/promise";
import { env } from "./env.js";

export function getDbSslConfig() {
  if (!env.db.ssl) return undefined;
  if (env.db.sslCaPath) {
    return {
      ca: fs.readFileSync(env.db.sslCaPath, "utf8"),
      rejectUnauthorized: true,
    };
  }
  return { rejectUnauthorized: false };
}

export const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  ssl: getDbSslConfig(),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  timezone: "Z",
});

export async function testDatabaseConnection() {
  try {
    const conn = await pool.getConnection();
    await conn.ping();
    conn.release();
    return { connected: true, message: "MySQL connection successful" };
  } catch (error) {
    return {
      connected: false,
      message: error.message || "Unable to connect to MySQL",
    };
  }
}
