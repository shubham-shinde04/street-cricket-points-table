
# 🏏 StreetLeague - Cricket Points Table

A responsive Street Cricket Tournament Points Table built using HTML, CSS, JavaScript and JSON.

## Features

- 5 fictional cricket teams.
- 9 sample matches with runs scored.
- Automatic points table calculation.
- Win = 2 points, Tie = 1 point, Loss = 0 points.
- Automatic run difference calculation.
- Sorting by points, run difference and team name.
- Incomplete matches are marked as No Data.
- Teams without matches display No Data.
- Two-step nickname and favourite team popup.
- Favourite team highlighting.
- Browser localStorage for visitor preferences.
- Responsive mobile-friendly design.
- JSON-based match data. Update matches.json without changing JavaScript.

## Technologies Used

- HTML5
- CSS3
- Vanilla JavaScript
- JSON
- Browser localStorage

## How to Run

1. Clone or download this repository.
2. Open the project in Visual Studio Code.
3. Install the Live Server extension.
4. Right-click index.html.
5. Select Open with Live Server.

The application fetches tournament data from Data/matches.json.

## AI Tools Used

- ChatGPT
- GitHub Copilot

## One Thing I Checked and Fixed Myself

I tested the incomplete match scenario to ensure that an empty score is treated as No Data instead of zero. I also verified that incomplete matches do not affect team statistics or points.

## Data Update

To update the tournament, edit Data/matches.json.

The points table, match results and statistics are recalculated automatically without changing the JavaScript code.

## Scoring Rules

| Result | Points |
|---|---:|
| Win | 2 |
| Tie | 1 |
| Loss | 0 |

## Author

Shubham Shinde
