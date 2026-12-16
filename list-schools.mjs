import { validAdmin, jsonError } from "./_auth.mjs";
import { schoolStore, getSchools } from "./_store.mjs";
export default async (req) => {
  if (req.method !== "POST") return jsonError("Method not allowed",405);
  if (!validAdmin(req)) return jsonError("Administrator session expired.",401);
  const schools = await getSchools(schoolStore());
  return Response.json({ schools: schools.map(({id,label,code,maxDevices,devices,createdAt})=>({id,label,code,maxDevices,deviceCount:devices.length,createdAt})) });
};
export const config = { path: "/api/list-schools" };
