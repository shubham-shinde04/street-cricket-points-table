
const DATA_URL = "./Data/matches.json";

let tournamentData = null;
let selectedTeam = null;
let nickname = "";

// DOM elements
const $ = (id) => document.getElementById(id);

// Start application
document.addEventListener("DOMContentLoaded", initialize);

async function initialize() {
  try {
    const response = await fetch(DATA_URL);

    if (!response.ok) {
      throw new Error("Could not load tournament JSON data.");
    }

    tournamentData = await response.json();

    validateData(tournamentData);

    $("totalMatches").textContent =
      String(tournamentData.matches.length).padStart(2, "0");

    $("totalTeams").textContent =
      String(tournamentData.teams.length).padStart(2, "0");

    const validMatches = tournamentData.matches.filter(isValidMatch);

    $("completedMatches").textContent =
      String(validMatches.length).padStart(2, "0");

    $("pendingMatches").textContent =
      String(tournamentData.matches.length - validMatches.length).padStart(2, "0");

    showWelcomePopup();

  } catch (error) {
    console.error(error);

    document.body.innerHTML = `
      <div style="padding:40px;color:white;font-family:sans-serif">
        <h2>Unable to load tournament data</h2>
        <p>${escapeHTML(error.message)}</p>
        <p>Please run this website using VS Code Live Server.</p>
      </div>
    `;
  }
}

// Basic JSON validation
function validateData(data) {
  if (
    !data ||
    !Array.isArray(data.teams) ||
    !Array.isArray(data.matches)
  ) {
    throw new Error("Invalid JSON structure.");
  }

  if (data.teams.length !== 5) {
    throw new Error("Tournament must contain five teams.");
  }

  const ids = new Set(data.teams.map(team => team.id));

  if (ids.size !== data.teams.length) {
    throw new Error("Duplicate team IDs found.");
  }

  for (const match of data.matches) {
    if (
      !ids.has(match.team1) ||
      !ids.has(match.team2) ||
      match.team1 === match.team2
    ) {
      throw new Error("Invalid team reference in match data.");
    }

    if (
      ![null, undefined].includes(match.score1) &&
      (!Number.isInteger(match.score1) || match.score1 < 0)
    ) {
      throw new Error("Invalid first team score.");
    }

    if (
      ![null, undefined].includes(match.score2) &&
      (!Number.isInteger(match.score2) || match.score2 < 0)
    ) {
      throw new Error("Invalid second team score.");
    }
  }
}

// Check whether a match has two valid scores
function isValidMatch(match) {
  return (
    Number.isInteger(match.score1) &&
    match.score1 >= 0 &&
    Number.isInteger(match.score2) &&
    match.score2 >= 0
  );
}

// STEP 1: Nickname
function showWelcomePopup() {
  const savedName = localStorage.getItem("splNickname");
  const savedTeam = localStorage.getItem("splFavouriteTeam");

  // Show saved preferences when available
  if (
    savedName &&
    tournamentData.teams.some(team => team.id === savedTeam)
  ) {
    nickname = savedName;
    selectedTeam = savedTeam;
    enterTournament();
    return;
  }

  $("welcomeOverlay").hidden = false;
  $("stepOne").hidden = false;
  $("stepTwo").hidden = true;

  $("nextBtn").addEventListener("click", goToStepTwo);

  $("nickname").addEventListener("keydown", event => {
    if (event.key === "Enter") {
      goToStepTwo();
    }
  });

  $("backBtn").addEventListener("click", () => {
    $("stepTwo").hidden = true;
    $("stepOne").hidden = false;
    $("dot1").classList.add("active");
    $("dot2").classList.remove("active");
  });

  $("startBtn").addEventListener("click", savePreferences);
}

function goToStepTwo() {
  const value = $("nickname").value.trim();

  if (!value) {
    $("nicknameError").textContent =
      "Please enter your nickname.";
    return;
  }

  nickname = value;

  $("nicknameError").textContent = "";
  $("stepOne").hidden = true;
  $("stepTwo").hidden = false;

  $("dot1").classList.add("active");
  $("dot2").classList.add("active");

  renderTeamOptions();
}

// STEP 2: Favourite team
function renderTeamOptions() {
  const container = $("teamOptions");
  container.innerHTML = "";

  tournamentData.teams.forEach(team => {
    const button = document.createElement("button");

    button.type = "button";
    button.className = "team-option";
    button.innerHTML = `
      <span class="team-avatar"
        style="background:${team.color}">
        ${escapeHTML(team.short)}
      </span>
      <span>${escapeHTML(team.name)}</span>
    `;

    button.addEventListener("click", () => {
      selectedTeam = team.id;

      document.querySelectorAll(".team-option").forEach(option => {
        option.classList.remove("selected");
      });

      button.classList.add("selected");
      $("teamError").textContent = "";
    });

    container.appendChild(button);
  });
}

// Save visitor preferences in browser
function savePreferences() {
  if (!selectedTeam) {
    $("teamError").textContent =
      "Please select your favourite team.";
    return;
  }

  localStorage.setItem("splNickname", nickname);
  localStorage.setItem("splFavouriteTeam", selectedTeam);

  enterTournament();
}

// Show tournament dashboard
function enterTournament() {
  $("welcomeOverlay").hidden = true;
  $("mainWebsite").hidden = false;

  const favourite = tournamentData.teams.find(
    team => team.id === selectedTeam
  );

  $("userName").textContent = nickname;
  $("userTeam").textContent = favourite.name;

  $("profileBtn").textContent =
    nickname.charAt(0).toUpperCase();

  // Enable nickname change
  $("profileBtn").onclick = changeNickname;

  renderPointsTable();
  renderMatchResults();
}

// Change nickname without changing favourite team
function changeNickname() {
  const newName = prompt("Enter your new nickname:", nickname);

  if (newName === null) return;

  const cleanName = newName.trim();

  if (!cleanName) {
    alert("Please enter a valid nickname.");
    return;
  }

  nickname = cleanName.slice(0, 20);

  localStorage.setItem("splNickname", nickname);

  $("userName").textContent = nickname;

  $("profileBtn").textContent =
    nickname.charAt(0).toUpperCase();

  alert("Nickname updated successfully!");
}

// Create initial statistics for every team
function calculateStandings() {
  const stats = {};

  tournamentData.teams.forEach(team => {
    stats[team.id] = {
      team,
      played: 0,
      won: 0,
      lost: 0,
      tied: 0,
      points: 0,
      scored: 0,
      conceded: 0,
      runDifference: 0
    };
  });

  // Calculate only matches with both scores available
  tournamentData.matches.forEach(match => {
    if (!isValidMatch(match)) return;

    const first = stats[match.team1];
    const second = stats[match.team2];

    first.played++;
    second.played++;

    first.scored += match.score1;
    first.conceded += match.score2;

    second.scored += match.score2;
    second.conceded += match.score1;

    if (match.score1 > match.score2) {
      first.won++;
      second.lost++;
      first.points += 2;

    } else if (match.score2 > match.score1) {
      second.won++;
      first.lost++;
      second.points += 2;

    } else {
      first.tied++;
      second.tied++;
      first.points++;
      second.points++;
    }
  });

  // Calculate run difference
  Object.values(stats).forEach(item => {
    item.runDifference = item.scored - item.conceded;
  });

  // Sort: points > run difference > team name
  return Object.values(stats).sort((a, b) => {
    return (
      b.points - a.points ||
      b.runDifference - a.runDifference ||
      a.team.name.localeCompare(b.team.name)
    );
  });
}

// Render points table
function renderPointsTable() {
  const standings = calculateStandings();
  const tbody = $("pointsBody");

  tbody.innerHTML = "";

  standings.forEach((item, index) => {
    const team = item.team;
    const noData = item.played === 0;
    const favourite = team.id === selectedTeam;

    const tr = document.createElement("tr");

    if (favourite) {
      tr.classList.add("favourite-row");
    }

    const statsHTML = noData
      ? `
        <td colspan="6">
          <span class="no-data">NO DATA</span>
        </td>
      `
      : `
        <td>${item.played}</td>
        <td>${item.won}</td>
        <td>${item.lost}</td>
        <td>${item.tied}</td>
        <td class="points-value">${item.points}</td>
        <td class="${item.runDifference >= 0 ? "positive" : "negative"}">
          ${item.runDifference > 0 ? "+" : ""}${item.runDifference}
        </td>
      `;

    tr.innerHTML = `
      <td class="rank">${String(index + 1).padStart(2, "0")}</td>

      <td>
        <div class="team-cell">
          <span class="team-avatar"
            style="background:${team.color}">
            ${escapeHTML(team.short)}
          </span>

          <span class="team-name">
            ${escapeHTML(team.name)}
            ${favourite ? '<span class="favourite-tag">★ YOU</span>' : ""}
            <small class="team-subtitle">
              ${noData ? "No matches played" : "Tournament team"}
            </small>
          </span>
        </div>
      </td>

      ${statsHTML}
    `;

    tbody.appendChild(tr);
  });
}

// Render match cards
function renderMatchResults() {
  const container = $("matchesGrid");
  container.innerHTML = "";

  tournamentData.matches.forEach(match => {
    const first = tournamentData.teams.find(
      team => team.id === match.team1
    );

    const second = tournamentData.teams.find(
      team => team.id === match.team2
    );

    const valid = isValidMatch(match);

    const card = document.createElement("article");
    card.className = "match-card";

    card.innerHTML = `
      <div class="match-header">
        <span>MATCH ${String(match.id).padStart(2, "0")}</span>
        <span class="match-status ${valid ? "" : "pending"}">
          ${valid ? "● COMPLETED" : "● NO DATA"}
        </span>
      </div>

      <div class="match-body">
        <div class="match-team">
          <span class="team-avatar"
            style="background:${first.color}">
            ${escapeHTML(first.short)}
          </span>
          ${escapeHTML(first.name)}
          <div class="match-score">
            ${valid ? match.score1 : "—"}
          </div>
        </div>

        <span class="vs">VS</span>

        <div class="match-team">
          <span class="team-avatar"
            style="background:${second.color}">
            ${escapeHTML(second.short)}
          </span>
          ${escapeHTML(second.name)}
          <div class="match-score">
            ${valid ? match.score2 : "—"}
          </div>
        </div>
      </div>

      <div class="match-footer">
        ${valid
          ? match.score1 === match.score2
            ? "Match Tied"
            : match.score1 > match.score2
              ? `${escapeHTML(first.name)} Won`
              : `${escapeHTML(second.name)} Won`
          : "Result unavailable - Not counted in points table"}
      </div>
    `;

    container.appendChild(card);
  });
}

// Prevent HTML injection from text values
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}
