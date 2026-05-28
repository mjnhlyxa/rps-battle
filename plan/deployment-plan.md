# rps-battle — Deployment Plan

> **C4 Level**: 2+3 — Deployment & Infrastructure

## 1. Deployment Architecture

```
GitHub (mjnhlyxa/rps-battle)
       │
       │ push to main
       ▼
   GitHub Actions CI
   - lint
   - type check
   - test
       │
       ▼
   Vercel (auto-deploy)
   ┌─────────────────────────────────────┐
   │  apps/web — Next.js 14              │
   │  - Static pages                     │
   │  - Client-side game pages           │
   │  - Hosted at: rps-battle.vercel.app │
   └─────────────────────────────────────┘
   ┌─────────────────────────────────────┐
   │  apps/api — FastAPI                 │
   │  - SSE endpoints (/api/games/*/stream) │
   │  - REST API endpoints               │
   │  - Hosted at: rps-battle.vercel.app │
   └─────────────────────────────────────┘
              │
              ▼
   MongoDB 10.60.184.61:27017
   - Database: rps_battle
```

## 2. Vercel Configuration

### 2.1 vercel.json
```json
{
  "builds": [
    {
      "src": "apps/web/**",
      "use": "@vercel/next"
    },
    {
      "src": "apps/api/**/*.py",
      "use": "@vercel/python"
    }
  ],
  "routes": [
    { "src": "/api/(.*)", "dest": "apps/api/main.py" },
    { "src": "/(.*)", "dest": "apps/web/$1" }
  ],
  "env": {
    "MONGODB_URL": "@MONGODB_URL",
    "MONGODB_DB": "@MONGODB_DB"
  }
}
```

## 3. Environment Variables

### 3.1 Vercel Project Settings
| Variable | Value | Description |
|----------|-------|-------------|
| MONGODB_URL | `mongodb://10.60.184.61:27017` | MongoDB connection string |
| MONGODB_DB | `rps_battle` | Database name |

### 3.2 .env.example (local development)
```
MONGODB_URL=mongodb://10.60.184.61:27017
MONGODB_DB=rps_battle
```

## 4. GitHub Repository

- **Owner**: mjnhlyxa
- **Repo**: rps-battle
- **Default branch**: main
- **Protected**: main requires PR reviews

### 4.1 GitHub Actions CI
```yaml
# .github/workflows/ci.yml
name: CI
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: oven-sh/setup-bun@v1
      - run: bun install
      - run: bun run lint
      - run: bun run type-check
```

## 5. MongoDB Setup

- **Host**: 10.60.184.61:27017
- **Database**: rps_battle (created on first connection)
- **Collections**: rooms, games
- **Indexes**: Created on app startup via migration script

## 6. Local Development

### 6.1 Prerequisites
- Bun 1.x
- Python 3.11+ (for FastAPI)
- MongoDB instance accessible

### 6.2 Running Locally
```bash
# Install dependencies
bun install

# Start Next.js frontend (dev)
bun --filter web dev

# Start FastAPI backend (separate terminal)
cd apps/api
python -m uvicorn main:app --reload --port 8000

# Or run both via turbo
bun run dev
```

## 7. Deployment Checklist

- [ ] Push codebase to GitHub mjnhlyxa/rps-battle
- [ ] Import project in Vercel
- [ ] Configure environment variables in Vercel
- [ ] Configure custom domain (optional)
- [ ] Set up MongoDB indexes
- [ ] Verify SSE connectivity
- [ ] Test end-to-end gameplay
- [ ] Set up monitoring (Vercel Analytics)
