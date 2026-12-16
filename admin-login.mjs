import { timingSafeEqual, createHmac, randomBytes } from "node:crypto";
export default async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const { code } = await req.json().catch(() => ({}));
  const expected = process.env.MASTER_ADMIN_CODE || "";
  if (!expected || !code || expected.length !== code.length ||
      !timingSafeEqual(Buffer.from(expected), Buffer.from(String(code)))) {
    return Response.json({ error: "Incorrect administrator key." }, { status: 401 });
  }
  const secret = process.env.AUTH_SECRET || "";
  if (secret.length < 32) return Response.json({ error: "Administrator secrets are not configured correctly in Netlify." }, { status: 500 });
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + 8 * 60 * 60 * 1000, nonce: randomBytes(16).toString("hex") })).toString("base64url");
  const sig = createHmac("sha256", secret).update(payload).digest("base64url");
  return Response.json({ token: `${payload}.${sig}` });
};
export const config = { path: "/api/admin-login" };
