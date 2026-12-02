# Capycoin app

The Capycoin app for parents and kids: one Expo (React Native) codebase for the web, Android and iOS. The web comes first; see [docs/frontend-plan.md](../docs/frontend-plan.md) for the stack, the rules for components and the steps.

## Run it locally

From the repo root, with the backend running (`make be-db-up`, `make be-migrate`, `make be-dev`):

```bash
make fe-install      # npm install
make be-seed         # optional: a demo household (logins printed at the end)
make fe-dev          # web app on http://localhost:8081
```

Login codes are printed by the backend's console email backend. The demo parents log in with a password from the Username tab.

## Checks

```bash
make fe-lint         # ESLint and the TypeScript check
make fe-test         # Jest
make fe-e2e          # Playwright, against the local backend and web app
make fe-api-types    # regenerate src/api/schema.d.ts after a backend change
```

The API address comes from `EXPO_PUBLIC_API_URL` (default `http://localhost:8000`).
