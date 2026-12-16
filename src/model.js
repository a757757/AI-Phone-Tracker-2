
import * as cocoSsd from "@tensorflow-models/coco-ssd";
import "@tensorflow/tfjs";

let modelPromise;

export async function loadModel() {
  if (!modelPromise) {
    modelPromise = cocoSsd.load({
      base: "mobilenet_v2"
    });
  }

  return modelPromise;
}

export async function detectObjects(model, video) {
  return model.detect(video, 20, 0.35);
}
