import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import mysql from "mysql2/promise";
import { env } from "../config/env.js";
import { getDbSslConfig } from "../config/db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runMigration() {
  const schemaPath = path.resolve(__dirname, "../../sql/001_schema.sql");
  let sql = fs.readFileSync(schemaPath, "utf8");

  const useExistingDb = env.db.ssl || env.db.database !== "mediqueue_db";
  if (useExistingDb) {
    // Cloud providers (like Aiven) pre-create your database (e.g., defaultdb).
    // Remove hardcoded CREATE DATABASE / USE statements so tables go into DB_NAME.
    sql = sql
      .replace(/CREATE\s+DATABASE\s+IF\s+NOT\s+EXISTS[\s\S]*?;/i, "")
      .replace(/USE\s+mediqueue_db\s*;/i, "");
  }

  const connection = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    database: useExistingDb ? env.db.database : undefined,
    ssl: getDbSslConfig(),
    multipleStatements: true,
  });

  try {
    await connection.query(sql);
    console.log(
      `Database schema migrated successfully into "${env.db.database}" (001_schema.sql).`
    );
  } catch (error) {
    console.error("Migration failed:", error.message);
    process.exitCode = 1;
  } finally {
    await connection.end();
  }
}

runMigration();
