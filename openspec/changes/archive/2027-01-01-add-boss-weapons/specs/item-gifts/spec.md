## MODIFIED Requirements

### Requirement: Item ids
Every item of an adventure SHALL have an id of lower-case words joined by `-`. Items that are all alike have the ids `speed`, `attack-speed`, `damage`, `piercing`, `heavy-rounds`, `shield`, `life`, `heart`, `dynamite`, `turret`, `laser-bot`, `blast-wave` and `ring-cannon`. Each key and letter has an id made from its name, such as `laser-key`. Two items never have the same id: a later letter of the same name gets `-2`. Several keys of one name open the same doors and share one id.

#### Scenario: A key
- **WHEN** the world has a key named "Laser key"
- **THEN** its id is `laser-key`

#### Scenario: Same names
- **WHEN** the world has two letters named "Torn note"
- **THEN** their ids are `torn-note` and `torn-note-2`

#### Scenario: Named like a kind
- **WHEN** the world has a key named "Turret"
- **THEN** its id is `turret-2`, and `turret` still means the turret

### Requirement: When an item can't be given
When a gift isn't possible, nothing SHALL change, and the answer says why: no item has that id, no player of that name is playing, the player is in a Survival game, is dead, or the adventure is over. A gift that would do nothing is refused as well: a sixth `speed` or `attack-speed`, or a second `piercing`, `shield`, `heavy-rounds`, `laser-bot`, `blast-wave` or `ring-cannon`.

#### Scenario: Wrong id
- **WHEN** the host types `give lazer-key Ana`
- **THEN** the window says that there is no such item, and that `items` lists them

#### Scenario: Nobody of that name
- **WHEN** the host types `give speed Zoe` and no Zoe is in a group
- **THEN** the window says so, and names the players who are in Adventure groups

#### Scenario: Survival
- **WHEN** Ana plays in a Survival group and the host types `give speed Ana`
- **THEN** the window says that items are only for adventures

#### Scenario: Dead player
- **WHEN** Ben is dead and the host types `give life Ben`
- **THEN** the window says that he is dead and needs a teammate with a heart

#### Scenario: Enough of them
- **WHEN** a player already carries 5 movement speed buffs and is to get another
- **THEN** the window says that it would do nothing, and they still carry 5

#### Scenario: A second weapon
- **WHEN** Ana has the laser bot and the host types `give laser-bot Ana`
- **THEN** the window says that another would do nothing, and nothing changes
