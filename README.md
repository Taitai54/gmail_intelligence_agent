# Gmail Intelligence Agent

A powerful web application that provides AI-powered email management and analysis capabilities for Gmail accounts. Go beyond simple search with intelligent insights, summaries, and automation features.

## Features

### Intelligent Search
- Natural language query processing
- Advanced filtering (sender, subject, dates, attachments, read status)
- Real-time Gmail API integration

### AI-Powered Analysis
- Email summarization and insights
- Action item extraction
- Sentiment analysis
- Topic identification
- Custom query analysis using LLM APIs

### Export & Automation
- PDF generation (original format or AI summaries)
- JSON export for automation tools
- Integration ready for n8n, Make.com, and other platforms

## Prerequisites

- **Node.js** 18 or later
- **npm** or **Yarn**
- **PostgreSQL** database
- **Google Cloud project** with Gmail API enabled and OAuth 2.0 credentials (Web application)

## Quick Start

1. Clone the repository and go into the app directory:
   ```bash
   cd app
   ```
2. Copy the example environment file and fill in your values:
   ```bash
   cp .env.example .env
   ```
   See [Environment variables](#environment-variables) and [Gmail Integration Setup](#gmail-integration-setup) below.
3. Install dependencies, generate Prisma client, and prepare the database:
   ```bash
   npm install --legacy-peer-deps
   npx prisma generate
   npx prisma db push
   ```
   (Use `npx prisma migrate deploy` if you use migrations.)
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Open [http://localhost:3000](http://localhost:3000) and click **Connect Gmail Account** to authorize.

## Gmail Integration Setup

The application uses the **real Gmail API** with OAuth 2.0. To enable it:

### Step 1: Create Google Cloud Project
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the **Gmail API**: "APIs & Services" > "Library" > search "Gmail API" > Enable

### Step 2: Create OAuth Credentials
1. Go to "APIs & Services" > "Credentials"
2. Click "Create Credentials" > "OAuth 2.0 Client IDs"
3. Configure the OAuth consent screen if prompted
4. Set application type to **Web application**
5. Add authorized redirect URIs:
   - `http://localhost:3000/api/auth/callback/google` (local development)
   - Your production URL, e.g. `https://yourdomain.com/api/auth/callback/google`, when deploying

**Important:** The redirect URI must match exactly what you set in `GOOGLE_REDIRECT_URI` (see below).

### Step 3: Set Environment Variables
Copy `app/.env.example` to `app/.env` and set the variables listed in [Environment variables](#environment-variables). The app reads OAuth and database config from `.env`.

### Gmail API Scopes
The app requests:
- `gmail.readonly` – Read Gmail messages
- `userinfo.profile` – Basic profile
- `userinfo.email` – Email address

## Environment Variables

Set these in `app/.env`. Use `app/.env.example` as a template.

| Variable | Description | Required |
|----------|-------------|----------|
| `GOOGLE_CLIENT_ID` | Google OAuth 2.0 client ID | Yes |
| `GOOGLE_CLIENT_SECRET` | Google OAuth 2.0 client secret | Yes |
| `GOOGLE_REDIRECT_URI` | Must match the redirect URI in Google Cloud Console (e.g. `http://localhost:3000/api/auth/callback/google`) | Yes |
| `NEXTAUTH_URL` | Base URL of the app (e.g. `http://localhost:3000`) | Yes |
| `NEXTAUTH_SECRET` | Secret for session signing | Yes |
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `ABACUSAI_API_KEY` | API key for AbacusAI LLM (analysis, PDF) | Yes |
| `GMAIL_TOOL_OUTPUT_DIR` | Optional. Directory for Gmail system-tool file outputs; default is `app/data/gmail-outputs` | No |

## Technical Architecture

### Backend
- **Next.js 14** (App Router)
- **TypeScript**
- **Gmail API** (googleapis)
- **OAuth2** (cookie-based session, token refresh)
- **PostgreSQL** + **Prisma**
- **AbacusAI** for analysis and PDF summaries

### Frontend
- **React 18**, **Tailwind CSS**, **Framer Motion**, **Radix UI**
- Real-time Gmail data via session-backed API routes

### Data Flow
User signs in with Google OAuth → callback stores tokens in HTTP-only cookies → API routes use `SessionManager` to get an authenticated Gmail client → search and analysis use the Gmail API and AbacusAI as needed.

## Key Components

- **Gmail / auth** – `app/lib/gmail-service.ts`, `app/lib/oauth-gmail-service.ts`, `app/lib/gmail-config.ts` – Gmail client, OAuth, token refresh
- **Session** – `app/lib/session-manager.ts` – Cookie-based session and `getAuthenticatedGmailService()`
- **Types** – `app/lib/types.ts` – Shared TypeScript types

## API Routes

| Route | Purpose |
|-------|---------|
| `/api/auth/callback/google` | OAuth callback; exchanges code for tokens and sets cookies |
| `/api/gmail/auth` | Start OAuth flow or return auth status |
| `/api/gmail/profile` | Current user Gmail profile |
| `/api/gmail/disconnect` | Clear Gmail session |
| `/api/search` | Search Gmail with filters |
| `/api/analysis` | AI analysis of selected emails |
| `/api/export-json` | Export selected emails as JSON |
| `/api/generate-pdf` | Generate PDF (original or AI summary) |
| `/api/gmail/system-tool` | Optional/dev: file-based Gmail tool simulation |

## Project Structure

```
gmail_intelligence_agent/
├── app/                    # Next.js application
│   ├── app/                # App Router: page.tsx, layout.tsx, api/
│   ├── components/         # React components (gmail-connection, search-interface, etc.)
│   ├── lib/                # Gmail services, OAuth, session, types, db
│   ├── prisma/             # schema.prisma, migrations
│   ├── scripts/            # e.g. seed.ts
│   └── __tests__/         # Tests
├── .github/workflows/       # CI (lint, build, test)
└── README.md
```

## Scripts

From the `app/` directory:

| Script | Command | Description |
|--------|---------|-------------|
| Dev | `npm run dev` | Start development server |
| Build | `npm run build` | Production build |
| Start | `npm run start` | Run production server |
| Lint | `npm run lint` | Run ESLint |
| Test | `npm run test` | Run tests |
| Test (CI) | `npm run test:ci` | Run tests in CI mode |
| Prisma generate | `npx prisma generate` | Generate Prisma client |
| Prisma db push | `npx prisma db push` | Sync schema to DB (no migrations) |
| Prisma db seed | `npx prisma db seed` | Run seed script |

## Current Status

**Implemented**
- Gmail API integration and OAuth2 flow
- Cookie-based session and secure token storage
- Session management and token refresh
- Real email search and retrieval
- AI analysis with AbacusAI
- Export (JSON, PDF) and UI (search, filters, actions)

**Setup required**
- Google OAuth credentials and Gmail API enabled (see [Gmail Integration Setup](#gmail-integration-setup))
- Environment variables (see [Environment variables](#environment-variables))

**Next steps for production**
- Rate limiting, error monitoring, HTTPS, domain verification in Google Cloud
- Optional: database-backed token storage if you move off cookie-only sessions

## Security Notes

- Tokens are stored in HTTP-only cookies (not URL parameters in production).
- Use HTTPS and set `GOOGLE_REDIRECT_URI` and `NEXTAUTH_URL` to your production URL.
- Do not commit `.env` or `.env.production`; they are in `.gitignore`.
- Follow [Google OAuth security best practices](https://developers.google.com/identity/protocols/oauth2).

## License

MIT License. See [LICENSE](LICENSE) for details.
