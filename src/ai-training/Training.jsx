
import React, { useState } from "react";
import "./training.css";

export default function Training({ onBack }) {
  const [images, setImages] = useState([]);
  const [message, setMessage] = useState("");

  function uploadImages(event) {
    const selected = Array.from(event.target.files || []);

    const valid = selected.filter(file =>
      file.type.startsWith("image/")
    );

    setImages(previous => [...previous, ...valid]);
    setMessage(
      `${valid.length} image(s) added successfully.`
    );

    event.target.value = "";
  }

  function removeImage(index) {
    setImages(previous =>
      previous.filter((_, i) => i !== index)
    );
  }

  return (
    <main className="trainingPage">
      <header className="trainingHeader">
        <div>
          <div className="trainingBrand">
            DARK GRID RADAR
          </div>
          <p>SUPER ADMIN · AI TRAINING</p>
        </div>

        <button onClick={onBack}>
          Back to dashboard
        </button>
      </header>

      <section className="trainingIntro">
        <p className="trainingEyebrow">
          MODEL DEVELOPMENT
        </p>

        <h1>AI Training Centre</h1>

        <p>
          Manage training images and prepare datasets
          for the phone and calculator detection model.
        </p>
      </section>

      <section className="trainingCard">
        <h2>01 · Upload training images</h2>

        <p>
          Upload authorised, appropriately sourced
          images showing phones and calculators.
        </p>

        <label className="uploadArea">
          <span className="uploadIcon">＋</span>
          <strong>Choose images</strong>
          <span>JPG, PNG or WEBP</span>

          <input
            type="file"
            accept="image/*"
            multiple
            onChange={uploadImages}
          />
        </label>

        {message && (
          <p className="trainingMessage">
            {message}
          </p>
        )}

        <div className="imageCount">
          Images selected: {images.length}
        </div>

        {images.map((file, index) => (
          <div className="trainingFile" key={`${file.name}-${index}`}>
            <span>{file.name}</span>

            <button onClick={() => removeImage(index)}>
              Remove
            </button>
          </div>
        ))}
      </section>

      <section className="trainingCard">
        <h2>02 · Dataset preparation</h2>

        <p>
          Images must be labelled with accurate object
          bounding boxes before model training.
        </p>

        <div className="trainingStatus">
          <span>Uploaded images</span>
          <strong>{images.length}</strong>
        </div>

        <div className="trainingStatus">
          <span>Labelled images</span>
          <strong>0</strong>
        </div>

        <div className="trainingStatus">
          <span>Model status</span>
          <strong>Not trained</strong>
        </div>
      </section>

      <section className="trainingCard">
        <h2>03 · Model evaluation</h2>

        <p>
          Model evaluation will compare detection
          performance against images not used for training.
        </p>

        <button disabled className="trainingDisabled">
          Evaluation not configured
        </button>
      </section>

      <section className="trainingCard">
        <h2>04 · Model deployment</h2>

        <p>
          A model must pass evaluation before it can
          be approved for use by school cameras.
        </p>

        <button disabled className="trainingDisabled">
          No approved model
        </button>
      </section>
    </main>
  );
}
