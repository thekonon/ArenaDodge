## MODIFIED Requirements

### Requirement: Scoring
During a run, the score SHALL go up by 6 points for each whole second of game time survived, by 60 points each time a wave ends and the next one begins, by 15 points for each enemy tier or boss health point removed by a bullet, and by the boss kill bonus. A normal bullet hit removes one tier, and a piercing bullet can remove two. Enemies removed in other ways (a shield absorbing the hit, or a wave ending) score nothing.

#### Scenario: Surviving the first wave
- **WHEN** the player survives the full 15 seconds of wave 1 and wave 2 begins
- **THEN** the score is 150 (90 for time plus 60 for the wave)

#### Scenario: Shooting enemies
- **WHEN** the player shoots 3 enemies within the first 5 seconds of a run
- **THEN** the score after 5 seconds is 75 (30 for time plus 45 for kills)

#### Scenario: Every hit on a strong enemy scores
- **WHEN** the player brings down a tier-2 enemy with two normal bullets
- **THEN** the score goes up by 30 (15 for each hit)

#### Scenario: Piercing scores per tier
- **WHEN** a piercing bullet knocks a tier-3 enemy down to tier 1
- **THEN** the score goes up by 30

#### Scenario: Shield kills score nothing
- **WHEN** a shielded player's shield absorbs an enemy hit
- **THEN** the score does not go up for that enemy

#### Scenario: Hitting the boss scores
- **WHEN** a piercing bullet takes 2 health from the boss
- **THEN** the score goes up by 50
