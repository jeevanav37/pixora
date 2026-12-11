export type Mode = "video" | "image";
export type AspectRatio = "16:9" | "9:16" | "1:1";
export type Duration = "5" | "10";
export type MediaItem = { id: string; mode: Mode; prompt: string; url: string; createdAt: string; aspectRatio: AspectRatio; duration?: Duration };
export type StatusResponse = { status: "IN_QUEUE" | "IN_PROGRESS" | "COMPLETED"; queuePosition?: number; mediaUrl?: string; mediaType?: Mode; error?: string };