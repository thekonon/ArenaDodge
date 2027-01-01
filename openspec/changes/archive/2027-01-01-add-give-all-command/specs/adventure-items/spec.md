# Spec Delta

## ADDED Requirements

### Requirement: Room in the inventory
The inventory SHALL show up to 20 kinds of items at once without scrolling, in rows of 4. With more, the rows scroll up and down only, and no scrollbar covers an item.

#### Scenario: Everything
- **WHEN** a player carries 17 kinds of items and opens the inventory
- **THEN** all 17 are seen whole, on a desktop and on a phone

#### Scenario: Even more
- **WHEN** a player carries 21 kinds of items
- **THEN** they can scroll to the last one, and the fourth item of each row is seen whole
