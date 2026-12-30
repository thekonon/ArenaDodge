## MODIFIED Requirements

### Requirement: Hit by a shooter shot
A shooter shot SHALL touch a player when the player's circle comes within 1.5 units of the shot's segment. Outside a safety window, it costs an unshielded player a life like any other hit, or puts them out of the run on their last life. A shield absorbs it like a boss shot: the shield is used up, the shot is removed and the safety window starts.

#### Scenario: Shot hits
- **WHEN** a shooter shot touches an unshielded player on their last life
- **THEN** that player is out of the run

#### Scenario: Shield takes the shot
- **WHEN** a shooter shot touches a shielded player
- **THEN** the shield is used up, the shot is removed and the player stays in the run
