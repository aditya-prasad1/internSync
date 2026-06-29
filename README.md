# internSync

internSync is a Next.js app for tracking internship applications. It connects Google sign-in, Gmail sync, Supabase storage, and AI-powered parsing so you can turn application emails into a searchable dashboard.

## What it does

- Signs users in with Google using Auth.js
- Syncs internship-related emails from Gmail
- Extracts application data with Gemini
- Stores application records in Supabase
- Shows a dashboard with filters, search, and status summaries

## Tech Stack

- Next.js 16
- React 19
- Auth.js / NextAuth
- Supabase
- Google Gmail API
- Gemini API
- TypeScript
- Tailwind CSS

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Create a `.env.local` file in the project root and add the values from `.env.example`.

Required variables:

- `AUTH_SECRET`
- `AUTH_GOOGLE_ID`
- `AUTH_GOOGLE_SECRET`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_APPLICATIONS_TABLE`
- `GEMINI_API_KEY`
- `GEMINI_MODEL`
- `GMAIL_QUERY`

Optional, depending on your setup:

- `AUTH_URL`

### 3. Set up Supabase

Apply the migration in [supabase/migrations/20260628000000_auth_and_applications.sql](supabase/migrations/20260628000000_auth_and_applications.sql).

Make sure your Supabase project exposes the `next_auth` schema so Auth.js can access the auth tables.

### 4. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Available Scripts

- `npm run dev` - start the development server
- `npm run build` - build the app for production
- `npm run start` - start the production server
- `npm run lint` - run ESLint

## Project Flow

1. Sign in with Google.
2. Sync Gmail to pull matching application emails.
3. Parse those emails into structured application records.
4. Save the records in Supabase.
5. Browse and filter the dashboard by company, title, status, or portal link.

## Notes

- Do not commit local secrets. Keep them in `.env.local`.
- The file [app/apis.txt](app/apis.txt) is ignored on purpose because it contains credentials.
- If you want to commit an example env file, add an exception for `.env.example` in [.gitignore](.gitignore).
