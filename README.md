# VicThai AI Prototype (Next.js)

## Quick start

```bash
npm install
npm run dev
```

Open `http://localhost:3000` to use the upload prototype.

## Environment

Copy `.env.example` to `.env` and set keys:

```bash
cp .env.example .env
```

Required:
- `OPENAI_API_KEY`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `DEMO_ORG_ID`

Optional:
- `OPENAI_MODEL` (default `gpt-4.1-mini`)

## Pages
- `/` Upload prototype (select doc type → upload PDF → AI extraction)
- `/dashboard` Dashboard summary from Supabase data

## Notes
- Payment email send is mock (no real email service connected yet)
- PDF OCR uses OpenAI Responses API with file input
# invo
