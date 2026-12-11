import { NextRequest, NextResponse } from "next/server";
import { fal, MODELS } from "@/lib/fal";

export const runtime = "nodejs";
export const maxDuration = 60;

const allowedRatios = ["16:9", "9:16", "1:1"] as const;
const allowedDurations = ["5", "10"] as const;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get("content-type") ?? "";

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const prompt = String(form.get("prompt") ?? "").trim();
      const aspectRatio = String(form.get("aspectRatio") ?? "16:9");
      const duration = String(form.get("duration") ?? "5");
      const file = form.get("referenceImage");

      if (!prompt) return jsonError("Please enter a prompt.");
      if (prompt.length > 2500) return jsonError("Prompt must be 2,500 characters or fewer.");
      if (!allowedRatios.includes(aspectRatio as (typeof allowedRatios)[number])) return jsonError("Invalid aspect ratio.");
      if (!allowedDurations.includes(duration as (typeof allowedDurations)[number])) return jsonError("Invalid duration.");

      let startImageUrl: string | undefined;
      if (file instanceof File && file.size > 0) {
        if (!file.type.startsWith("image/")) return jsonError("Reference upload must be an image.");
        if (file.size > MAX_IMAGE_BYTES) return jsonError("Reference image must be 10 MB or smaller.");
        const uploaded = await fal.storage.upload(file);
        startImageUrl = uploaded;
      }

      const model = startImageUrl ? MODELS.videoImage : MODELS.videoText;
      const input = startImageUrl
        ? {
            prompt,
            start_image_url: startImageUrl,
            duration: duration as "5" | "10",
            generate_audio: true,
            enable_safety_checker: true
          }
        : {
            prompt,
            duration: duration as "5" | "10",
            aspect_ratio: aspectRatio as "16:9" | "9:16" | "1:1",
            generate_audio: true,
            enable_safety_checker: true
          };

      const queued = await fal.queue.submit(model, { input });
      return NextResponse.json({ requestId: queued.request_id, model, mode: "video" });
    }

    const body = await request.json();
    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    const aspectRatio = String(body.aspectRatio ?? "16:9");

    if (!prompt) return jsonError("Please enter a prompt.");
    if (prompt.length > 2500) return jsonError("Prompt must be 2,500 characters or fewer.");
    if (!allowedRatios.includes(aspectRatio as (typeof allowedRatios)[number])) return jsonError("Invalid aspect ratio.");

    const imageSize = aspectRatio === "9:16"
      ? "portrait_16_9"
      : aspectRatio === "1:1"
        ? "square_hd"
        : "landscape_16_9";

    const queued = await fal.queue.submit(MODELS.image, {
      input: {
        prompt,
        image_size: imageSize,
        num_inference_steps: 4,
        num_images: 1,
        output_format: "png",
        enable_safety_checker: true
      }
    });

    return NextResponse.json({ requestId: queued.request_id, model: MODELS.image, mode: "image" });
  } catch (error) {
    console.error("Generation submit failed:", error);
    const message = error instanceof Error ? error.message : "Could not submit generation request.";
    return jsonError(message, 500);
  }
}