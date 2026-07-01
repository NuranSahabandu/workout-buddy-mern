# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Workout Buddy is a MERN stack app where authenticated users can log, view, and delete personal workouts, and manage their profile. The backend is deployed on Render, the frontend on Vercel.

## Development Commands

### Backend (Express + MongoDB)
```bash
cd backend
npm run dev      # nodemon server.js — auto-reloads on change
npm start        # node server.js — production-style start
```

### Frontend (React + Vite)
```bash
cd frontend
npm run dev      # Vite dev server (HMR)
npm run build    # production build
npm run lint     # ESLint
npm run preview  # preview production build locally
```

## Environment Variables

**backend/.env** (see `backend/.env.example`):
- `PORT` — server port (default 4000)
- `MONGO_URI` — MongoDB Atlas connection string
- `SECRET` — JWT signing secret
- `GEMINI_API_KEY` — Google Gemini API key for the chatbot

**frontend/.env**:
- `VITE_API_URL` — backend base URL (e.g. `http://localhost:4000` for local dev, Render URL for production)

## Architecture

### Backend (`backend/`)
- **server.js** — Express app setup, open CORS (`cors()` with no config — all origins allowed), Mongoose connection, route mounting; logs every request path + method; health check at `GET /` returns `{ status: 'OK', message: '...' }`
- **routes/workouts.js** — all routes protected by `requireAuth` middleware; GET/POST on `/api/workouts`, GET/DELETE/PATCH on `/api/workouts/:id`
- **routes/user.js** — `POST /api/user/login` and `POST /api/user/signup` (public); `PATCH /api/user/profile` (protected)
- **routes/chatbot.js** — `POST /api/chatbot` (protected by `requireAuth`); forwards message to `chatWithBot` controller
- **controllers/workoutController.js** — `getWorkouts`, `getWorkout`, `createWorkout`, `deleteWorkout`, `updateWorkout`; all scoped to `req.user._id`; `getWorkouts` sorts by `createdAt: -1` (newest first); `createWorkout` returns `emptyFields` array for client-side validation feedback
- **controllers/userController.js** — `loginUser` (returns `{ email, name, token }`) and `signupUser` (returns `{ email, token }`, no name); `updateProfile` (updates name/email/password, returns `{ email, name }`)
- **controllers/chatbotController.js** — `chatWithBot`; accepts `{ message }` in request body, calls Google Gemini (`gemini-2.5-flash`) via `@google/genai` SDK; system-prompted as "FitBot" — fitness-only replies, ≤150 words, no medical diagnoses, no markdown syntax; requests structured JSON output via `responseMimeType: 'application/json'` + `responseJsonSchema` generated from a `zod` schema (`ChatbotReplySchema`: `{ reply: string, points?: string[] }`), then validates the parsed response with `ChatbotReplySchema.parse()` before returning it; returns `{ reply, points? }` or 500 on error (invalid-schema responses also fall into the 500 path)
- **models/WorkoutModel.js** — `{ title: String, reps: Number, load: Number, user_id: String, timestamps }`
- **models/userModel.js** — `{ email: String (unique), password: String (bcrypt hash), name: String (optional) }`; static methods: `signup`, `login`, `updateProfile`; `updateProfile` requires current password verification when changing email or password
- **middleware/requireauth.js** — verifies JWT from `Authorization: Bearer <token>` header, attaches `req.user`

### Frontend (`frontend/src/`)
- **main.jsx** — mounts app wrapped in `ThemeContextProvider`, `AuthContextProvider`, and `WorkoutsContextProvider` (in that order)
- **App.jsx** — React Router routes; `/`, `/profile`, and `/chatbot` require auth (redirect to `/login`); `/login` and `/signup` redirect to `/` when already logged in
- **context/AuthContext.jsx** — `useReducer`; actions: `LOGIN`, `LOGOUT`, `UPDATE_USER` (merges payload into user); persists user to `localStorage`
- **context/WorkoutContext.jsx** — `useState`; exposes `{ workouts, setWorkouts }` for the workouts list
- **context/ThemeContext.jsx** — `useState`; exposes `{ theme, toggleTheme }`; persists `theme` (`'light'`/`'dark'`) to `localStorage` and sets `data-theme` attribute on `document.documentElement`
- **hooks/useLogin.jsx** — `{ login, isLoading, error }`
- **hooks/useSignup.jsx** — `{ signup, isLoading, error }`
- **hooks/useLogout.jsx** — `{ logout }`; removes `user` from localStorage, dispatches `LOGOUT`, resets workouts to `[]`
- **hooks/useAuthContext.jsx** — safe access to AuthContext; throws if used outside provider
- **hooks/useUpdateProfile.jsx** — `{ updateProfile, isLoading, error, success }`; calls `PATCH /api/user/profile`, dispatches `UPDATE_USER` on success
- **hooks/useTheme.jsx** — safe access to ThemeContext; throws if used outside provider
- **pages/Home.jsx** — fetches all workouts on mount; renders `WorkoutDetails` list and `WorkoutForm`
- **pages/Login.jsx** — email/password form; disables submit while loading
- **pages/Signup.jsx** — mirrors Login
- **pages/Profile.jsx** — form to update name (no password required), email and password (requires current password); clears password fields on success; shows success/error feedback
- **pages/Chatbot.jsx** — FitBot chat UI, routed at `/chatbot` (auth-required) and linked from `Navbar.jsx`; posts `{ message }` to `POST /api/chatbot` with `Authorization: Bearer <token>`; renders the structured `{ reply, points }` response as an intro paragraph plus a bullet list
- **components/Navbar.jsx** — shows display name (or email fallback), "FitBot" link, and "Profile" link when authenticated; shows Login/Signup links when not; includes a theme-toggle button (Material Icons `dark_mode`/`light_mode`) using `useTheme`
- **components/WorkoutDetails.jsx** — displays title, load (kg), reps, relative timestamp via `date-fns`; delete via Material Icons `delete` span; filters deleted workout from local state by `_id`
- **components/WorkoutForm.jsx** — create workout; highlights `emptyFields` from server response; prepends new workout to local list to match server sort order
- **vercel.json** — SPA routing: rewrites all paths to `/` so React Router handles client-side navigation after deploy

### Styling (`frontend/src/index.css`)
- CSS custom properties: `--primary: #1aac83`, `--error: #e7195a`
- Fonts: Poppins (UI) and VT323 loaded from Google Fonts
- `[data-theme="dark"]` selector overrides custom properties for dark mode, toggled via `ThemeContext`/`useTheme`
- Responsive breakpoints:
  - `@media (max-width: 768px)` — collapses home grid to single column, wraps navbar
  - `@media (max-width: 480px)` — reduces font sizes and padding for small phones

### Auth Flow
1. Login returns `{ email, name, token }`; signup returns `{ email, token }` — both stored in `localStorage` as `user`
2. `AuthContext` rehydrates from `localStorage` on app load
3. All protected API calls include `Authorization: Bearer <token>`
4. JWT expires after 3 days
5. Profile updates dispatch `UPDATE_USER` to merge new `{ email, name }` into context and localStorage

### Data Models
- **Workouts**: `{ title: String, load: Number, reps: Number, user_id: String, createdAt, updatedAt }` — all queries scoped to `req.user._id`
- **Users**: `{ email: String, password: String (hashed), name: String (optional) }` — name is a display name shown in Navbar
