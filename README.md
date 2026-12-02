# MIRAVA website

Landing page and content administration built with Next.js App Router, React, TypeScript, Node.js route handlers, and MySQL.

## Requirements

- Node.js 18.18 or newer
- MySQL 8.0 or newer
- A writable local `public/uploads` directory for the image library

## Local setup

1. Install dependencies:

   ```powershell
   npm install
   ```

2. Create the database named by `DB_NAME` if needed, select it, and run `database/schema.sql` in MySQL.
3. Copy `.env.example` to `.env.local` and set database and admin credentials. `AUTH_SECRET` must be a random value of at least 32 characters.
4. Start the development server:

   ```powershell
   npm run dev
   ```

5. Open `http://localhost:3000`; manage the site at `http://localhost:3000/admin`.

The supplied `Mirava_bg.gif`, `Mirava_tabletbg.jpg`, and `Mirava_mobilebg.jpg` are served from `public/` and automatically selected for desktop, tablet, and mobile breakpoints.

## Admin modules

- Site identity: logo text, tagline, hotline, and contact email
- Articles: create, publish/unpublish, and remove Vietnamese or English posts
- Published posts are available at `/articles` and `/articles/[slug]`
- Images: upload and remove JPEG, PNG, WebP, or GIF files (up to 5 MB each)
- Contact requests: review submitted forms, update their status, and remove records
- FAQ: add, publish/unpublish, and remove localized questions
- AI knowledge: add internal reference documents used by chat retrieval

## AI assistant

The chat endpoint retrieves matching published FAQs, articles, and internal knowledge documents for the selected language. Configure `OPENAI_API_KEY`, `OPENAI_BASE_URL`, and `OPENAI_MODEL` to enable an OpenAI-compatible grounded response. Without an API key, the endpoint responds with a matching internal excerpt rather than inventing unsupported facts. The provider key stays on the server.

## API outline

- `POST /api/leads`: validate and store a consultation request
- `POST /api/chat`: answer from internal content and FAQ context
- `GET /api/site`: return public site identity and published FAQs
- `/api/admin/login` and `/api/admin/logout`: signed, HTTP-only admin session
- `/api/admin/{identity,posts,media,leads,faqs,knowledge}`: authenticated CMS operations
- `POST /api/admin/media/upload`: authenticated image upload

The admin account is configured through environment variables, not a hard-coded or database-seeded password. Deploy the application on a persistent Node.js host; local image uploads require persistent storage and are not suitable for ephemeral/serverless filesystems without replacing the upload storage adapter.
