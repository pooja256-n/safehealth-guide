# Swasthya Voice Saathi

A mobile-first, voice-first general health information assistant built for India — designed for elderly people, rural communities, farmers, women, and users with low literacy.

> **Medical Disclaimer:** Swasthya Voice Saathi provides general health information aligned with public health principles from WHO, India's Ministry of Health and Family Welfare (MoHFW), and ICMR. It does **not** diagnose medical conditions, recommend medicines or dosages, or replace a qualified doctor. For medical emergencies in India, call **112** (Emergency) or **108** (Ambulance) immediately.

## Key Features

- **4 Indian Languages End-to-End:** Telugu (తెలుగు), English (including Indian English), Hindi (हिन्दी), and Tamil (தமிழ்).
- **Accessible Voice-First Setup:** Welcome screen with spoken guidance, 4 color-coded numbered language cards, voice or tap language selection, and high-contrast **GREEN YES / RED NO** confirmation.
- **Safe Voice Consultation:** Explicit microphone consent, manual push-to-talk recording (never listens in the background), read-back confirmation with GREEN YES / RED NO, one-by-one doctor-like follow-up questions, and tailored general health guidance.
- **Immediate Emergency Detection:** Deterministic multilingual red-flag detection + AI check immediately halts routine questions and shows/speaks **112 / 108** urgent care alerts.
- **General Health Information Library:** 9 accessible topics (Hygiene, Safe Drinking Water, Nutrition, Women's Health, Child Health, Elderly Care, Seasonal Illnesses, Basic Prevention, When to Visit a Doctor) in all 4 languages with read-aloud controls.
- **Honest Voice Output & Input Controls:** Play, Repeat, Stop, adjustable speed (`0.75x`–`1.15x`), clear notices when a device lacks a language voice or microphone permission, plus typing fallback.

## Running Locally from a Fresh Clone

### Prerequisites

- [Bun](https://bun.sh/) (recommended) or Node.js 20+

### Installation & Start

```bash
git clone <your-github-repository-url>
cd <repository-folder>
cp .env.example .env
# Add your server-side LOVABLE_API_KEY in .env (never commit .env)
bun install
bun run dev
```

Open `http://localhost:8080` (or the port shown in your terminal).

### Running Tests

```bash
bun run test
```

## Environment Variables

See `.env.example`:

| Variable | Required | Scope | Purpose |
| --- | --- | --- | --- |
| `LOVABLE_API_KEY` | For live AI follow-up & server audio transcription | Server-only | Authenticates server-side calls to `@lovable.dev/ai-gateway` (`openai/gpt-6-astra` for cautious health guidance and `openai/gpt-transcribe` as audio fallback). |

If `LOVABLE_API_KEY` is missing or unreachable, the app displays a clearly labelled safe fallback (`"I am not sure. Please consult a qualified doctor."`) instead of guessing. Emergency detection (112/108) and the 4-language General Health Information library continue to work without an API key.

## External Dependencies & Browser Support

- **TanStack Start / React 19 / Tailwind CSS v4** — Full-stack web framework and accessible UI.
- **`@lovable.dev/ai-gateway`** — Server-side AI Responses (`openai/gpt-6-astra`, zero data retention) and audio transcription fallback (`openai/gpt-transcribe`, zero data retention).
- **Web Speech API (`speechSynthesis` & `SpeechRecognition`)** — Browser-native spoken output and voice input. Availability of Telugu, Hindi, and Tamil TTS voices depends on the user's device OS and browser; when unavailable, the app discloses the limitation and displays readable text.

## Connecting to a Public GitHub Repository (Hackathon Submission)

1. In Lovable, open **Project Settings → GitHub** and connect your GitHub account.
2. Create or link a **public** repository — Lovable pushes the complete source tree directly (excluding `.env` and `node_modules` via `.gitignore`).
3. Verify on GitHub that `src/`, `README.md`, `.env.example`, `.gitignore`, and `package.json` are present and that no API keys or `.env` files appear in the repository.
