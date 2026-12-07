# Installation Guide

1. Ensure **Node.js 18+** (tested on Node 24) and **npm** are installed.
2. Install dependencies: `npm run install:all`.
3. Configure `backend/.env` and `frontend/.env` from their `.env.example` templates.
4. Start MongoDB locally (or set `USE_MEMORY_DB=true` in `backend/.env` for development without a local `mongod` service).
5. Seed the database: `npm run seed`.
6. Start both servers: `npm run dev`.
