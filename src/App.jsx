
import React, { useEffect, useRef, useState } from "react";
import {
  activateSchool,
  adminLogin,
  createSchool,
  listSchools,
  resetSchoolDevices
} from "./api.js";
import { loadModel, detectObjects } from "./model.js";
import Training from "./ai-training/Training.jsx";

const DEVICE_KEY = "dgr-device-id";
const SESSION_KEY = "dgr-school-session";

function deviceId() {
  let id = localStorage.getItem(DEVICE_KEY);

  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(DEVICE_KEY, id);
  }

  return id;
}

export default function App() {
  const [mode, setMode] = useState("home");
  const [code, setCode] = useState("");
  const [adminCode, setAdminCode] = useState("");
  const [adminToken, setAdminToken] = useState("");

  const [school, setSchool] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
    } catch {
      return null;
    }
  });

  const [schools, setSchools] = useState([]);
  const [label, setLabel] = useState("");
  const [limit, setLimit] = useState(5);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [modelState, setModelState] = useState("Not loaded");
  const [detections, setDetections] = useState([]);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const modelRef = useRef(null);
  const loopRef = useRef(false);

  async function enterSchool(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");

    try {
      const result = await activateSchool(code.trim(), deviceId());

      const session = {
        schoolName: result.schoolName,
        schoolId: result.schoolId
      };

      setSchool(session);
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      setMode("camera");
      setMessage("School code accepted on this device.");
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function loginAdmin(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");

    try {
      const result = await adminLogin(adminCode);

      setAdminToken(result.token);
      setMode("admin");
      setMessage("Administrator access granted.");

      const data = await listSchools(result.token);
      setSchools(data.schools || []);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function addSchool(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");

    try {
      const result = await createSchool(
        adminToken,
        Number(limit),
        label
      );

      setMessage(`School created. Access code: ${result.code}`);
      setLabel("");

      const data = await listSchools(adminToken);
      setSchools(data.schools || []);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function refreshSchools() {
    try {
      const data = await listSchools(adminToken);
      setSchools(data.schools || []);
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function resetDevices(id) {
    if (
      !confirm(
        "Reset all registered devices for this school? Existing devices will need to activate again."
      )
    ) {
      return;
    }

    try {
      await resetSchoolDevices(adminToken, id);
      await refreshSchools();
      setMessage("Device registrations reset.");
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function startCamera() {
    setMessage("");

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          "Camera access is unavailable. Open this website using HTTPS in a supported browser."
        );
      }

      setModelState("Requesting camera access...");

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" }
        },
        audio: false
      });

      streamRef.current = stream;

      const video = videoRef.current;

      if (!video) {
        throw new Error("Video element could not be initialised.");
      }

      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;

      await video.play();

      setCameraOn(true);
      setModelState("Loading phone detector...");

      modelRef.current = await loadModel();

      setModelState("Phone detector ready");

      loopRef.current = true;
      runDetection();
    } catch (err) {
      loopRef.current = false;

      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }

      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }

      setCameraOn(false);
      setModelState("Not loaded");

      setMessage(
        `Camera/model error: ${err.message || "Unknown error"}`
      );
    }
  }

  function stopCamera() {
    loopRef.current = false;

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
    }

    setCameraOn(false);
    setDetections([]);
    setModelState("Camera stopped");

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");

    if (ctx && canvas) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  async function runDetection() {
    if (
      !loopRef.current ||
      !videoRef.current ||
      !modelRef.current
    ) {
      return;
    }

    try {
      const video = videoRef.current;

      if (video.readyState >= 2) {
        const predictions = await detectObjects(
          modelRef.current,
          video
        );

        if (!loopRef.current) return;

        const found = predictions.filter(
          prediction =>
            prediction.class === "cell phone" &&
            prediction.score >= 0.35
        );

        setDetections(found);

        const canvas = canvasRef.current;

        if (canvas) {
          const ctx = canvas.getContext("2d");

          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;

          if (ctx) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            found.forEach(prediction => {
              const [x, y, w, h] = prediction.bbox;

              ctx.strokeStyle = "#ff4d5e";
              ctx.lineWidth = 3;
              ctx.strokeRect(x, y, w, h);

              ctx.fillStyle = "#ff4d5e";
              ctx.font = "16px Arial";

              ctx.fillText(
                `Possible phone ${Math.round(prediction.score * 100)}%`,
                x,
                Math.max(18, y - 7)
              );
            });
          }
        }
      }
    } catch (err) {
      console.error("Detection error:", err);
      setModelState("Detection error");
    }

    if (loopRef.current) {
      requestAnimationFrame(runDetection);
    }
  }

  useEffect(() => {
    return () => {
      loopRef.current = false;

      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  function logout() {
    stopCamera();

    setSchool(null);
    sessionStorage.removeItem(SESSION_KEY);
    setMode("home");
    setMessage("School session ended.");
  }

  function adminLogout() {
    setAdminToken("");
    setAdminCode("");
    setMode("home");
    setMessage("Administrator signed out.");
  }

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brandmark">DGR</div>

        <div>
          <div className="brand">DARK GRID RADAR</div>
          <div className="tagline">CLASSROOM OBJECT DETECTION</div>
        </div>

        <span className="status">
          <i /> SYSTEM ONLINE
        </span>
      </header>

      <section className="hero">
        <p className="eyebrow">LIVE CLASSROOM MONITORING</p>

        <h1>
          See what matters.
          <br />
          <span>Nothing is recorded.</span>
        </h1>

        <p className="sub">
          Live camera analysis for authorised school use.
          Video is processed in the browser and is not uploaded
          or saved by this app.
        </p>
      </section>

      {message && <div className="notice">{message}</div>}

      {mode === "home" && (
        <section className="panel narrow">
          <h2>School access</h2>

          <p className="muted">
            Enter the access code provided by your school administrator.
          </p>

          <form onSubmit={enterSchool}>
            <label>School access code</label>

            <input
              value={code}
              onChange={e => setCode(e.target.value)}
              placeholder="Enter school code"
              required
              autoComplete="off"
            />

            <button disabled={busy}>
              {busy ? "Checking..." : "Continue"}
            </button>
          </form>

          <button
            className="textButton"
            onClick={() => {
              setMode("admin");
              setMessage("");
            }}
          >
            Super Admin
          </button>
        </section>
      )}

      {mode === "admin" && !adminToken && (
        <section className="panel narrow">
          <h2>Super Admin</h2>

          <p className="muted">
            Enter your private administrator key.
          </p>

          <form onSubmit={loginAdmin}>
            <label>Administrator key</label>

            <input
              type="password"
              value={adminCode}
              onChange={e => setAdminCode(e.target.value)}
              required
              autoComplete="current-password"
            />

            <button disabled={busy}>
              {busy ? "Verifying..." : "Sign in"}
            </button>
          </form>

          <button
            className="textButton"
            onClick={() => setMode("home")}
          >
            Back
          </button>
        </section>
      )}

      {mode === "admin" && adminToken && (
        <section className="panel">
          <div className="panelHead">
            <div>
              <h2>Super Admin dashboard</h2>

              <p className="muted">
                Manage schools and the object-detection training dataset.
              </p>
            </div>

            <button className="secondary" onClick={adminLogout}>
              Sign out
            </button>
          </div>

          <div className="adminTrainingEntry">
            <div>
              <h3>AI Training</h3>
              <p className="muted">
                Upload and label phone and calculator images.
              </p>
            </div>

            <button onClick={() => {
              setMessage("");
              setMode("training");
            }}>
              Open AI Training
            </button>
          </div>

          <h2>School management</h2>

          <p className="muted">
            Create access codes and control registered-device limits.
          </p>

          <form className="createForm" onSubmit={addSchool}>
            <div>
              <label>School label (optional)</label>

              <input
                value={label}
                onChange={e => setLabel(e.target.value)}
                placeholder="e.g. School A"
              />
            </div>

            <div>
              <label>Maximum devices</label>

              <input
                type="number"
                min="1"
                max="500"
                value={limit}
                onChange={e => setLimit(e.target.value)}
                required
              />
            </div>

            <button disabled={busy}>Create school code</button>
          </form>

          <div className="tableWrap">
            <table>
              <thead>
                <tr>
                  <th>School</th>
                  <th>Access code</th>
                  <th>Devices</th>
                  <th>Limit</th>
                  <th></th>
                </tr>
              </thead>

              <tbody>
                {schools.map(schoolItem => (
                  <tr key={schoolItem.id}>
                    <td>{schoolItem.label || "School"}</td>
                    <td>
                      <code>{schoolItem.code}</code>
                    </td>
                    <td>{schoolItem.deviceCount}</td>
                    <td>{schoolItem.maxDevices}</td>
                    <td>
                      <button
                        className="small secondary"
                        onClick={() => resetDevices(schoolItem.id)}
                      >
                        Reset devices
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {!schools.length && (
              <p className="muted">No schools created yet.</p>
            )}
          </div>

          <button className="secondary" onClick={refreshSchools}>
            Refresh list
          </button>
        </section>
      )}

      {mode === "training" && adminToken && (
        <Training
          token={adminToken}
          onBack={() => {
            setMessage("");
            setMode("admin");
          }}
        />
      )}

      {mode === "camera" && school && (
        <section className="panel">
          <div className="panelHead">
            <div>
              <h2>{school.schoolName}</h2>

              <p className="muted">
                This browser is activated for this school's device allowance.
              </p>
            </div>

            <button className="secondary" onClick={logout}>
              Exit school
            </button>
          </div>

          <div className="cameraBox">
            {!cameraOn && (
              <div className="cameraPlaceholder">
                <div className="cameraIcon">◎</div>
                <strong>Camera is off</strong>
                <span>
                  Start the camera when you are ready to analyse a live view.
                </span>
              </div>
            )}

            <video
              ref={videoRef}
              muted
              playsInline
              autoPlay
              style={{
                display: cameraOn ? "block" : "none"
              }}
            />

            <canvas
              ref={canvasRef}
              style={{
                display: cameraOn ? "block" : "none"
              }}
            />
          </div>

          <div className="cameraControls">
            <button onClick={cameraOn ? stopCamera : startCamera}>
              {cameraOn ? "Stop camera" : "Start live analysis"}
            </button>

            <span className="muted">{modelState}</span>
          </div>

          <div className="alertRow">
            <span
              className={
                detections.length ? "alertDot red" : "alertDot"
              }
            ></span>

            <div>
              <strong>
                {detections.length
                  ? "Possible phone detected"
                  : "No phone detected"}
              </strong>

              <p className="muted">
                Alerts are visual prompts only. A detection is not proof
                of a rule violation.
              </p>
            </div>
          </div>

          <p className="footnote">
            Current model detects the COCO "cell phone" class.
            Calculator detection is not active in this build.
          </p>
        </section>
      )}

      <footer>
        DARK GRID RADAR <span>•</span> Live processing only
        <span>•</span> No footage archive
      </footer>
    </main>
  );
}
