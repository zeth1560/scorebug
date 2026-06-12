const teamANameEl = document.getElementById("team-a-name");

const teamBNameEl = document.getElementById("team-b-name");

const teamAScoreEl = document.getElementById("team-a-score");

const teamBScoreEl = document.getElementById("team-b-score");

const eventTitleEl = document.getElementById("event-title");

const matchStageEl = document.getElementById("match-stage");

const scorebugEl = document.getElementById("scorebug");



const applyTheme = (theme = {}) => {

  const set = (prop, value) => {

    if (value !== undefined && value !== null && value !== "") {

      scorebugEl.style.setProperty(prop, value);

    }

  };



  set("--scorebug-header-bg", theme.headerBarColor);

  set("--scorebug-header-text", theme.headerTextColor);

  set("--scorebug-names-bg", theme.namesBarColor);

  set("--scorebug-name-color", theme.nameColor);

  set("--scorebug-scores-bg", theme.scoresBarColor);

  set("--scorebug-score-color", theme.scoreColor);

  set("--scorebug-accent", theme.accentColor);

  set("--scorebug-font-family", theme.fontFamily);

  set("--scorebug-logo-reserve", `${theme.logoReservePx ?? 0}px`);

};



const renderTeamNameWithDots = (name, serving, serverNumber) => {

  const firstDotClass = serving ? "is-on" : "is-off";

  const secondDotClass = serving && serverNumber === 2 ? "is-on" : "is-off";

  return `<span class="team-name-text">${name}</span><span class="dots"><span class="dot ${firstDotClass}">●</span><span class="dot ${secondDotClass}">●</span></span>`;

};



const renderInfoBar = (el, text) => {

  const value = (text || "").trim();

  el.textContent = value;

  el.classList.toggle("is-empty", value.length === 0);

};



const render = (state) => {

  applyTheme(state.theme || {});

  const teamAName = state.teamAPlayers || "Team A";

  const teamBName = state.teamBPlayers || "Team B";



  teamANameEl.innerHTML = renderTeamNameWithDots(teamAName, state.servingTeam === "A", state.serverNumber);

  teamBNameEl.innerHTML = renderTeamNameWithDots(teamBName, state.servingTeam === "B", state.serverNumber);

  teamAScoreEl.textContent = String(state.teamAScore ?? 0);

  teamBScoreEl.textContent = String(state.teamBScore ?? 0);

  renderInfoBar(eventTitleEl, state.eventTitle);

  renderInfoBar(matchStageEl, state.matchStage);



  if (state.overlayVisible === false) {

    scorebugEl.classList.add("is-hidden");

  } else {

    scorebugEl.classList.remove("is-hidden");

  }

};



const fetchState = async () => {

  const res = await fetch("/api/state");

  if (!res.ok) {

    throw new Error("Unable to fetch state.");

  }

  const state = await res.json();

  render(state);

};



const connectEvents = () => {

  const events = new EventSource("/api/events");

  events.addEventListener("state", (evt) => {

    const payload = JSON.parse(evt.data);

    render(payload.state);

  });

  events.onerror = () => {

    setTimeout(connectEvents, 1500);

    events.close();

  };

};



fetchState().catch(() => {});

connectEvents();

