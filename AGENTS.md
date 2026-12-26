# PinHunter contributor guide

## Product intent

Build an original iPhone-first golf companion. Prioritize outdoor readability, fast solo scoring and reliable recovery of a round on the course. The long-term vision includes realistic 3D holes, data-informed course management, multiplayer competitions, performance analysis, training and replay. Read [requirements](docs/PRODUCT_REQUIREMENTS.md) before changing product behavior.

- Guests can scout courses, access sign-in and read Help. Require an account for personal features and their direct links. For signed-in golfers, keep Home, Stats, Play, Events and Training in that order. Play stays in the center with the same icon size as the other tabs. Highlight only the current tab. Active play lives outside the tabs.
- Start from Eagle Hills Golf Course in Papillion, Nebraska. Label all unverified course and sample data. Preserve the mock golfer’s 8.0 estimate, 290-yard driver and 185-yard 7-iron unless product requirements change.
- Follow the [nine phases](docs/ROADMAP.md). Keep the local course renderer replaceable. Saved map coordinates always use demo yards. For explicitly marked GPS shots store only the [summary](docs/DATABASE.md). Never persist a device fix, location timestamp or route history.
- Never present fictional positions, trajectories, weather or statistics as measured or live. Never simulate an AI response. Keep estimates visually distinct.

## Design requirements

- Read [DESIGN.md](DESIGN.md) and [UI and native experience standards](docs/UI_UX_STANDARDS.md) at the start of every development session. Follow both for UI, copy, navigation, maps, charts, accessibility, preferences, location, loading and recovery. [Design system](docs/DESIGN_SYSTEM.md) describes current components and tokens. Earlier previews illustrate past work.
- Give each screen one primary task. Use the shared controls and tokens in `src/ui`, preserve the original brand and keep demo data out of personal results. Design loading, empty, error, offline and success behavior alongside the main flow.
- Present a prioritized plan and obtain the owner’s approval before major redesign implementation. Use the [current audit and implementation plan](docs/UI_UX_AUDIT.md) for priorities and evidence. The plan does not constitute approval.
- Verify compact and large iPhone layouts, larger type, touch targets, VoiceOver, reduced motion and interrupted play as applicable. Report browser checks and physical device results separately.

## Working in this repository

1. Check `git status --short --branch` and relevant existing files. Preserve user work. Use Node 24, npm, VS Code and PowerShell on Windows. Use `npm.cmd` and `npx.cmd` where script policy requires them.
2. Use `npm.cmd ci` on a fresh checkout. Keep the npm lockfile. Check the installed SDK and iPhone Expo Go support before upgrades. Use `npx.cmd expo install` for Expo-compatible modules. Avoid unnecessary dependencies.
3. Use `npm.cmd start` for Expo Go. Keep credentials in the official sign-in flow. Do not modify unrelated projects, machine policy or personal files.
4. Run `npm.cmd run check` and relevant manual flows from [testing](docs/TESTING.md). Run Expo Doctor after dependency, config or native changes. Report any limits on physical testing.
5. After each completed change, review the diff and untracked files, exclude unrelated work, commit the verified PinHunter changes and push to the project’s GitHub remote. Confirm the remote branch points to the new commit.
6. The owner authorizes a signed internal iPhone build after each push. Follow the [iPhone beta workflow](docs/IPHONE_PREVIEW.md#email-beta). Check the free allowance first, build the pushed commit with the existing `beta` profile, wait for completion and show the owner the verified installation QR and private link. If blocked, report the reason and the last available build. Never label an older build as current. Paid services, production Firebase, deployment, distribution to other testers and store submissions require separate approval.

## Engineering conventions

- Follow [architecture](docs/ARCHITECTURE.md). Keep routes thin, features under `src/features`, pure scoring and statistics separate, and reusable primitives in `src/ui`. Use strict TypeScript, named domain types and narrow unknown input. Respect the checked-in ESLint and Prettier settings.
- Use `@/` for app imports. For pure modules that run directly under Node tests, use explicit relative `.ts` imports without Metro or React Native dependencies.
- Route persistence through a repository. Validate stored data before use. Preserve existing rounds during upgrades. Add tests for scoring, derived metrics, migrations and failure cases.
- Introduce SDKs behind service interfaces when needed. Keep OpenAI calls and secrets on a backend. Never log credentials, commit local environment files or expose secrets through `EXPO_PUBLIC_`. Use the [local Friends emulators](docs/FRIENDS.md) with disposable credentials only. Keep social presence opt-in and independent of scoring. Continue using fixtures for other unapproved integrations.

## Keep documentation current

Update README for setup or user-visible changes, requirements and backlog for scope, architecture and decisions for structural changes, database for storage changes, DESIGN.md for brand decisions, docs/UI_UX_STANDARDS.md for standing experience and native quality requirements, the design system for shared UI and testing for new verification steps. Keep roadmap milestones honest about shipped functionality. Record asset provenance and any mock-data limitations. Update this guide if conventions change.
