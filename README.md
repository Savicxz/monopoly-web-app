# HybridMonopoly

HybridMonopoly is an online, turn-based board game inspired by Monopoly. It is designed to be:

- Cross-platform - Web (browser) + Mobile (iOS/Android via Expo)
- Realtime - Socket-based turns and board updates
- Developer-friendly - TypeScript end-to-end, shared game logic, clean architecture

---

## 1. Tech Stack

### Language
- TypeScript (strict)

### Frontend
- Mobile: React Native + Expo
- Web: Next.js (React)

### Backend
- Node.js + NestJS
- Socket.io (WebSockets) for realtime gameplay
- Prisma ORM
- PostgreSQL (primary data store)
- Optional Redis for ephemeral game state / caching

### Tooling
- Monorepo with shared packages
- pnpm or yarn workspaces
- ESLint + Prettier
- Jest / Vitest for tests

---

## 2. Monorepo Structure

Planned structure:

```text
/HybridMonopoly
  /apps
    /mobile        # React Native + Expo app (iOS/Android)
    /web           # Next.js web app
    /server        # NestJS backend API + Socket.io gateway
  /packages
    /game-logic    # Pure TS game rules, Monopoly-style engine
    /shared-types  # Shared TypeScript types (DTOs, GameState, etc.)
    /ui            # (Optional) Shared UI components
  package.json
  pnpm-workspace.yaml (or yarn workspaces config)
  tsconfig.base.json
  .eslintrc
  .prettierrc
  README.md
```

---

## 3. Core Domain Model (High-Level)

These are the main entities the game uses. The Prisma schema should be generated from this.

### User
- id: string (UUID)
- email: string
- username: string
- passwordHash: string (or external auth integration)
- createdAt: Date
- updatedAt: Date

### Game
- id: string (UUID)
- code: string (short room code, e.g. 4-6 chars)
- status: `waiting` | `in_progress` | `finished`
- createdByUserId: string
- currentTurnPlayerId: string | null (ref to PlayerInGame)
- turnNumber: number
- maxPlayers: number (e.g. 4)
- createdAt: Date
- updatedAt: Date

### PlayerInGame (per-game state for each user)
- id: string (UUID)
- gameId: string
- userId: string
- orderIndex: number (turn order)
- money: number
- position: number (board index)
- isBankrupt: boolean
- inJail: boolean
- jailTurnsRemaining: number
- createdAt: Date
- updatedAt: Date

### Property (canonical board definition; seeded once)
- id: string (UUID)
- boardIndex: number (0..N-1 around the board)
- name: string
- colorGroup: string | null
- basePrice: number | null
- baseRent: number | null
- rentWithHouses: number[] (e.g. [r1, r2, r3, r4, hotel])
- housePrice: number | null
- type: `property` | `tax` | `chance` | `community_chest` | `go` | `jail` | `go_to_jail` | `free_parking` | `utility` | `railroad` | `start`
- createdAt: Date
- updatedAt: Date

### PropertyOwnership
- id: string
- gameId: string
- propertyId: string
- playerInGameId: string
- houses: number
- mortgaged: boolean

### Move / GameEvent (history of what happened)
- id: string
- gameId: string
- playerInGameId: string | null (system events allowed)
- type: `roll_dice` | `buy_property` | `pay_rent` | `receive_money` | `end_turn` | `go_to_jail` | `draw_card` | `build_house` | `mortgage` | `unmortgage` | `bankrupt` | `start_game` | `join_game` | `leave_game`
- payload: Json (details like dice, amounts, from/to players)
- createdAt: Date

### Card (Chance / Community Chest)
- id: string
- deck: `chance` | `community_chest`
- description: string
- effectType: `move_to_tile` | `pay_bank` | `receive_from_bank` | `pay_players` | `receive_from_players` | `jail_free` | `go_to_jail` | `move_relative` | `repair_houses` | `other`
- effectPayload: Json (config for effect)

### GameCardState (state of decks in each game)
- id: string
- gameId: string
- cardId: string
- deck: `chance` | `community_chest`
- orderIndex: number
- used: boolean

---

## 4. Game State Shape (Shared DTO)

This is the shape the backend returns and clients consume. The `GameState` type should live in `/packages/shared-types` so both backend and frontend can import it.

```ts
export type GameState = {
  game: {
    id: string;
    code: string;
    status: 'waiting' | 'in_progress' | 'finished';
    currentTurnPlayerId: string | null;
    turnNumber: number;
  };
  players: Array<{
    id: string; // PlayerInGame id
    userId: string;
    username: string;
    orderIndex: number;
    money: number;
    position: number;
    isBankrupt: boolean;
    inJail: boolean;
    jailTurnsRemaining: number;
  }>;
  properties: Array<{
    id: string;
    boardIndex: number;
    name: string;
    colorGroup: string | null;
    basePrice: number | null;
    baseRent: number | null;
    rentWithHouses: number[];
    housePrice: number | null;
    type: string;
  }>;
  ownerships: Array<{
    id: string;
    propertyId: string;
    playerInGameId: string;
    houses: number;
    mortgaged: boolean;
  }>;
  lastEvent: {
    id: string;
    type: string;
    payload: any;
    createdAt: string;
    playerInGameId: string | null;
  } | null;
};
```

---

## 5. Backend API (REST + WebSockets)

### 5.1 Auth Endpoints (Base: `/api/auth`)
- POST `/register` - body `{ email, username, password }`; returns `{ user, token }`
- POST `/login` - body `{ emailOrUsername, password }`; returns `{ user, token }`
- GET `/me` - bearer auth; returns `{ user }`

### 5.2 Game REST Endpoints (Base: `/api/games`)
- POST `/games` - auth required; body `{ maxPlayers?: number }`; creates new game with unique code
- POST `/games/join` - auth required; body `{ code: string }`; joins waiting game if not full
- GET `/games/:id` - returns full game state/DTO
- GET `/games/:id/history` - returns ordered moves/events for a game
- GET `/my/games` - lists games the current user participated in

### 5.3 Socket.io Events (namespace `/`, room `game:{gameId}`)
Client to server:
- `game:join` - payload `{ gameId: string }` or `{ gameCode: string }`; validates user, joins room, emits initial `game:state`
- `game:roll_dice` - payload `{ gameId: string }`; server validates turn, rolls dice, updates state via GameEngine, stores event, emits updated `game:state`
- `game:buy_property` - payload `{ gameId: string, propertyId: string }`
- `game:end_turn` - payload `{ gameId: string }`
- `game:build_house` - payload `{ gameId: string, propertyId: string }`
- `chat:message` - payload `{ gameId: string, message: string }`

Server to client:
- `game:state` - payload `GameState` (full or partial sync)
- `game:event` - payload `{ event: GameEvent }`
- `game:error` - payload `{ code: string, message: string }`
- `chat:message` - payload `{ fromUsername: string, message: string, createdAt: string }`

---

## 6. Game Logic (Shared GameEngine)

Core Monopoly-like logic should be implemented as pure functions/classes in `/packages/game-logic`.

Responsibilities:
- `rollDice(): { die1; die2; total; isDouble }`
- `movePlayer(state, playerId, steps): GameState`
- `resolveTile(state, playerId): GameState` (rent, tax, chance/community chest, jail, etc.)
- `endTurn(state): GameState`

Guidelines:
- No IO (no DB, no logs)
- Deterministic; any randomness (dice) should be passed in
- Use `GameState` from `@hybridmonopoly/shared-types`

---

## 7. Frontend Requirements

### 7.1 Mobile App (React Native + Expo)
Screens:
- Auth: Login / Register
- Home: Create Game, Join Game
- Create Game: set `maxPlayers`, show room code + share button
- Join Game: input room code
- Lobby: show players in room, ready status (optional), host can start
- Game Board: simple board around edges, highlight current player, show dice results, property details panel, actions (Roll Dice, End Turn, Buy Property, etc.), small chat area or button
- Game Summary: winner and stats

State:
- Auth via context or zustand
- Server state via React Query
- Socket.io connection via custom hook

### 7.2 Web App (Next.js)
- Same general flow as mobile, adapted to browser
- Board in center; right sidebar for players/money/turn; bottom action panel; left sidebar or drawer for chat and history

---

## 8. Prerequisites
- Node.js (LTS, e.g. 20.x)
- pnpm or yarn
- PostgreSQL (local or hosted)
- Optional: Redis
- Git
- For local mobile development: Expo CLI, Expo Go app or emulator (Android Studio / Xcode)

---

## 9. Installation

```bash
pnpm install
# or
yarn install
```

---

## 10. Environment Variables

Create a `.env` file in the repo root. Use `.env.example` as a template if present.

Example `.env`:

```env
# Database
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/hybrid_monopoly

# Optional Redis
REDIS_URL=redis://localhost:6379

# Auth / security
JWT_SECRET=super_secret_change_me

# Environment
NODE_ENV=development
```

If using Supabase/Neon/Railway for hosted Postgres, paste their connection string as `DATABASE_URL`.

---

## 11. Database Setup

Use Prisma migrations:

```bash
pnpm prisma:migrate
# or
pnpm prisma migrate dev
```

(Optional) Seed initial data (board spaces, cards, etc.):

```bash
pnpm prisma:seed
```

---

## 12. Running the Apps

These commands assume scripts like below exist in `package.json` at the repo root:

```json
{
  "scripts": {
    "dev:server": "pnpm --filter server dev",
    "dev:web": "pnpm --filter web dev",
    "dev:mobile": "pnpm --filter mobile start",
    "dev": "concurrently \"pnpm dev:server\" \"pnpm dev:web\""
  }
}
```

Backend (NestJS + Socket.io):

```bash
pnpm dev:server
# http://localhost:4000
```

Web App (Next.js):

```bash
pnpm dev:web
# http://localhost:3000
```

Mobile App (Expo):

```bash
pnpm dev:mobile
# Opens Expo dev tools; scan QR code or run emulator
```

Typical dev loop: start backend, start web and/or mobile, register/login, create a game and share the code, join with another client, play.

---

## 13. Optional: Docker and docker-compose

You do not need Docker to develop this, but it can help for sharing a uniform setup.

Example `docker-compose.yml` (for later):

```yaml
version: "3.9"
services:
  api:
    build: ./apps/server
    ports:
      - "4000:4000"
    env_file:
      - .env
    depends_on:
      - db
      - redis

  db:
    image: postgres:15
    environment:
      POSTGRES_USER: monopoly
      POSTGRES_PASSWORD: password
      POSTGRES_DB: hybrid_monopoly
    ports:
      - "5432:5432"

  redis:
    image: redis:7
    ports:
      - "6379:6379"
```

Then:

```bash
docker compose up
```

---

## 14. Using an AI Coding Assistant Effectively

### Base project context prompt
Use something like this at the start of a session:

```
You are an expert full-stack TypeScript engineer.
We are building a turn-based online board game inspired by Monopoly called "HybridMonopoly".
Tech stack:
- Monorepo: /apps/mobile (React Native + Expo), /apps/web (Next.js), /apps/server (NestJS + Socket.io)
- Shared packages: /packages/game-logic and /packages/shared-types
- Backend: Node.js, NestJS, Socket.io, Prisma, PostgreSQL, optional Redis
- Frontend: TypeScript, React, React Native, React Query for server state, zustand for client state
Use TypeScript strict mode, follow clean architecture, and write production-quality code.
Provide only code unless I ask for explanation.
```

### Example tasks to ask the AI
- Generate a `schema.prisma` for PostgreSQL using the domain model above (User, Game, PlayerInGame, Property, PropertyOwnership, Move/GameEvent, Card, GameCardState) with `@id @default(uuid())` and enums where appropriate.
- Create a NestJS `GamesModule` (controller, service, Socket.io gateway) that implements: POST `/games` to create a game; POST `/games/join` to join by code; GET `/games/:id` to fetch game state; WebSocket `game:join` and `game:state` broadcast.
- In `/packages/game-logic`, implement a `GameEngine` class with pure methods: `rollDice()`, `movePlayer(state, playerId, steps)`, `resolveTile(state, playerId)`, `endTurn(state)` using the `GameState` type from `@hybridmonopoly/shared-types`.
- In `/apps/mobile`, create `GameScreen.tsx` that connects to Socket.io, joins a game room based on `gameId` from route params, listens for `game:state`, and renders the board, player list, and action buttons (Roll Dice, End Turn, Buy Property).

---

## 15. Sharing with Friends / Collaborators
- Put the project in a Git repo (GitHub, GitLab, etc.) and invite collaborators.
- Ensure `README.md` (this file) is up to date and `.env.example` documents required environment variables.
- Scripts like `dev:server`, `dev:web`, `dev:mobile` should work.
- Then they can:

```bash
git clone <repo-url>
cd HybridMonopoly
pnpm install
cp .env.example .env  # then edit as needed
pnpm prisma:migrate
pnpm dev:server
pnpm dev:web
pnpm dev:mobile
```

and they are ready to hack or play.


======================
Visuals & Interface 
======================
You are an expert full-stack TypeScript and React engineer.

## PROJECT CONTEXT

We are building **HybridMonopoly**, an online, turn-based board game inspired by Monopoly.

The repo is a monorepo with pnpm workspaces. Structure (important):

- /apps
  - /web        → Next.js (React, TypeScript) web client
  - /server     → NestJS backend + Socket.io (already planned / in progress)
  - /mobile     → React Native + Expo (not the focus right now)
- /packages
  - /game-logic    → pure TypeScript Monopoly-like rules
  - /shared-types  → shared DTOs and `GameState` type used by backend and frontend

The **backend + game logic** is (or will be) responsible for authoritative rules:
- Rooms/games
- Players joining
- Dice rolls
- Movement
- Money, rent, buying, etc.

For this session, FOCUS ON **WEB CLIENT ONLY** (Next.js in `/apps/web`).

Tech choices for web app:

- React + TypeScript
- Next.js (app or pages router, pick one and stick to it)
- Tailwind CSS for styling (if not configured, set it up once)
- Socket.io client for realtime (`socket.io-client`)
- `@tanstack/react-query` (or SWR) for REST calls if needed

## UI TARGET (INSPIRATION)

We want to build a **RichUp-style board UI**, roughly similar to the screenshot the user showed (monopoly-like online game):

- A **square-ish board** centered on the screen with tiles all around the edges:
  - Each tile shows:
    - name (city/property)
    - price
    - color stripe for color group
  - Corners: “Go”, “Jail”, “Free Parking”, “Go to prison” etc.
- The **center area** has:
  - Big dice / dice animation area
  - A primary action button (e.g. “Start Game”, “Roll Dice”)
  - Recent status/log messages
- **Left side**:
  - Chat panel (simple for now: scrollable messages + input)
- **Right side**:
  - Player list with avatars/colors and money
  - Game settings box:
    - maximum players
    - room info / share link
    - maybe toggles (private room, bots) – can be stubbed out for now
- Overall look:
  - Dark background
  - Rounded cards, subtle shadows
  - Consistent spacing
  - Responsive: should look decent on desktop; mobile responsiveness is nice but secondary for now.

We do NOT need ads, monetization, or bots right away. Focus on the core game UI.

## BACKEND INTERFACE / TYPES

Assume the backend (NestJS + Socket.io) provides:

- REST:
  - POST /games         → create game, returns { game, player, token? }
  - POST /games/join    → join existing game by code
  - GET  /games/:id     → initial GameState for hydration
- WebSockets (Socket.io):
  - Client → Server:
    - `game:join`      { gameId }
    - `game:roll_dice` { gameId }
    - `game:end_turn`  { gameId }
    - `game:buy_property` { gameId, propertyId }
    - `chat:message`   { gameId, message }
  - Server → Client:
    - `game:state`  GameState
    - `game:event`  { event }
    - `chat:message` { fromUsername, message, createdAt }

Assume a shared `GameState` type exported from `@hybridmonopoly/shared-types` like:

- game: { id, code, status, currentTurnPlayerId, turnNumber }
- players: [ { id, userId, username, money, position, isBankrupt, inJail, jailTurnsRemaining, orderIndex } ]
- properties: [ { id, boardIndex, name, colorGroup, basePrice, baseRent, rentWithHouses[], housePrice, type } ]
- ownerships: [ { id, propertyId, playerInGameId, houses, mortgaged } ]
- lastEvent: { id, type, payload, createdAt, playerInGameId } | null

You can define / adjust DTOs locally in web app for now, but keep them roughly compatible.

## GENERAL CODING RULES

- Use **TypeScript strict mode**.
- Prefer functional React components with hooks.
- Use Tailwind CSS utility classes for layout/styling.
- Keep socket logic in reusable hooks (e.g. `useGameSocket(gameId)`).
- Keep game rendering logic in separate components (Board, Tile, PlayerList, Chat, etc.).
- No any unless absolutely necessary; prefer typed DTOs.
- When refactoring existing code, preserve behavior and exports.

When I ask for code:
- Return **only** the updated or newly created files (no prose) unless I explicitly ask for explanation.
- Use clear file paths at the top of the snippet as comments, like `// apps/web/app/games/[id]/page.tsx`.

If something is ambiguous, make a reasonable assumption and move on (don’t get stuck asking tons of questions). I am okay with an MVP version that we refine later.

## YOUR FIRST TASK RIGHT NOW

1. In `/apps/web`, set up a minimal but production-quality structure for the game UI:
   - A Next.js route `/games/[id]` that:
     - Reads gameId from the URL.
     - Uses a custom hook to connect to Socket.io backend (placeholder URL `http://localhost:4000` or `process.env.NEXT_PUBLIC_API_URL`).
     - On mount:
       - Fetches initial GameState via `GET /api/games/:id` (you can mock this with a local fetch wrapper or placeholder function).
       - Connects socket and listens for `game:state`, merging into local state.
   - A React layout that matches the high-level RichUp-like layout:
     - Center: board + dice + main action button.
     - Left: chat panel.
     - Right: players & game settings.
2. Create the following components in `/apps/web` (you choose exact folders, e.g. `/components/game`):
   - `GamePage` or `GameView` – high-level page component.
   - `Board` + `BoardTile` – render tiles around edges using properties[] and player positions.
   - `PlayerSidebar` – render players, status, money.
   - `ChatPanel` – list of messages and an input.
   - `GameControls` – main “Roll dice / End turn / Start game” buttons and dice display.
3. Use Tailwind for layout and styling. Make it clean and readable; it doesn’t have to be pixel-perfect RichUp copy, but it should look clearly like a game board with sidebars.

**Now:**
- Generate all necessary files for this first version of the `/games/[id]` page and its components in `/apps/web` (Next.js + TS + Tailwind), assuming Tailwind is already configured.
- Include imports from `socket.io-client`.
- Include a simple placeholder `useGameSocket(gameId)` hook that:
  - connects to `process.env.NEXT_PUBLIC_API_URL` with Socket.io,
  - joins `game:join` on connect,
  - subscribes to `game:state`,
  - exposes { gameState, sendRollDice, sendEndTurn, sendBuyProperty, sendChatMessage }.

Return the full contents of ALL new/changed files, with correct TypeScript and imports.
