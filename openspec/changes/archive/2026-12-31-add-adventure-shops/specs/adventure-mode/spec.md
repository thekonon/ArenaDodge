# Spec Delta

## MODIFIED Requirements

### Requirement: Teleports
A player whose character's centre comes within 20 units of a teleport's centre SHALL be moved at once to the centre of the teleport it leads to. Only that player moves. A teleport without a destination only receives players, and one that leads out of an arena or a fight room is closed until the fight there is won (see `adventure-bosses`, `adventure-fights`). Teleports that lead somewhere, those that don't, and closed ones all look different.

#### Scenario: Through a teleport
- **WHEN** Ana walks onto teleport T1 in room 1, which leads to T1 in room 2
- **THEN** she stands on T1 in room 2, her view shows room 2, and Ben stays where he was

#### Scenario: One way
- **WHEN** a player steps on a teleport without a destination
- **THEN** nothing happens

#### Scenario: Two at once
- **WHEN** two players step on the same teleport together
- **THEN** both arrive at its destination

### Requirement: Adventure screen
During an adventure the screen SHALL show the name of your room, the time so far, your lives as hearts, your coins and, in a group, each player's name with the room they are in and whether they are dead. An off-screen arrow points to each teammate, alive or dead, and to the boss once it is awake, if they are in your room but out of your view. The help line names only the controls that work in an adventure, including B for the inventory, and E next to a shop.

#### Scenario: Where is Ben
- **WHEN** Ben goes through a teleport to the room called "Cellar"
- **THEN** Ana's player list shows "Cellar" next to Ben, and she sees no arrow to him

#### Scenario: Same large room
- **WHEN** Ben is in Ana's room but outside her view
- **THEN** an arrow in his colour points toward him

#### Scenario: Dead teammate
- **WHEN** Ben has died in the Cellar
- **THEN** Ana's player list shows that he is dead and in the Cellar, and in that room she sees his body or an arrow to it

#### Scenario: Being dead
- **WHEN** Ben is dead
- **THEN** he sees that he is, and that a teammate with a heart can bring him back

### Requirement: Nothing else happens in an adventure
An adventure SHALL have none of Survival's waves, pickups, score, coins or shop, only its own fights (`adventure-fights`), coins and shops (`adventure-shop`). Playing one never changes the saved progress, a wallet or an account's total score. Turrets bought in Survival are not carried into it. The key and button for lasers do nothing, and those for buying only work in its shops. The touch buttons for dynamite and turrets are shown only when there is one to use or take back.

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
