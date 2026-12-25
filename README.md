# Ocula

A teaching atlas of ophthalmology for lecture halls: one 3D stage with anatomy, microanatomy, optics, physiology, pathology and neuro-ophthalmology. Indonesian and English. Static site, no server needed for teaching.

## Run

Requires Node 22.13+.

    npm ci
    npm run dev                                   # http://localhost:5173
    npm run build:static && npm run serve:static  # the version Vercel serves, http://localhost:4173

## Structure

- `components/ocula/App.tsx`: the one shell: topics, steps, labels, drawing, presentation, lectures, URL state. `/` opens the atlas, `/ajar` every other topic.
- `components/ocula/engine/`: one persistent WebGL stage. It renders only when something changes: a fast pass while moving, an accumulated still (soft shadows, ambient occlusion, antialiasing) at rest, and moving particles over that still.
- `components/ocula/scenes/`: one lazily loaded file per topic.
- `lib/anatomy/`: measured geometry in millimetres, no Three.js. `lib/domain/`: optics, neuro, clinical and teaching logic.
- `lib/domain/eye/`: the living eye: nerve fibres, visual field, blood flow, pupil, eye muscles, saccades, retinal cells and perception as pure, tested models. One state feeds several topics, and topics hand it to each other through links.
- `content/`: scene text, structures, lectures and the evidence registry. Every scene step names the claims it relies on.
- `scripts/assets/`: deterministic generators for the fundus images, orbit, lids and brain (`npm run assets:build`, Python with numpy, scipy, OpenCV and Pillow) and the street in the patient view (`scripts/assets/street/`, a WebGL path tracer) and the posters (`npm run assets:posters`, from the built app).

To add a topic: a definition in `content/scenes/`, a view in `components/ocula/scenes/`, one line in `components/ocula/catalog.ts`, then regenerate the posters.

## Checks

    npm run test:domain        # unit tests
    npm run evidence:validate  # claims, sources and their links to code
    npm run qa:visual          # every topic and step in Chrome: label overlap, off-screen, missed structures
    npm run qa:teaching        # keyboard, pen, laser, presentation, lectures, bookmarks, Back, memory

The two `qa` scripts need the static site running on port 4173.

## Scientific scope

Read [SCIENTIFIC_MODEL.md](SCIENTIFIC_MODEL.md). Fundus and lesion images are synthetic. Content is source-checked and still awaits ophthalmologist review. Not for diagnosis, surgical planning or patient care.

`/lab`, `/faculty` and `/learner` are earlier tools that need a server; the static site shows them as unavailable.

Latest summary and validation: [docs/ocula/08/RINGKASAN.md](docs/ocula/08/RINGKASAN.md). Deployment: [docs/ocula/07/VERCEL.md](docs/ocula/07/VERCEL.md).
