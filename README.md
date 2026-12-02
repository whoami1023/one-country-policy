# one-country-policy

## Requirements

- Node.js >= 22
- npm >= 10
- Docker (for the local PostgreSQL instance)

## Setup

```bash
npm install
cp .env.example .env        # PowerShell: Copy-Item .env.example .env
npm run db:up               # start PostgreSQL 17 and wait until healthy
npm run db:migrate          # apply migrations from drizzle/
```

## Scripts

| Command                | Description                                  |
| ---------------------- | -------------------------------------------- |
| `npm run dev`          | Run `src/index.ts` with watch mode           |
| `npm run build`        | Compile TypeScript to `dist/`                |
| `npm start`            | Run the compiled output                      |
| `npm run typecheck`    | Type-check without emitting files            |
| `npm run clean`        | Remove build artifacts                       |
| `npm run db:up`        | Start the local database (Docker Compose)    |
| `npm run db:down`      | Stop the local database, keep data           |
| `npm run db:reset`     | Stop the database and delete its volume      |
| `npm run db:generate`  | Generate a migration from `src/db/schema.ts` |
| `npm run db:migrate`   | Apply pending migrations                     |
| `npm run db:studio`    | Open Drizzle Studio                          |
| `npm run db:check`     | Verify connectivity and a read/write round trip |

## Database

PostgreSQL 17 runs in Docker (`docker-compose.yml`) and is configured through
`DATABASE_URL`. Queries go through [Drizzle ORM](https://orm.drizzle.team/):

- `src/db/schema.ts` — table definitions (source of truth for migrations)
- `src/db/client.ts` — pooled connection and `db` instance
- `drizzle/` — generated SQL migrations, committed to the repo

Schema change workflow:

```bash
# 1. edit src/db/schema.ts
npm run db:generate -- --name add_countries
npm run db:migrate
```

`app_meta` is a placeholder table that only exists to prove the wiring works;
delete it once real tables land.

## Project layout

```
src/        TypeScript sources
src/db/     Drizzle schema, client, health check
drizzle/    Generated SQL migrations
dist/       Build output (git-ignored)
```
