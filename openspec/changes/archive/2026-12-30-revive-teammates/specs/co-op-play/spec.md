## MODIFIED Requirements

### Requirement: Out for the run
In a group run, a player who would lose the run by being hit on their last life SHALL instead be out until a teammate revives them (see `pause-shop`, "Reviving a teammate") or the run ends. Their character is removed, and they watch the others. The run ends when no player is left in it, and then everyone goes to the shop. A shield and spare lives work for their own player as in solo.

#### Scenario: One player hit
- **WHEN** an unshielded player on their last life is hit while another player is still in the run
- **THEN** the hit player is out, their character is gone, and the run continues

#### Scenario: Last player hit
- **WHEN** the last player still in the run is hit
- **THEN** the run ends and the group shop opens for everyone

#### Scenario: Out until revived
- **WHEN** a player who is out is revived in the pause shop and the run resumes
- **THEN** they move, aim and shoot again, and the run does not end while they are in it
