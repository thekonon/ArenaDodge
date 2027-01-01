# touch-controls Specification

## Purpose

Defines playing on phones and tablets: when the game is in touch mode, the twin-stick movement and aim controls, tapping instead of keys on the other screens, the touch wording, fullscreen and landscape, and how the page fits and holds still on a touch screen.

## Requirements

### Requirement: Touch mode
The game SHALL be in touch mode after the screen is touched, and from the start when the device's main pointer is a finger. Pressing a key or moving a mouse leaves touch mode, and touching again returns to it. Touch mode changes only the controls, wording and screen fit; the game rules are the same.

#### Scenario: Phone opens the game
- **WHEN** the game is opened on a phone
- **THEN** it starts in touch mode

#### Scenario: Tablet with a keyboard
- **WHEN** a player in touch mode presses a key on an attached keyboard
- **THEN** touch mode ends and the keyboard prompts are shown

#### Scenario: Touch laptop
- **WHEN** a player on a laptop touches the screen
- **THEN** touch mode starts

### Requirement: Movement stick
In touch mode during a run, a finger placed on the left half of the screen SHALL start a movement stick there, with a reach R of one seventh of the screen's height, at least 40 screen pixels. Dragging moves the character in the drag's direction at full speed × min(1, distance / R), and not at all within 0.1 × R. Lifting the finger stops the character. While the stick is pushed, it is used instead of the movement keys.

#### Scenario: Full push
- **WHEN** the stick is dragged R or further to the right for 1 second of game time, with no upgrades
- **THEN** the character's x position increases by 240 units

#### Scenario: Half push
- **WHEN** the stick is dragged 0.5 × R to the right for 1 second of game time, with no upgrades
- **THEN** the character's x position increases by 120 units

#### Scenario: Diagonal is not faster
- **WHEN** the stick is dragged 2 × R up and to the right for 1 second, with no upgrades
- **THEN** the character moves 240 units in total

#### Scenario: Resting thumb
- **WHEN** the thumb rests within 0.1 × R of where it touched down
- **THEN** the character does not move

#### Scenario: Upgrades and boosts still count
- **WHEN** the stick is pushed fully while Speed Boost is active, with no upgrades
- **THEN** the character moves 360 units per second

### Requirement: Aim stick
In touch mode during a run, a finger placed on the right half of the screen SHALL start an aim stick there, with the same reach and dead zone as the movement stick. While it is dragged beyond its dead zone, the aim points in the drag's direction and the character fires as if Space were held. Releasing it, or returning within the dead zone, stops firing and keeps the last aim.

#### Scenario: Aim and fire
- **WHEN** the aim stick is dragged straight up for 1 second of game time, with no upgrades
- **THEN** the aim points straight up and exactly 6 bullets are fired upward

#### Scenario: Touch without dragging
- **WHEN** a finger rests on the right half without moving beyond the dead zone
- **THEN** no bullet is fired

#### Scenario: Releasing keeps the aim
- **WHEN** the aim stick is released after aiming left
- **THEN** firing stops and the aim stays pointing left

### Requirement: Both thumbs at once
Each stick SHALL follow only the finger that started it, so moving and aiming work at the same time. A finger that lands on a half whose stick is already in use is ignored, and so is a third finger. Each stick is drawn faintly while in use, its base where the finger landed and its knob under the finger, also in the bars beside the arena.

#### Scenario: Strafing
- **WHEN** the left thumb pushes the movement stick right while the right thumb aims up
- **THEN** the character moves right while firing upward

#### Scenario: Extra finger
- **WHEN** a second finger lands on the left half while the movement stick is in use
- **THEN** the movement stick keeps following the first finger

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

### Requirement: Touch wording
In touch mode the screens SHALL say tap instead of naming keys. The start screen says "Tap Play solo to start". The shop says "Tap here to start next run", or "Tap here when ready" in a group. The reset hint says "Tap to reset progress" and then "Tap again to confirm reset". The leave button reads "Leave group", and the start screen's help line says "Left thumb: move · Right thumb: aim and fire", or "Left thumb: move · Auto-fire on: right thumb to aim yourself" with auto-fire on.

#### Scenario: Shop on a phone
- **WHEN** the solo shop opens in touch mode
- **THEN** it shows "Tap here to start next run" and no mention of Space

#### Scenario: Help with auto-fire
- **WHEN** the start screen is shown in touch mode with auto-fire on
- **THEN** its help line says "Left thumb: move · Auto-fire on: right thumb to aim yourself"

### Requirement: Fullscreen in landscape
In touch mode, a tap on Play solo, Create group, Join, or the shop's start or ready prompt SHALL ask the browser for fullscreen and a landscape lock, whenever the page is not already fullscreen. A browser that refuses or lacks fullscreen just keeps playing in the page. The page has a web app manifest, so a game added to the home screen opens fullscreen in landscape.

#### Scenario: First tap goes fullscreen
- **WHEN** a player on an Android phone taps Play solo
- **THEN** the game goes fullscreen in landscape and the run starts

#### Scenario: Back to fullscreen
- **WHEN** a player left fullscreen and then taps the shop's start prompt
- **THEN** the game asks for fullscreen again

#### Scenario: No fullscreen available
- **WHEN** the browser has no fullscreen for pages
- **THEN** the run starts normally in the browser page

### Requirement: Landscape only
While the game is in touch mode and the screen is taller than wide, it SHALL show "Turn your device sideways" over everything and take no input from you. A solo run pauses until the device is turned back; in a group you stand still while the run goes on.

#### Scenario: Turning a phone upright mid-run
- **WHEN** a solo player turns the phone upright during a run and back 5 seconds later
- **THEN** the run continues from where it was, with no game time passed

#### Scenario: Upright in a group
- **WHEN** a group member turns the phone upright during a run
- **THEN** their character stops moving and firing while the others play on

### Requirement: Page holds still on touch screens
In touch mode, touches on the game SHALL never scroll or zoom the page, select text or open the long-press menu, and the arena and its screens keep clear of notches and rounded corners. Text on the game's screens is never smaller than 10 screen pixels.

#### Scenario: Pinch on the arena
- **WHEN** a player pinches with two fingers on the arena
- **THEN** the page does not zoom, and the fingers work the sticks

#### Scenario: Small text on a phone
- **WHEN** the game is shown 585 pixels wide on a phone
- **THEN** name tags and hints are drawn at least 10 screen pixels tall

### Requirement: Auto-fire option
In touch mode, the start screen and the shop SHALL show a button reading "Auto-fire: off" or "Auto-fire: on". Tapping it switches the option, which is saved on the device. During a run in touch mode with auto-fire on and the aim stick not pushed, the character aims at the nearest enemy, shooter or boss on that player's screen and fires as if Space were held; with none on screen it holds fire, even if some are elsewhere on the map. Pushing the aim stick aims and fires as usual.

#### Scenario: Turning it on
- **WHEN** a touch player taps "Auto-fire: off" on the start screen
- **THEN** the button reads "Auto-fire: on", and still does after the page is reloaded

#### Scenario: Shooting the nearest enemy
- **WHEN** auto-fire is on and two enemies are in the arena, one 100 units right of the character and one 300 units above it, for 1 second of game time with no upgrades
- **THEN** the aim points right and exactly 6 bullets are fired

#### Scenario: Nothing to shoot
- **WHEN** auto-fire is on and no enemy or boss is in the arena
- **THEN** no bullet is fired and the aim stays as it was

#### Scenario: Aiming yourself
- **WHEN** auto-fire is on and the aim stick is pushed straight up while an enemy is to the right
- **THEN** the aim points up and bullets fire upward; after the stick is released the aim returns to the enemy

#### Scenario: Each member's own choice
- **WHEN** one group member has auto-fire on and another has it off, with neither touching the aim stick
- **THEN** only the first member fires

#### Scenario: Not on desktop
- **WHEN** the game leaves touch mode after a key press
- **THEN** the button is hidden and the character fires only while Space is held

#### Scenario: Off-screen enemies are ignored
- **WHEN** auto-fire is on and the only enemy is outside the player's view
- **THEN** no bullet is fired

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

### Requirement: Turret button
In touch mode, a Turret button SHALL be shown during a run (not paused) while you hold a turret, labelled with how many. A tap places one at once, 120 units ahead of your character along your aim, or at the nearest point on that line where a turret can stand. Nothing is placed if none fits.

#### Scenario: Tap to place
- **WHEN** a player holding 2 turrets taps the Turret button with open floor ahead
- **THEN** a turret stands 120 units ahead and the button shows 1

### Requirement: Placing a wall on touch
In touch mode, the wall placement view SHALL show Rotate and Cancel buttons: Rotate turns the ghost, Cancel refunds and closes the view. The ghost follows the finger, and lifting the finger where the ghost is green places the wall.

#### Scenario: Placing with a finger
- **WHEN** a player drags the ghost to open floor and lifts their finger
- **THEN** the wall stands there

#### Scenario: Cancel button
- **WHEN** a player taps Cancel during wall placement
- **THEN** no wall is placed and the 200 coins are refunded
