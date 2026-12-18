# BioScope Mobile VR Setup (`vr-viewer/` + QR Pairing)

BioScope keeps stereoscopic smartphone VR strictly **optional** and **completely isolated** from user authentication, cookies, Supabase credentials, and private research reports.

## Architecture Overview

- **Main Authenticated App (`http://localhost:3001/visualization`)**: Desktop & mobile touch 3D Human Anatomy Explorer. Clicking **View in VR** opens `VrLaunchModal`, displaying a dynamic QR code only when `NEXT_PUBLIC_VR_URL` is configured with a public HTTPS URL (localhost origins are rejected automatically).
- **Standalone Public Mobile VR App (`vr-viewer/`)**: Lightweight Vite + Three.js static application serving only the openly licensed NIH HuBMAP CCF 3D Reference Object Library (CC BY 4.0) `.glb` models with genuine side-by-side `StereoCamera` scissor rendering, WebXR check, iOS/Android `DeviceOrientationEvent` permission & calibration, eye-separation slider, landscape prompt, touch-drag fallback, and comfort notice.
- **Public Companion Fallback (`/vr`)**: Public Next.js route loading the same openly licensed anatomical assets without requiring authentication.

## Standalone Vercel Deployment (`vr-viewer/`)

To deploy **only** the public standalone VR viewer on Vercel without exposing the main authenticated application:

1. Push your branch (`work/gayatri` or release branch) to GitHub.
2. Open your Vercel project (`yccehackkhumbhfaleverse`) -> **Settings** -> **Root Directory** and set **Root Directory** to `vr-viewer`.
3. Confirm Build & Development Settings:
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Do **not** add Supabase, Gemini, or private environment variables to the standalone VR deployment. (`VITE_MODEL_BASE_URL` defaults to `/models/anatomy`).
5. Deploy and copy your resulting HTTPS URL (for example, `https://yccehackkhumbhfaleverse.vercel.app`).

## Configuring QR Launch in the Main Workspace

Add your deployed HTTPS VR URL to `.env.local` (never commit `.env.local`):

```dotenv
NEXT_PUBLIC_VR_URL=https://yccehackkhumbhfaleverse.vercel.app
```

Restart the local Next.js dev server on port 3001. Clicking **View in VR** in **3D Anatomy Explorer** will generate a scannable QR code for `NEXT_PUBLIC_VR_URL`.

## Irusu Smartphone Headset Usage & Calibration

1. Scan the QR code with your smartphone camera over HTTPS.
2. Tap **Enable Motion Tracking** and approve sensor access if prompted by Safari/Chrome.
3. Rotate the phone horizontally into **landscape** orientation.
4. Tap **Start VR** (or **Start Guided Tour**), adjust the **Eye Separation (IPD)** slider (`48 mm – 76 mm`), and tap **Recenter** while looking straight ahead.
5. Insert the smartphone into the Irusu headset.
6. Tap **Exit VR** and remove the headset immediately if you experience eye strain, dizziness, or discomfort.

## Verification Scope

- **Automated Browser / Unit Verification:** Covered by `vitest` (`src/__tests__/vr-viewer.test.tsx`) and `vr-viewer` TypeScript + Vite build (`npm run build` inside `vr-viewer/`), verifying HTTPS QR URL validation, localhost rejection, `StereoCamera` helpers, motion-permission denial fallback, and GLB asset presence.
- **Physical Device Verification (Pending Hardware Test):** Physical lens focal alignment, Irusu strap fit, hardware gyroscope drift, and Safari/Chrome thermal stability on physical smartphones require manual testing inside an Irusu headset over HTTPS.
