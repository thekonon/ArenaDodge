# Spec Delta

## MODIFIED Requirements

### Requirement: Nothing else happens in an adventure
An adventure SHALL have no waves, Survival pickups, score, coins or shop. Its enemies and lives are those of `adventure-enemies`. Playing one never changes the saved progress, a wallet or an account's total score. Turrets bought in Survival are not carried into it. The keys and buttons for lasers and buying do nothing. The touch buttons for dynamite and turrets are shown only when there is one to use or take back.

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
- **THEN** they get no score, no coins and no life for it
