import { query } from "./db.ts";

async function dropTables() {
  try {
    console.log("Running database reset...");
    await query("DROP TABLE refresh_tokens");
    await query("DROP TABLE users");
    console.log("Tables dropped successfully...");
    process.exit(0);
  } catch (err) {
    console.error("Reset failed..", err);
    process.exit(1);
  }
}

dropTables();
