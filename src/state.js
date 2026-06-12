const fs = require("fs/promises");
const path = require("path");

const STATE_FILE = path.resolve(process.cwd(), "state.json");
const MAX_HISTORY = 200;

const defaultState = () => ({
  teamAPlayers: "Smith / Jones",
  teamBPlayers: "Brown / Davis",
  teamAScore: 0,
  teamBScore: 0,
  servingTeam: "A",
  serverNumber: 2,
  gameStarted: false,
  gameTo: 11,
  winBy: 2,
  eventTitle: "Open Mixed Doubles",
  matchStage: "Semi-Final",
  overlayVisible: true,
  theme: {
    fontFamily: "Segoe UI",
    headerBarColor: "#ff0000",
    headerTextColor: "#000000",
    namesBarColor: "#0080ff",
    nameColor: "#ffffff",
    scoresBarColor: "#000000",
    scoreColor: "#ffffff",
    accentColor: "#ff0000",
    logoReservePx: 80
  },
  undoHistory: []
});

const isHexColor = (value) => typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value);

const sanitizeTheme = (theme, defaults) => {
  const clean = { ...defaults };
  const legacy = theme || {};

  clean.fontFamily =
    typeof legacy.fontFamily === "string" && legacy.fontFamily.trim().length > 0
      ? legacy.fontFamily.trim()
      : clean.fontFamily;

  const pickColor = (key, fallbackKey) => {
    if (isHexColor(legacy[key])) {
      return legacy[key];
    }
    if (fallbackKey && isHexColor(legacy[fallbackKey])) {
      return legacy[fallbackKey];
    }
    return clean[key];
  };

  clean.headerBarColor = pickColor("headerBarColor");
  clean.headerTextColor = pickColor("headerTextColor", "textColor");
  clean.namesBarColor = pickColor("namesBarColor", "backgroundColor");
  clean.nameColor = pickColor("nameColor", "textColor");
  clean.scoresBarColor = pickColor("scoresBarColor");
  clean.scoreColor = pickColor("scoreColor", "textColor");
  clean.accentColor = pickColor("accentColor");

  clean.logoReservePx =
    Number.isInteger(legacy.logoReservePx) && legacy.logoReservePx >= 0 && legacy.logoReservePx <= 300
      ? legacy.logoReservePx
      : clean.logoReservePx;

  return clean;
};

const sanitizeState = (state) => {
  const clean = defaultState();

  clean.teamAPlayers = typeof state.teamAPlayers === "string" ? state.teamAPlayers.trim() || clean.teamAPlayers : clean.teamAPlayers;
  clean.teamBPlayers = typeof state.teamBPlayers === "string" ? state.teamBPlayers.trim() || clean.teamBPlayers : clean.teamBPlayers;
  clean.teamAScore = Number.isInteger(state.teamAScore) && state.teamAScore >= 0 ? state.teamAScore : clean.teamAScore;
  clean.teamBScore = Number.isInteger(state.teamBScore) && state.teamBScore >= 0 ? state.teamBScore : clean.teamBScore;
  clean.servingTeam = state.servingTeam === "B" ? "B" : "A";
  clean.serverNumber = state.serverNumber === 2 ? 2 : 1;
  clean.gameStarted = Boolean(state.gameStarted);
  clean.gameTo = Number.isInteger(state.gameTo) && state.gameTo > 0 ? state.gameTo : clean.gameTo;
  clean.winBy = Number.isInteger(state.winBy) && state.winBy > 0 ? state.winBy : clean.winBy;
  clean.eventTitle = typeof state.eventTitle === "string" ? state.eventTitle.trim() : clean.eventTitle;
  clean.matchStage = typeof state.matchStage === "string" ? state.matchStage.trim() : clean.matchStage;
  clean.overlayVisible = state.overlayVisible !== false;
  clean.theme = sanitizeTheme(state.theme, clean.theme);
  clean.undoHistory = Array.isArray(state.undoHistory) ? state.undoHistory.slice(-MAX_HISTORY) : [];

  return clean;
};

class MatchStateStore {
  constructor() {
    this.state = defaultState();
  }

  async load() {
    try {
      const raw = await fs.readFile(STATE_FILE, "utf8");
      this.state = sanitizeState(JSON.parse(raw));
    } catch (err) {
      if (err.code !== "ENOENT") {
        throw err;
      }
      await this.persist();
    }
  }

  async persist() {
    await fs.writeFile(STATE_FILE, JSON.stringify(this.state, null, 2), "utf8");
  }

  getState() {
    return this.state;
  }

  _pushUndoSnapshot() {
    const snapshot = {
      teamAPlayers: this.state.teamAPlayers,
      teamBPlayers: this.state.teamBPlayers,
      teamAScore: this.state.teamAScore,
      teamBScore: this.state.teamBScore,
      servingTeam: this.state.servingTeam,
      serverNumber: this.state.serverNumber,
      gameStarted: this.state.gameStarted,
      gameTo: this.state.gameTo,
      winBy: this.state.winBy,
      eventTitle: this.state.eventTitle,
      matchStage: this.state.matchStage,
      overlayVisible: this.state.overlayVisible,
      theme: this.state.theme
    };
    this.state.undoHistory.push(snapshot);
    if (this.state.undoHistory.length > MAX_HISTORY) {
      this.state.undoHistory = this.state.undoHistory.slice(-MAX_HISTORY);
    }
  }

  async update(mutator, { withUndo = true } = {}) {
    if (withUndo) {
      this._pushUndoSnapshot();
    }
    mutator(this.state);
    this.state = sanitizeState(this.state);
    await this.persist();
    return this.state;
  }

  async point() {
    return this.update((state) => {
      state.gameStarted = true;
      if (state.servingTeam === "A") {
        state.teamAScore += 1;
      } else {
        state.teamBScore += 1;
      }
    });
  }

  async fault() {
    return this.update((state) => {
      state.gameStarted = true;
      if (state.serverNumber === 1) {
        state.serverNumber = 2;
        return;
      }
      state.servingTeam = state.servingTeam === "A" ? "B" : "A";
      state.serverNumber = 1;
    });
  }

  async undo() {
    const previous = this.state.undoHistory.pop();
    if (!previous) {
      return this.state;
    }

    this.state = sanitizeState({
      ...previous,
      undoHistory: this.state.undoHistory
    });
    await this.persist();
    return this.state;
  }

  async reset() {
    return this.update((state) => {
      state.teamAScore = 0;
      state.teamBScore = 0;
      state.servingTeam = "A";
      state.serverNumber = 2;
      state.gameStarted = false;
      state.overlayVisible = true;
    });
  }
}

module.exports = {
  MatchStateStore,
  defaultState,
  sanitizeState
};
