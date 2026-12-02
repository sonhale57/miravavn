import mysql, { type Pool } from "mysql2/promise";
import { ApiError } from "@/lib/errors";

declare global {
  // eslint-disable-next-line no-var
  var miravaDbPool: Pool | undefined;
}

export function getDb(): Pool {
  if (!process.env.DB_HOST || !process.env.DB_NAME || !process.env.DB_USER) {
    throw new ApiError("MySQL is not configured. Set DB_HOST, DB_NAME, DB_USER, and DB_PASSWORD.", 503);
  }

  if (!globalThis.miravaDbPool) {
    globalThis.miravaDbPool = mysql.createPool({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 3306),
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD || "",
      charset: "utf8mb4",
      connectionLimit: 10,
      waitForConnections: true,
      queueLimit: 0,
    });
  }

  return globalThis.miravaDbPool;
}

export function errorResponse(error: unknown, fallback = "The request could not be completed.") {
  console.error(error);
  if (error instanceof ApiError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  return Response.json({ error: fallback }, { status: 500 });
}
