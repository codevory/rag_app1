import { query } from "./db.js";

async function dropTables() {
  try {
    console.log("Running database reset...");
    await query("DROP TABLE refresh_tokens");
    await query("DROP TABLE users");
    await query("DROP TABLE IF EXISTS route_alerts");
    await query("DROP TABLE IF EXISTS corridor_snapshots");
    await query("DROP TABLE IF EXISTS waypoints");
    await query("DROP TABLE IF EXISTS corridors");
    console.log("Tables dropped successfully...");
    process.exit(0);
  } catch (err) {
    console.error("Reset failed..", err);
    process.exit(1);
  }
}

dropTables();
