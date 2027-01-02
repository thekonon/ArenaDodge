# Spec Delta

## MODIFIED Requirements

### Requirement: What players keep
After continuing, every player SHALL have the buffs, powers, weapons, keys, other items and coins they had when they died last; only hearts are gone if somebody else has picked them up since. A heart that lay at the body of someone who has left the group stays on the ground.

#### Scenario: Everything back
- **WHEN** a player dies with the Laser key, the laser bot, 4 damage power-ups and 120 coins, and continues
- **THEN** they have all of it, and nothing lies where they died

#### Scenario: Taken by a teammate
- **WHEN** Ben dies with the Laser key and a heart, Ana picks up the heart and dies too before she reaches him, and they continue
- **THEN** Ana has the heart, and Ben has the key but no heart

#### Scenario: Left the group
- **WHEN** Ben dies with a heart and leaves, then Ana dies and continues
- **THEN** the heart still lies where Ben died, and she can fetch it
