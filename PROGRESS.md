# ROYALBALL development log

## Foundation
- Verified empty official origin and cloned directly onto main. Browser-only Vite / TypeScript project. Local assets and Web Audio, no runtime service.
- Plan for a deterministic headless simulation separated from tactics, presentation, gamepad / keyboard polling and sound. Use world units for physics, projected coordinates for pixel art and a separate resolution-independent menu layer.
- Visual direction is an urban rooftop night league with deep indigo, teal, floodlit cyan and a signature yellow. Original clubs and art.
- Next milestones are match mechanics, tactical AI, player art, stadium, presentation, audio, tuning and delivery. No playable build yet. Tests and balance results will be logged here.

## Match simulation
- Implemented 60 Hz player motion, independent ball with 120 Hz frame collisions, dribble touches, pass targeting, switching, charge, tackle, evasion, first touches, saves, possession statistics and match phases. Two 150-second halves followed by golden goal if level. Kick-ins keep play fast.
- Build passes. Nine tests pass for direction changes, line crossings, frame impacts, restarts, lob decay, through balls, interceptions, shot power and golden goal. First test exposed a defender in the shot lane so coverage now separates clean shots and contested dribbles.
- Remaining work starts with AI decisions. Human input currently uses a typed command object, with browser bindings still to come.

## Tactical layer
- Added zonal marking, recovery, attack width, diagonal runs, first defender and cover, lane scoring, keeper reactions, and decisions with variable delays and errors. Difficulty uses the same player motion limits.
- 11 tests and build pass. Nine seeded CPU fixtures completed. Reduced rash slides and improved receiving reach after seeing up to 24 fouls in the first run. Revised range 2–11. Standard fixtures finished 3–0, 1–2 and 2–3 (golden goal). These are AI checks, not human difficulty estimates.
- Next build the player and pitch renderer. Revisit press timing and frequency of passes after live input tests.

## Club and athlete artwork
- Four Brazilian city clubs with original crests, rosters, kit palettes and patterns. Original generated nighttime title illustration stored locally. Built a cached pixel painter with directional poses, hair masks, eight-frame strides and action-specific silhouettes.
- Reviewed enlarged browser contact sheets for all four kits. Adjusted overlapping strides, stopped mirroring numbers and re-rasterized keeper dives onto the pixel grid. Type check and build pass.
- Next create the projected stadium, nets, camera and action effects. Actual match scale and cost of filling the pose cache still need review.

## Arena and camera
- Procedural rooftop ground with perspectival markings, turf, stencils, tiered stands, neon boards, towers, skyline, crowd motions and waving flags. Added projected goal mesh, impact ripples, shadows, ball trail, particles, smooth framing and celebration zoom.
- Inspected kickoff, passing and goalmouth frames in headless Chrome. Rebuilt blocky side fences, widened the intro, corrected mirrored lettering and returned the broadcast zoom to native pixels at low speeds. Build passes.
- Next wire menu flows, controls, scoreboard and practice, then sound and extended playtesting.

## Playable client
- Responsive 16:9 menus, selection and persistent options, keyboard and standard gamepad, HUD, minimap, halftime, goal cards, results, pause and rematch. Training includes untimed practice and five keeper attempts.
- Chrome walkthrough exposed a controls grid class collision, soft kit previews and a black strip above the intro. Corrected all three and reinspected. Added a grace period on restarts, plus 110 ms shot-aim memory. Practice and analog tests pass.
- Sound settings are wired to storage. Next synthesize music and match sounds, then run deeper browser and gameplay checks. No hardware gamepad tested yet.

## Audio
- Added a local Web Audio sequencer with syncopated drums, bass, chord stabs and lead, separate effects and music gains, spatial crowd layers, timed chants, menus, whistle, steps, impacts, woodwork, net, saves and a goal flourish.
- Captured the actual browser output twice with a MediaStream tap. First pass buried the short whistle. Added sustain and quieter ambience. Revised 17-second test averaged −22.7 dB with a −3.3 dB peak and distinct whistle, kick and chant.
- Next verify sustained real-time browser play, controller emulation, difficulty, remaining edge cases and production assets.

## Balance and regression pass
- Compared straight runs, skills, frequent passing and mixed commands over 60 simulated human-side fixtures per tuning round. Pro mixed play went from 162/474 to 201/371 completed passes in one comparison. The scripts make fixed decisions, so they measure mechanics, not player enjoyment.
- A live virtual-controller browser run exposed unlimited keeper protection and lost passes queued during dives. Limited protection by time and area, added automatic release and attacker retreat, and retained distribution input until the keeper stands up.
- Improved passing speed, lane choice, receiver support, shot curvature symmetry, held-shot handling and reaction differences. Red power now risks going over the bar. 18 tests and build pass. Next verify final play balance and give goals a replay option.

## Goal replay and browser verification
- Added a rolling history of 210 ticks with independent playback, a tighter tracking camera and slow motion at the line. C or Triangle during celebrations, from pause or at full time. Enter or Cross exits.
- 19 tests pass. The production Playwright suite now covers four viewport sizes, keyboard, virtual standard pad, stored settings, pause on blur, two practice modes, replay, rematch and local-only requests. Fixed a test bug that treated HTTP 304 as an asset failure.
- First full interactive browser run (scripted pad, earlier keeper rules) reached results and rematch at 59.83 FPS average in 1280 × 720 Chrome. A second run with the keeper fixes, replays and audiovisual capture is underway.

## Passing and visual readability
- Isolated 576 unopposed deliveries across three kick types, four distances, two initial movement states and 24 angles. Previously a moving receiver ran underneath 14–25 m lobs. The flight calculation now accounts for drag and runners move to the drop or into the through lane.
- All 576 cases now reach the intended player. Added these to the suite (22 tests total). Contested passes still allow blocks and takeaways.
- Added cross landing marks, richer foreground terraces in the wide view and a higher-contrast radar. Rechecked live goalmouth and stadium frames. A production build passes.

## Skills, corners and the final whistle
- Added a recoverable rainbow flick (U or right stick), visible feint spin and a marker-clearance test. Revised control layout. The second scripted real-time match reached full time 2–5 with the keeper fixes and replays active. Rematch passed. Captured video and stereo game audio. This run preceded the landing-marker changes.
- Across 90 fixtures, too few deflections went behind (five corners). Keepers can now tip fast shots around the post and AI corners use a cross. Follow-up 45 fixtures produced 92 corners. Added brief stoppage time for a shot in flight.
- The buzzer-beater test exposed a phantom post for shots exactly at y = 0. Use an explicit choice of left/right post. Verified both ends and the full-time winner. 26 tests pass. Next package offline play, documentation, final screenshots and repeat production checks.

## Opening play and release packaging
- Moved the receiving wingers up and staggered the two closest opponents. The first through pass can now beat the first line. Improved the flick arc and activation at a restart.
- All 26 tests passed. Of 90 seeded simulated games (30 each), the fixed Pro home side won 28 against Rookie, 14 against Pro and none against Elite. Six went to golden goal. All ended. This is a CPU stress test and cannot predict the win rate for a person.
- Configured Vercel output and added a standalone build with inline local artwork, favicon, fonts and licenses. The file edition launched with networking disabled and entered fullscreen in Chrome and Edge. Generated release and dist files stay out of git.
- Next address input edge cases, finish environmental detail, repeat browser checks, publish gameplay captures and write the guide.

## Controller and first touch
- Direction now influences switching between nearby defenders. A buffered pass or shot retains its original aim. Context separates a one-touch cross from a slide on the shared Square button. Opening hints adapt when possession turns over.
- Added a pause on controller loss and a keyboard fallback if the embedding page blocks the Gamepad API. Tested both browser paths in addition to all existing production checks. All 29 tests pass.
- In 60 scripted 7v7 matches no play stalled, but repeatedly passing toward the middle under pressure produced fewer shots than direct running. Next review lanes and receiving pressure, then celebration and stadium visuals.

## Give-and-go play
- Pass traces showed receivers continuing into the defender's reach. Added a check toward a marked player's safer foot for short passes, and an attacking channel run after sprint + pass. Wide runs into the box now split the near and far posts.
- The Pro pass-heavy command script completed 359/564 passes across five fixtures (previously 271/500), with 16 shots vs 13 before. The mixed script took 33 vs 27 shots. Actual results depend heavily on timing and aim.
- 31 tests pass, including checks for the return run, loss of possession and safe-side reception. All 90 seeded CPU fixtures completed. The Pro vs Pro set split 14–16, with 121–117 goals. Next refine supporters behind the goals and player reactions.
