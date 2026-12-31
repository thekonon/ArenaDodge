# Spec Delta

## MODIFIED Requirements

### Requirement: Signs in a room file
An object of class `sign` SHALL have the property `text`, 1 to 200 characters. Drawn as a rectangle, its text is as wide as that; as a point, 300 units. The property `size` = `large` makes it a heading, and `color` gives it a colour. In the text, `{move}`, `{aim}`, `{shoot}`, `{bag}`, `{map}`, `{shop}`, `{menu}`, `{dynamite}` and `{turret}` stand for that control on the player's device. No text, a longer one, other words in braces, or a place outside the room is a mistake, reported like others.

#### Scenario: A sign
- **WHEN** a room has a `sign` with `text` = "Move: {move}"
- **THEN** a player with a keyboard reads "Move: WASD or arrows" there

#### Scenario: Misspelled control
- **WHEN** a sign has the text "Press {bagg}"
- **THEN** it is reported with the names that exist

#### Scenario: Next to a wall
- **WHEN** a sign is 5 units from a wall, and a teleport lies on it
- **THEN** the check says the world is fine

#### Scenario: The map's key
- **WHEN** a sign has the text "Map: {map}"
- **THEN** a player with a keyboard reads "Map: M", and one on a phone "Map: Map button"
