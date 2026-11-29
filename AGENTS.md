This is an Expo/React Native mobile application (**DR. MEOWW Mobile** — Cat Grooming, Daycare & Health Care Services). Prioritize mobile-first patterns, performance, native accessibility, and cross-platform compatibility.

## Single Source of Truth (Documentation Map)

Before planning or writing code in `src/`, follow each authoritative source by concern (do **NOT** duplicate rules across files):
- **Architecture & Atomic Coding Rules:** `docs/ARCHITECTURE.md`
- **Contextless Code Templates (1-to-1 per `src/` folder):** `docs/blueprint/README.md`
- **Active Stage Sprint & Member Assignments:** `docs/sprint/README.md`
- **Product Scope, Screens, SRS, API & Hardware Contracts:** `docs/specs/01-problem-and-mvp-scope.md`, `docs/specs/02-lean-srs-and-security.md`, `docs/specs/03-api-and-hardware-contract.md`
- **General Course Rubric & Stages:** `docs/tugas-besar.md`

## Mandatory Agent Protocol (Pre-Work & Post-Work)

1. **Identify Active Sprint:** Always read `docs/sprint/README.md` first to find the **ACTIVE (`[ ]`)** stage, then read the active `docs/sprint/sprint-tahap-<N>.md` and `docs/sprint/pembagian-tahap-<N>.md`.
2. **Ask Role First:** Before implementing any feature for the active stage, **ask the user** which team member role from `pembagian-tahap-<N>.md` they are executing, and only modify files owned by that role.
3. **Follow Architecture & Blueprints:** Read `docs/ARCHITECTURE.md` and match the exact atomic pattern from `docs/blueprint/README.md` for the target folder in `src/`. Do **NOT** vibecode quick hacks that bypass layers.
4. **Mandatory Verification Gate:** Before declaring any task complete, run BOTH `npx tsc --noEmit` and `npm run lint` (`expo lint`) and verify **0 errors**.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v54.0.0/`
3. For anything else, fetch `https://docs.expo.dev/llms.txt` — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation, Building & Native Rules

- Use **Expo Router** for navigation; route files live strictly in `src/app/`. Import `Link`, `Redirect`, `router`, and `useLocalSearchParams` from `expo-router` (docs: https://docs.expo.dev/router/introduction.md).
- Use **EAS** (`npx eas-cli@latest <command>`) for cloud builds, submissions, and OTA updates (docs: https://docs.expo.dev/eas/index.md).
- If `ios/` and `android/` directories do not exist, they are generated via Continuous Native Generation — never create or edit them manually; configure native behavior in `app.json`.
- If a native API requires custom permissions/config beyond Expo Go, build a development client (`npx expo run:android` or `eas build --profile development`).
- Prefer official Expo modules over unverified third-party libraries.

## Git Convention

- Branches: `main` (release), `dev` (integration), `feat/<stage>-<short-name>` (member feature branches).
- Commits: *Conventional Commits* (`feat(...)`, `fix(...)`, `test(...)`, `refactor(...)`, `chore(...)`).
- Merge Strategy: use merge commits (avoid cross-member squash merges so individual Git contributions remain traceable).
