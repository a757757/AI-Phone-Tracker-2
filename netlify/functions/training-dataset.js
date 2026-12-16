
import { validAdmin, jsonError } from "./_auth.mjs";
import {
  getTrainingStore,
  getTrainingImages,
  saveTrainingImages
} from "./_training-store.mjs";

export default async (req) => {
  if (req.method !== "POST") {
    return jsonError("Method not allowed.", 405);
  }

  if (!validAdmin(req)) {
    return jsonError("Administrator session expired. Sign in again.", 401);
  }

  const body = await req.json().catch(() => ({}));
  const store = getTrainingStore();
  const images = await getTrainingImages(store);

  if (body.action === "list") {
    return Response.json({ images });
  }

  if (body.action === "update") {
    const label = String(body.label || "");

    if (!["phone", "calculator"].includes(label)) {
      return jsonError("Invalid image label.");
    }

    const image = images.find(item => item.id === body.id);

    if (!image) {
      return jsonError("Image not found.", 404);
    }

    image.label = label;
    await saveTrainingImages(store, images);

    return Response.json({ success: true });
  }

  if (body.action === "delete") {
    const index = images.findIndex(item => item.id === body.id);

    if (index === -1) {
      return jsonError("Image not found.", 404);
    }

    images.splice(index, 1);
    await saveTrainingImages(store, images);

    return Response.json({ success: true });
  }

  return jsonError("Unknown dataset action.");
};

export const config = { path: "/api/training-dataset" };
