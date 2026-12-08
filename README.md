# NOVA AI – Your Personal AI Learning & Career Assistant

A complete, production-ready, full-stack AI learning, career preparation, and productivity platform built for engineering students, developers, and job seekers. Built with **React (Vite)**, **Tailwind CSS**, **Recharts**, **Node.js**, **Express.js**, **MongoDB**, **JWT Authentication**, and the **Official OpenAI Node.js SDK (Responses API)**.

---

## Features

### Personalized AI Learning & Career Dashboard (`/`)
- **Personalized Header**: Dynamic greeting with the authenticated user's name, current date, quick search across modules & activity, real-time learning alerts, theme toggle, and profile avatar.
- **Real Overview Statistics**: Four live MongoDB-computed cards—**Learning Progress**, **DSA Practice**, **Quiz Performance**, and **Interview Preparation** (zero hardcoded dummy numbers).
- **Interactive Learning Analytics (Recharts)**: Time-range filters (`Last 7 days`, `Last 30 days`, `Last 3 months`) for Learning Activity, DSA Practice Progress, Quiz Performance Trend, Subject-wise Performance, and Learning Time Distribution, with proper empty states.
- **Recommended for You**: AI-generated personalized study and practice recommendations powered by the OpenAI Responses API using your actual quiz, DSA, roadmap, and interview history.
- **Topics You Need to Improve**: Automatic weak-topic detection derived strictly from recorded quiz accuracy (<75%) and incomplete DSA practice.
- **My Learning Journey & Daily Goals**: Interactive customizable 7-stage placement roadmap and daily DSA/study-time target checklist persisted in MongoDB.
- **Quick Access & Recent Activity**: One-click cards to all 8 AI/learning modules and live timestamped activity feed.

### Core AI Workspace & Specialized Tools
- **AI Chat (`/chat`)**: Streaming multi-turn ChatGPT-style interface via the OpenAI Responses API (`openai.responses.create`), Stop Generation (`AbortController`), Regenerate, Copy, Delete message, Clear/Rename/Search history, and `.md`/`.txt` export.
- **Coding Assistant (`/tools/code`)**: Java, Python, C, C++, JavaScript, HTML, CSS, SQL, React, Node.js; Generate, Explain Line-by-Line, Debug, Optimize, DSA (Brute → Optimal + Complexity), Coding Interview Questions, Language Conversion, and **Download code**.
- **Study Assistant (`/tools/study`)**: Simple explanations, Short/Detailed Notes, Chapter Summaries, Examples, MCQs, Quizzes, Flashcards, and Revision Sheets across Java, DBMS, OS, CN, DSA, and IoT with Beginner/Intermediate/Advanced difficulty and **Save to Knowledge Base**.
- **Placement Assistant (`/tools/interview`) & Mock Interview Room (`/mock-interview`)**: Practice HR, Technical, Coding, Behavioral, and Company rounds, evaluate answers, and complete live scored mock interviews persisted in MongoDB.
- **Resume Analyzer (`/tools/resume`)**: Upload PDF/TXT resumes or paste text for ATS readiness review, keyword gaps, and bullet improvements.
- **Quiz Center (`/quiz`)**: Generate 5 or 10 AI MCQs on any CS subject/topic, take timed quizzes, receive server-graded explanations, and track accuracy trends.
- **Document Assistant (`/tools/documents`)**: Upload PDF, TXT, MD, CSV, or JSON files (up to 5 MB) for secure backend text extraction (`multer` + `pdf-parse`) and grounded Q&A.
- **Learning Roadmap (`/roadmap`)**, **DSA Progress Tracker (`/dsa`)**, **Knowledge Base (`/knowledge`)**, **Text Summarizer (`/tools/summarize`)**, and **Settings (`/settings`)**.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, JavaScript, Tailwind CSS, Recharts, React Router DOM, Axios, Lucide React, `react-markdown`, `remark-gfm`, `react-syntax-highlighter` |
| **Backend** | Node.js, Express.js, Official OpenAI Node.js SDK (`openai` Responses API), `multer`, `pdf-parse`, `express-rate-limit`, `helmet`, `cors` |
| **Database** | MongoDB / MongoDB Atlas, Mongoose |
| **Auth** | JSON Web Tokens (`jsonwebtoken`), `bcryptjs` |

---

## Folder Structure

```text
MiniChatBot/
├── backend/
│   ├── config/db.js
│   ├── controllers/
│   │   ├── aiToolsController.js
│   │   ├── authController.js
│   │   ├── chatController.js
│   │   ├── conversationController.js
│   │   ├── dashboardController.js
│   │   ├── learningController.js
│   │   └── settingsController.js
│   ├── middleware/
│   ├── models/
│   │   ├── Conversation.js
│   │   ├── DailyGoal.js
│   │   ├── DsaProblem.js
│   │   ├── InterviewSession.js
│   │   ├── KnowledgeNote.js
│   │   ├── LearningRoadmap.js
│   │   ├── Message.js
│   │   ├── QuizAttempt.js
│   │   ├── Settings.js
│   │   └── User.js
│   ├── routes/
│   ├── services/
│   ├── utils/
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   └── package.json
├── .gitignore
└── README.md
```

---

## Installation & Setup

### 1. Install Dependencies
```bash
cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure Environment Variables (`backend/.env`)
Copy `backend/.env.example` to `backend/.env`:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/nova_ai
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRES_IN=7d
OPENAI_API_KEY=sk-your-openai-api-key-here
OPENAI_MODEL=gpt-4o-mini
CLIENT_URL=http://localhost:5173
```

### 3. Run Frontend & Backend Locally
```bash
# Terminal 1 — Backend (http://localhost:5000)
cd backend
npm run dev

# Terminal 2 — Frontend (http://localhost:5173)
cd frontend
npm run dev
```

---

## API Endpoints

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register user & return JWT
- `POST /api/auth/login` — Authenticate & return JWT
- `GET /api/auth/me` — Get current user profile

### Dashboard & Learning (`/api/dashboard`, `/api/learning`)
- `GET /api/dashboard/overview?range=7d|30d|90d` — Real DB stats, Recharts analytics, weak topics, recent activity
- `GET /api/dashboard/recommendations` — Personalized AI recommendations from user history
- `GET /api/dashboard/roadmap` & `PUT /api/dashboard/roadmap` — Fetch/update customizable learning roadmap
- `GET /api/dashboard/goals` & `PUT /api/dashboard/goals` — Fetch/update daily goals & tasks
- `GET/POST/PUT/DELETE /api/learning/dsa` — DSA problem tracker CRUD
- `GET /api/learning/quiz`, `POST /api/learning/quiz/generate`, `POST /api/learning/quiz/submit` — AI Quiz Center
- `GET /api/learning/interviews`, `POST /api/learning/interviews/complete` — Mock interview scoring & history
- `GET/POST/PUT/DELETE /api/learning/notes` — Knowledge Base CRUD

### Chat, Conversations, AI Tools & Settings
- `POST /api/chat`, `POST /api/chat/regenerate`
- `GET/POST /api/conversations`, `GET/PUT/DELETE /api/conversations/:id`, `DELETE /api/conversations/:id/messages/:messageId`
- `POST /api/ai/code`, `POST /api/ai/study`, `POST /api/ai/interview`, `POST /api/ai/summarize`, `POST /api/ai/document-question`, `POST /api/ai/resume`
- `GET/PUT /api/settings`

---

## Deployment (GitHub + Render + Vercel + MongoDB Atlas)

1. **MongoDB Atlas**: Create a cluster and paste your `mongodb+srv://...` connection string into `MONGODB_URI`.
2. **Backend (Render)**: Deploy `backend/` (`npm install` / `npm start`) with `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `OPENAI_API_KEY`, `OPENAI_MODEL`, and `CLIENT_URL=https://<your-vercel-app>.vercel.app`.
3. **Frontend (Vercel)**: Deploy `frontend/` (`npm run build`, output `dist`) with `VITE_API_URL=https://<your-render-backend>.onrender.com/api`.
