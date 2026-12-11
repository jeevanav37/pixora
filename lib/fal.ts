import { fal } from "@fal-ai/client";

const key = process.env.FAL_KEY;

if (!key) {
  throw new Error("FAL_KEY is missing. Add it to .env.local.");
}

fal.config({ credentials: key });

export const MODELS = {
  videoText: "fal-ai/kling-video/v2.6/pro/text-to-video",
  videoImage: "fal-ai/kling-video/v2.6/pro/image-to-video",
  image: "fal-ai/flux/schnell"
} as const;

export { fal };