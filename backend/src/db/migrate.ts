import path from "path";
import fs from "fs";
import { query } from "./db.ts";

async function migrate() {
  try {
    const schemaPath = path.join(import.meta.dirname, "schema/schema.sql");
    const sql = fs.readFileSync(schemaPath, "utf-8");

    console.log("Running database migrations...");
    await query(sql);
    console.log("Tables created successfully...");
    process.exit(0);
  } catch (err) {
    console.error("Migrations failed..", err);
    process.exit(1);
  }
}

migrate();
