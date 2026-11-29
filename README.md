# Adnivo

AI-powered creative production workspace for video and static ads. Product spec: `CLAUDE.md`. Plan and status: `IMPLEMENTATION_PLAN.md`.

## Develop
```bash
cp .env.example .env.local   # then set AUTH_SECRET (openssl rand -base64 32)
npm install
docker compose up -d
npm run db:migrate
npm run dev      # http://localhost:3000
npm run lint && npm run typecheck && npm test && npm run build
```

## Status
- Phase 0: scaffold, design tokens, lint/type/build pass. Env validation, DB and migrations are next.
- Phase 1: marketing site and 14 public pages, with honest placeholder states.
- Phase 2: signup, email verification, login, logout, password reset, onboarding, settings (verification emails are logged to the server console in dev).
- No provider integrations (Google Vids, Canva, payments) are implemented or simulated.
