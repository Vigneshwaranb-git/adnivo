export const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

export type SniffedVideo = { mime: "video/mp4" | "video/quicktime" | "video/webm"; ext: "mp4" | "mov" | "webm" };

/** Identify a video by magic bytes. The browser-supplied MIME type and filename are never trusted. */
export function sniffVideo(head: Uint8Array): SniffedVideo | null {
  if (head.length >= 12 && String.fromCharCode(...head.subarray(4, 8)) === "ftyp") {
    const brand = String.fromCharCode(...head.subarray(8, 12));
    return brand === "qt  " ? { mime: "video/quicktime", ext: "mov" } : { mime: "video/mp4", ext: "mp4" };
  }
  if (head.length >= 4 && head[0] === 0x1a && head[1] === 0x45 && head[2] === 0xdf && head[3] === 0xa3) {
    return { mime: "video/webm", ext: "webm" };
  }
  return null;
}

/** Derive a safe display filename; never used as a storage path. */
export function safeDisplayName(name: string, ext: string) {
  const base = name.replace(/\.[^.]*$/, "").replace(/[^\w\- ]+/g, "").trim().slice(0, 80) || "video";
  return `${base}.${ext}`;
}

export const MAX_IMAGE_BYTES = 25 * 1024 * 1024;

export type SniffedImage = { mime: "image/png" | "image/jpeg" | "image/webp"; ext: "png" | "jpg" | "webp" };

/** Identify a raster image by magic bytes. SVG is deliberately unsupported (it can carry scripts). */
export function sniffImage(head: Uint8Array): SniffedImage | null {
  if (head.length >= 8 && head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47) {
    return { mime: "image/png", ext: "png" };
  }
  if (head.length >= 3 && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) {
    return { mime: "image/jpeg", ext: "jpg" };
  }
  if (
    head.length >= 12 &&
    String.fromCharCode(...head.subarray(0, 4)) === "RIFF" &&
    String.fromCharCode(...head.subarray(8, 12)) === "WEBP"
  ) {
    return { mime: "image/webp", ext: "webp" };
  }
  return null;
}
