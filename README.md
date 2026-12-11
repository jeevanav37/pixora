# Pixora AI

A Next.js AI media studio powered by the Google Gemini API through Google AI Studio.

## Requirements

- Node.js 20.9 or newer
- npm
- A Google AI Studio API key

## Setup

```bash
npm install
cp .env.example .env.local
```

Add your Google AI Studio key to `.env.local`:

```env
GEMINI_API_KEY=your_google_ai_studio_api_key_here
```

Create an API key at [Google AI Studio](https://aistudio.google.com/app/apikey). Keep the key on the server; never use a `NEXT_PUBLIC_` prefix or commit `.env.local`.

Run locally:

```bash
npm run dev
```

Open http://localhost:3000.

## Models

- Images: `gemini-nano-banana-2.1` via the Gemini Interactions API.
- Videos with native audio: `veo-3.1-fast-generate-preview`.
- Video generation runs asynchronously. Pixora stores the Google operation name and checks it through `/api/status`.
- Video downloads are proxied through `/api/download`; Google-generated video files are retained for a limited period, so download important results promptly.

## Important pricing note

Using Google AI Studio does not mean every model is free. Google's current Gemini API pricing lists no free tier for image generation or Veo video generation. Check the [official pricing page](https://ai.google.dev/gemini-api/docs/pricing) before generating media. The app does not provide free credits or bypass provider billing.

Veo supports 6- or 8-second videos and 16:9 or 9:16 aspect ratios. Image generation supports the studio's 16:9, 9:16, and 1:1 prompt formats.

## Deploy to Vercel

1. Push this repository to GitHub.
2. Import `jeevanav37/pixora` into Vercel.
3. Add `GEMINI_API_KEY` in Project Settings → Environment Variables for Production, Preview, and Development as appropriate.
4. Redeploy after adding or changing the variable.

Do not commit `.env.local`.

## Session history

Generated media history is stored in browser localStorage. It is browser-local and not a cloud database. Google video files have limited retention; download important videos promptly.
