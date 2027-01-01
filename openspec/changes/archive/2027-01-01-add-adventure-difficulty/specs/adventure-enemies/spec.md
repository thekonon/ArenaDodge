# Spec Delta

## MODIFIED Requirements

### Requirement: Doors that open when a room is cleared
A door can be made to open when every enemy in its room is defeated. It SHALL then open at once for everyone and stay open. No key opens it. On Hard it is open from the start, unless it is in an arena (see `adventure-difficulty`). A living player within 20 units of touching it while it is closed sees how many enemies are left.

#### Scenario: Last enemy
- **WHEN** the last of 4 enemies in the room is defeated
- **THEN** the door is gone for the whole group

#### Scenario: Still closed
- **WHEN** on Easy or Medium a player stands at the door while 2 enemies are left in the room
- **THEN** they see that 2 enemies are left

#### Scenario: Hard
- **WHEN** an adventure on Hard starts
- **THEN** the door is open although 4 enemies are in the room
