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

Admins sign in with their Supabase account (Supabase → Authentication → Users). Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env`.

To run the Telegram bot locally, use a separate test bot from @BotFather: put its token in `TELEGRAM_BOT_TOKEN` and run `npm run bot:dev`. That command deletes the bot's webhook, so never run it with the production token.

## Database

`prisma/schema.prisma` is the source of truth for the schema. `npm run db:setup` applies it to the database in `DATABASE_URL` and loads `prisma/seed.sql`, so it works the same against a hosted database (Neon, Supabase).

The other `prisma/*.sql` files are changes that were applied by hand to the existing hosted database. A fresh database does not need them.

## Student data

The bot and dashboard use student IDs and university affiliation; they do not
collect or display students' names, Telegram usernames, or phone numbers.

The Amharic assessment title is required by the database schema. If applying
the schema manually to another database, run `prisma/add_amharic_support.sql`
after confirming existing assessments have Amharic titles.
