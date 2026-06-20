# SplitSmart AI — Frontend

Production-ready React + Vite frontend for the MERN AI Expense Splitter.

## Stack
- React 18 + Vite (JavaScript / JSX only)
- Tailwind CSS (dark mode via `class`)
- React Router DOM v6
- Axios + JWT interceptors
- Framer Motion (page transitions, micro-interactions)
- Recharts (line / pie / bar)
- Context API (Auth + Theme handled in app)

## Run
```bash
npm install
cp .env.example .env   # set VITE_API_URL to your backend, default http://localhost:5000/api
npm run dev
```

## Backend
This frontend is wired to the Express/MongoDB backend in `expense-splitter-day2.zip`:
- `POST /api/auth/register` · `POST /api/auth/login` · `GET /api/auth/profile`
- `GET/POST /api/groups` · `GET /api/groups/:id` · `POST /api/groups/:id/add-member`
- `POST /api/expenses` · `GET /api/expenses/group/:id` · `GET /api/expenses/group/:id/balances`

JWT token is stored in `localStorage` and attached via Axios request interceptor.
A 401 response auto-logs the user out.
