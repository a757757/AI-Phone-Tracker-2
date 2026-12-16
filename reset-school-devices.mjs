import { validAdmin, jsonError } from "./_auth.mjs";
import { schoolStore, getSchools, saveSchools } from "./_store.mjs";
export default async (req) => {
  if (req.method !== "POST") return jsonError("Method not allowed",405);
  if (!validAdmin(req)) return jsonError("Administrator session expired.",401);
  const { schoolId } = await req.json().catch(()=>({}));
  const store=schoolStore(), schools=await getSchools(store), school=schools.find(s=>s.id===schoolId);
  if (!school) return jsonError("School not found.",404);
  school.devices=[]; await saveSchools(store,schools);
  return Response.json({ok:true});
};
export const config = { path: "/api/reset-school-devices" };
