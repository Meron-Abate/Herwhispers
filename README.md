# Herwhispers

Next.js admin dashboard and Telegram bot for Herwhispers.

## Local setup

Requires Node.js 22+ and Docker.

```bash
npm install
cp .env.example .env
docker compose up -d   # Postgres on localhost:5433
npm run db:setup       # create tables and seed reference data
npm run dev            # http://localhost:3000
```

To run the Telegram bot, set `TELEGRAM_BOT_TOKEN` in `.env` and run `npm run bot:dev`.

## Database

`prisma/schema.prisma` is the source of truth for the schema. `npm run db:setup` applies it to the database in `DATABASE_URL` and loads `prisma/seed.sql`, so it works the same against a hosted database (Neon, Supabase).

The other `prisma/*.sql` files are changes that were applied by hand to the existing hosted database. A fresh database does not need them.
