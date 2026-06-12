# Pickleball Livestream Scorebug

Local Node.js app for a pickleball OBS scorebug overlay and touch-friendly control panel.

## Features

- Express backend on port `5055` (default)
- OBS overlay page at `/overlay`
- Manual control page at `/control`
- Pickleball doubles scoring flow:
  - Starts at `0-0-2`
  - `Point` adds score only for serving team
  - `Fault` switches from server 1 to server 2, then side-out to other team server 1
- Undo history for scoring and manual correction actions
- Persists state to `state.json`
- Live updates to both pages via Server-Sent Events (no page reload)
- Companion-friendly HTTP POST endpoints

## Folder Structure

`src/`
- `server.js` - Express app and API routes
- `state.js` - match state, undo, persistence, scoring logic

`public/`
- `overlay.html` + `css/overlay.css` + `js/overlay.js`
- `control.html` + `css/control.css` + `js/control.js`

`state.json`
- Current persisted state and undo history

## Install / Run (Windows)

1. Install Node.js 18+.
2. In this project folder run:

```bash
npm install
npm start
```

Optional dev mode:

```bash
npm run dev
```

Open:
- Overlay: `http://localhost:5055/overlay`
- Control panel: `http://localhost:5055/control`

## OBS Setup

1. In OBS, add a **Browser Source**.
2. URL: `http://localhost:5055/overlay`
3. Set preferred size (example: 500x180).
4. Check **Refresh browser when scene becomes active** (optional).
5. Keep custom CSS empty; overlay is already transparent outside the scorebug.

## Bitfocus Companion HTTP Button Examples

Use Companion HTTP actions with method `POST` and these URLs:

- `http://localhost:5055/api/point`
- `http://localhost:5055/api/fault`
- `http://localhost:5055/api/undo`
- `http://localhost:5055/api/reset`

No body required for the endpoints above.

## API Endpoints

### Read
- `GET /api/state`

### Live update stream
- `GET /api/events` (SSE)

### Scoring actions
- `POST /api/point`
- `POST /api/fault`
- `POST /api/undo`
- `POST /api/reset`

### Manual correction / control
- `POST /api/set-state`
- `POST /api/set-teams`
- `POST /api/set-score`
- `POST /api/set-serving-team`
- `POST /api/set-server-number`
- `POST /api/toggle-overlay`
- `POST /api/set-theme`

## Notes

- Overlay server indicator uses dots only:
  - `●` = first server
  - `●●` = second server
- Non-serving team never shows dots.
- No “Server 1 / Server 2” text appears on the overlay.
- Theme customization in `/control` lets you change font, colors, and background transparency.
