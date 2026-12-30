## MODIFIED Requirements

### Requirement: Throwing a grenade
During a run, each press of 1 SHALL throw one grenade if the player is still in the run and holds at least one: the count drops by one and the grenade flies straight for 0.5 seconds of game time, then explodes where it lands. With a mouse it lands at the cursor, at most 300 units from where it was thrown; on touch screens, 200 units out along the aim direction. It never lands outside the arena. In the shop, key 1 still buys Extra Life.

#### Scenario: Throw at the cursor
- **WHEN** a player holding 1 grenade presses 1 with the cursor 200 units to their right
- **THEN** they hold 0 grenades, and 0.5 seconds later the grenade explodes 200 units to the right of where it was thrown

#### Scenario: Out of range
- **WHEN** the cursor is 500 units from the player when they throw
- **THEN** the grenade explodes 300 units away, toward the cursor

#### Scenario: No grenades
- **WHEN** a player holding no grenades presses 1
- **THEN** nothing is thrown

#### Scenario: Holding the key
- **WHEN** a player holding 3 grenades holds 1 down for 2 seconds
- **THEN** exactly one grenade is thrown

#### Scenario: Key 1 in the shop
- **WHEN** a player holding 1 grenade presses 1 in the shop with enough coins
- **THEN** Extra Life is bought and no grenade is thrown

#### Scenario: Thrower caught
- **WHEN** a group member throws a grenade and is caught before it lands
- **THEN** the grenade still explodes when it lands
