import * as cocoSsd from "@tensorflow-models/coco-ssd";
import "@tensorflow/tfjs";

let modelPromise;
export async function loadModel() {
  if (!modelPromise) modelPromise = cocoSsd.load({ base: "lite_mobilenet_v2" });
  return modelPromise;
}
export async function detectObjects(model, video) {
  return model.detect(video);
}
// COCO-SSD has a cell-phone class but does not include calculators.
// Calculator detection requires a separately trained and integrated model.
