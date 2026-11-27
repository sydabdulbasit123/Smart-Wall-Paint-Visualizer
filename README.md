# WallStudio - Smart Wall Paint Visualizer

Upload a room photo, select wall areas, try paint colours or patterns and compare before / after.
MERN stack (React instead of Angular, as allowed by the PRD): React 19 + Vite + Tailwind 4 + Redux Toolkit, Node/Express 5, MongoDB, ImageKit, JWT cookie auth. Wall selection uses a built-in flood fill on HTML5 Canvas (no OpenCV download needed).

## Features
- **Users:** register/login, upload JPG/PNG room photos, click / pencil / eraser / polygon wall selection, colours and patterns, finish (matte/satin/glossy), opacity, brightness, dual-tone walls, undo, before/after, multiple saved design trials per room, download, favourites, feedback, in-app How to Use.
- **Admin:** KPI dashboard (users, room images, designs, average session time, ratings, top colours), colour and pattern management, users and recent designs, system settings (registration, max designs, disclaimer).

## Run locally
```bash
cd server && cp .env.example .env && npm install
npm run seed:colors                      # load the default palette into MongoDB
npm run make-admin -- you@example.com    # after registering that account in the app
npm run dev                              # http://localhost:8000

cd client && cp .env.example .env && npm install && npm run dev   # http://localhost:5173
```
Log in with the admin account and open **Admin Panel** from the sidebar.

## Environment
server/.env: `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`, `NODE_ENV`, `IMAGEKIT_PUBLIC_KEY`, `IMAGEKIT_PRIVATE_KEY`, `IMAGEKIT_URL_ENDPOINT`, `PORT`
client/.env: `VITE_API_URL` (for example `https://your-api.onrender.com/api`)

## Deploy
- API (Render / Railway / AWS): root `server`, start `npm start`, set `NODE_ENV=production` and `CLIENT_URL`.
- Client (Vercel / Netlify): root `client`, build `npm run build`, output `dist`, set `VITE_API_URL`. `vercel.json` handles SPA routing.
- After deploying, run `npm run seed:colors` and `npm run make-admin -- email` against the production database.

API reference: see `API.md`.
