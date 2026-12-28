## MODIFIED Requirements

### Requirement: Scoring
During a run, the score SHALL go up by 10 points for each whole second of game time survived, by 100 points each time a wave ends and the next one begins, and by 25 points for each enemy tier removed by a bullet. A normal bullet hit removes one tier, whether it knocks the enemy down or destroys it, and a piercing bullet can remove two. Enemies removed in other ways (a shield absorbing the hit, or a wave ending) score nothing.

#### Scenario: Surviving the first wave
- **WHEN** the player survives the full 15 seconds of wave 1 and wave 2 begins
- **THEN** the score is 250 (150 for time plus 100 for the wave)

#### Scenario: Shooting enemies
- **WHEN** the player shoots 3 enemies within the first 5 seconds of a run
- **THEN** the score after 5 seconds is 125 (50 for time plus 75 for kills)

#### Scenario: Every hit on a strong enemy scores
- **WHEN** the player brings down a tier-2 enemy with two normal bullets
- **THEN** the score goes up by 50 (25 for each hit)

#### Scenario: Piercing scores per tier
- **WHEN** a piercing bullet knocks a tier-3 enemy down to tier 1
- **THEN** the score goes up by 50

#### Scenario: Shield kills score nothing
- **WHEN** a shielded player's shield absorbs an enemy hit
- **THEN** the score does not go up for that enemy
