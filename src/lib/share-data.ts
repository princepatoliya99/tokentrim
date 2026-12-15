import type { WorkloadLineInput } from "@/lib/types";

/**
 * Client-side share-data encoding, byte-compatible with the server's
 * decodeShareData (base64url of JSON { lines }). Lets share links carry
 * ?d=<shareData> so public reports survive serverless instance changes
 * in zero-env demo mode; with Supabase the id lookup hits first.
 */
export function encodeShareData(lines: WorkloadLineInput[]): string {
  const json = JSON.stringify({ lines });
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

export function sharePath(reportId: string, lines: WorkloadLineInput[]): string {
  return `/r/${reportId}?d=${encodeShareData(lines)}`;
}
