
const DATA_URL = "./Data/matches.json";

let tournamentData = null;
let selectedTeam = null;
let nickname = "";

const $ = (id) => document.getElementById(id);

document.addEventListener("DOMContentLoaded", initialize);

async function initialize() {
    try {
        const response = await fetch(DATA_URL);

        if (!response.ok) {
            throw new Error("Unable to load tournament JSON data.");
        }

        tournamentData = await response.json();

        validateData();

        populateTeamOptions();
        calculatePointsTable();
        displayMatches();
        updateStatistics();
        setupProfile();

    } catch (error) {
        console.error(error);

        $("pointsTable").innerHTML = `
            <tr>
                <td colspan="8">
                    Unable to load tournament data.
                    Please use VS Code Live Server.
                </td>
            </tr>
        `;

        $("matchesContainer").innerHTML =
            "<p>Unable to load match data.</p>";
    }
}

// Validate JSON data
function validateData() {
    if (!Array.isArray(tournamentData.teams) ||
        !Array.isArray(tournamentData.matches)) {
        throw new Error("Invalid tournament JSON structure.");
    }

    const teamIds = new Set(
        tournamentData.teams.map(team => team.id)
    );

    tournamentData.matches.forEach(match => {
        if (!teamIds.has(match.team1) ||
            !teamIds.has(match.team2) ||
            match.team1 === match.team2) {
            throw new Error("Invalid team in match " + match.id);
        }

        [match.score1, match.score2].forEach(score => {
            if (score !== null &&
                (!Number.isInteger(score) || score < 0)) {
                throw new Error("Invalid score in match " + match.id);
            }
        });
    });
}

// Two-step profile popup
function setupProfile() {
    const savedName = localStorage.getItem("nickname");
    const savedTeam = localStorage.getItem("favouriteTeam");

    if (savedName && savedTeam &&
        tournamentData.teams.some(team => team.id === savedTeam)) {

        nickname = savedName;
        selectedTeam = savedTeam;

        updateWelcome();
        $("profileModal").classList.add("hidden");

    } else {
        $("profileModal").classList.remove("hidden");
        $("stepOne").hidden = false;
        $("stepTwo").hidden = true;
    }

    $("nextButton").addEventListener("click", () => {
        const name = $("nicknameInput").value.trim();

        if (!name) {
            $("nameError").textContent =
                "Please enter your nickname.";
            return;
        }

        nickname = name;
        $("nameError").textContent = "";

        $("stepOne").hidden = true;
        $("stepTwo").hidden = false;
    });

    $("backButton").addEventListener("click", () => {
        $("stepTwo").hidden = true;
        $("stepOne").hidden = false;
    });

    $("finishButton").addEventListener("click", () => {
        const team = $("teamSelect").value;

        if (!team) {
            $("teamError").textContent =
                "Please select your favourite team.";
            return;
        }

        selectedTeam = team;

        localStorage.setItem("nickname", nickname);
        localStorage.setItem("favouriteTeam", selectedTeam);

        $("profileModal").classList.add("hidden");

        updateWelcome();
        calculatePointsTable();
    });

    $("changeProfile").addEventListener("click", () => {
        $("nicknameInput").value = nickname;
        $("teamSelect").value = selectedTeam || "";

        $("stepOne").hidden = false;
        $("stepTwo").hidden = true;

        $("nameError").textContent = "";
        $("teamError").textContent = "";

        $("profileModal").classList.remove("hidden");
    });

    $("nicknameInput").addEventListener("keydown", event => {
        if (event.key === "Enter") {
            $("nextButton").click();
        }
    });
}

function populateTeamOptions() {
    $("teamSelect").innerHTML =
        '<option value="">Select your team</option>';

    tournamentData.teams.forEach(team => {
        const option = document.createElement("option");

        option.value = team.id;
        option.textContent = team.name;

        $("teamSelect").appendChild(option);
    });
}

function updateWelcome() {
    const team = tournamentData.teams.find(
        t => t.id === selectedTeam
    );

    $("visitorName").textContent = nickname;
    $("favouriteMessage").textContent =
        "Your favourite team: " + (team ? team.name : "Not selected");

}

// Calculate tournament standings
function calculatePointsTable() {

    const stats = {};

    tournamentData.teams.forEach(team => {
        stats[team.id] = {
            id: team.id,
            name: team.name,
            color: team.color,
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

    tournamentData.matches.forEach(match => {

        // Empty or missing score means no data.
        if (
            match.score1 === null ||
            match.score2 === null ||
            match.score1 === undefined ||
            match.score2 === undefined
        ) {
            return;
        }

        const team1 = stats[match.team1];
        const team2 = stats[match.team2];

        team1.played++;
        team2.played++;

        team1.scored += match.score1;
        team1.conceded += match.score2;

        team2.scored += match.score2;
        team2.conceded += match.score1;

        if (match.score1 > match.score2) {
            team1.won++;
            team2.lost++;

            team1.points += 2;

        } else if (match.score2 > match.score1) {
            team2.won++;
            team1.lost++;

            team2.points += 2;

        } else {
            team1.tied++;
            team2.tied++;

            team1.points++;
            team2.points++;
        }
    });

    const standings = Object.values(stats);

    standings.forEach(team => {
        team.runDifference =
            team.scored - team.conceded;
    });

    // Sort: Points → Run Difference → Team Name
    standings.sort((a, b) =>
        b.points - a.points ||
        b.runDifference - a.runDifference ||
        a.name.localeCompare(b.name)
    );

    renderTable(standings);
}

// Display standings
function renderTable(standings) {

    const tbody = $("pointsTable");

    tbody.innerHTML = "";

    standings.forEach((team, index) => {

        const noData = team.played === 0;

        const isFavourite = team.id === selectedTeam;

        const row = document.createElement("tr");

        if (isFavourite) {
            row.classList.add("highlight-row");
        }

        const values = noData
            ? ["No Data", "No Data", "No Data",
               "No Data", "No Data", "No Data"]
            : [
                team.played,
                team.won,
                team.lost,
                team.tied,
                team.points,
                team.runDifference > 0
                    ? "+" + team.runDifference
                    : team.runDifference
            ];

        row.innerHTML = `
            <td class="rank">${index + 1}</td>

            <td>
                <div class="team-name">
                    <span class="team-color"
                        style="background:${team.color}">
                    </span>

                    ${escapeHTML(team.name)}

                    ${isFavourite
                        ? '<span class="favourite-tag">★ YOUR TEAM</span>'
                        : ''}
                </div>
            </td>

            ${values.map((value, i) => `
                <td class="${noData ? 'no-data' :
                    i === 4 ? 'points' :
                    i === 5 && team.runDifference > 0
                        ? 'run-positive' :
                    i === 5 && team.runDifference < 0
                        ? 'run-negative' : ''}">
                    ${value}
                </td>
            `).join("")}
        `;

        tbody.appendChild(row);
    });
}

// Display match cards
function displayMatches() {

    const container = $("matchesContainer");

    container.innerHTML = "";

    tournamentData.matches.forEach(match => {

        const team1 = tournamentData.teams.find(
            t => t.id === match.team1
        );

        const team2 = tournamentData.teams.find(
            t => t.id === match.team2
        );

        const noData =
            match.score1 === null ||
            match.score2 === null ||
            match.score1 === undefined ||
            match.score2 === undefined;

        let result = "MATCH TIED";

        if (!noData) {
            if (match.score1 > match.score2) {
                result = team1.name + " WON";
            } else if (match.score2 > match.score1) {
                result = team2.name + " WON";
            }
        }

        const card = document.createElement("div");

        card.className = "match-card";

        card.innerHTML = `
            <div class="match-top">
                <span>MATCH ${match.id}</span>
                <span>${noData ? "PENDING" : "COMPLETED"}</span>
            </div>

            <div class="match-result">
                <span>${escapeHTML(team1.name)}</span>

                <span class="match-score">
                    ${noData ? "VS" :
                        match.score1 + " - " + match.score2}
                </span>

                <span>${escapeHTML(team2.name)}</span>
            </div>

            <div class="match-status ${noData ? "pending" : ""}">
                ${noData ? "● No Data Available" : "✓ " + result}
            </div>
        `;

        container.appendChild(card);
    });
}

// Dashboard statistics
function updateStatistics() {

    const total = tournamentData.matches.length;

    const completed = tournamentData.matches.filter(match =>
        match.score1 !== null &&
        match.score2 !== null &&
        match.score1 !== undefined &&
        match.score2 !== undefined
    ).length;

    $("totalTeams").textContent =
        String(tournamentData.teams.length).padStart(2, "0");

    $("totalMatches").textContent =
        String(total).padStart(2, "0");

    $("completedMatches").textContent =
        String(completed).padStart(2, "0");

    $("pendingMatches").textContent =
        String(total - completed).padStart(2, "0");
}

// Prevent HTML injection in team names
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}
