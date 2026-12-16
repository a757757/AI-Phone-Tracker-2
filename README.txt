DARK GRID RADAR - MODEL TRAINING NOTES

The included live browser model detects the COCO class "cell phone".
It does NOT detect calculators. Calculator detection needs a labelled custom dataset and a separately trained model.

For a prototype:
1. Collect staged photographs of phones and calculators on desks.
2. Avoid identifiable students, faces, names, school records, and CCTV frames.
3. Label each object with a bounding box using an object-detection annotation tool.
4. Export in YOLO format and train a small YOLO model in a cloud notebook such as Kaggle.
5. Test on separate images not used during training.
6. Export to a browser-compatible format and integrate a matching inference runtime before enabling calculator alerts.

Training source images are not uploaded by this website. Do not upload student CCTV footage as training data.
A model file must be hosted somewhere accessible to browsers if you later add custom detection.
