import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const rawUrl = new URL(request.url).searchParams.get("url");
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "GEMINI_API_KEY is not configured." }, { status: 500 });
  if (!rawUrl) return NextResponse.json({ error: "Missing media URL." }, { status: 400 });

  let mediaUrl: URL;
  try {
    mediaUrl = new URL(rawUrl);
  } catch {
    return NextResponse.json({ error: "Invalid media URL." }, { status: 400 });
  }

  if (mediaUrl.protocol !== "https:" || mediaUrl.hostname !== "generativelanguage.googleapis.com") {
    return NextResponse.json({ error: "Only Google AI media URLs can be downloaded." }, { status: 400 });
  }

  try {
    const upstream = await fetch(mediaUrl, {
      headers: { "x-goog-api-key": apiKey },
      cache: "no-store"
    });
    if (!upstream.ok || !upstream.body) {
      return NextResponse.json({ error: "The media file is no longer available. Veo files are retained by Google for a limited time." }, { status: 502 });
    }

    return new Response(upstream.body, {
      headers: {
        "Content-Type": upstream.headers.get("content-type") || "video/mp4",
        "Content-Disposition": 'attachment; filename="pixora-video.mp4"',
        "Cache-Control": "private, no-store",
        ...(upstream.headers.get("content-length") ? { "Content-Length": upstream.headers.get("content-length") as string } : {})
      }
    });
  } catch {
    return NextResponse.json({ error: "Download failed. Please try again." }, { status: 502 });
  }
}
