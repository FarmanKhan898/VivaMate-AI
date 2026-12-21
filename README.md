# VivaMate-AI

An AI-powered study companion for students. It combines a React frontend with a Node.js/Express backend and MongoDB to help manage courses, tasks, quizzes, mock vivas, and documents — all behind a secure JWT-authenticated account.

---

## How It Works

### Architecture

```
client/          React 19 + Vite (runs on http://localhost:5173)
backend/         Express + Mongoose (runs on http://localhost:5000)
MongoDB          Local or remote database (default: mongodb://localhost:27017/vivamate-ai)
```

The login and signup forms use `client/src/services/authService.js`; authenticated data uses the centralized `client/src/services/api.js`. During local development, Vite proxies `/api` to port 5000. The backend exposes authentication, profile, subjects, tasks, quiz history and sets, flashcard decks, persistent conversations, health, AI chat, practice-set generation, answer evaluation, document-grounded questions, and notes-to-study-material routes. Uploaded document files and extracted text remain browser-local in IndexedDB; PDF, DOCX, and TXT text is extracted before AI use. Generated flashcard decks, quiz sets, and conversations are stored in MongoDB with user ownership. Groq is called from the backend through `backend/services/groqService.js`. Set `GROQ_API_KEY` in the backend environment; never put it in the frontend or a `VITE_` variable. Set `CORS_ORIGINS` to comma-separated exact frontend origins for a separately hosted frontend.

### Authentication Flow

1. User signs up or logs in at `/signup` or `/login`.
2. Backend hashes the password with bcryptjs, stores the user in MongoDB, and returns a JWT.
3. The JWT is saved client-side and attached to all subsequent API requests.
4. Protected routes (`/dashboard`, `/courses`, etc.) are wrapped in `ProtectedRoute` — unauthenticated users are redirected to `/login`.

### Features & Pages

| Page | Route | What it does |
|---|---|---|
| Home | `/` | Landing page |
| Dashboard | `/dashboard` | Overview of activity and stats |
| Courses | `/courses` | Add and manage subjects (Beginner / Intermediate / Advanced) |
| Documents | `/documents` | Upload and view study documents |
| Tasks | `/tasks` | Create tasks with title, course, due date, priority, and status |
| Quizzes | `/quizzes` | Take AI-generated quizzes and mock vivas |
| History | `/history` | View past quiz and viva attempts with scores |
| Assistant | `/assistant` | AI chat assistant for study help |
| Profile | `/profile` | View and update account details |

### Data Models

- **User** — name, email, hashed password
- **Subject** — linked to a user; name, description, level
- **Task** — title, course, description, due date, priority (Low/Medium/High), status (Pending/Completed)
- **QuizAttempt** — subject, activity type (Quiz or Mock Viva), overall score, per-question answers and scores
- **FlashcardDeck** — user-owned deck name, subject, topic, and flashcards
- **QuizSet** — user-owned generated practice questions
- **Conversation** — user-owned assistant messages

---

## Setup

### Prerequisites

- Node.js 20.19+ or 22.12+ (or let the launcher download it automatically)
- MongoDB running locally, or a MongoDB Atlas connection string

### Environment Variables

Copy `backend/.env.example` to `backend/.env`, set `MONGODB_URI` to your Atlas connection string (or a local MongoDB URI for local development), and replace the sample `JWT_SECRET` with a private random secret of at least 32 characters. Keep the URI private and never commit `backend/.env`:

```
PORT=5000
CORS_ORIGINS=https://your-frontend.example
JWT_SECRET=replace-with-a-private-random-secret-at-least-32-characters-long
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-host>/vivamate-ai?retryWrites=true&w=majority
MONGODB_DB_NAME=vivamate-ai
MONGO_SERVER_SELECTION_TIMEOUT_MS=10000
GROQ_API_KEY=your-groq-api-key
GROQ_MODEL=openai/gpt-oss-120b
GROQ_BASE_URL=https://api.groq.com/openai/v1
```

---

## Run the Project

### One-click launcher (downloads Node.js automatically if missing)

**Windows** — double-click `run-project.bat`

**macOS / Linux:**
```bash
chmod +x run-project.sh
./run-project.sh
```

### Manual

Install dependencies once:
```bash
npm --prefix backend install
npm --prefix client install
```

Start both services in separate terminals:
```bash
npm --prefix backend run dev
npm --prefix client run dev -- --host 0.0.0.0
```

The app is available at **http://localhost:5173**

### Checks

```bash
npm --prefix backend test
npm --prefix client run lint
npm --prefix client run build
```

The backend tests cover Groq service configuration, structured requests, and provider rate-limit errors. Live AI checks require a valid Groq key; database workflows require a reachable MongoDB instance.

## Deployment

1. Create a MongoDB Atlas cluster and database user. Allow the backend host to connect, then copy the Atlas connection string into the backend's `MONGODB_URI` environment variable.
2. Deploy `backend/` to a Node.js host such as Render or Railway. Set `MONGODB_URI`, a private random `JWT_SECRET` (at least 32 characters), `GROQ_API_KEY`, `GROQ_MODEL=openai/gpt-oss-120b`, `GROQ_BASE_URL=https://api.groq.com/openai/v1`, `PORT` (provided by the host), and `CORS_ORIGINS` to the final frontend origin. The backend loads `backend/.env` locally; production hosts should use their private environment-variable settings.
3. Deploy `client/` to Vercel or another static host. Set `VITE_API_BASE_URL` to the deployed API base ending in `/api` (for example, `https://api.example.com/api`). Configure the host to serve `index.html` for React Router paths.
4. Add the final frontend origin to backend `CORS_ORIGINS`, redeploy the backend, and confirm `/api/health` reports the database connected. Never put `GROQ_API_KEY`, `JWT_SECRET`, or `MONGODB_URI` in frontend settings.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, React Router 7, Vite, fetch API |
| Backend | Node.js, Express 4, Mongoose 8 |
| Database | MongoDB |
| Auth | JWT (jsonwebtoken), bcryptjs |
| Linting | oxlint |
