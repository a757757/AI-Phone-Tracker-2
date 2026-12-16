
async function request(path, body = {}, token) {
  const response = await fetch(`/api/${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: JSON.stringify(body)
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }

  return data;
}

export const adminLogin = code =>
  request("admin-login", { code });

export const createSchool = (token, maxDevices, label) =>
  request("create-school", { maxDevices, label }, token);

export const listSchools = token =>
  request("list-schools", {}, token);

export const resetSchoolDevices = (token, schoolId) =>
  request("reset-school-devices", { schoolId }, token);

export const activateSchool = (code, deviceId) =>
  request("activate-school", { code, deviceId });

export const getTrainingDataset = token =>
  request("training-dataset", { action: "list" }, token);

export const updateTrainingImage = (token, id, label) =>
  request("training-dataset", { action: "update", id, label }, token);

export const deleteTrainingImage = (token, id) =>
  request("training-dataset", { action: "delete", id }, token);

export const uploadTrainingImage = (token, image) =>
  request("training-upload", image, token);
