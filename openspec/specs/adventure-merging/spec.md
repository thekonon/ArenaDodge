# adventure-merging Specification

## Purpose

Lets players combine the armour of their class with other gear for the same body part, so that nothing they have found or made is useless.

## Requirements

### Requirement: What can be merged
A piece of class armour SHALL take in one other piece of gear for the same body part: for the head a leather cap or Guardian helmet, for the shoulders shoulder pads or a Heat cloak, for the body a leather vest or Plate armour, and for the feet leather boots, Winged boots, Snowshoes or Obsidian boots. The player has to have both, worn or in the inventory. Each piece of class armour takes in one in the whole adventure.

#### Scenario: Same body part
- **WHEN** a Hunter with the Hunter's coat and Plate armour merges them
- **THEN** they have the Hunter's coat with Plate armour in it, and no other Plate armour

#### Scenario: Other body part
- **WHEN** a Hunter has the Hunter's cloak and Plate armour, but no Hunter's coat
- **THEN** they can't be merged, and both can be worn at the same time as before

#### Scenario: A second one
- **WHEN** a Mage whose shoes hold Winged boots also has Snowshoes
- **THEN** the Snowshoes can't be merged, and the window says what the shoes hold

### Requirement: Merging at the crafter
Only the crafter of the player's own class SHALL merge, for 200 of the player's coins and no material. The merged piece is put on at once. In a group it reacts at once on the player's own screen, and the server decides. Without enough coins nothing happens, and the window says how many are missing.

#### Scenario: Paid
- **WHEN** a Warrior with 250 coins merges a Guardian helmet into the Warrior's helm
- **THEN** they wear it at once and have 50 coins

#### Scenario: Too few coins
- **WHEN** a Warrior with 120 coins opens the page
- **THEN** nothing can be merged, and it says that 80 more coins are needed

#### Scenario: Slow connection
- **WHEN** a group player whose round trip takes 200 ms merges two pieces
- **THEN** they see it at once, it costs 200 coins once, and nothing jumps back

#### Scenario: Tampered request
- **WHEN** a browser asks to merge what its player doesn't have, pieces that don't fit, or away from their class's crafter
- **THEN** nothing happens

### Requirement: Both benefits
A worn merged piece SHALL give everything that both pieces give when worn, added up: lives, attacks, weapon levels, speed, the shield, and protection from heat, lava and snow. Class armour gives what its tier says and can be raised with gems as before. In the inventory it gives nothing, as all gear.

#### Scenario: Boots
- **WHEN** a Hunter without buffs wears Hunter's boots of tier 1 with Winged boots in them
- **THEN** they walk at 140% of the usual speed

#### Scenario: Helmet
- **WHEN** a Hunter wears the Hunter's hood with a Guardian helmet in it
- **THEN** they attack 15% more often and have a shield that is back 15 seconds after a hit

#### Scenario: Shoulders
- **WHEN** a Hunter wears the Hunter's cloak of tier 1 with a Heat cloak in it
- **THEN** their weapon is 2 levels higher, and they heat up half as fast

#### Scenario: A gem afterwards
- **WHEN** a Warrior uses a gem on Warrior's mail of tier 1 with Plate armour in it
- **THEN** it gives 3 lives of its own and 2 of the Plate armour

### Requirement: Lives when merging
Merging SHALL raise the lives a player can have by what is added to what they wore on that body part, and give them as many at once. Taking the merged piece off lowers the most by all its lives, and putting it on again gives none back, as with other gear.

#### Scenario: Coat worn
- **WHEN** a Hunter with 3 of 6 lives who wears the Hunter's coat of tier 1 merges Plate armour into it
- **THEN** they have 5 of 8 lives

#### Scenario: Plate armour worn
- **WHEN** a Hunter with 7 of 7 lives who wears Plate armour merges it into the coat of tier 1 in their inventory
- **THEN** they wear the coat and have 8 of 8 lives

#### Scenario: Off and on
- **WHEN** a player with 8 of 8 lives takes off a coat that gives 3 in all, and puts it on again
- **THEN** they have 5 of 8 lives

### Requirement: Merging is for good
A merge SHALL not be undone or changed. Before it the window asks: the first press turns the button into "For good?" for 3 seconds, and only a second press merges; two presses within 0.4 seconds count as one. The added piece counts as owned: it can't be made, found or given again.

#### Scenario: Asked first
- **WHEN** a player presses "Merge" once and waits 4 seconds
- **THEN** nothing is merged or paid, and the button reads "Merge" again

#### Scenario: Double click
- **WHEN** a player double-clicks "Merge"
- **THEN** nothing is merged yet, and the button asks "For good?"

#### Scenario: Made again
- **WHEN** a player whose Plate armour is merged visits the craftsman
- **THEN** he says that it is made already

#### Scenario: Lying there
- **WHEN** a player whose leather vest is merged walks over the one in Hedge Ring
- **THEN** it stays there for the others

### Requirement: Merges belong to the player
A merge SHALL stay with the player who made it until the adventure starts over: through death, continuing, leaving and coming back. Dropping the merged piece drops only the class armour. Whoever takes it has it without the added piece; its first owner has both benefits again once they have the piece again.

#### Scenario: Dropped for a teammate
- **WHEN** Ana drops her Hunter's coat with Plate armour in it, and Ben, a Hunter without one, takes it
- **THEN** Ben has a Hunter's coat of tier 1 without Plate armour

#### Scenario: Taken back
- **WHEN** Ana takes her coat back later and wears it
- **THEN** it has Plate armour in it again, and she gets no lost lives back

#### Scenario: Starting over
- **WHEN** the adventure starts over
- **THEN** nobody has a merge

### Requirement: The Merge page
The window of a class's crafter SHALL have two pages, "Make" and "Merge", and open on "Make". "Merge" lists each piece the player carries or wears that fits into armour of their class, with the piece it goes into, what both then give, the price, and a button; keys 1 to 8 press the first eight. Where it isn't possible it says why. Other classes' crafters and the craftsman have no such page.

#### Scenario: One fits
- **WHEN** a Hunter with the Hunter's coat and Plate armour opens the page
- **THEN** they read "Plate armour into Hunter's coat", that they would have 3 more lives, and "200 coins"

#### Scenario: Class armour missing
- **WHEN** a Hunter has Winged boots but no Hunter's boots
- **THEN** the line says that Hunter's boots have to be made first, and the button does nothing

#### Scenario: Nothing to merge
- **WHEN** a player without other gear opens the page
- **THEN** it says what can be merged and where such gear comes from

#### Scenario: Phone
- **WHEN** a touch player with all ten pieces opens the page on a phone of 844 × 390
- **THEN** every line can be read, scrolled to and tapped, and the window can be closed

### Requirement: Merged pieces in the inventory
The inventory SHALL show a merged piece as one thing named after both, such as "Hunter's coat + Plate armour", with the picture of the class armour, and describe what each of the two gives. Its buttons are those of other gear.

#### Scenario: Worn
- **WHEN** a player chooses the body slot with a merged coat
- **THEN** they read both names and what each gives, and can take it off or drop it
