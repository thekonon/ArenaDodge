## MODIFIED Requirements

### Requirement: Low-resolution pixel look
The game world SHALL be drawn at 480×320 pixels, one pixel for every 2×2 arena units, and shown scaled up without smoothing, so each pixel is a sharp square block. The zoom SHALL be the largest whole number at which the game fits the window, or the exact fit when the window is smaller than 480×320 or the game is in touch mode (see `touch-controls`), so a phone is filled. The game is centred in the window and rescales when the window is resized.

#### Scenario: Full HD window
- **WHEN** the game runs in a 1920×1080 window
- **THEN** it is shown at zoom 3, 1440×960, centred

#### Scenario: Small window
- **WHEN** the window is 400×300
- **THEN** the game is shown 400 wide and about 267 tall, the largest size that fits

#### Scenario: Resizing
- **WHEN** a 1920×1080 window is resized to 1280×720
- **THEN** the game is shown at zoom 2, 960×640

#### Scenario: Sharp pixels
- **WHEN** the game is shown at zoom 3
- **THEN** every game pixel is a solid 3×3 block with no blurred edges

#### Scenario: Phone in landscape
- **WHEN** the game runs in touch mode on an 844×390 screen with no notch
- **THEN** it is shown 585 wide and 390 tall, centred
