## MODIFIED Requirements

### Requirement: Nothing else happens in an adventure
An adventure SHALL have none of Survival's waves, pickups, score, coins or shop, only its own fights (`adventure-fights`), coins and shops (`adventure-shop`). Playing one never changes the saved progress, a wallet or an account's total score. Turrets bought in Survival are not carried into it. Key 2 sends the blast wave (`adventure-weapons`), never Survival's laser; keys for buying only work in its shops. Touch buttons for items show only when there is one to use or take back.

#### Scenario: Progress is kept
- **WHEN** a player with 900 coins plays a solo adventure to the end and returns to Survival
- **THEN** they have 900 coins and the same upgrades

#### Scenario: Account
- **WHEN** a signed-in player completes an adventure
- **THEN** their total score is unchanged

#### Scenario: Bought turrets
- **WHEN** a solo player who holds 2 turrets in Survival starts an adventure and presses 3
- **THEN** nothing happens, and back in Survival they still hold 2

#### Scenario: Kills
- **WHEN** a solo player defeats 100 chasers and shooters in an adventure
- **THEN** they get no score, no Survival coins and no life for it

#### Scenario: No laser
- **WHEN** a player without the blast wave presses 2 in an adventure
- **THEN** nothing happens
