# Spec Delta

## MODIFIED Requirements

### Requirement: Materials
There SHALL be steel, crystal and feathers for the craftsman, hide and iron for crafters, and gems (see `adventure-class-armour`). A piece that any player picks up counts for everyone in the adventure, also for those who are dead or join later: each of them can use it once. Everyone sees what was found. Materials aren't carried: they aren't lost by dying, leaving or continuing, and they are gone when the adventure starts over. The bag shows how many of each a player has left.

#### Scenario: For everyone
- **WHEN** Ana picks up 2 steel while Ben is in the Grasslands
- **THEN** both have 2 steel

#### Scenario: Each uses their own
- **WHEN** Ana makes an item for 2 steel
- **THEN** she has 2 steel less, and Ben has as much as before

#### Scenario: Joining later
- **WHEN** Cleo joins after 6 pieces were found
- **THEN** she has those 6 pieces

#### Scenario: Dying
- **WHEN** a player with 3 crystals dies
- **THEN** nothing of it lies on the ground, and they still have 3 when they live again

#### Scenario: Starting over
- **WHEN** the adventure starts over
- **THEN** nobody has any material, and all lie at their places
