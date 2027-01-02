# sound-effects Specification

## Purpose

Lets players hear what happens around them, so that weapons feel strong and dangers are noticed without looking at them, and lets them choose how loud that is.

## Requirements

### Requirement: Sounds of your own actions
Each shot, stab, dash, skill, grenade, laser, blast wave and potion of yours SHALL be heard on the tick in which your screen shows it, also in a group. Guns, staffs, blades and the Google Blaster each have a shot sound of their own. What teammates do on your screen sounds the same at half the loudness. A skill or potion that doesn't work has a short dull sound.

#### Scenario: Shooting in a group
- **WHEN** Ana fires in a group whose server answers after 150 ms
- **THEN** she hears her shot at once, and only once

#### Scenario: A teammate shoots
- **WHEN** Ben fires on Ana's screen
- **THEN** Ana hears it at half the loudness of her own shot

#### Scenario: Not enough mana
- **WHEN** a player presses F without enough mana
- **THEN** they hear the dull sound and no skill sound

### Requirement: Sounds of hits and defeats
A hit that an enemy or boss survives, a defeated enemy, an explosion, a boss appearing and a defeated boss SHALL each have a sound of their own. When a hit defeats an enemy, only the defeat is heard. An enemy that a correction from the server brings back for less than half a second isn't heard again when it goes.

#### Scenario: Two hits
- **WHEN** a yellow enemy is hit twice
- **THEN** the first hit has the hit sound and the second only the defeat sound

#### Scenario: Corrected by the server
- **WHEN** an enemy disappears, is back for 0.1 seconds and disappears again
- **THEN** its defeat is heard once

#### Scenario: Leaving the room
- **WHEN** a player teleports away from five living enemies
- **THEN** no defeat is heard

### Requirement: Sounds about yourself
You SHALL hear when you lose your shield, lose a life, die, are brought back and get a life, each with a sound of its own. Losing a life is louder than all sounds of shots and hits. A teammate's death is heard wherever they are.

#### Scenario: Shield
- **WHEN** a shielded player is hit
- **THEN** they hear the shield break, and not a lost life

#### Scenario: A teammate dies elsewhere
- **WHEN** Ben dies in another room
- **THEN** Ana hears that a teammate died

### Requirement: Sounds of finding and opening
Your picking up of coins, items, letters and power-ups, your levels and crafting, purchases (in a group also teammates', as the coins are shared), and in your room an opened door or solved puzzle SHALL be heard, as well as your teleports, a checkpoint, a new wave, and a completed or lost run or adventure. What you already have when a game begins, continues or is joined makes no sound.

#### Scenario: Many coins
- **WHEN** a player picks up six piles of coins within 0.1 seconds
- **THEN** they hear at most two coin sounds

#### Scenario: Continuing a saved adventure
- **WHEN** a player continues an adventure with 20 items
- **THEN** no item is heard

### Requirement: Warning sounds
Whenever an attack is marked before it hurts, a warning SHALL be heard as the mark appears: a deep one for a boss, a short high one for everything else, such as a sentry, bomber, fire spitter, frost mage or volcano. Each attack of a boss that comes in rounds warns for every round that is marked. Warnings are heard over shots and hits, from your whole room.

#### Scenario: Charge
- **WHEN** a charging beast marks its way
- **THEN** the deep warning is heard at that moment, before it runs

#### Scenario: A bomber behind you
- **WHEN** a bomber in your room begins to swell outside your screen
- **THEN** the high warning is heard from its side

#### Scenario: Another room
- **WHEN** a teammate fights a boss in another room
- **THEN** you don't hear its warnings

### Requirement: Pleasant also in a crowd
Apart from warnings and teammates' deaths, only what is on your screen or up to 200 units beside it SHALL be heard, from the left or right as it lies. The same sound begins at most once every 50 ms, and at most 16 sounds play at once. When there are more, shots and hits give way first. However many play, nothing crackles.

#### Scenario: A full arena
- **WHEN** a laser defeats 30 enemies at once
- **THEN** one defeat sound is heard at a time, at a normal loudness

#### Scenario: From the side
- **WHEN** an enemy is defeated at the left edge of the screen
- **THEN** it is heard mostly from the left

### Requirement: When nothing can be heard
Sound SHALL begin with the first key, click or tap on the page, as browsers demand. Nothing plays while the tab is hidden, and nothing is made up for afterwards. In a browser that can't play sound, or refuses to, the game works as it would without any.

#### Scenario: Other tab
- **WHEN** a group player looks at another tab for 20 seconds and comes back
- **THEN** it was silent meanwhile, and the 20 seconds aren't heard afterwards

#### Scenario: No sound possible
- **WHEN** the browser can't play sound
- **THEN** the game starts and plays without an error

### Requirement: Volume
The start screen, the shop, the paused run, and an adventure's menu, lost and complete screens SHALL show a Sound button at the bottom right with the volume, as "Sound: 50%" or "Sound: off". It opens and closes a slider from 0 to 100 in steps of 5, at first 50. Changing it is heard at once. A click elsewhere closes it. It is not shown during play, and never covers other buttons or text.

#### Scenario: Louder
- **WHEN** a player moves the slider to 80
- **THEN** a sound is heard at that loudness, and the button reads "Sound: 80%"

#### Scenario: Keys after using it
- **WHEN** a player has moved the slider and presses P or Space
- **THEN** the game reacts as always

#### Scenario: Silent
- **WHEN** the slider is at 0
- **THEN** nothing is heard and the button reads "Sound: off"

### Requirement: Mute key
N SHALL mute and unmute all sound at any time, except while typing in a text field. Unmuting brings back the volume from before, or 50 if that was 0. Moving the slider above 0 unmutes as well. For a second after N is pressed during play, "Sound off" or "Sound on" is shown.

#### Scenario: Mute and back
- **WHEN** a player with the volume at 80 presses N twice
- **THEN** it is silent after the first, and at 80 again after the second

#### Scenario: Typing a name
- **WHEN** a player types "Nina" as their name
- **THEN** the sound stays as it was

### Requirement: Sound settings are remembered
The volume and whether it is muted SHALL be saved on the device and apply again after a reload. Each player in a group has their own. Without readable settings the volume is 50 and not muted, and where nothing can be saved the choice applies until the page is closed.

#### Scenario: Reload
- **WHEN** a player sets 30, mutes and reloads
- **THEN** it is silent, and N brings back 30

#### Scenario: Damaged setting
- **WHEN** the saved volume is "loud" or 900
- **THEN** it is 50 and not muted
