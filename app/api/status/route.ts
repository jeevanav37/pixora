import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 30;

const BASE_URL = "https://generativelanguage.googleapis.com/v1beta";
const MODEL = "veo-3.1-fast-generate-preview";

export async function GET(request: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return NextResponse.json({ error: "GEMINI_API_KEY is not configured." }, { status: 500 });

    const { searchParams } = new URL(request.url);
    const requestId = searchParams.get("requestId") ?? "";
    const model = searchParams.get("model") ?? "";

    if (model !== MODEL || !requestId.startsWith(`models/${MODEL}/operations/`) || requestId.length > 500) {
      return NextResponse.json({ error: "Invalid video operation ID." }, { status: 400 });
    }

    const response = await fetch(`${BASE_URL}/${requestId}`, {
      headers: { "x-goog-api-key": apiKey },
      cache: "no-store"
    });
    const operation = await response.json();
    if (!response.ok) {
      return NextResponse.json({ error: operation.error?.message || "Could not check video status." }, { status: response.status });
    }

    if (!operation.done) return NextResponse.json({ status: "IN_PROGRESS" });
    if (operation.error) return NextResponse.json({ status: "COMPLETED", error: operation.error.message || "Video generation failed." });

    const video = operation.response?.generateVideoResponse?.generatedSamples?.[0]?.video
      || operation.response?.generatedVideos?.[0]?.video;
    const mediaUrl = video?.uri;
    if (!mediaUrl) return NextResponse.json({ status: "COMPLETED", error: "The model completed but returned no video URL." });

    return NextResponse.json({ status: "COMPLETED", mediaUrl, mediaType: "video" });
  } catch (error) {
    console.error("Gemini status lookup failed:", error);
    const message = error instanceof Error ? error.message : "Could not check generation status.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
