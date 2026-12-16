import { getStore } from "@netlify/blobs";
export function schoolStore() { return getStore({ name: "dark-grid-radar-data", consistency: "strong" }); }
export async function getSchools(store) { return (await store.get("schools", { type: "json" })) || []; }
export async function saveSchools(store, schools) { await store.setJSON("schools", schools); }
