## ADDED Requirements

### Requirement: Ground that appears
Ground can be made to appear when the boss of its room has half its health. It SHALL then be there at once for everyone, with all plates whole, and replace the ground it covers. It stays when the boss is defeated, and is gone when the fight starts over. Snow that a circle left lies on top of it.

#### Scenario: Half
- **WHEN** a boss falls to half its health, and `thin-ice` of its room waits for that
- **THEN** the plates are there, and crack under players

#### Scenario: Over snow
- **WHEN** it covers a part of a field of snow
- **THEN** players walk on ice there, and in snow on the rest

#### Scenario: The fight starts over
- **WHEN** everyone dies afterwards, the group continues and comes back
- **THEN** the floor is as it was at first
