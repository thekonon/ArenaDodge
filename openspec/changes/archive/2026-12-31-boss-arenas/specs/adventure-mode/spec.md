# Spec Delta

## MODIFIED Requirements

### Requirement: Teleports
A player whose character's centre comes within 20 units of a teleport's centre SHALL be moved at once to the centre of the teleport it leads to. Only that player moves. A teleport without a destination only receives players, and one that leads out of an arena is closed until its boss is defeated (see `adventure-bosses`). Teleports that lead somewhere, those that don't, and closed ones all look different.

#### Scenario: Through a teleport
- **WHEN** Ana walks onto teleport T1 in room 1, which leads to T1 in room 2
- **THEN** she stands on T1 in room 2, her view shows room 2, and Ben stays where he was

#### Scenario: One way
- **WHEN** a player steps on a teleport without a destination
- **THEN** nothing happens

#### Scenario: Two at once
- **WHEN** two players step on the same teleport together
- **THEN** both arrive at its destination
