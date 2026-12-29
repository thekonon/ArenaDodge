# score-ranks Specification

## Purpose

Defines a signed-in player's total score across all their runs, the rank it earns every 20,000 points, and the movement and fire-rate bonus each rank gives, up to rank 10.

## Requirements

### Requirement: Total score
A signed-in player's total score SHALL grow by each run's final score: for a solo run, the score sent from their browser when the run ends; for a group run, the team score, credited by the server to every signed-in member who played the run, including those out before it ended. A solo run's score is accepted only as a whole number from 0 to 10,000,000. Runs played as a guest, or while the server can't be reached, are not counted.

#### Scenario: Solo run counts
- **WHEN** Ana, signed in with a total of 5,000, ends a solo run with 1,260 points
- **THEN** her total score becomes 6,260

#### Scenario: Group run counts for each member
- **WHEN** Ana and Cy, both signed in, play a group run that ends with a team score of 3,000
- **THEN** both of their totals grow by 3,000

#### Scenario: Watching doesn't count
- **WHEN** a signed-in player joins during a run and only watches it
- **THEN** their total score does not change from that run

### Requirement: Rank
A signed-in player's rank SHALL be min(10, floor(total score / 20,000)). The start screen shows the signed-in nickname, the total score, the rank with its bonus, and the total needed for the next rank, below rank 10.

#### Scenario: Rank 2
- **WHEN** a player's total score is 45,600
- **THEN** their rank is 2, and the start screen says "Rank 2: +6% speed and fire rate · next at 60,000"

#### Scenario: Top rank
- **WHEN** a player's total score is 250,000
- **THEN** their rank is 10, shown with "+30% speed and fire rate" and no next rank

### Requirement: Rank bonus
At rank R, a player's movement speed SHALL be multiplied by 1 + 0.03 × R and their fire rate multiplied by the same factor, on top of upgrades and power-ups, in solo and in groups. The rank used is the one the player had when the run started. Group members' bonuses are their own. Guests have rank 0.

#### Scenario: Rank 10 moves faster
- **WHEN** a rank-10 player with no upgrades holds D for 1 second of game time
- **THEN** the character moves 312 units

#### Scenario: Rank 10 fires faster
- **WHEN** a rank-10 player with no upgrades holds Space for 1 second of game time
- **THEN** exactly 8 bullets are fired

#### Scenario: Ranking up between runs
- **WHEN** a solo run lifts a player from rank 1 to rank 2
- **THEN** the next run uses the rank-2 bonus
