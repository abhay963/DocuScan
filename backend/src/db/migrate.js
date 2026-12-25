import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import pool from "../config/db.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function migrate() {
  const schemaPath = path.join(__dirname, "schema.sql");
  const schema = fs.readFileSync(schemaPath, "utf8");

  const client = await pool.connect();
  try {
    await client.query(schema);
    console.log("Schema applied successfully.");
  } finally {
    client.release();
    await pool.end();
  }
}

migrate().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
