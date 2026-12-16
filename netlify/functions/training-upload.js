
import { randomUUID } from "node:crypto";
import { validAdmin, jsonError } from "./_auth.mjs";
import { getTrainingStore, getTrainingImages, saveTrainingImages } from "./_training-store.mjs";

export default async (req) => {
  if (req.method !== "POST") {
    return jsonError("Method not allowed.", 405);
  }

  if (!validAdmin(req)) {
    return jsonError("Administrator session expired. Sign in again.", 401);
  }

  const body = await req.json().catch(() => null);

  if (!body) return jsonError("Invalid upload data.");

  const name = String(body.name || "training-image").slice(0, 150);
  const label = String(body.label || "");
  const imageData = String(body.imageData || "");

  if (!["phone", "calculator"].includes(label)) {
    return jsonError("Choose phone or calculator.");
  }

  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(imageData)) {
    return jsonError("Invalid image data.");
  }

  if (imageData.length < 100 || imageData.length > 2500000) {
    return jsonError("Image is too large. Please upload a smaller image.");
  }

  const store = getTrainingStore();
  const images = await getTrainingImages(store);

  if (images.length >= 500) {
    return jsonError("The training dataset has reached its 500-image limit.");
  }

  const image = {
    id: randomUUID(),
    name,
    label,
    imageData,
    createdAt: new Date().toISOString()
  };

  images.push(image);
  await saveTrainingImages(store, images);

  return Response.json({
    success: true,
    image: {
      id: image.id,
      name: image.name,
      label: image.label,
      createdAt: image.createdAt
    }
  });
};

export const config = { path: "/api/training-upload" };
