# rps-battle

Real-time Rock-Paper-Scissors online game.

## Tech Stack

- **Frontend**: Next.js 14, TypeScript, Tailwind CSS
- **Backend**: FastAPI (Python), Motor (async MongoDB)
- **Database**: MongoDB 10.60.184.61:27017
- **Real-time**: SSE (Server-Sent Events) + REST polling fallback
- **Package Manager**: Bun

## Project Structure

```
rps-battle/
├── apps/
│   ├── web/          # Next.js 14 frontend
│   └── api/          # FastAPI backend
├── package.json
└── README.md
```

## Local Development

### Prerequisites
- Bun 1.x
- Python 3.11+
- MongoDB (or use the provided instance at 10.60.184.61:27017)

### Setup

```bash
# Install dependencies
bun install

# Start Next.js frontend
bun run dev

# Start FastAPI backend (separate terminal)
cd apps/api
python -m uvicorn main:app --reload --port 8000
```

### Environment Variables

Create `.env` in `apps/api/`:
```
MONGODB_URL=mongodb://10.60.184.61:27017
MONGODB_DB=rps_battle
```

## Deploy

Deployed on Vercel. Push to GitHub to trigger automatic deployment.
