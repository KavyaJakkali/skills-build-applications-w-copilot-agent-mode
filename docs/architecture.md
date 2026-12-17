# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Add a shared API client in octofit-tracker/frontend/src/ that calls relative /api paths. Build routed views for activities, teams, leaderboard and workout suggestions. Each view shows loading, empty and error states, and errors use role="alert".
- Logic tier decision: Implement the Express and TypeScript routes in octofit-tracker/backend/src/ under /api/* on port 8000. Invalid input returns 4xx instead of the current 501.
- Data tier decision: Complete the Mongoose models in octofit-tracker/backend/src/models/ with required fields and validation for users, teams, activities and workouts. Make seed.ts idempotent with representative data. MongoDB runs on port 27017.
- Activity tracking approach: Validate required references, type, minutes, points and date. Reject invalid input with 4xx.
- Team management approach: Require a team name and mascot, and default members to an empty list. Reject a missing name with 4xx.
Leaderboard approach: Aggregate team point totals from valid activity data, so it no longer returns an empty list.
- Workout suggestions approach: Recommend workouts from activity patterns, with a matching reason for each suggestion. The frontend requests suggestions for the seeded user.
- Implementation order: data models and seed, then activities and teams routes, then leaderboard and workout suggestions, then the frontend API client and views.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: npm run test:data --prefix octofit-tracker/backend. Baseline: 4 of 5 tests fail in data.contract.test.ts. The models are missing required fields and validation for users, teams, activities and workouts.
- API command: npm run test:api --prefix octofit-tracker/backend. Baseline: 4 of 4 tests fail in api.contract.test.ts. Activities return 501 instead of 4xx, team creation mishandles a missing name, the leaderboard returns an empty list, and workout suggestions are incomplete.
- Frontend command: npm test --prefix octofit-tracker/frontend. Baseline: 15 of 15 tests fail in app.contract.test.tsx. Every route shows the "Implementation pending" placeholder, so the empty-state and role="alert" checks fail.
- Backend build command: npm run build --prefix octofit-tracker/backend
- Frontend build command: npm run build --prefix octofit-tracker/frontend
Verification order after each stage: data tests, then API tests, then frontend tests, then both builds.