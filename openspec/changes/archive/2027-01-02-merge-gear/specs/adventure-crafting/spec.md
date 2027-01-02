# Spec Delta

## MODIFIED Requirements

### Requirement: Crafted speed
Winged boots SHALL make whoever wears them walk faster by 25% of the usual speed, on top of all movement speed buffs and beyond the most that those can give. Snowshoes give 10% in the same way, and deep snow doesn't slow their wearer. Only one pair can be worn, but class boots add up with a pair merged into them (see `adventure-merging`). Ice is as slippery as before. Shop and arena buffs add up with them.

#### Scenario: On top of buffs
- **WHEN** a player with 5 movement speed buffs makes the Winged boots
- **THEN** they walk at 175% of the usual speed

#### Scenario: In snow
- **WHEN** a player who wears Snowshoes walks from usual floor into deep snow
- **THEN** their speed doesn't change

#### Scenario: Through walls
- **WHEN** a player with every speed bonus runs against walls, blocks and closed gates for a minute
- **THEN** they are never inside one

#### Scenario: Merged into class boots
- **WHEN** a player with 5 movement speed buffs wears Mage's shoes of tier 3 with Winged boots merged into them
- **THEN** they walk at 210% of the usual speed
