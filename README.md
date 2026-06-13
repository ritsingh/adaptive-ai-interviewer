# AI Interviewer 

This repository contains a  fullstack implementation for **Challenge 2: AI-Driven Automated Interviewer for Project Presentations** from NavGurukul's Hackathon.

## Architecture

```txt
frontend/  Next.js 15 + React 19 + Tesseract.js + browser STT + speech synthesis
backend/   Python FastAPI + adaptive interview orchestration + scoring + Redis sessions
redis/     Persistent interview/session/transcript/report store
nginx/     Optional gateway for production-style routing
```

## Enhancements Included

- Background OCR after screen sharing starts; manual OCR button removed.
- Background STT after interview creation; manual STT button hidden.
- Performance-optimized OCR loop: downscaled frames, 5s interval, duplicate-frame skip, single active OCR job guard.
- Create Interview button disables permanently after a session is created.
- Start Screen button is disabled until interview creation and disabled again after screen sharing starts.
- Redis-backed interview sessions, context, technologies, transcript, answers, scores, and cached reports.
- Generated questions appear as text and are spoken aloud through browser Speech Synthesis.
- Answers can be submitted as typed text, voice transcript, or mixed mode.
- All communication appears in the transcript: system events, student speech, manual context, AI questions, answers, and follow-ups.
- Transcript can be downloaded from browser state or directly from the backend.
- PDF report includes transcript and evaluation summary.

## Run Locally

```bash
cp .env.example .env
docker compose up --build
```

Open:

```txt
http://localhost:3000
```

Optional gateway:

```txt
http://localhost:8080
```

## API Health

```bash
curl http://localhost:8000/health
curl http://localhost:8000/ready
curl http://localhost:8000/api/v1/runtime
```

## LLM Runtime

Default mode is `LLM_PROVIDER=fallback` for low-latency demo reliability. For local no-key LLM runtime, run Ollama locally and set:

```env
LLM_PROVIDER=ollama
OLLAMA_BASE_URL=http://host.docker.internal:11434
OLLAMA_MODEL=qwen2.5:3b-instruct-q4_K_M
```

No external API keys are required.

## Production Notes

- Redis uses AOF persistence and LRU memory policy in Docker Compose.
- OCR is browser-local and optimized to avoid memory growth.
- STT uses browser speech recognition for low-latency demo runtime. For strict offline STT, replace this layer with Whisper.cpp WASM while preserving the same transcript/context API.
- Backend stores all interview state in Redis using TTL.
- Frontend can recover transcript from backend using Sync Transcript.
