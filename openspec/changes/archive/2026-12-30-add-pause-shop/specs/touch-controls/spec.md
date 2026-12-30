## MODIFIED Requirements

### Requirement: Tapping instead of keys
On the start screen and in the shop, a tap (touch or mouse click) SHALL do what its key does:
- a shop upgrade row buys it (1–5);
- "C: cannon layout" opens the popup, and a tap outside the popup panel closes it;
- the start prompt starts the next run in solo, or toggles your ready mark in a group;
- the reset hint works like R.

The shop's 0.5-second start guard applies to taps too. In the pause shop the prompt tap resumes the run in solo, or toggles your ready mark in a group.

#### Scenario: Buying with a tap
- **WHEN** the player taps the Movement Speed row with enough coins
- **THEN** Movement Speed goes up one level, as with key 1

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

## ADDED Requirements

### Requirement: Pause button
In touch mode, a Pause button SHALL be shown during a run, solo or group, near the top of the screen, clear of the HUD text. A tap on it works like P. It is hidden on the start screen, in the shop, and while the run is paused. While paused, the movement and aim sticks, the Grenade and Laser buttons are hidden and do nothing, and the pause shop's prompt reads "Tap here to resume" ("Tap here when ready" in a group).

#### Scenario: Pausing on a phone
- **WHEN** a player taps Pause during a solo run in touch mode
- **THEN** the run pauses and the pause shop opens

#### Scenario: Hidden while paused
- **WHEN** the run is paused in touch mode
- **THEN** the Pause button, the sticks and the Grenade and Laser buttons are not shown

#### Scenario: Pause shop on a phone
- **WHEN** a solo run is paused in touch mode
- **THEN** the shop shows "Tap here to resume" and no mention of P or Space

#### Scenario: Keyboard players
- **WHEN** touch mode is off
- **THEN** no Pause button is shown
