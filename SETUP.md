# BioScope Local & Environment Setup

## Prerequisites

- Node.js 20+ and `npm`
- Git configured for repository `adityalfale/yccehackkhumbh_faleverse` (`work/gayatri`)

## 1. Install Dependencies

```powershell
# Main Next.js application (repo root)
npm install

# Optional standalone VR viewer
Set-Location vr-viewer
npm install
Set-Location ..
```

## 2. Configure Environment Variables

Copy `.env.example` to `.env.local` (never commit `.env.local`):

```dotenv
NEXT_PUBLIC_APP_URL=http://localhost:3001
NEXT_PUBLIC_DEMO_MODE=true
NEXT_PUBLIC_VR_URL=
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_publishable_key
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
GEMINI_API_KEY=
```

- `NEXT_PUBLIC_DEMO_MODE=true`: Enables isolated browser-only Hackathon Demo Mode alongside full Supabase Auth.
- `NEXT_PUBLIC_VR_URL`: Set only to a deployed **HTTPS** standalone VR viewer URL (for example, `vr-viewer/` hosted on Vercel). Localhost URLs are rejected for QR generation.
- `GEMINI_API_KEY`: Optional server-only key enabling natural-language synthesis in `/assistant`. Never prefix with `NEXT_PUBLIC_`.

## 3. Run Locally on Port 3001

```powershell
node node_modules/next/dist/bin/next dev -p 3001
```

Verify health readiness at `http://localhost:3001/api/health`.
