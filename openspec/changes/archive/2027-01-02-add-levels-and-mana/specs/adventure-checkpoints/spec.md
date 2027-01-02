# Spec Delta

## MODIFIED Requirements

### Requirement: Continuing
While the adventure is lost, there is a checkpoint and the group may still continue, one press SHALL bring everyone in it back to life at the checkpoint with 2 lives (a Warrior with 4), safe as after a teleport. The adventure's time goes on from when it was lost. Whoever had more lives at most can get them back in a shop.

#### Scenario: Solo
- **WHEN** a solo player who has defeated the laser boss dies in the Blast kingdom and continues
- **THEN** they are at the crossroads with 2 lives

#### Scenario: Group
- **WHEN** Ana and Ben are dead and Ana continues
- **THEN** both are at the crossroads with 2 lives

#### Scenario: More lives before
- **WHEN** a player who had 5 lives at most continues and visits a shop
- **THEN** they have 2 lives, and the shop says that 3 are missing and sells them one by one

#### Scenario: Time
- **WHEN** the adventure was lost at 12:30, and someone continues a minute later
- **THEN** its time goes on from 12:30
