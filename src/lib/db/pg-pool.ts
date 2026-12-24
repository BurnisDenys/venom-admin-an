import { Pool } from "pg";

const globalForPg = globalThis as unknown as {
  __venomPgPool?: Pool;
  __venomPgInitPromise?: Promise<void>;
};

export function isPostgresConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

function shouldUseSsl(connectionString: string): boolean {
  if (process.env.DATABASE_SSL === "false") return false;
  if (process.env.DATABASE_SSL === "true") return true;
  if (
    connectionString.includes("localhost") ||
    connectionString.includes("127.0.0.1")
  ) {
    return false;
  }
  return (
    connectionString.includes("sslmode=require") ||
    connectionString.includes("supabase") ||
    process.env.NODE_ENV === "production"
  );
}

export function getPool(): Pool {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured.");
  }

  if (!globalForPg.__venomPgPool) {
    globalForPg.__venomPgPool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
      ssl: shouldUseSsl(connectionString)
        ? { rejectUnauthorized: false }
        : undefined,
    });
  }

  return globalForPg.__venomPgPool;
}

export function getInitPromise(): Promise<void> | undefined {
  return globalForPg.__venomPgInitPromise;
}

export function setInitPromise(promise: Promise<void>): void {
  globalForPg.__venomPgInitPromise = promise;
}
