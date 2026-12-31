# game-session Specification

## Purpose

Defines the lifecycle of a run (start screen, playing, game over, restart), what ends a run, how the score is earned, and what the on-screen HUD shows.

## Requirements

### Requirement: Start screen
When the page loads, the game SHALL show a start screen with the game's title, the prompt "Press Space to start" ("Tap Play solo to start" in touch mode) and the lobby (see `multiplayer-lobby`). No game time passes until the player chooses Play solo or presses Space or Enter while no lobby text field has focus, which starts the selected mode solo, or until they create or join a group.

#### Scenario: Starting the first run
- **WHEN** the player presses Space on the start screen with Survival selected
- **THEN** a run starts with the character at the map's start point, wave 1 beginning and a score of 0

#### Scenario: Typing a name
- **WHEN** the player types a name containing a space into the lobby's name field
- **THEN** no run starts

#### Scenario: Touch prompt
- **WHEN** the start screen is shown in touch mode
- **THEN** it says "Tap Play solo to start"

#### Scenario: Starting an adventure
- **WHEN** the player presses Space on the start screen with Adventure selected
- **THEN** a solo adventure starts

### Requirement: Touching an enemy ends the run
Two objects SHALL count as touching when their circles overlap; a shooter shot touches as in `shooter-enemies`. If an unshielded player touches an enemy, the boss, a boss shot or a shooter shot outside a safety window, that player SHALL lose a life if they have one to spare (see `player-lives`), and otherwise be out of the run. When no player is left in the run, the run SHALL end at once and the game SHALL switch to the shop screen. In solo the only player being out ends the run.

#### Scenario: Caught by an enemy
- **WHEN** an unshielded player on their last life overlaps an enemy's circle
- **THEN** the run ends and the shop screen appears

#### Scenario: Near miss
- **WHEN** an enemy passes close to the player without the circles overlapping
- **THEN** the run continues

#### Scenario: Hit by a boss shot
- **WHEN** a boss shot touches an unshielded player
- **THEN** the run ends and the shop screen appears

#### Scenario: Caught by the boss
- **WHEN** an unshielded player touches the boss
- **THEN** the run ends and the shop screen appears

#### Scenario: Hit by a shooter shot
- **WHEN** a shooter shot touches the only player, who is unshielded
- **THEN** the run ends and the shop screen appears

#### Scenario: Spare life
- **WHEN** an unshielded player with 2 lives touches an enemy
- **THEN** they lose a life and the run continues

### Requirement: Scoring
During a run, the score SHALL go up by 6 points for each whole second of game time survived, by 60 points each time a wave ends and the next one begins, by 15 points for each enemy tier or boss health point removed by a bullet, and by the boss kill bonus. A normal bullet hit removes one tier, and a piercing bullet can remove two. Enemies removed in other ways (a shield absorbing the hit, or a wave ending) score nothing.

#### Scenario: Surviving the first wave
- **WHEN** the player survives the full 15 seconds of wave 1 and wave 2 begins
- **THEN** the score is 150 (90 for time plus 60 for the wave)

#### Scenario: Shooting enemies
- **WHEN** the player shoots 3 enemies within the first 5 seconds of a run
- **THEN** the score after 5 seconds is 75 (30 for time plus 45 for kills)

#### Scenario: Every hit on a strong enemy scores
- **WHEN** the player brings down a tier-2 enemy with two normal bullets
- **THEN** the score goes up by 30 (15 for each hit)

#### Scenario: Piercing scores per tier
- **WHEN** a piercing bullet knocks a tier-3 enemy down to tier 1
- **THEN** the score goes up by 30

#### Scenario: Shield kills score nothing
- **WHEN** a shielded player's shield absorbs an enemy hit
- **THEN** the score does not go up for that enemy

#### Scenario: Hitting the boss scores
- **WHEN** a piercing bullet takes 2 health from the boss
- **THEN** the score goes up by 50

### Requirement: HUD
While a run is in progress, the game SHALL show the score, the wave number, whether the player is shielded, each active boost with its whole seconds left rounded up, and the whole seconds until the next wave, rounded up (15 down to 1). In the final 3 seconds before the next wave the countdown SHALL use a warning colour. While a boss is alive, the countdown SHALL be replaced by a boss health bar labelled with its health, such as `BOSS 37/50`.

#### Scenario: HUD updates
- **WHEN** the player collects a Shield during wave 2
- **THEN** the HUD shows wave 2, the current score, and that the shield is active

#### Scenario: Active boosts are shown
- **WHEN** Rapid Fire has 6.5 seconds remaining and Speed Boost is not active
- **THEN** the HUD shows Rapid Fire with 7 seconds remaining, and does not show Speed Boost

#### Scenario: Boost disappears from the HUD when it ends
- **WHEN** an active boost's time runs out
- **THEN** the HUD no longer shows that boost

#### Scenario: Countdown at the start of a wave
- **WHEN** a wave has just begun
- **THEN** the HUD shows 15 seconds until the next wave

#### Scenario: Countdown rounds up
- **WHEN** 7.5 seconds of the current wave have passed
- **THEN** the HUD shows 8 seconds until the next wave

#### Scenario: Final second
- **WHEN** 14.5 seconds of the current wave have passed
- **THEN** the HUD shows 1 second until the next wave, never 0

#### Scenario: Warning colour in the last 3 seconds
- **WHEN** 3 or fewer seconds remain until the next wave
- **THEN** the countdown is shown in the warning colour

#### Scenario: Normal colour earlier in the wave
- **WHEN** more than 3 seconds remain until the next wave
- **THEN** the countdown is shown in the normal HUD colour

#### Scenario: Countdown restarts with each wave
- **WHEN** wave 2 ends and wave 3 begins
- **THEN** the HUD shows 15 seconds until the next wave

#### Scenario: Boss health bar
- **WHEN** the wave-5 boss has 37 of its 50 health left
- **THEN** the HUD shows a boss health bar labelled `BOSS 37/50` instead of the countdown

#### Scenario: Countdown returns after the boss
- **WHEN** the boss is killed
- **THEN** the health bar is gone and the HUD shows 3 seconds until the next wave in the warning colour

### Requirement: Same speed on every display
How fast the game runs SHALL be the same whatever the display's frame rate. While the browser tab is hidden, the game SHALL not advance, and coming back to the tab SHALL not make the game jump ahead.

#### Scenario: High refresh rate display
- **WHEN** the game is played on a 144 Hz display
- **THEN** enemies and the player move at the same speed as on a 60 Hz display

#### Scenario: Returning to the tab
- **WHEN** the player switches back to the tab after 30 seconds away
- **THEN** the game picks up where it was, without jumping 30 seconds ahead
