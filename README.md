# Operation Roma: The Eternal Mission

A cinematic spy adventure for the browser. Agents Diego and Gözde search Rome for a missing archivist, a bronze disc and the people who want both.

This release is a playable vertical slice: **Chapter 1, The Eternal City**, set in the square of the Trevi Fountain. It is made for phones first and also runs on tablets and computers, in English, Spanish and Turkish.

## Put it online with GitHub Pages

1. Create an empty repository on GitHub named `operation-roma`. On a free account it must be public.
2. Upload the project:

   ```bash
   cd operation-roma
   git init -b main
   git add .
   git commit -m "Operation Roma, chapter 1"
   git remote add origin https://github.com/USERNAME/operation-roma.git
   git push -u origin main
   ```

3. In the repository, open **Settings > Pages** and choose **GitHub Actions** as the source.
4. Open the **Actions** tab. If the first run failed because Pages was not on yet, open it and choose **Re-run all jobs**.
5. The game is at `https://USERNAME.github.io/operation-roma/`. Send that link to anyone; there is nothing to install.

Every later push to `main` publishes a new version. Players who have the game open are offered the update.

## Run it on your computer

Needs Node.js 20 or newer.

| Command | What it does |
| --- | --- |
| `npm install` | Installs the dependencies |
| `npm run dev` | Starts a development server |
| `npm run build` | Checks types and texts, builds into `dist/`, validates the result and writes the service worker |
| `npm run preview` | Serves the finished build |
| `npm run test:e2e` | Plays the whole chapter in Chrome (see below) |

The build uses relative paths, so the same `dist/` works at a domain root or in any subfolder. Set `VITE_BASE=/operation-roma/` if you need absolute paths.

## Controls

| Action | Phone and tablet | Computer |
| --- | --- | --- |
| Move | Drag on the left side, or tap a place | WASD, arrow keys or click |
| Act | Large gold button | E |
| Run / sneak | Round button | Shift |
| Switch agent | Portrait button | Q or Tab |
| Distract | Megaphone button | F |
| Inventory, pause | Top right | I, Esc |

## How the project is organised

```
src/main.ts               start-up
src/pwa.ts                offline support and updates
src/game/scenes/          Boot, MainMenu, Intro, Mission, Epilogue
src/game/entities/        Actor (movement, animation), Agents, EnemyAgent (senses, patrols)
src/game/systems/         dialogue, missions, saves, audio, input, camera, puzzle logic, achievements
src/game/world/           isometric maths, collision and path finding, effects, skyline
src/game/maps/            TreviMap: obstacles, lamps, exits
src/game/ui/              HTML interface: menus, HUD, dialogue box, puzzle, inventory
src/game/data/            missions, dialogue and the three languages, all JSON
public/assets/            finished art and sound
tools/                    the programs that made the art (Blender) and the sound (Python)
scripts/                  checks, service worker template, automated playthrough
```

Settings, credits, pause and dialogue are HTML screens over the game canvas instead of Phaser scenes. That keeps text sharp, lets it adapt to any screen and makes it readable by assistive technology.

### Add a chapter

1. Add its texts to `en.json`, `es.json` and `tr.json`. `npm run check` reports anything missing.
2. Add `data/missions/chNN.json` (steps, side objectives, places) and `data/dialogue/chNN.json`.
3. Add a map in `maps/` with its obstacles, and its backdrop in `public/assets/environments/`.
4. Stage it in a scene. `MissionScene` shows how the shared systems fit together.

## Art and sound

Everything was made for this game; there is nothing to license or credit.

- **Places and figures** are original 3D models written in Python and rendered with Blender (`tools/art`). Characters are rendered in five directions and mirrored for the other three.
- **Portraits** are original vector drawings (`tools/art/portraits.py`).
- **Music and effects** are original compositions, synthesised in `tools/audio/score.py`.

To rebuild them: `pip install bpy numpy scipy pillow opencv-python-headless` with the Python version that your `bpy` release needs, then run the scripts from the project folder. The full-size square takes about 20 minutes on two processor cores. You never need this to change or publish the game.

| Third-party software | Licence |
| --- | --- |
| Phaser 3 | MIT |
| Marcellus, Jost (typefaces) | SIL Open Font License 1.1 |
| Vite, TypeScript, Playwright (development only) | MIT, Apache 2.0, Apache 2.0 |

## Automated playthrough

```bash
npm run build
npx vite preview --base=/operation-roma/ &
CHROME=/path/to/chrome npm run test:e2e
```

It plays from the menu to the results on four screens (844x390 in Spanish, 360x740 in Turkish, 1024x768 and 1280x720 in English) with real taps, joystick drags and keys. It also checks for console errors, missing files, overflowing text, overlapping buttons and small touch targets, and that progress survives a reload. Screenshots go to `qa/`.

## Known limitations

- Chapters 2 to 10 are listed in the game but not built.
- There is no driving yet. The car appears in the menu and the epilogue, and the escape is on foot.
- The browsers used for testing were emulated. Please try the published link on a real iPhone and a real Android phone; section 26 of the design brief lists what to check.
- iPhones do not let a web page go full screen. Adding the game to the Home Screen does.
- Voices are text only, with a short sound for each character.
- The map is a compressed, stylised Trevi, not a survey of the real square.
- Map obstacles are defined in TypeScript, not in Tiled files. A Tiled importer would fill the same `WorldMap` interface.
