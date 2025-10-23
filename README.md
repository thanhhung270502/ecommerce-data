# Holuon Data Backend

Express + TypeScript + Kysely + PostgreSQL, with Docker and migrations.

## Prerequisites
- Node.js 18+
- Docker (optional, recommended)

## Setup
1. Copy env file and adjust values:
   ```bash
   cp .env.example .env
   ```
2. Install dependencies:
   ```bash
   npm install
   ```

## Development
- Start dev server:
  ```bash
  npm run dev
  ```
- Health check:
  ```bash
  curl http://localhost:3000/health
  ```
- Type-check and build:
  ```bash
  npm run typecheck
  npm run build
  ```
<!-- 
## Database & Migrations
- Update `.env` with your DB connection or use Docker Compose.
- Run migrations:
  ```bash
  npm run migrate:latest
  ```
- Revert last migration:
  ```bash
  npm run migrate:down
  ``` -->

## How to do a Prisma migration

Step 1: Edit the `src/prisma/schema.prisma` file with your desired changes.

Step 2: Format the schema file.<br>

```bash
npx prisma format --schema src/prisma/schema.prisma
```

Step 3. If formatting succeeds, generate the migration SQL scripts. Add a meaningful name detailing the purpose of the migration (use underscores). <br>

```bash
npx prisma migrate dev --create-only --schema src/prisma/schema.prisma
```

Step 4. Go to `src/prisma/migrations` and find the most recent migration file. Look at the corresponding `migration.sql` and make sure to not make any backwards breaking changes (like dropping an entire column just to rename it!!), and make changes as necessary.

Step 5. Apply the schema migration. This will also update the client.<br>

```bash
npx prisma migrate dev --schema src/prisma/schema.prisma
```

If you only need to update the client, run this command.<br>

```bash
npx prisma generate --schema src/prisma/schema.prisma
```

## How to restore the database from a dump

Step 1: Copy the dump file to the root of the project.

```bash
docker cp /path/to/dump.sql docker-container-id:/dump.sql
```

Step 2: Restore the database.

```bash
docker exec -i docker-container-id psql -U postgres -d reviva -f dump.sql
```

## Prerequisites

1. Run this for convenient docker compose commands

```bash
alias docker-down="docker-compose -f ./docker-compose.yml down -v"
alias docker-up="docker-compose -f ./docker-compose.yml up -d"
```

2. Run docker compose

```bash
docker-up
```

## How to run locally

```bash
npm run dev
```

You should see 'Server running on port 8080'.

<!-- ## Docker
- Build and run with Postgres:
  ```bash
  docker compose up --build
  ```
- App runs on `http://localhost:3000`, Postgres on `localhost:5432`. -->

## Project Structure
```
src/
  app.ts          # Express app
  index.ts        # Server entry
  config.ts       # Env validation
  db.ts           # Kysely DB client
  migrate.ts      # Migration runner
  migrations/
    0001_init.ts
```
