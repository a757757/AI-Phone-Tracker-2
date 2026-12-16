# Dark Grid Radar

React + Vite PWA for authorised, live classroom object detection.

## Included
- School access code only for teachers (no teacher email/password accounts).
- Super Admin creates school codes and sets a device limit.
- Netlify Functions handle admin login, school creation, activation and device reset.
- Netlify Blobs stores only school codes, labels, device limits and device IDs.
- Browser camera feed is processed locally; this app does not upload or archive camera footage.
- COCO-SSD detects the `cell phone` class. Calculator detection is not active until a custom model is trained and integrated.

## Deploy
1. Upload all files and folders in this project to a GitHub repository.
2. In Netlify, import that GitHub repository.
3. Build command: `npm run build`
4. Publish directory: `dist`
5. In Netlify site settings, add environment variables:
   - `MASTER_ADMIN_CODE`: choose a new private administrator key.
   - `AUTH_SECRET`: use a randomly generated secret of at least 32 characters.
6. Deploy. Netlify Blobs is used by the functions for small persistent school/device records; it does not store video.
7. Open the deployed HTTPS website and test the Super Admin login, create a test school code, then activate it in a second browser/device.

Do not put secrets in GitHub or frontend code. Do not reuse a password or key previously shared in chat.

## Important limitations
- This is a prototype, not a certified or production-ready school surveillance system.
- The app needs internet access to load the TensorFlow.js model.
- Calculator detection requires a separate custom model and integration.
- Browser camera access requires HTTPS and permission. Standard RTSP streams do not play directly in browsers; a compatible camera stream or authorised browser-accessible feed is needed.
- Clearing browser storage can create a new device ID and may consume another device slot.
- Netlify usage limits and Blobs availability/quotas depend on the current Netlify plan.
- A camera/NVR may independently record video; this app cannot control the camera's own recording settings.
- Use only school-authorised cameras, provide appropriate notice, and use detections as prompts for human review, not automatic disciplinary decisions.
