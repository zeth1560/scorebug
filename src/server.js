const express = require("express");
const path = require("path");
const { MatchStateStore, sanitizeState } = require("./state");

const PORT = Number.parseInt(process.env.PORT || "5055", 10);
const app = express();
const store = new MatchStateStore();
const sseClients = new Set();

app.use(express.json());
app.use(express.static(path.join(process.cwd(), "public")));

const sendEvent = (type, data) => {
  const payload = `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`;
  sseClients.forEach((res) => res.write(payload));
};

const broadcastState = (source = "update") => {
  sendEvent("state", { source, state: store.getState() });
};

const mutate = (source, handler) => async (req, res, next) => {
  try {
    const state = await handler(req);
    broadcastState(source);
    res.json(state);
  } catch (err) {
    next(err);
  }
};

app.get("/overlay", (_req, res) => {
  res.sendFile(path.join(process.cwd(), "public", "overlay.html"));
});

app.get("/control", (_req, res) => {
  res.sendFile(path.join(process.cwd(), "public", "control.html"));
});

app.get("/api/state", (_req, res) => {
  res.json(store.getState());
});

app.get("/api/events", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  sseClients.add(res);
  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);
  res.write(`event: state\ndata: ${JSON.stringify({ source: "connected", state: store.getState() })}\n\n`);

  req.on("close", () => {
    sseClients.delete(res);
  });
});

app.post("/api/point", mutate("point", () => store.point()));
app.post("/api/fault", mutate("fault", () => store.fault()));
app.post("/api/undo", mutate("undo", () => store.undo()));
app.post("/api/reset", mutate("reset", () => store.reset()));

app.post(
  "/api/set-state",
  mutate("set-state", (req) =>
    store.update((state) => {
      const merged = sanitizeState({ ...state, ...(req.body || {}) });
      Object.assign(state, merged);
    })
  )
);

app.post(
  "/api/set-teams",
  mutate("set-teams", (req) =>
    store.update((state) => {
      if (typeof req.body?.teamAPlayers === "string") {
        state.teamAPlayers = req.body.teamAPlayers;
      }
      if (typeof req.body?.teamBPlayers === "string") {
        state.teamBPlayers = req.body.teamBPlayers;
      }
    })
  )
);

app.post(
  "/api/set-event-info",
  mutate("set-event-info", (req) =>
    store.update((state) => {
      if (typeof req.body?.eventTitle === "string") {
        state.eventTitle = req.body.eventTitle.trim();
      }
      if (typeof req.body?.matchStage === "string") {
        state.matchStage = req.body.matchStage.trim();
      }
    })
  )
);

app.post(
  "/api/set-score",
  mutate("set-score", (req) =>
    store.update((state) => {
      const a = Number.parseInt(req.body?.teamAScore, 10);
      const b = Number.parseInt(req.body?.teamBScore, 10);
      if (Number.isInteger(a) && a >= 0) {
        state.teamAScore = a;
      }
      if (Number.isInteger(b) && b >= 0) {
        state.teamBScore = b;
      }
      state.gameStarted = true;
    })
  )
);

app.post(
  "/api/set-serving-team",
  mutate("set-serving-team", (req) =>
    store.update((state) => {
      if (req.body?.servingTeam === "B") {
        state.servingTeam = "B";
      } else {
        state.servingTeam = "A";
      }
      state.gameStarted = true;
    })
  )
);

app.post(
  "/api/set-server-number",
  mutate("set-server-number", (req) =>
    store.update((state) => {
      state.serverNumber = req.body?.serverNumber === 2 ? 2 : 1;
      state.gameStarted = true;
    })
  )
);

app.post(
  "/api/toggle-overlay",
  mutate("toggle-overlay", () =>
    store.update((state) => {
      state.overlayVisible = !state.overlayVisible;
    })
  )
);

app.post(
  "/api/set-theme",
  mutate("set-theme", (req) =>
    store.update((state) => {
      state.theme = {
        ...(state.theme || {}),
        ...(req.body || {})
      };
    })
  )
);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

store
  .load()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Pickleball scorebug running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Failed to start app:", err);
    process.exit(1);
  });
