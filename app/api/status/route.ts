import { NextRequest, NextResponse } from "next/server";
import { fal, MODELS } from "@/lib/fal";

export const runtime = "nodejs";
export const maxDuration = 30;

const modelIds = new Set<string>(Object.values(MODELS));
const requestIdPattern = /^[0-9a-f-]{20,}$/i;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const requestId = searchParams.get("requestId") ?? "";
    const model = searchParams.get("model") ?? "";

    if (!requestIdPattern.test(requestId)) {
      return NextResponse.json({ error: "Invalid request ID." }, { status: 400 });
    }
    if (!modelIds.has(model)) {
      return NextResponse.json({ error: "Invalid model." }, { status: 400 });
    }

    const status = await fal.queue.status(model, { requestId });
    if (status.status !== "COMPLETED") {
      return NextResponse.json({
        status: status.status,
        queuePosition: status.status === "IN_QUEUE" ? status.queue_position : undefined
      });
    }

    if (status.error) {
      return NextResponse.json({
        status: "COMPLETED",
        error: status.error
      });
    }

    const result = await fal.queue.result(model, { requestId });
    const data = result.data as {
      video?: { url?: string };
      images?: Array<{ url?: string }>;
    };

    const isVideo = model === MODELS.videoText || model === MODELS.videoImage;
    const mediaUrl = isVideo ? data.video?.url : data.images?.[0]?.url;

    if (!mediaUrl) {
      return NextResponse.json({
        status: "COMPLETED",
        error: "The model completed but returned no media URL."
      });
    }

    return NextResponse.json({
      status: "COMPLETED",
      mediaUrl,
      mediaType: isVideo ? "video" : "image"
    });
  } catch (error) {
    console.error("Status lookup failed:", error);
    const message = error instanceof Error ? error.message : "Could not check generation status.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}