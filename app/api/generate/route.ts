import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

export const runtime = "nodejs";
export const maxDuration = 60;

const IMAGE_MODEL = "gemini-nano-banana-2.1";
const VIDEO_MODEL = "veo-3.1-fast-generate-preview";
const allowedRatios = ["16:9", "9:16", "1:1"] as const;
const allowedDurations = ["6", "8"] as const;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is missing. Add your Google AI Studio API key to .env.local or Vercel Environment Variables.");
  return new GoogleGenAI({ apiKey });
}

export async function POST(request: NextRequest) {
  try {
    const client = getClient();
    const contentType = request.headers.get("content-type") ?? "";
    const isMultipart = contentType.includes("multipart/form-data");

    let prompt = "";
    let aspectRatio = "16:9";
    let duration = "8";
    let referenceImage: File | null = null;

    if (isMultipart) {
      const form = await request.formData();
      prompt = String(form.get("prompt") ?? "").trim();
      aspectRatio = String(form.get("aspectRatio") ?? "16:9");
      duration = String(form.get("duration") ?? "8");
      const file = form.get("referenceImage");
      if (file instanceof File && file.size > 0) referenceImage = file;
    } else {
      const body = await request.json();
      prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
      aspectRatio = String(body.aspectRatio ?? "16:9");
      duration = String(body.duration ?? "8");
    }

    if (!prompt) return jsonError("Please enter a prompt.");
    if (prompt.length > 2500) return jsonError("Prompt must be 2,500 characters or fewer.");
    if (!allowedRatios.includes(aspectRatio as (typeof allowedRatios)[number])) return jsonError("Invalid aspect ratio.");

    if (isMultipart) {
      if (!allowedDurations.includes(duration as (typeof allowedDurations)[number])) return jsonError("Veo supports 6- or 8-second clips.");
      if (aspectRatio === "1:1") return jsonError("Veo video supports 16:9 or 9:16. Choose one of those ratios.");
      if (referenceImage) {
        if (!referenceImage.type.startsWith("image/")) return jsonError("Reference upload must be an image.");
        if (referenceImage.size > MAX_IMAGE_BYTES) return jsonError("Reference image must be 10 MB or smaller.");
      }

      const image = referenceImage
        ? {
            imageBytes: Buffer.from(await referenceImage.arrayBuffer()).toString("base64"),
            mimeType: referenceImage.type
          }
        : undefined;

      const operation = await client.models.generateVideos({
        model: VIDEO_MODEL,
        prompt,
        ...(image ? { image } : {}),
        config: {
          aspectRatio: aspectRatio as "16:9" | "9:16",
          durationSeconds: duration as "6" | "8"
        }
      });

      if (!operation.name) return jsonError("Google did not return a video operation ID.", 502);
      return NextResponse.json({ requestId: operation.name, model: VIDEO_MODEL, mode: "video" });
    }

    const imagePrompt = `Create a polished, high-quality image in ${aspectRatio} aspect ratio. ${prompt}`;
    const interaction = await client.interactions.create({
      model: IMAGE_MODEL,
      input: imagePrompt
    });
    const outputImage = (interaction as any).output_image;
    if (!outputImage?.data) return jsonError("Google completed the request but returned no image. Please try another prompt.", 502);
    const mimeType = outputImage.mime_type || "image/png";
    const mediaUrl = `data:${mimeType};base64,${outputImage.data}`;
    return NextResponse.json({ status: "COMPLETED", mediaUrl, mediaType: "image" });
  } catch (error) {
    console.error("Google generation failed:", error);
    const message = error instanceof Error ? error.message : "Could not submit generation request.";
    return jsonError(message, 500);
  }
}
