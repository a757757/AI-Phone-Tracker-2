
import { getStore } from "@netlify/blobs";

export function getTrainingStore() {
  return getStore({
    name: "dark-grid-radar-training",
    consistency: "strong"
  });
}

export async function getTrainingImages(store) {
  return (await store.get("training-images", { type: "json" })) || [];
}

export async function saveTrainingImages(store, images) {
  await store.setJSON("training-images", images);
}
