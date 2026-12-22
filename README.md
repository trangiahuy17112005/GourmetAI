# GourmetAI — AI-Powered Recipe Generator

GourmetAI is a full-stack recipe and kitchen management web. Generate recipes from ingredients with Google Gemini, manage a pantry, plan weekly meals, build shopping lists, and connect with other home cooks and chat realtime with them.

---

## ✨ Features

### 1. AI Recipe Generator
- Generate recipes from ingredients using Google Gemini.
- Choose cuisine, dietary restrictions, servings, and cooking time.
- Get instructions, nutrition estimates, and cooking tips.
- Use ingredients from your pantry or enter them manually.

### 2. Smart Pantry
- Track pantry ingredients and quantities.
- See expiry information and reminders for ingredients nearing expiry.

### 3. Weekly Meal Planner
- Add recipes to a weekly calendar and organize planned meals.
- Drag and drop recipes to arrange the plan.

### 4. Shopping List
- Generate a combined grocery list from planned meals.
- Add items, update quantities, and mark items as purchased.

### 5. Community
- Share recipes with other home cooks.
- Connect with cooks, browse community posts, and save recipes.

### 6. Communication
- Chat privately with connected home cooks.
- See typing indicators and receive new-message notifications in real time.
- Socket.IO provides live chat updates.

### 7. Secure by design
- Helmet sets HTTP security headers.
- CORS allows requests only from configured frontend origins.
- JWT access and refresh token sessions.
- Passwords are hashed with bcrypt.
- Optional Google and GitHub sign-in.
- Password reset and protected user data.


---

## 🛠️ Tech Stack

### **Frontend**

- **Framework**: React 19 + Vite 7
- **Language**: JavaScript (ES modules)
- **Styling**: Tailwind CSS 4, Lucide React
- **Routing & UI**: React Router 7, React Hot Toast
- **API & Realtime**: Axios, Socket.IO Client

### **Backend**

- **Framework**: Node.js + Express 5
- **Language**: JavaScript (ES modules)
- **Database**: PostgreSQL
- **AI Integration**: Google Gemini (`@google/genai`)
- **Security & Auth**: Helmet, CORS, rate limiting, JWT, bcryptjs, Google/GitHub OAuth
- **Media & Communication**: Socket.IO
- **Email**: Gmail API, Nodemailer SMTP fallback

---

## 📁 Repository Structure

```text
Recipe-Generator/
├── backend/                       # Node.js / Express REST API Server
│   ├── config/                    # Database (PostgreSQL) & application configurations
│   ├── controllers/               # API request handlers
│   ├── middleware/                # Auth, validation & security middlewares
│   │   └── schemas/               # Request validation schemas
│   ├── migrations/                # SQL schemas & incremental migrations
│   ├── models/                    # Database access & domain models
│   ├── routes/                    # Express API route definitions
│   ├── services/                  # Business logic & external integrations
│   │   ├── auth/                  # Authentication & token services
│   │   ├── email/                 # Email delivery services
│   │   └── oauth/                 # Google & GitHub OAuth services
│   ├── utils/                     # AI (Gemini), pantry & shared utilities
│   ├── migrate.js                 # Base database schema migration script
│   ├── server.js                  # Express & HTTP server entry point
│   ├── socket.js                  # Socket.IO server configuration
│   └── socketState.js             # Shared Socket.IO instance state
├── frontend/                      # React 19 + Vite Client Application
│   ├── public/                    # Static public assets
│   └── src/
│       ├── components/            # Reusable UI components
│       ├── context/               # Authentication Context provider
│       ├── data/                  # Landing-page sample data
│       ├── hooks/                 # Custom React hooks
│       ├── pages/                 # Application views & page components
│       ├── services/              # Axios API, community & Socket.IO clients
│       ├── utils/                 # Frontend helper utilities
│       ├── App.jsx                # Application Router & Context tree
│       └── main.jsx               # Client entry point                 # Root workspace scripts
└── README.md                      # Technical project documentation
```

---

## 📋 Prerequisites

- **Node.js** 20.19 or later
- **npm**
- **PostgreSQL** database
- **Google Gemini API key** for AI recipe generation

---

## 🚀 Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/HUYTG17/Recipe-Generator.git
cd Recipe-Generator
```

### 2. Install dependencies

```bash
npm install --prefix backend
npm install --prefix frontend
```

### 3. Configure environment variables

Create environment files from the examples.

**PowerShell (Windows):**

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

**Bash (macOS/Linux):**

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

## Environment Configuration

Create separate `.env` files inside `backend/` and `frontend/` based on the configurations below.

### Backend (`backend/.env`)

```env
# Server Configuration
PORT=5001
NODE_ENV=development

BACKEND_URL=http://localhost:5001

DATABASE_URL=postgresql://your_user:your_password@your_host.neon.tech/your_database?sslmode=require

JWT_SECRET=your_jwt_secret_key_here_minimum_32_characters

GEMINI_API_KEY=your_gemini_api_key_here

GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your_google_client_secret
GMAIL_REFRESH_TOKEN=your_gmail_refresh_token
GMAIL_USER=your_email@gmail.com

GITHUB_CLIENT_ID=your_github_client_id
GITHUB_CLIENT_SECRET=your_github_client_secret

EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_16_character_app_password
EMAIL_FROM=GourmetAI <your_email@gmail.com>

# Frontend URL & CORS
FRONTEND_URL=http://localhost:5173
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:5174
```

### 4. Create the database schema

Ensure PostgreSQL is running and `DATABASE_URL` is configured, then run from the `backend` directory:

```bash
cd backend
node migrate.js
npm run migrate:community
npm run migrate:phase2
npm run migrate:phase2:realtime
npm run migrate:presence
```

These commands create the base schema and apply the community, messaging, realtime, and presence migrations.

### 5. Start the application

Run the backend in one terminal:

```bash
cd backend
npm run dev
```

Run the frontend in another terminal:

```bash
cd frontend
npm run dev
```

The backend defaults to `http://localhost:5001`; Vite prints the frontend URL when it starts (typically `http://localhost:5173`).

---

## 🧪 Scripts

### Backend (`backend/`)

| Command | Description |
|---|---|
| `npm run dev` | Start the development server with Nodemon |
| `npm start` | Start the production server |
| `npm test` | Run backend tests with Vitest |
| `npm run seed:community` | Seed community sample data |

### Frontend (`frontend/`)

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run build` | Create a production build |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint |

---

