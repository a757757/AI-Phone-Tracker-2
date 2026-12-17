
import * as ort from "onnxruntime-web";

const MODEL_URL =
  "https://huggingface.co/unileon-robotics/YOLO8-ONNX/resolve/main/yolov8s.onnx";

const INPUT_WIDTH = 640;
const INPUT_HEIGHT = 480;
const PHONE_CLASS = 67;

let modelPromise;
let workCanvas;
let workContext;

ort.env.wasm.wasmPaths =
  "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/";

ort.env.wasm.numThreads = 1;

export async function loadModel() {
  if (!modelPromise) {
    modelPromise = (async () => {
      try {
        return await ort.InferenceSession.create(MODEL_URL, {
          executionProviders: ["webgpu", "wasm"],
          graphOptimizationLevel: "all"
        });
      } catch (error) {
        console.warn("WebGPU unavailable; using WASM:", error);

        return ort.InferenceSession.create(MODEL_URL, {
          executionProviders: ["wasm"],
          graphOptimizationLevel: "all"
        });
      }
    })();
  }

  return modelPromise;
}

function prepareImage(video) {
  if (!workCanvas) {
    workCanvas = document.createElement("canvas");
    workCanvas.width = INPUT_WIDTH;
    workCanvas.height = INPUT_HEIGHT;
    workContext = workCanvas.getContext("2d", {
      willReadFrequently: true
    });
  }

  const scale = Math.min(
    INPUT_WIDTH / video.videoWidth,
    INPUT_HEIGHT / video.videoHeight
  );

  const width = video.videoWidth * scale;
  const height = video.videoHeight * scale;
  const padX = (INPUT_WIDTH - width) / 2;
  const padY = (INPUT_HEIGHT - height) / 2;

  workContext.fillStyle = "black";
  workContext.fillRect(0, 0, INPUT_WIDTH, INPUT_HEIGHT);

  workContext.drawImage(
    video,
    padX,
    padY,
    width,
    height
  );

  const image = workContext.getImageData(
    0,
    0,
    INPUT_WIDTH,
    INPUT_HEIGHT
  );

  const pixels = INPUT_WIDTH * INPUT_HEIGHT;
  const input = new Float32Array(3 * pixels);

  for (let i = 0; i < pixels; i++) {
    const p = i * 4;

    input[i] = image.data[p] / 255;
    input[i + pixels] = image.data[p + 1] / 255;
    input[i + pixels * 2] = image.data[p + 2] / 255;
  }

  return {
    input,
    scale,
    padX,
    padY,
    originalWidth: video.videoWidth,
    originalHeight: video.videoHeight
  };
}

function calculateIoU(a, b) {
  const x1 = Math.max(a.bbox[0], b.bbox[0]);
  const y1 = Math.max(a.bbox[1], b.bbox[1]);
  const x2 = Math.min(
    a.bbox[0] + a.bbox[2],
    b.bbox[0] + b.bbox[2]
  );
  const y2 = Math.min(
    a.bbox[1] + a.bbox[3],
    b.bbox[1] + b.bbox[3]
  );

  const intersection =
    Math.max(0, x2 - x1) * Math.max(0, y2 - y1);

  const areaA = a.bbox[2] * a.bbox[3];
  const areaB = b.bbox[2] * b.bbox[3];

  return intersection / (areaA + areaB - intersection + 1e-6);
}

function suppressOverlaps(items) {
  const sorted = [...items].sort((a, b) => b.score - a.score);
  const kept = [];

  while (sorted.length && kept.length < 20) {
    const best = sorted.shift();
    kept.push(best);

    for (let i = sorted.length - 1; i >= 0; i--) {
      if (calculateIoU(best, sorted[i]) > 0.45) {
        sorted.splice(i, 1);
      }
    }
  }

  return kept;
}

export async function detectObjects(model, video) {
  if (
    !video.videoWidth ||
    !video.videoHeight ||
    video.readyState < 2
  ) {
    return [];
  }

  const prepared = prepareImage(video);

  const tensor = new ort.Tensor(
    "float32",
    prepared.input,
    [1, 3, INPUT_HEIGHT, INPUT_WIDTH]
  );

  const results = await model.run({
    images: tensor
  });

  const output = results.output0;
  const data = output.data;

  const channels = output.dims[1];
  const anchors = output.dims[2];

  if (channels !== 84) {
    throw new Error("Unexpected YOLO model output format.");
  }

  const candidates = [];

  for (let i = 0; i < anchors; i++) {
    let bestClass = -1;
    let bestScore = 0;

    for (let c = 0; c < 80; c++) {
      const score = data[(c + 4) * anchors + i];

      if (score > bestScore) {
        bestScore = score;
        bestClass = c;
      }
    }

    if (bestClass !== PHONE_CLASS || bestScore < 0.25) {
      continue;
    }

    const cx = data[i];
    const cy = data[anchors + i];
    const w = data[anchors * 2 + i];
    const h = data[anchors * 3 + i];

    let x = (cx - w / 2 - prepared.padX) / prepared.scale;
    let y = (cy - h / 2 - prepared.padY) / prepared.scale;
    let boxWidth = w / prepared.scale;
    let boxHeight = h / prepared.scale;

    x = Math.max(0, Math.min(x, prepared.originalWidth));
    y = Math.max(0, Math.min(y, prepared.originalHeight));

    boxWidth = Math.max(
      0,
      Math.min(boxWidth, prepared.originalWidth - x)
    );

    boxHeight = Math.max(
      0,
      Math.min(boxHeight, prepared.originalHeight - y)
    );

    if (boxWidth > 0 && boxHeight > 0) {
      candidates.push({
        class: "cell phone",
        score: bestScore,
        bbox: [x, y, boxWidth, boxHeight]
      });
    }
  }

  return suppressOverlaps(candidates);
}
