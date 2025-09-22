# Server (MongoDB) for PRONAK TMS


This server now uses MongoDB for persistence. It accepts the same `tms_...` backup format used by the frontend localStorage.

Prerequisites
- Node.js
- MongoDB running locally (default: mongodb://localhost:27017/pronak_tms)

Quick start

1. Install server deps (from project root):

```powershell
cd server
npm install
```

2. Ensure MongoDB is running locally. You can use Docker or install MongoDB Community Edition:

```powershell
# Example Docker command
docker run -d -p 27017:27017 --name mongo mongo:latest
```

3. (Optional) Create a `.env` file in `server/` to override `MONGO_URL`:

```
MONGO_URL=mongodb://localhost:27017/pronak_tms
PORT=4000
```

4. Start the server:

```powershell
npm start
```

5. To import an existing localStorage backup JSON (format the app uses under `tms_` keys), place it at `server/data/backup.json` and run:

```powershell
npm run import-backup
```

6. Health and counts endpoints available after start:

- GET /health
- POST /api/backup (accepts full backup JSON)
- GET /api/counts

Data is persisted in MongoDB collections (not in server/data/db.json).
