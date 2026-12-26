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

export async function tryAcquireAdvisoryLock(
  namespace: string,
  key: number,
): Promise<(() => Promise<void>) | null> {
  const client = await pool.connect();

  try {
    const result = await client.query<{ acquired: boolean }>(
      "SELECT pg_try_advisory_lock(hashtext($1), $2) AS acquired",
      [namespace, key],
    );

    if (!result.rows[0]?.acquired) {
      client.release();
      return null;
    }

    return async () => {
      try {
        await client.query("SELECT pg_advisory_unlock(hashtext($1), $2)", [
          namespace,
          key,
        ]);
      } catch (error) {
        client.release(
          error instanceof Error ? error : new Error(String(error)),
        );
        throw error;
      }

      client.release();
    };
  } catch (error) {
    client.release(error instanceof Error ? error : new Error(String(error)));
    throw error;
  }
}
