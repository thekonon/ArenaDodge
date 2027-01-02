# Spec Delta

## ADDED Requirements

### Requirement: Continuing before a boss
When a living player has entered an arena whose boss isn't defeated, the group SHALL continue from then on in the room before that arena, on the teleport that leads into it. This doesn't matter how the player got there, and no message says it. It ends when the group reaches a checkpoint or enters another such arena, as the last one counts. The teleport takes players in only once they have stepped off it.

#### Scenario: First boss
- **WHEN** a solo player with 4 damage power-ups, 200 coins and 2 mana potions dies at the laser boss, their first one, and continues
- **THEN** they stand in the room before the Observatory with all of that, and the boss has full health when they enter

#### Scenario: Later boss
- **WHEN** a group that has defeated the laser boss dies at the wave boss and continues
- **THEN** they are in the room before the wave boss, not at the crossroads

#### Scenario: Boss defeated
- **WHEN** they defeat the wave boss and die later in a level of the third kingdom
- **THEN** they continue at the crossroads, the wave boss's checkpoint

#### Scenario: Through the yard
- **WHEN** a player enters the Throne Room through its portal in the yard and dies there
- **THEN** they continue in the Workshop, next to the way into the Throne Room

#### Scenario: Standing still
- **WHEN** they continue and press nothing
- **THEN** they stay in the room before the arena

## MODIFIED Requirements

### Requirement: Continuing
While the adventure is lost, one press SHALL bring everyone in it back to life with 2 lives (a Warrior with 4), safe as after a teleport: at the last checkpoint or before the last boss (see "Continuing before a boss"), and without either at the start point. This works on every difficulty, as often as they like. The adventure's time goes on from when it was lost. Whoever had more lives at most can get them back in a shop.

#### Scenario: Solo
- **WHEN** a solo player who has defeated the laser boss dies in the Blast kingdom and continues
- **THEN** they are at the crossroads with 2 lives

#### Scenario: Group
- **WHEN** Ana and Ben are dead and Ana continues
- **THEN** both are at the crossroads with 2 lives

#### Scenario: More lives before
- **WHEN** a player who had 5 lives at most continues and visits a shop
- **THEN** they have 2 lives, and the shop says that 3 are missing and sells them one by one

#### Scenario: No boss reached yet
- **WHEN** a solo player with 130 coins, a key and level 3 dies in the second level of the first kingdom they visit, and continues
- **THEN** they are at the start point with all of that, and the doors they opened are still open

#### Scenario: Again and again on Hard
- **WHEN** a solo player on Hard has continued 5 times and dies again
- **THEN** they can continue

#### Scenario: Time
- **WHEN** the adventure was lost at 12:30, and someone continues a minute later
- **THEN** its time goes on from 12:30

### Requirement: Choosing on the lost screen
The lost screen SHALL offer "Continue" and "Start over", and say where they would continue: which room's checkpoint, before which boss, or at the start. Space, Enter or a tap on the button continues; R or its button starts over; a tap elsewhere does nothing. Both work from half a second after the loss.

#### Scenario: Keyboard
- **WHEN** a player on Medium who has defeated the laser boss dies and presses Space a second later
- **THEN** they continue, and were told "Observatory"

#### Scenario: Starting over
- **WHEN** they press R instead
- **THEN** the adventure starts from the beginning for the whole group, and nobody has anything

#### Scenario: Still shooting
- **WHEN** a player holds Space while they die
- **THEN** nothing is chosen for the first half second

#### Scenario: No checkpoint
- **WHEN** a player dies before they have been in any arena or reached a checkpoint
- **THEN** the screen says that they continue at the start, and Space does that

#### Scenario: On a phone
- **WHEN** the screen is open on a phone held sideways
- **THEN** "Continue", "Start over" and "Leave" can all be read and tapped, and none covers another

## REMOVED Requirements

### Requirement: How often
**Reason**: Dying at a boss shouldn't cost players what they carry. Once the continues were used up, starting over was the only choice, and it empties every bag.
**Migration**: None. A group can always continue, and adventures saved with used continues go on without a limit.
