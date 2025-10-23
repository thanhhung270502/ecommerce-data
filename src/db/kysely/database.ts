import { Kysely, PostgresDialect } from "kysely";
import pg from "pg";
import type { DB } from "@/db/kysely/types";
import { TriggerUpdatedAtPlugin } from "@/db/kysely/plugin/triggerUpdatedAt";

const { Pool } = pg;

const url = process.env.X_TEST ? process.env.TEST_DATABASE_URL : process.env.DATABASE_URL;
const isDebug = process.env.DEBUG_QUERY === "true";
const postgres = parsePostgresUrl(url as string);

// export const db = new Kysely<Database>({
//   dialect: new PostgresDialect({
//     pool: new Pool({
//       host: process.env.POSTGRES_HOST,
//       port: Number(process.env.POSTGRES_PORT),
//       database: process.env.POSTGRES_DB,
//       user: process.env.POSTGRES_USER,
//       password: process.env.POSTGRES_PASSWORD,
//       max: 10,
//     }),
//   }),
// });

// export async function closeDb() {
//   await db.destroy();
// }

const dialect = new PostgresDialect({
    pool: new Pool({
        database: postgres.database,
        host: postgres.host,
        user: postgres.user,
        password: postgres.password,
        port: postgres.port,
        max: 10,
    }),
});

// Database interface is passed to Kysely's constructor, and from now on, Kysely
// knows your database structure.
// Dialect is passed to Kysely's constructor, and from now on, Kysely knows how
// to communicate with your database.
export const db = new Kysely<DB>({
    dialect,
    log(event): void {
        if (!isDebug) return;
        if (event.level === "query") {
            console.log(event.query.sql);
            console.log(event.query.parameters);
        }
    },
    plugins: [new TriggerUpdatedAtPlugin()],
});

interface PostgresUrlParts {
    user: string;
    password: string | undefined;
    host: string;
    port: number | undefined;
    database: string;
    query: Record<string, string | string[]> | null;
}

function parsePostgresUrl(url: string | undefined): PostgresUrlParts {
    if (!url || url === "") {
        throw new Error("DATABASE_URL environment variable is not set");
    }

    // If the URL doesn't start with protocol, add it
    if (!url.startsWith("postgresql://") && !url.startsWith("postgres://")) {
        // If it's just host:port/database format, add default credentials
        url = `postgresql://postgres:postgres@${url}`;
    }

    try {
        const parsedUrl = new URL(url);
        return {
            user: parsedUrl.username || "postgres",
            password: parsedUrl.password || "postgres",
            host: parsedUrl.hostname,
            port: parsedUrl.port ? parseInt(parsedUrl.port) : 5432,
            database: parsedUrl.pathname.slice(1),
            query: Object.fromEntries(parsedUrl.searchParams),
        };
    } catch (error) {
        console.error("Failed to parse URL:", error);
        throw new Error(
            `Invalid database URL: ${url}. Expected format: [postgresql://][user:password@]host:port/database`
        );
    }
}
