## MODIFIED Requirements

### Requirement: Tapping instead of keys
On the start screen and in the shop, a tap (touch or mouse click) SHALL do what its key does:
- a shop row buys it (1–9 and 0);
- "C: cannon layout" opens the popup, and a tap outside the popup panel closes it;
- the start prompt starts the next run in solo, or toggles your ready mark in a group;
- the reset hint works like R.

The shop's 0.5-second start guard applies to taps too. In the pause shop the prompt tap resumes the run in solo, or toggles your ready mark in a group.

#### Scenario: Buying with a tap
- **WHEN** the player taps the Movement Speed row with enough coins
- **THEN** Movement Speed goes up one level, as with key 2

#### Scenario: Next run with a tap
- **WHEN** a solo player taps the start prompt 1 second after the shop opened
- **THEN** a new run starts

#### Scenario: Tap during the guard
- **WHEN** a solo player taps the start prompt 0.2 seconds after the shop opened
- **THEN** the shop stays open

#### Scenario: Ready in a group
- **WHEN** a group member taps the ready prompt
- **THEN** their ready mark is toggled, as with Space

#### Scenario: Reset needs two taps
- **WHEN** a solo player taps the reset hint once and then once more
- **THEN** progress is reset only after the second tap

#### Scenario: Closing the cannon layout
- **WHEN** the popup is open and the player taps outside its panel
- **THEN** the popup closes

#### Scenario: Resuming with a tap
- **WHEN** a solo player taps the prompt in the pause shop 1 second after pausing
- **THEN** the paused run continues

#### Scenario: Reviving with a tap
- **WHEN** a group member taps the Revive row in the pause shop while Cy is out and the wallet holds 10,000 coins
- **THEN** Cy is revived, as with key 9

#### Scenario: Restoring lives with a tap
- **WHEN** a player with 1 life of 2 and 1,000 coins taps the Restore lives row in the pause shop
- **THEN** they have 2 lives, as with key 0
