const el = {

  statusServingTeam: document.getElementById("status-serving-team"),

  statusServerNumber: document.getElementById("status-server-number"),

  statusOverlay: document.getElementById("status-overlay"),

  eventForm: document.getElementById("event-form"),

  teamsForm: document.getElementById("teams-form"),

  scoreForm: document.getElementById("score-form"),

  themeForm: document.getElementById("theme-form"),

  eventTitle: document.getElementById("event-title"),

  matchStage: document.getElementById("match-stage"),

  teamAPlayers: document.getElementById("team-a-players"),

  teamBPlayers: document.getElementById("team-b-players"),

  teamAScore: document.getElementById("team-a-score"),

  teamBScore: document.getElementById("team-b-score"),

  themeFontFamily: document.getElementById("theme-font-family"),

  themeLogoReserve: document.getElementById("theme-logo-reserve"),

  themeHeaderBarColor: document.getElementById("theme-header-bar-color"),

  themeHeaderTextColor: document.getElementById("theme-header-text-color"),

  themeNamesBarColor: document.getElementById("theme-names-bar-color"),

  themeNameColor: document.getElementById("theme-name-color"),

  themeScoresBarColor: document.getElementById("theme-scores-bar-color"),

  themeScoreColor: document.getElementById("theme-score-color"),

  themeAccentColor: document.getElementById("theme-accent-color"),

  btnPoint: document.getElementById("btn-point"),

  btnFault: document.getElementById("btn-fault"),

  btnUndo: document.getElementById("btn-undo"),

  btnReset: document.getElementById("btn-reset"),

  btnToggleOverlay: document.getElementById("btn-toggle-overlay"),

  servingButtons: Array.from(document.querySelectorAll("[data-serving]")),

  serverNumberButtons: Array.from(document.querySelectorAll("[data-server-number]"))

};



let currentState = null;



const post = async (path, body) => {

  const res = await fetch(path, {

    method: "POST",

    headers: { "Content-Type": "application/json" },

    body: body ? JSON.stringify(body) : "{}"

  });

  if (!res.ok) {

    throw new Error(`Request failed: ${path}`);

  }

  return res.json();

};



const updateToggleButtons = (state) => {

  el.servingButtons.forEach((btn) => {

    const active = btn.dataset.serving === state.servingTeam;

    btn.classList.toggle("is-active", active);

  });



  el.serverNumberButtons.forEach((btn) => {

    const active = Number(btn.dataset.serverNumber) === state.serverNumber;

    btn.classList.toggle("is-active", active);

  });

};



const render = (state) => {

  currentState = state;

  el.statusServingTeam.textContent = state.servingTeam;

  el.statusServerNumber.textContent = String(state.serverNumber);

  el.statusOverlay.textContent = state.overlayVisible ? "Visible" : "Hidden";



  el.eventTitle.value = state.eventTitle || "";

  el.matchStage.value = state.matchStage || "";

  el.teamAPlayers.value = state.teamAPlayers || "";

  el.teamBPlayers.value = state.teamBPlayers || "";

  el.teamAScore.value = String(state.teamAScore ?? 0);

  el.teamBScore.value = String(state.teamBScore ?? 0);



  const theme = state.theme || {};

  el.themeFontFamily.value = theme.fontFamily || "Segoe UI";

  el.themeLogoReserve.value = String(theme.logoReservePx ?? 80);

  el.themeHeaderBarColor.value = theme.headerBarColor || "#ff0000";

  el.themeHeaderTextColor.value = theme.headerTextColor || "#000000";

  el.themeNamesBarColor.value = theme.namesBarColor || "#0080ff";

  el.themeNameColor.value = theme.nameColor || "#ffffff";

  el.themeScoresBarColor.value = theme.scoresBarColor || "#000000";

  el.themeScoreColor.value = theme.scoreColor || "#ffffff";

  el.themeAccentColor.value = theme.accentColor || "#ff0000";



  updateToggleButtons(state);

};



const loadState = async () => {

  const res = await fetch("/api/state");

  if (!res.ok) {

    throw new Error("Unable to load state");

  }

  render(await res.json());

};



el.btnPoint.addEventListener("click", () => post("/api/point").catch(console.error));

el.btnFault.addEventListener("click", () => post("/api/fault").catch(console.error));

el.btnUndo.addEventListener("click", () => post("/api/undo").catch(console.error));

el.btnToggleOverlay.addEventListener("click", () => post("/api/toggle-overlay").catch(console.error));



el.btnReset.addEventListener("click", () => {

  const confirmed = window.confirm("Reset scores and serving to 0-0-2?");

  if (!confirmed) {

    return;

  }

  post("/api/reset").catch(console.error);

});



el.eventForm.addEventListener("submit", (evt) => {

  evt.preventDefault();

  post("/api/set-event-info", {

    eventTitle: el.eventTitle.value,

    matchStage: el.matchStage.value

  }).catch(console.error);

});



el.teamsForm.addEventListener("submit", (evt) => {

  evt.preventDefault();

  post("/api/set-teams", {

    teamAPlayers: el.teamAPlayers.value,

    teamBPlayers: el.teamBPlayers.value

  }).catch(console.error);

});



el.scoreForm.addEventListener("submit", (evt) => {

  evt.preventDefault();

  post("/api/set-score", {

    teamAScore: Number.parseInt(el.teamAScore.value, 10),

    teamBScore: Number.parseInt(el.teamBScore.value, 10)

  }).catch(console.error);

});



el.themeForm.addEventListener("submit", (evt) => {

  evt.preventDefault();

  post("/api/set-theme", {

    fontFamily: el.themeFontFamily.value,

    logoReservePx: Number.parseInt(el.themeLogoReserve.value, 10),

    headerBarColor: el.themeHeaderBarColor.value,

    headerTextColor: el.themeHeaderTextColor.value,

    namesBarColor: el.themeNamesBarColor.value,

    nameColor: el.themeNameColor.value,

    scoresBarColor: el.themeScoresBarColor.value,

    scoreColor: el.themeScoreColor.value,

    accentColor: el.themeAccentColor.value

  }).catch(console.error);

});



el.servingButtons.forEach((btn) => {

  btn.addEventListener("click", () => {

    post("/api/set-serving-team", { servingTeam: btn.dataset.serving }).catch(console.error);

  });

});



el.serverNumberButtons.forEach((btn) => {

  btn.addEventListener("click", () => {

    post("/api/set-server-number", {

      serverNumber: Number.parseInt(btn.dataset.serverNumber, 10)

    }).catch(console.error);

  });

});



const connectEvents = () => {

  const events = new EventSource("/api/events");

  events.addEventListener("state", (evt) => {

    const payload = JSON.parse(evt.data);

    render(payload.state);

  });

  events.onerror = () => {

    events.close();

    setTimeout(connectEvents, 1500);

  };

};



loadState().catch(console.error);

connectEvents();

