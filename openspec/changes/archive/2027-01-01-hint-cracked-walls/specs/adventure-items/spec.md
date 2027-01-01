# Spec Delta

## ADDED Requirements

### Requirement: A hint at cracked walls
A living player within 20 units of touching a cracked wall SHALL see that dynamite can blow it up. If they carry dynamite, they see how to light it instead: key 1, or the Dynamite button on a touch screen. The hint is gone while dynamite burns that will blow up this wall, and once the wall is gone. It only depends on what the player carries, not on teammates, and doesn't say where dynamite lies. Hints about death, closed teleports, locked doors and dead teammates come first.

#### Scenario: Without dynamite
- **WHEN** Ben walks against a cracked wall and carries no dynamite
- **THEN** he sees that it is cracked and that dynamite can blow it up

#### Scenario: With dynamite
- **WHEN** Ana stands at the wall with dynamite and plays with a keyboard
- **THEN** she sees that key 1 lights her dynamite

#### Scenario: On a phone
- **WHEN** a touch player stands at the wall with dynamite
- **THEN** they see that the Dynamite button lights it, and the hint covers no button

#### Scenario: Lit
- **WHEN** Ana lights dynamite next to the wall and stays there
- **THEN** neither she nor Ben beside her sees the hint, and it doesn't come back after the explosion

#### Scenario: Lit too far away
- **WHEN** dynamite burns 200 units from the wall, and Ben stands at the wall
- **THEN** he still sees the hint

#### Scenario: Further away
- **WHEN** a player is 100 units from the wall
- **THEN** they see no hint

#### Scenario: A teammate has it
- **WHEN** Ana carries dynamite and Ben, who has none, stands at the wall
- **THEN** Ben sees that dynamite can blow it up, not how to light it
