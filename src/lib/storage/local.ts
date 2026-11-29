import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";

/**
 * Local-disk private storage adapter for development. Files live outside /public and are only reachable
 * through authorised route handlers. Swap for S3-compatible storage (signed URLs) before production.
 */
const ROOT = path.resolve(process.cwd(), ".storage");

function resolveKey(key: string) {
  const full = path.resolve(ROOT, key);
  if (!full.startsWith(ROOT + path.sep)) throw new Error("Invalid storage key");
  return full;
}

export async function putObject(workspaceId: string, ext: string, data: Buffer) {
  const key = `${workspaceId}/${randomUUID()}.${ext}`; // generated; never derived from user filenames
  const full = resolveKey(key);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, data, { flag: "wx" });
  return { key, checksum: createHash("sha256").update(data).digest("hex") };
}

export async function deleteObject(key: string) {
  await unlink(resolveKey(key)).catch(() => {});
}

export function readObjectStream(key: string): ReadableStream {
  return Readable.toWeb(createReadStream(resolveKey(key))) as unknown as ReadableStream;
}
