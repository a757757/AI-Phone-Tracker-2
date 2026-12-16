import { schoolStore, getSchools, saveSchools } from "./_store.mjs";
export default async (req) => {
  if (req.method !== "POST") return Response.json({error:"Method not allowed"},{status:405});
  const { code, deviceId } = await req.json().catch(()=>({}));
  if (!/^[A-F0-9]{8}$/.test(String(code||"").toUpperCase()) || !/^[a-f0-9-]{36}$/i.test(String(deviceId||""))) {
    return Response.json({error:"Enter a valid school code."},{status:400});
  }
  const store=schoolStore(), schools=await getSchools(store);
  const school=schools.find(s=>s.code===String(code).toUpperCase());
  if (!school) return Response.json({error:"School code not recognised."},{status:404});
  if (!school.devices.includes(deviceId)) {
    if (school.devices.length >= school.maxDevices) return Response.json({error:"This school has reached its device limit. Contact the administrator."},{status:403});
    school.devices.push(deviceId); await saveSchools(store,schools);
  }
  return Response.json({schoolId:school.id,schoolName:school.label||"School"});
};
export const config = { path: "/api/activate-school" };
