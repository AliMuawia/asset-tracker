# Asset Tracker

A simple warehouse asset tracking app. An operator enters an Asset ID, category and photo; the server records the date/time automatically; all records show on a dashboard.

## Tech Stack
- Frontend: React (Vite)
- Backend: Node.js with Express.js (REST API)
- Database: SQLite (better-sqlite3)
- Image upload: Multer (files stored in `backend/uploads`, path stored in DB)

## Features
- Dashboard with totals and category breakdown
- Add asset (ID, category, photo)
- Automatic timestamp (set by the database)
- Records list with search by Asset ID
- View, edit and delete records
- Responsive layout (works on mobile), dark theme

## How to Run

### 1. Backend
```
cd backend
npm install
node server.js
```
Runs on port 5000.

### 2. Frontend
```
cd frontend
npm install
npm run dev -- --host
```
Open the Local link (http://localhost:5173).

### Access from other devices
Both run on the warehouse computer. Find its IP with `ipconfig` and open `http://<IP>:5173` from any device on the same network.

## API
| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/assets | Create record (form-data: asset_id, category, photo, optional source) |
| GET | /api/assets | List records (`?asset_id=` to search) |
| GET | /api/assets/:id | Get one record |
| PUT | /api/assets/:id | Edit record |
| DELETE | /api/assets/:id | Delete record |

## Automation Ready
The backend is a separate REST API, so an automated system (scanner, camera, sensor) can call `POST /api/assets` with `source=automated` instead of manual entry. The `source` column separates manual and automated records. No frontend change is needed.