# Copy the following into a Kaggle Notebook cell (not a normal .py terminal).
# Upload a labelled YOLO-format dataset as a Kaggle dataset and update DATA_YAML.
# This trains a prototype model; it does not automatically connect to the website.

!pip -q install ultralytics

from ultralytics import YOLO

DATA_YAML = "/kaggle/input/YOUR-DATASET/data.yaml"
model = YOLO("yolov8n.pt")
model.train(data=DATA_YAML, epochs=60, imgsz=640, batch=16)
metrics = model.val()
model.export(format="onnx")
