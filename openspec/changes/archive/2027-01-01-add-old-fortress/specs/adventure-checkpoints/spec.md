## ADDED Requirements

### Requirement: Checkpoints reached by arriving
A room without an arena's boss SHALL be able to have a checkpoint too: the teleport its designer marked. The first time a living player arrives on it, it is the last checkpoint for everyone in the adventure, as after a boss, and they see "Checkpoint reached". Arriving there again changes nothing, and arriving by command counts like a teleport. Players who continue begin on that teleport.

#### Scenario: Half-way
- **WHEN** Ana arrives in the fourth level of the fortress for the first time, and everyone dies later
- **THEN** they continue there, and see "Checkpoint reached" when she arrived

#### Scenario: After a boss
- **WHEN** players reach the Workshop, go back and defeat the last kingdom boss, and then die
- **THEN** they continue from that boss's checkpoint

#### Scenario: Coming back
- **WHEN** players defeat a boss after reaching the fourth level, and walk through that level again
- **THEN** the boss's checkpoint is still the last one

#### Scenario: The main boss again
- **WHEN** everyone dies at the main boss, and they continue after having reached the Workshop last
- **THEN** they are in the Workshop with 2 lives

## MODIFIED Requirements

### Requirement: Choosing on the lost screen
When the group can continue, the lost screen SHALL offer "Continue" and "Start over", and say in which room the checkpoint was reached and, on Medium and Hard, how often they can still continue. Space, Enter or a tap on the button continues; R or its button starts over; a tap elsewhere does nothing. Both work from half a second after the loss. When they can't, the screen is as before, and says so if all continues are used up.

#### Scenario: Keyboard
- **WHEN** a player on Medium who has defeated the laser boss dies and presses Space a second later
- **THEN** they continue, and were told "Observatory" and that 3 are left

#### Scenario: Starting over
- **WHEN** they press R instead
- **THEN** the adventure starts from the beginning for the whole group

#### Scenario: Still shooting
- **WHEN** a player holds Space while they die
- **THEN** nothing is chosen for the first half second

#### Scenario: No checkpoint
- **WHEN** a player dies before any boss is defeated
- **THEN** Space starts again, as before, and "Continue" isn't there

#### Scenario: On a phone
- **WHEN** the screen is open on a phone held sideways
- **THEN** "Continue", "Start over" and "Leave" can all be read and tapped, and none covers another
