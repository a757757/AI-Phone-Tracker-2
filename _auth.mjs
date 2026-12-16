import { createHmac, timingSafeEqual } from "node:crypto";
export function validAdmin(req) {
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const [payload, signature] = token.split(".");
  const secret = process.env.AUTH_SECRET || "";
  if (!payload || !signature || secret.length < 32) return false;
  const expected = createHmac("sha256", secret).update(payload).digest("base64url");
  if (expected.length !== signature.length || !timingSafeEqual(Buffer.from(expected), Buffer.from(signature))) return false;
  try { return JSON.parse(Buffer.from(payload, "base64url").toString()).exp > Date.now(); } catch { return false; }
}
export function jsonError(message, status=400) { return Response.json({ error: message }, { status }); }
