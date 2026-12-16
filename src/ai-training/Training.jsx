
import React, { useEffect, useState } from "react";
import {
  getTrainingDataset,
  uploadTrainingImage,
  updateTrainingImage,
  deleteTrainingImage
} from "../api.js";
import "./training.css";

function compressImage(file) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const url = URL.createObjectURL(file);

    image.onload = () => {
      const maxDimension = 1280;
      const scale = Math.min(
        1,
        maxDimension / Math.max(image.width, image.height)
      );

      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);

      const context = canvas.getContext("2d");

      if (!context) {
        URL.revokeObjectURL(url);
        reject(new Error("Could not process this image."));
        return;
      }

      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);

      const dataUrl = canvas.toDataURL("image/jpeg", 0.78);
      resolve(dataUrl.split(",")[1]);
    };

    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read this image."));
    };

    image.src = url;
  });
}

export default function Training({ token, onBack }) {
  const [images, setImages] = useState([]);
  const [label, setLabel] = useState("phone");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  async function refresh() {
    setLoading(true);

    try {
      const result = await getTrainingDataset(token);
      setImages(result.images || []);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function uploadFiles(event) {
    const files = Array.from(event.target.files || []);
    event.target.value = "";

    if (!files.length) return;

    setBusy(true);
    setMessage("");

    let uploaded = 0;

    try {
      for (const file of files) {
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
          throw new Error(`${file.name}: use JPG, PNG or WEBP images.`);
        }

        const imageData = await compressImage(file);

        await uploadTrainingImage(token, {
          name: file.name,
          label,
          imageData
        });

        uploaded++;
      }

      setMessage(`${uploaded} image(s) uploaded successfully.`);
      await refresh();
    } catch (error) {
      setMessage(
        uploaded
          ? `${uploaded} image(s) uploaded. ${error.message}`
          : error.message
      );
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function changeLabel(id, newLabel) {
    setBusy(true);
    setMessage("");

    try {
      await updateTrainingImage(token, id, newLabel);
      await refresh();
      setMessage("Image label updated.");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function removeImage(id) {
    if (!window.confirm("Delete this training image permanently?")) return;

    setBusy(true);
    setMessage("");

    try {
      await deleteTrainingImage(token, id);
      await refresh();
      setMessage("Image deleted.");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  const phoneCount = images.filter(item => item.label === "phone").length;
  const calculatorCount = images.filter(item => item.label === "calculator").length;

  return (
    <section className="panel trainingPanel">
      <div className="panelHead">
        <div>
          <h2>AI Training Workspace</h2>
          <p className="muted">
            Super Admin dataset management
          </p>
        </div>

        <button className="secondary" onClick={onBack}>
          Back to dashboard
        </button>
      </div>

      {message && <div className="notice">{message}</div>}

      <div className="trainingStats">
        <div>
          <strong>{images.length}</strong>
          <span>Total images</span>
        </div>

        <div>
          <strong>{phoneCount}</strong>
          <span>Phone images</span>
        </div>

        <div>
          <strong>{calculatorCount}</strong>
          <span>Calculator images</span>
        </div>
      </div>

      <div className="trainingUpload">
        <h3>Add training images</h3>

        <p className="muted">
          Upload clear examples of the object. Images are stored in your
          Dark Grid Radar training dataset.
        </p>

        <label>Image category</label>

        <select
          value={label}
          onChange={event => setLabel(event.target.value)}
          disabled={busy}
        >
          <option value="phone">Mobile phone</option>
          <option value="calculator">Calculator</option>
        </select>

        <label className="trainingFile">
          {busy ? "Uploading..." : "Choose images"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={uploadFiles}
            disabled={busy}
          />
        </label>

        <p className="muted smallText">
          JPG, PNG and WEBP. Images are resized in your browser before upload.
        </p>
      </div>

      <div className="trainingDatasetHead">
        <h3>Training dataset</h3>

        <button
          className="secondary small"
          onClick={refresh}
          disabled={busy || loading}
        >
          Refresh
        </button>
      </div>

      {loading ? (
        <p className="muted">Loading dataset...</p>
      ) : images.length === 0 ? (
        <p className="muted">No training images have been uploaded yet.</p>
      ) : (
        <div className="trainingGrid">
          {images.map(item => (
            <article className="trainingImageCard" key={item.id}>
              <img
                src={`data:image/jpeg;base64,${item.imageData}`}
                alt={item.name}
              />

              <div className="trainingImageInfo">
                <strong title={item.name}>{item.name}</strong>

                <label>Label</label>

                <select
                  value={item.label}
                  disabled={busy}
                  onChange={event =>
                    changeLabel(item.id, event.target.value)
                  }
                >
                  <option value="phone">Mobile phone</option>
                  <option value="calculator">Calculator</option>
                </select>

                <button
                  className="small danger"
                  disabled={busy}
                  onClick={() => removeImage(item.id)}
                >
                  Delete image
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="trainingNotice">
        <strong>Model training status: Not connected</strong>
        <p>
          This workspace stores and labels training images. It does not
          train or deploy a new detection model yet. A separate training
          engine must be connected before these images can improve the
          live camera detector.
        </p>
      </div>
    </section>
  );
}
