Here is what is in the two reference pictures you shared and where each corresponding character actually lives in the project right now (no code changes made).

### 1. From Your First Picture — **Interview Studio (Nine Coins Challenge)**
- **Interviewer** (glasses, headphones, vest, tie, blue `P` pin, desk tablet, coffee mug, leather executive chair)
- **Scene items:** city skyline window, shelf with collector helmet, blueprint board, books, arc-reactor lamp, ornate brass balance scale with chains, and numbered gold coins 1–9
- **Where it is:**
  - **Interview Studio** (separate dedicated scene in `src/interview/scene.ts`, untouched)
  - **`lab 0` → `Human` → `Human Interviewer & Scale` / `Room, City & Coin Textures`** (live preview of that same Interview Studio scene)

---

### 2. From Your Second Picture — **Modular Character Asset Library**
- **8 Characters (5 groups):**
  1. **Worker A** — orange shirt, yellow hard hat, safety vest, gloves, toolbelt
  2. **Worker B** — blue shirt, yellow hard hat, safety vest, gloves, toolbelt
  3. **Interviewer** — Patternify host with headphones, glasses, vest, tie, `P` pin, tablet
  4. **Father** — burgundy sweater, mustache, khaki pants
  5. **Son** — young boy in blue hoodie with backpack
  6. **Student A** — blue hoodie, backpack, holding books
  7. **Student B** — purple hoodie, glasses, ponytail
  8. **Student C** — green hoodie, backpack
- **Actions shown:** walk, run, carry brick, carry heavy box, push wheelbarrow, lay bricks, shovel sand, sit on crate, think (with lightbulb), present at chart board (+ idle, tablet, wave)
- **Props shown:** brick wall, wooden brick pallet, cement bags, wheelbarrow, steel bucket, traffic cone, scaffolding, concrete building frame with rebar, sand pile, crate, presentation board
- **Palette:** orange, blue, yellow + 5 skin tones

---

### 3. Which Characters Are Available in Which Lab Right Now

| Character / Figure | Where the **new modular 3D rig** is active | Where it is **still using the old simple `createMiniCharacter()`** (or separate rig) |
|---|---|---|
| **Worker A** (`worker-orange`) | **`lab 0` → `3D Characters & Workyard`** (all 3 modes)<br>**Aptitude Studio → Time & Work (Q1 & Q2)** | `lab 0`'s copied code tab for `work-construction-and-bricks.ts` still shows the older code |
| **Worker B** (`worker-blue`) | **`lab 0` → `3D Characters & Workyard`** (all 3 modes)<br>**Aptitude Studio → Time & Work (Q1 & Q2)** | Same as above |
| **Interviewer** (`interviewer`) | **`lab 0` → `3D Characters & Workyard`** (`Character Rig` & `All Assets`) | **Interview Studio** & **`lab 0` → `Human Interviewer & Scale`** use the separate dedicated Interview scene |
| **Father** (`father`) | **`lab 0` → `3D Characters & Workyard`** (`Character Rig` & `All Assets`) | **Aptitude Studio → Ages (Q27 & Q28)** still uses the old mini figure |
| **Son** (`son`) | **`lab 0` → `3D Characters & Workyard`** (`Character Rig` & `All Assets`) | **Aptitude Studio → Ages (Q27 & Q28)** still uses the old mini figure |
| **Student A** (`student-blue`) | **`lab 0` → `3D Characters & Workyard`** (`Character Rig` & `All Assets`) | **Aptitude Studio → Seating / Pairs (Q21 & Q22)** & **Profit & Loss (Q11 customer)** still use old mini figures |
| **Student B** (`student-purple`) | **`lab 0` → `3D Characters & Workyard`** (`Character Rig` & `All Assets`) | **Aptitude Studio → Seating / Pairs (Q21 & Q22)** still uses old mini figures |
| **Student C** (`student-green`) | **`lab 0` → `3D Characters & Workyard`** (`Character Rig` & `All Assets`) | **Aptitude Studio → Seating / Pairs (Q21 & Q22)** still uses old mini figures |
| *(Shopkeeper & Supplier)* | *Not dedicated presets in the asset library* | **Aptitude Studio → Profit & Loss (Q11)** uses 3 old mini figures (supplier, shopkeeper, customer) |

In short: **all 8 modular 3D characters and all 10 props already exist and work inside `lab 0` → `3D Characters & Workyard`**, while inside the main **Aptitude Studio** questions, only **Time & Work (Q1 & Q2)** has been upgraded to the new modular workers so far—**Ages (Q27–Q28)**, **Permutations/Combinations (Q21–Q22)**, and **Profit & Loss (Q11)** still use the older simple mini figures.
