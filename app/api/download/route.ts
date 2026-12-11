import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const allowedHost = (hostname: string) => hostname === "fal.media" || hostname.endsWith(".fal.media");

export async function GET(request: NextRequest) {
  const rawUrl = new URL(request.url).searchParams.get("url");
  if (!rawUrl) return NextResponse.json({ error: "Missing media URL." }, { status: 400 });

  let mediaUrl: URL;
  try {
    mediaUrl = new URL(rawUrl);
  } catch {
    return NextResponse.json({ error: "Invalid media URL." }, { status: 400 });
  }

  if (mediaUrl.protocol !== "https:" || !allowedHost(mediaUrl.hostname)) {
    return NextResponse.json({ error: "Only fal.ai media URLs can be downloaded." }, { status: 400 });
  }

  try {
    const upstream = await fetch(mediaUrl, { cache: "no-store" });
    if (!upstream.ok || !upstream.body) {
      return NextResponse.json({ error: "The media file is no longer available." }, { status: 502 });
    }

    const contentType = upstream.headers.get("content-type") || "application/octet-stream";
    const extension = contentType.includes("video") ? "mp4" : contentType.includes("png") ? "png" : "jpg";
    return new Response(upstream.body, {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="pixora-output.${extension}"`,
        "Cache-Control": "private, no-store",
        ...(upstream.headers.get("content-length") ? { "Content-Length": upstream.headers.get("content-length") as string } : {})
      }
    });
  } catch {
    return NextResponse.json({ error: "Download failed. Please try again." }, { status: 502 });
  }
}