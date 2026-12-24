# lab 0 — Complete Animation Archive

Exact copies of every 3D animation, character, vehicle, clock, texture generator, and stage controller created in this project. No existing files outside `lab 0/` were modified.

## Folders

### `human-interviewer-and-balance-scale/`
- `interviewer-and-balance-scale-scene.ts` — Full 3D interview room, animated human stickman interviewer (breathing, blinking, head turns, waving, gesturing, speaking mouth, glasses, headphones, vest, tablet), ornate brass two-pan balance scale with 3D chain links, 9 interactive golden coins, dashed cyan guidance arc, and contact shadows. *(copied from `src/interview/scene.ts`)*
- `room-and-coin-textures.ts` — Procedural PBR textures for coins 1–9, walnut desk, gunmetal tray, nocturnal city skyline, blueprint panel, book spines, leather chair, glow rings, and shadows. *(copied from `src/interview/textures.ts`)*
- `types.ts` — Shared types for the interview scene and coin textures. *(copied from `src/interview/types.ts`)*

### `animations/`
- `motion-cars-train-and-boat.ts` — Highway cars, articulated train crossing pole/platform, and flowing river with wooden boat. *(copied from `src/aptitude/engines/motionVehicle.ts`)*
- `clock-angle-and-overlap.ts` — Mechanical 3D clock with dynamic angle wedge and overlapping hour/minute hands. *(copied from `src/aptitude/engines/clockAngular.ts`)*
- `work-construction-and-bricks.ts` — Workers (humans A & B) building a brick wall grid with scaffolding. *(copied from `src/aptitude/engines/workConstruction.ts`)*
- `liquid-tank-and-mixture-flow.ts` — Acrylic tank, inlet/outlet pipes, droplet particle streams, and stratified milk/water mixture dilution. *(copied from `src/aptitude/engines/liquidFlow.ts`)*
- `financial-interest-and-discount.ts` — Simple vs Compound Interest stacks, supplier/shopkeeper/customer trade characters, successive discounts, and salary shifts. *(copied from `src/aptitude/engines/financialGrowth.ts`)*
- `quantity-ratio-and-factory.ts` — Partitioned gold bundles in trays and animated miniature factory with pulsing machines and conveyor crates. *(copied from `src/aptitude/engines/quantityRatio.ts`)*
- `probability-jar-dice-and-chairs.ts` — Glass jar with red/blue balls, tumbling 3D dice + 6×6 matrix board, chair permutations, and pair combinations. *(copied from `src/aptitude/engines/probabilitySelection.ts`)*
- `timeline-age-comparison.ts` — Parallel character timeline bars and proportional age unit bars. *(copied from `src/aptitude/engines/timelineAge.ts`)*
- `value-redistribution-and-averages.ts` — Score towers leveling to the mean and block removal/redistribution. *(copied from `src/aptitude/engines/valueRedistribution.ts`)*
- `index.ts` — Registry exporting all 9 animation engine factories. *(copied from `src/aptitude/engines/index.ts`)*

### `shared/`
- `labels-characters-clock-dial-and-dice.ts` — Reusable 3D mini human character (`createMiniCharacter`), clock dial texture (`createAptitudeClockDialTexture`), die face texture (`createDieFaceTexture`), diorama platform base (`createDioramaBase`), and floating label sprite (`createLabelSprite`). *(copied from `src/aptitude/labels.ts`)*
- `aptitude-stage-controller.ts` — Reusable Three.js WebGL stage host with lighting rig, OrbitControls, render quality scaling, software-WebGL pacing, and resource disposal. *(copied from `src/aptitude/stage.ts`)*
- `types.ts` — Shared aptitude simulation types. *(copied from `src/aptitude/types.ts`)*
- `engine-types.ts` — `SimulationEngineInstance` and `EngineFactory` interfaces. *(copied from `src/aptitude/engines/types.ts`)*
