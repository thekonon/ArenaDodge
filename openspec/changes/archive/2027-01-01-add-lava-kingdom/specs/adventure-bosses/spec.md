# Spec Delta

## ADDED Requirements

### Requirement: Volcano King
The Volcano King SHALL be an arena's boss with four attacks in turn: volcanoes, fissures, a rain of rocks, and charges. The first one comes 2 seconds after he wakes, each later one 2 seconds after the one before has ended. Otherwise he walks at players like the others. His name on the health bar is "Volcano King". Each attack is marked for 1 second before it hurts anyone.

#### Scenario: All attacks
- **WHEN** a player fights him for 40 seconds on Easy
- **THEN** they have seen each of the four at least once

#### Scenario: Health
- **WHEN** he was made with 25000 health, and the arena is entered on Easy
- **THEN** the bar says "Volcano King" and "25000 / 25000"

### Requirement: Volcanoes under players
For this attack the king SHALL mark a circle of radius 90 under each player who isn't in or next to another, and more near them, 3 in all on Easy. One second later a volcano breaks out of each: it hits whoever is in the circle, and its circle is lava for 8 seconds. Every 2 seconds it throws 8 fireballs, one in each direction. The attack ends when they have broken out.

#### Scenario: Under the player
- **WHEN** a player alone stands still in the arena when the attack begins
- **THEN** a circle is marked right under them

#### Scenario: Walking away
- **WHEN** they walk straight out 0.2 seconds later
- **THEN** they are not hurt

#### Scenario: Fireballs
- **WHEN** a volcano has stood for 2 seconds
- **THEN** 8 fireballs fly from it, and a player between two of them is not hit

### Requirement: Fissures and rain of rocks
Fissures SHALL be strips like a laser boss's, in the same number on each difficulty, that burst into flames after 1 second and hit whoever is on them. The rain of rocks is like a Frost King's blizzard, with as many rounds and circles, always with a way out, and leaves lava for 4 seconds instead of snow.

#### Scenario: Fissures
- **WHEN** the king tears open fissures on Easy
- **THEN** 3 strips are marked, one of them towards the nearest player, and burn 1 second later up to the first wall

#### Scenario: Way out
- **WHEN** a player is marked by a rock and walks straight out 0.2 seconds later
- **THEN** no rock hits them

### Requirement: The volcano awakens
When the king has half his health or less for the first time in a fight, his arena SHALL get 1.5 times as hot until he is defeated or the fight starts over. Ground that waits for this moment appears, and his called enemies come. From then on his last charge in a row also ends with 12 fireballs in all directions.

#### Scenario: Hotter
- **WHEN** the king has less than half his health on Easy, and a player stands on the usual floor
- **THEN** they heat up by 3 each second

#### Scenario: Fight starts over
- **WHEN** everyone in the arena dies and someone begins the fight again
- **THEN** it is as hot as at first, and the ground is as at first

### Requirement: The Volcano King on Medium and Hard
On Medium and Hard he SHALL have 1.5 times the health, and heal, walk, bring a crowd at half his health, pause, charge and leave power-ups as the main boss does there. He raises 4 volcanoes on Medium and 5 on Hard. With half his health left, he also raises a volcano under each player whenever his fissures burn. All marks last as long as on Easy.

#### Scenario: Hard
- **WHEN** he raises volcanoes on Hard against one player
- **THEN** 5 circles are marked

#### Scenario: Medium
- **WHEN** he was made with 25000 health, and the arena is entered on Medium
- **THEN** he has 37500
