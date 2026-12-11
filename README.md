# Pixora AI

A Next.js App Router studio for generating AI videos with native audio and AI images through fal.ai.

## Requirements

- Node.js 20.9 or newer
- npm
- A fal.ai account and API key

## Setup

```bash
npm install
cp .env.example .env.local
```

Add your key to `.env.local`:

```env
FAL_KEY=your_fal_api_key_here
```

Run the development server:

```bash
npm run dev
```

Open http://localhost:3000.

## Models

- Video, text-to-video: `fal-ai/kling-video/v2.6/pro/text-to-video`
- Video, image-to-video: `fal-ai/kling-video/v2.6/pro/image-to-video`
- Image: `fal-ai/flux/schnell`

Video jobs are submitted to fal's queue and checked through `/api/status`. The app does not keep a Vercel function open while a video renders. Media downloads are proxied through `/api/download`, which only permits HTTPS URLs on fal.media hosts.

## Deploy to Vercel

1. Push this repository to GitHub.
2. Import the repository into Vercel.
3. Add `FAL_KEY` in Project Settings → Environment Variables for Production, Preview, and Development as appropriate.
4. Redeploy after adding or changing the variable.

Never add the fal key to a `NEXT_PUBLIC_` variable or commit `.env.local`.

## Session history

Generated media history is stored in browser localStorage. It is browser-local and not a cloud database. fal media URLs are subject to fal's media retention policies; download important outputs to keep them.

## Notes

- Reference images are accepted for video generation and uploaded from the server to fal storage.
- The video model generates native audio by default. Browser playback starts with sound available, but browsers require a user gesture before autoplay with sound.
- Progress is an estimated UI indicator. Queue state and completion are obtained from fal.
