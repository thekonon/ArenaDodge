# Spec Delta

## MODIFIED Requirements

### Requirement: Keyboard movement
While a run is in progress, the player character SHALL move in the direction of the held movement keys at a constant speed of 240 arena units per second, or 360 while Speed Boost is active. W/Up moves up, S/Down down, A/Left left and D/Right right. Opposing keys held together cancel out on that axis.

#### Scenario: Moving right
- **WHEN** the player holds D for 1 second of game time
- **THEN** the character's x position increases by 240 units and its y position is unchanged

#### Scenario: Moving right with Speed Boost
- **WHEN** the player holds D for 1 second of game time while Speed Boost is active
- **THEN** the character's x position increases by 360 units

#### Scenario: Arrow keys behave like WASD
- **WHEN** the player holds the Up arrow key
- **THEN** the character moves up exactly as if W were held

#### Scenario: Opposing keys cancel
- **WHEN** the player holds A and D together
- **THEN** the character does not move horizontally

#### Scenario: No keys held
- **WHEN** no movement key is held
- **THEN** the character stays where it is
