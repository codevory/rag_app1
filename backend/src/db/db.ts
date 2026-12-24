import { Pool } from "pg";
import type { QueryResult, QueryResultRow } from "pg";
import dotenv from "dotenv";

dotenv.config();

if (!process.env.DATABASE_STRING) {
  throw new Error("Missing DATABASE_STRING env. variable \n");
}

const pool = new Pool({
  connectionString: process.env.DATABASE_STRING,
  ssl:
    process.env.NODE_ENV == "production"
      ? { rejectUnauthorized: false }
      : false,
});

export const query = <T extends QueryResultRow = any>(
  text: string,
  params?: any[],
): Promise<QueryResult<T>> => {
  return pool.query<T>(text, params);
};
