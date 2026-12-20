# VivaMate AI

VivaMate is a student study companion with a React/Vite frontend, an Express API, MongoDB Atlas/local MongoDB, and optional live AI through OpenRouter.

## Main features

- User sign-up and login with password hashing and JWT-protected API routes.
- User-scoped subjects, practice sets, quiz history, and task records stored in MongoDB.
- Viva question generation and academic chat through OpenRouter. The free router is subject to provider availability and rate limits.
- The study workspace extracts text from PDFs (up to 30 pages), DOCX, and TXT files in the browser, then asks the AI for an explanatory summary, distinct key points, flashcards, MCQs, and viva prompts. When source notes are only question prompts, generation uses the entered subject and topic to provide standard academic explanations rather than repeating the prompt wording. Scanned PDFs use English OCR on up to three pages. Uploaded originals are stored in MongoDB GridFS per signed-in user, with download and delete support; uploads are limited to 10 MB.

## Requirements

- Node.js 20.19+ or 22.12+
- A MongoDB local instance or MongoDB Atlas database
- An OpenRouter API key to enable live AI features

## Environment setup

Create `backend/.env` (copy from `backend/.env.example`) and set:

```env
PORT=5000
JWT_SECRET=a-private-random-secret-at-least-32-characters-long
MONGO_URI=mongodb+srv://USER:PASSWORD@YOUR_CLUSTER.mongodb.net/vivamate-ai
MONGO_SERVER_SELECTION_TIMEOUT_MS=10000
OPENROUTER_API_KEY=your-private-key
OPENROUTER_MODEL=openrouter/free
```

Keep `.env` private and never commit API keys or database credentials.

## Install and run on Windows PowerShell

From the repository root, install dependencies once:

```powershell
npm.cmd --prefix backend ci
npm.cmd --prefix client ci
```

Run the backend and frontend in separate terminals:

```powershell
npm.cmd --prefix backend run dev
```

```powershell
npm.cmd --prefix client run dev
```

Open <http://localhost:5173>. Keep both terminals open. Do not start a second backend if port 5000 is already in use.

## API overview

- `POST /api/ai/chat` — AI assistant (authenticated, per-user rate limited)
- `POST /api/ai/viva-questions` — generate questions (authenticated, per-user rate limited)
- `POST /api/ai/study-material` — generate source-grounded material (authenticated, per-user rate limited)
- `/api/subjects` — user-scoped subject CRUD
- `/api/practice-sets` — persist generated sets for the signed-in user
- `/api/quiz-history` — persist and retrieve quiz attempts

AI rate limiting is currently in-memory per backend process. For a public deployment, use a shared rate-limit store and review authentication/token storage, monitoring, backups, and provider-cost controls.
