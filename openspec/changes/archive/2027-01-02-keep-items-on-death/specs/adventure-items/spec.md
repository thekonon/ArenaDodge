# Spec Delta

## MODIFIED Requirements

### Requirement: Keys and locked doors
A locked door SHALL stop characters and bullets like a wall. It opens when a player who has the key it needs comes within 5 units of touching it, and then stays open for everyone. The key is kept and opens every door that needs it. The key of a dead teammate in the group opens doors for the living too, as if they had it, so that nobody is stuck while it can't be taken from the body. A player next to a locked door whose key neither they nor a dead teammate has sees which one it needs.

#### Scenario: Opening
- **WHEN** Ana walks against a door that needs the "Cellar key", and she has it
- **THEN** the door is gone for the whole group, and she still has the key

#### Scenario: Without the key
- **WHEN** Ben walks against that door without the key
- **THEN** it stays closed, and he sees that it needs the "Cellar key"

#### Scenario: Teammate has the key
- **WHEN** Ana has the key but is in another room, and Ben stands at the door
- **THEN** it stays closed

#### Scenario: The one with the key is dead
- **WHEN** Ben dies with the Copper key, and Ana walks against the door that needs it
- **THEN** it opens, and Ben still has the key

#### Scenario: Alive but elsewhere
- **WHEN** Ben is alive in another room with the Copper key, and Ana walks against the door
- **THEN** it stays locked, and she sees that it needs the Copper key
