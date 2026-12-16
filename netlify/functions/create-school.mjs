import { randomBytes, randomUUID } from "node:crypto";
import { validAdmin, jsonError } from "./_auth.mjs";
import { schoolStore, getSchools, saveSchools } from "./_store.mjs";
export default async (req) => {
  if (req.method !== "POST") return jsonError("Method not allowed",405);
  if (!validAdmin(req)) return jsonError("Administrator session expired. Sign in again.",401);
  const { maxDevices, label } = await req.json().catch(()=>({}));
  const limit = Number(maxDevices);
  if (!Number.isInteger(limit) || limit < 1 || limit > 500) return jsonError("Device limit must be between 1 and 500.");
  const store = schoolStore(), schools = await getSchools(store);
  let code;
  do { code = randomBytes(4).toString("hex").toUpperCase(); } while (schools.some(s=>s.code===code));
  const school = { id: randomUUID(), label: String(label||"").slice(0,80), code, maxDevices: limit, devices: [], createdAt: new Date().toISOString() };
  schools.push(school); await saveSchools(store,schools);
  return Response.json({ id: school.id, code, maxDevices: limit });
};
export const config = { path: "/api/create-school" };
