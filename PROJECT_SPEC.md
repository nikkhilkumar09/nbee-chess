# NBee Chess – Multiplayer Chess Platform

## 1. Project Vision
Build a polished, real-time multiplayer chess platform combining standard chess gameplay, AI opponents, social features (friends & direct chat), match stats, and intelligent AI assistance.

---

## 2. Technology Stack
- **Frontend**: React.js (JavaScript), Vite, `react-router-dom`, Tailwind CSS, Zustand, `chess.js`, `sonner`, Axios, Socket.IO Client
- **Backend**: Node.js, Express.js (JavaScript), MongoDB (Mongoose), Socket.IO, `chess.js`, JWT (Access + Sliding Refresh Tokens), `bcryptjs`, `google-auth-library`
- **AI (Planned)**: LLM + RAG (Move Explainer & Chess Chat Assistant)
- **DevOps (Planned)**: Docker, GitHub Actions CI/CD, AWS

---

## 3. Core Features
- **Chess Gameplay**: Complete rules (`chess.js`), drag-and-drop & click-to-move, legal move hints, last-move highlight, pawn promotion picker, move history, and Web Audio sound effects.
- **Game Modes**:
  - **Play Online**: Socket.IO random matchmaking queue (`10 min` / `30 min`), server-authoritative move validation & clocks, draw offers, resignations, and rematches.
  - **Play vs Computer**: Local AI (`Easy` / `Hard` alpha-beta minimax) with clocks.
- **Authentication**: Email/Password, Google Sign-In (`google-auth-library`), 1-click Guest mode, and sliding Refresh Token (`1h` access / `1d` refresh).
- **Social**: Player search (excluding self & admins), suggested players with lazy loading (`Load More`), friend requests (`Accept` / `Reject` / `Withdraw`), real-time game invites (up to 3 stacked popups), and WhatsApp-style direct friend chat.
- **Stats & Settings**: Total Played, Wins, Losses, Draws, last 3 recent matches, and default timer preference.

### Funny & Unique Interactions (Planned — Optional & Fair)
- **Sarcastic AI Commentary**: Toggleable witty one-liners on blunders, captures, and checks (*"Bold sacrifice... or did you just miss that?"*).
- **Dramatic Check & Checkmate FX**: Subtle board shake on check and victory confetti/crown flash on checkmate.
- **Live Reaction Emotes**: 1-click floating emoji reactions (`😂`, `😱`, `🔥`, `👏`) synced via Socket.IO during online matches.

### Admin Panel (Post-MVP)
- **Dashboard**: Total Users & Total Games Played cards, graphical charts, and month/year date-range filter.
- **User Management**: Full DB user list (including admins) with edit for name, email, password, and `active` / `inactive` status.

---

## 4. AI & Generative AI (Planned Final Phase)
- **Phase 1 — AI Move Explainer (LLM)**: "Ask AI / Explain Move" button in `GamePage` while playing, sending `FEN` + recent `moves` to `POST /api/ai/explain` for a beginner-friendly explanation of the last move, threats, and one better idea.
- **Phase 2 — Chess Chat Assistant (LLM + RAG)**: Dedicated **AI Coach** chat page in the sidebar for chess questions (openings, tactics, endgames) using RAG over saved chess guides/notes + LLM responses.

---

## 5. Technical Engineering & DevOps
- **Architecture**: Controller–Service–Model pattern on the backend; Sockets and HTTP routes share `chessService.js` and `gameService.js`.
- **Real-Time & Security**: Server-authoritative move validation and clocks, JWT auth middleware, and sliding refresh tokens.
- **DevOps & Deployment (Planned)**: Docker (`client` & `server`), GitHub Actions CI/CD, and AWS deployment with health checks and monitoring.
- **Code Quality**: Minimal, focused ES6+ JavaScript, separation of chess logic/UI/state/networking, and Prettier formatting (`npx prettier --write .`).

---

## 6. Project Structure

### Frontend (`client/src/`)
```text
client/src/
├── assets/
│   ├── hero.png, react.svg, vite.svg
├── components/
│   ├── Board.jsx            # 2D board, drag-and-drop, click-to-move, promotion picker
│   ├── ChessPiece.jsx       # Staunton SVG chess pieces
│   ├── Clock.jsx            # Countdown clock display
│   ├── GameInvitePopup.jsx  # Stacked real-time friend challenge popups (max 3)
│   ├── Header.jsx           # App title & profile/logout menu
│   └── Sidebar.jsx          # Global navigation (Play, Friends, Chat, Stats, Settings, Logout)
├── config/
│   └── env.js               # API_URL, SOCKET_URL, GOOGLE_CLIENT_ID
├── hooks/
│   └── useClock.js          # Live client clock tick synced with server
├── pages/
│   ├── ChatPage.jsx         # WhatsApp-style direct friend chat with search
│   ├── FriendsPage.jsx      # Search, requests, sent/withdraw, suggestions, friends list
│   ├── GamePage.jsx         # Online & AI gameplay, clocks, move list, draw/resign/rematch
│   ├── HomePage.jsx         # Lobby (10m/30m timers, Play Online, Play vs Computer)
│   ├── LoginPage.jsx        # Sign In, Sign Up, Google Sign-In, Guest
│   ├── SettingsPage.jsx     # Profile info & default match timer
│   └── StatsPage.jsx        # Played/Wins/Losses/Draws & last 3 matches
├── services/
│   ├── api.js               # Axios instance + silent 401 refresh-token interceptor
│   ├── authService.js       # Signup, signin, Google signin, guest
│   ├── friendService.js     # Friends, requests, accept/reject/withdraw/remove
│   ├── gameService.js       # Match history & stats APIs
│   ├── messageService.js    # Direct chat history API
│   ├── socket.js            # Socket.IO client instance
│   ├── soundService.js      # Web Audio move/capture/check/game-over sounds
│   └── userService.js       # User search & suggestions APIs
├── store/
│   ├── useAuthStore.js      # User, access token, refresh token
│   └── useGameStore.js      # Active game FEN, turn, clocks, lastMove, moves
├── utils/
│   └── aiEngine.js          # Local chess.js validation & Easy/Hard minimax AI
├── App.jsx                  # Router, layout shell, global Sonner Toaster
├── index.css                # Tailwind CSS entry
└── main.jsx                 # React root
```

### Backend (`server/src/`)
```text
server/src/
├── config/
│   ├── db.js                # MongoDB Mongoose connection
│   └── env.js               # PORT, MONGO_URI, JWT_SECRET, JWT_EXPIRES_IN, JWT_REFRESH_EXPIRES_IN, GOOGLE_CLIENT_ID
├── controllers/
│   ├── authController.js    # Signup, signin, Google signin, guest, refresh-token
│   ├── friendController.js  # Friends & request handlers
│   ├── gameController.js    # Match history & user stats handlers
│   ├── messageController.js # Direct chat conversation handler
│   └── userController.js    # User CRUD, search, suggestions
├── middlewares/
│   ├── authMiddleware.js    # JWT verification
│   └── errorMiddleware.js   # Centralized error response
├── models/
│   ├── friendModel.js       # Friendships & pending requests
│   ├── gameModel.js         # Stored matches, players, results, timeControl
│   ├── messageModel.js      # Direct messages (sender, receiver, text)
│   └── userModel.js         # Users, Google ID, avatar, role
├── routes/
│   ├── authRoutes.js        # /api/auth/*
│   ├── friendRoutes.js      # /api/friends/*
│   ├── gameRoutes.js        # /api/games/*
│   ├── messageRoutes.js     # /api/messages/*
│   └── userRoutes.js        # /api/users/*
├── services/
│   ├── authService.js       # Auth, Google OAuth verification, JWT & refresh tokens
│   ├── chessService.js      # Server-authoritative chess.js move validation
│   ├── friendService.js     # Friend request & list logic
│   ├── gameService.js       # Active games, server clocks/timeouts, stats queries
│   ├── messageService.js    # Chat persistence & queries
│   └── userService.js       # User queries, search, paginated suggestions
├── sockets/
│   └── gameSocket.js        # Matchmaking, live moves, draw/rematch, invites, direct chat
└── app.js                   # Express app & route mounting
```
