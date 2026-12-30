# co-op-play Specification

## Purpose

Defines real-time group runs: who plays, how players are told apart, what happens when a player is hit or disconnects, how waves scale with the number of players, the team score and shared bank, and the group shop with its ready check.

## Requirements

### Requirement: Who plays a group run
Every group member connected when a run starts SHALL play in it, starting spread around the map's start point, each with their own camera (see `game-maps`), each moving, aiming and shooting with their own keyboard and mouse. Each player has their own shield, boosts, aim, fire cooldown and shot count for Piercing and cannons, while upgrade levels and cannons are shared. Members who join during a run watch it.

#### Scenario: Two players start
- **WHEN** a group of 2 connected members starts a run
- **THEN** both characters appear near the map's start point, not on top of each other, and each follows only its own player's input

#### Scenario: Shared upgrades
- **WHEN** the group has Attack Speed level 3 and 2 cannons
- **THEN** every player fires at the level-3 rate and has both cannons

### Requirement: Telling players apart
Each player in a group SHALL have a slot from 1 to 4, shown with its own colour tint on the player sprite and a name tag above the character. The HUD shows your own shield and boosts, the team score and wave, and a list of the run's players with each one's name and whether they are out.

#### Scenario: Name tags
- **WHEN** "Ana" and "Ben" are in a run
- **THEN** each character has its owner's name above it and the two sprites are tinted differently

### Requirement: Out for the run
In a group run, a player who would lose the run by being hit on their last life SHALL instead be out until a teammate revives them (see `pause-shop`, "Reviving a teammate") or the run ends. Their character is removed, and they watch the others. The run ends when no player is left in it, and then everyone goes to the shop. A shield and spare lives work for their own player as in solo.

#### Scenario: One player hit
- **WHEN** an unshielded player on their last life is hit while another player is still in the run
- **THEN** the hit player is out, their character is gone, and the run continues

#### Scenario: Last player hit
- **WHEN** the last player still in the run is hit
- **THEN** the run ends and the group shop opens for everyone

#### Scenario: Out until revived
- **WHEN** a player who is out is revived in the pause shop and the run resumes
- **THEN** they move, aim and shoot again, and the run does not end while they are in it

### Requirement: Pickups in a group
A pickup SHALL go to the first player who touches it, and its effect applies to that player only. A Shield pickup is not chosen while every player still in the run is already shielded. A new pickup spawns at least 200 units from every player still in the run whenever possible.

#### Scenario: Rapid Fire for one
- **WHEN** one player collects a Rapid Fire pickup
- **THEN** only that player's fire rate doubles

### Requirement: Waves scale with players
With P players starting a run, each wave SHALL have round((2 + 2×N) × (1 + 0.5 × (P − 1))) enemies, and each boss SHALL have round(10 × N × (1 + 0.5 × (P − 1))) health. P is fixed for the whole run, even if players are out or disconnect.

#### Scenario: Four players, wave 1
- **WHEN** a run with 4 players reaches wave 1
- **THEN** 10 enemies spawn

#### Scenario: Two players, first boss
- **WHEN** a run with 2 players reaches wave 5
- **THEN** 18 usual enemies and a boss with 75 health spawn

### Requirement: Team score and shared bank
A group run SHALL have one team score, built as in solo from time, waves, every player's hits and the boss bonus. When the run ends, the whole team score SHALL be added to the group's shared wallet once. Every member sees the same wallet and upgrades at all times.

#### Scenario: Banking together
- **WHEN** a group run ends with a team score of 1,200 and the wallet held 300
- **THEN** the group wallet holds 1,500 for every member

### Requirement: Group shop
In a group's shop, any member SHALL be able to buy from the shared wallet with keys 1 to 8, and every member sees the result at once. Each member can open their own cannon layout popup, and dragging there changes the group's shared layout. Space or Enter toggles your ready mark, shown next to your name. The next run starts when every connected member is ready, but never in the first 0.5 seconds after the shop opens.

#### Scenario: Buying for the group
- **WHEN** one member buys Movement Speed level 1 for 150 coins
- **THEN** every member sees 150 fewer coins and Movement Speed level 1

#### Scenario: Waiting for everyone
- **WHEN** 2 of 3 connected members are ready
- **THEN** the run does not start until the third presses Space

#### Scenario: Two members buying at once
- **WHEN** two members both press 2 at the same moment and the wallet only covers one Movement Speed level
- **THEN** exactly one level is bought and the wallet never goes below 0

### Requirement: Leaving and disconnecting
A member who uses Leave group, closes the page or loses connection SHALL leave the group's connected members at once. If they were in a run they are out, and the run ends if no player is left. Members waiting in the shop no longer need their ready mark. Coming back and joining again puts them back in the group, which keeps its bank.

#### Scenario: Leaving the shop
- **WHEN** 1 of 2 members is ready and the other closes the page
- **THEN** the next run starts with the remaining member

#### Scenario: Everyone leaves mid-run
- **WHEN** every player in a run disconnects
- **THEN** the run ends, its team score is added to the wallet, and the group stays saved

#### Scenario: Leaving with the button
- **WHEN** 1 of 2 members is ready and the other uses Leave group
- **THEN** the next run starts with the remaining member

### Requirement: Leave group button
A group's shop SHALL show a Leave group button, also worked by the L key. It is not shown in solo, during a run, or while your cannon layout popup is open, and L does nothing while a text field has focus. Leaving takes you back to the start screen and lobby with your name kept. The group stays in the list with its bank, and you can join it again.

#### Scenario: Leaving to the lobby
- **WHEN** "Ana" presses Leave group in group "Friday"'s shop
- **THEN** Ana sees the start screen and lobby with "Ana" in the name field, and "Friday" is listed with one member fewer

#### Scenario: Shortcut key
- **WHEN** a member presses L in the group shop with the cannon layout popup closed
- **THEN** they leave the group as with the button

#### Scenario: Not during a run
- **WHEN** a group run is being played
- **THEN** no Leave group button is shown and L does nothing

#### Scenario: Not in solo
- **WHEN** a solo player is in the shop
- **THEN** no Leave group button is shown and L does nothing

#### Scenario: Joining again
- **WHEN** a member leaves "Friday", which has 900 coins, and then joins "Friday" again
- **THEN** they are back in its shop and the wallet still holds 900 coins
