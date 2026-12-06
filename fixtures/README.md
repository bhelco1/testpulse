# Fixtures

Real result files captured from the reporting projects. Parser tests run against these files and nothing in this directory is hand-written. Files here are never edited after capture, except for the documented path scrubs below; if a fixture needs to change, capture a new one and record its provenance here.

## Ostomate2

Public repo `bhelco1/Ostomate2`. JUnit and JaCoCo XML come from CI run 35644117162 (commit `2ec580f377e52f0a1ae584661ff09b07821ea1e2`, job "Android build + JVM tests", artifacts `junit-results-jvm` and `coverage-report`), captured 2026-09-21 with:

```
gh run download -R bhelco1/Ostomate2 35644117162 -n junit-results-jvm -D <dir>
gh run download -R bhelco1/Ostomate2 35644117162 -n coverage-report -D <dir>
```

The `coverage-report` artifact also ships a JaCoCo HTML report; only the XML was kept. CI files carry `hostname="runnervmlun5p"`.

| Path | Source | Counts |
|---|---|---|
| `ostomate2/junit/jvm/shared/TEST-*.xml` (10 files) | `junit-results-jvm` artifact, `shared/build/test-results/testAndroidHostTest/` | 10 suites, 82 tests, 0 failures, 0 errors, 0 skipped |
| `ostomate2/junit/jvm/composeApp/TEST-*.xml` (11 files) | `junit-results-jvm` artifact, `composeApp/build/test-results/testAndroidHostTest/` | 11 suites, 60 tests, 0 failures, 0 errors, 0 skipped |
| `ostomate2/junit/ios-sim/composeApp/TEST-*.xml` (7 files) | Local run, `composeApp/build/test-results/iosSimulatorArm64Test/`, mtime 2026-09-21 12:57 -0600 (see below) | 7 suites, 50 tests, 0 failures, 0 errors, 0 skipped |
| `ostomate2/jacoco/shared.xml` | `coverage-report` artifact, `shared/build/reports/jacoco/jacocoHostTestReport/jacocoHostTestReport.xml` | LINE 457 covered / 33 missed; BRANCH 105 / 35 |
| `ostomate2/jacoco/composeApp.xml` | `coverage-report` artifact, `composeApp/build/reports/jacoco/jacocoHostTestReport/jacocoHostTestReport.xml` | LINE 497 covered / 30 missed; BRANCH 116 / 48 |

The `shared` JVM results and `shared.xml` in this run were restored from Gradle's build cache rather than re-executed: they are byte-identical to the previous run's (35643254905), with the same XML timestamps and the same JaCoCo session id (`runnervmlun5p-a230f272`). Ingestion must therefore not assume that an uploaded file is a fresh execution.

The iOS-simulator composeApp files did not come from CI, which does not upload them. They were copied from a local `:composeApp:iosSimulatorArm64Test` run on a developer machine (hence `hostname="Bobbys-MacBook-Pro.local"`) with mtimes preserved. That hostname stays in the committed files because fixtures are never edited after capture; it names a developer machine and nothing else. The local checkout was at `14feb88` at copy time, but the run happened earlier that day, so the files may predate the repo's HEAD at capture time.

### Dashboard history

The QA dashboard's history file, the backfill source described in spec section 17, Phase 4. Captured 2026-09-24 from the `test-dashboard` branch at commit `ec92502` (committed 2026-09-22) and committed byte for byte (2-space indented, no trailing newline):

```
git show origin/test-dashboard:history.json > <scratch>/Ostomate2-history.json
```

| Path | Source | Counts |
|---|---|---|
| `ostomate2/history/history.json` | `test-dashboard` branch, `history.json`, written by `scripts/generate_test_dashboard.py` | 30 entries, 13 on `main` and 17 on feature branches, 29 distinct run IDs; every `unit`, `integration`, and `ui` status `pass` |

No scrub was needed: the repo is public and the file holds only commit SHAs, branch names, Actions run URLs, timestamps, counts, statuses, and coverage percentages. routeserve's `qa-dashboard` history was not captured because it is not a backfill source.

### Maestro E2E

Maestro `--format junit` output from CI run 36662953449 (a `workflow_dispatch` of branch `ci/e2e-junit-artifacts-continue` at commit `8f3be43b4769d431df63aae97f95b05f9bc731f7`, jobs "Android E2E (Maestro)" and "iOS E2E (Maestro)", artifacts `e2e-junit-android` and `e2e-junit-ios`), captured 2026-09-29 (the run started 2026-09-30 03:07 UTC) with:

```
gh run download -R bhelco1/Ostomate2 36662953449 -n e2e-junit-android -D <dir>
gh run download -R bhelco1/Ostomate2 36662953449 -n e2e-junit-ios -D <dir>
```

Each job runs `maestro test --format junit --output e2e-results/<flow>.xml` once per flow and posts `e2e-results/*.xml` in one request as module `e2e` (jobs `android-e2e` and `ios-e2e`, platforms `android-emulator` and `ios-sim`), which is why the files sit under `junit/<platform>/e2e/`. Every file is a `testsuites` wrapper around one `testsuite name="Test Suite"` with one `testcase`, and no `timestamp`. The testcase carries the flow title as both `name` and `classname`, plus Maestro's own `id`, `file` and `status` attributes.

| Path | Source | Counts |
|---|---|---|
| `ostomate2/junit/android-emulator/e2e/*.xml` (7 files) | `e2e-junit-android` artifact, `e2e-results/` | 7 flows, 7 passed |
| `ostomate2/junit/ios-sim/e2e/*.xml` (5 files) | `e2e-junit-ios` artifact, `e2e-results/` | 5 flows, 4 passed, 1 failed |

The failed iOS flow, `01_ios_deep_link_log.xml`, has `status="ERROR"` on the testcase and a `<failure>` child (no `message` attribute) whose text is Maestro's crash notice. No scrub was needed: the repo is public, and the only machine detail is the iOS testsuite's `device` attribute, the name, OS version and UDID of a simulator created on the CI runner (`maestro-ios - iOS 26.5 - 1D2D408B-…`), which identifies nothing outside that run. The Android files carry `device="test"`. The files were re-downloaded and compared byte for byte before commit.

### Maestro 2.11.0 E2E

The files above came from Maestro 2.6.1, which that commit's CI pinned. Ostomate2 PR #37 (merge commit `f0a41bb172e9c85d6c74945dd3e9706dc1a5cd57`) moved both E2E jobs to Maestro 2.11.0, which adds a `timestamp` to every `testsuite` and `testcase`: whole seconds, no offset, in the runner's local time, which is UTC on GitHub's runners. These files are its output from CI run 36965404280 (a `push` to `main` at that commit, every job green, started 2026-10-02 04:38 UTC; jobs "Android E2E (Maestro)" and "iOS E2E (Maestro)", artifacts `e2e-junit-android` and `e2e-junit-ios`), captured 2026-10-04 with:

```
gh run download -R bhelco1/Ostomate2 36965404280 -n e2e-junit-android -D <dir>
gh run download -R bhelco1/Ostomate2 36965404280 -n e2e-junit-ios -D <dir>
```

The jobs, module, platforms and layout are as for 2.6.1, so the files sit under `junit/maestro-2.11.0/<platform>/e2e/`; the 2.6.1 files are kept because they hold the only crashed flow. Besides the timestamps, `time` now has millisecond decimals and the testcase's is a little shorter than its testsuite's. Since the 2.6.1 capture Ostomate2 retitled two iOS flows to match Android ("Journey 1: Cold-start QR log", "Journey 2: Log + undo"), so three titles are now shared across platforms.

| Path | Source | Counts |
|---|---|---|
| `ostomate2/junit/maestro-2.11.0/android-emulator/e2e/*.xml` (7 files) | `e2e-junit-android` artifact, `e2e-results/` | 7 flows, 7 passed; earliest testsuite `timestamp` 2026-10-02T04:44:36 |
| `ostomate2/junit/maestro-2.11.0/ios-sim/e2e/*.xml` (5 files) | `e2e-junit-ios` artifact, `e2e-results/` | 5 flows, 5 passed; earliest testsuite `timestamp` 2026-10-02T04:49:41 |

No scrub was needed: the repo is public, and a grep of the raw files for `bobby`, `helco`, `/Users/`, `/home/`, `/private`, `runner`, `@gmail`, `token`, `secret`, `key`, `hostname` and `~/` finds nothing. The only machine detail is again the iOS testsuite's `device` attribute, a simulator created on the CI runner for that run (`maestro-ios - iOS 26.5 - 94292E40-…`); the Android files carry `device="test"`. The artifacts were downloaded twice and compared, and the committed files compared with the download, byte for byte.

## routeserve

Private repo, captured from its `main` as of 2026-07-18. Its commit SHAs are left out here because the project is private. CI does not upload Jest JSON, so all three workspaces were run locally on 2026-09-21 with `--ci`. The backend ran with the `corridor.postgis` suite excluded (it needs a live PostGIS database) and `DATABASE_URL` pointed at a closed port; `SENTRY_DSN` was unset. Coverage was written outside the repo with `--coverageReporters=json-summary`, so no lcov or HTML was produced. No `.env*` file was read.

Jest JSON:

```
cd packages/shared && CI=1 npx jest --ci --json --outputFile=<scratch>/shared-results.json
cd apps/backend && env -u SENTRY_DSN CI=1 NODE_ENV=test DATABASE_URL='postgresql://nobody@127.0.0.1:1/unreachable_no_db' npx jest --ci --testPathIgnorePatterns 'corridor\.postgis' --json --outputFile=<scratch>/backend-results.json
cd apps/mobile && CI=1 npx jest --ci --json --outputFile=<scratch>/mobile-results.json
```

istanbul `coverage-summary.json`:

```
cd packages/shared && CI=1 npx jest --ci --coverage --coverageDirectory=<scratch>/shared --coverageReporters=json-summary
cd apps/backend && env -u SENTRY_DSN CI=1 NODE_ENV=test DATABASE_URL='postgresql://postgres:postgres@127.0.0.1:1/unused' npx jest --ci --coverage --coverageDirectory=<scratch>/backend --coverageReporters=json-summary --testPathIgnorePatterns 'corridor\.postgis'
cd apps/mobile && CI=1 npx jest --ci --coverage --coverageDirectory=<scratch>/mobile --coverageReporters=json-summary
```

| Path | Source | Counts |
|---|---|---|
| `routeserve/jest/shared.json` | `packages/shared`, Jest `--json` output | 14 suites, 119 tests, 119 passed, 0 failed, 0 pending, `success: true` |
| `routeserve/jest/backend.json` | `apps/backend`, Jest `--json` output (3 PostGIS cases excluded) | 33 suites, 498 tests, 498 passed, 0 failed, 0 pending, `success: true` |
| `routeserve/jest/mobile.json` | `apps/mobile`, Jest `--json` output | 39 suites, 428 tests, 428 passed, 0 failed, 0 pending, `success: true` |
| `routeserve/istanbul/shared.json` | `packages/shared`, `coverage-summary.json` | 16 files + `total`: lines 102/102, branches 5/5 |
| `routeserve/istanbul/backend.json` | `apps/backend`, `coverage-summary.json` | 36 files + `total`: lines 1862/1968, branches 941/1157 |
| `routeserve/istanbul/mobile.json` | `apps/mobile`, `coverage-summary.json` | 85 files + `total`: lines 1496/1551, branches 1139/1300 |

### Scrub

The six routeserve files contain absolute source paths. One plain string substitution was applied: the absolute path of the local checkout (under the developer's home directory) was replaced with the GitHub Actions workspace path `/home/runner/work/routeserve/routeserve/` (223 replacements across the six files). Nothing else changed; every file was re-parsed as JSON afterwards and the counts above are the same as in the raw output. Every `failureMessages` array and every `testResults[].message` in the files is empty. Raw, unscrubbed captures are never committed.

### Failing run

This failure is deliberately induced and synthetic: it is not a real routeserve defect. Captured 2026-09-21 from a detached git worktree of a later commit of `main` (the repo had moved on since the passing captures), so the main checkout stayed untouched. One existing expectation in the `packages/shared` asset schema tests was inverted (a `toBe(true)` on a case the schema accepts became `toBe(false)`) so that exactly one test fails. The JSON was written, the edit was reverted with `git checkout -- .`, the worktree was removed and pruned, and `git status --short` on the main checkout was empty afterwards.

```
cd packages/shared && CI=1 npx jest --ci --json --outputFile=<scratch>/shared-one-failure.json
```

| Path | Source | Counts |
|---|---|---|
| `routeserve/jest/shared-one-failure.json` | `packages/shared`, Jest `--json` output | 14 suites (13 passed, 1 failed), 119 tests, 118 passed, 1 failed, 0 pending, `success: false` |

Scrub 1: the same single substitution, the worktree's absolute path (under the session scratch directory) replaced with `/home/runner/work/routeserve/routeserve/` (28 replacements). The file was re-parsed as JSON afterwards and the counts above are the same as in the raw output; a grep for `bobbyhelco`, `/Users/`, `/private/tmp` and `@gmail` finds nothing.

Scrub 2 (2026-09-22): the first scrub left private source in the file. The failed suite's `testResults[].message` held Jest's console report for the failure, which ends in a code frame: six lines of `asset.test.ts` with ANSI colour codes, including the `describe`/`it` titles, the schema call and a literal test value. `message` was set to `""` on all 14 `testResults` entries and `failureDetails` to `[]` on all 119 `assertionResults` entries (only the failed one was non-empty; it held the matcher's `matcherResult`, not source, and was cleared so nothing outside `failureMessages` describes the failure). The file was rewritten as `JSON.stringify` output plus the trailing newline, exactly as Jest wrote it, so nothing else changed; the counts above are unchanged. The failed test's `failureMessages[0]` is what the parser reads: the matcher line, the `Expected`/`Received` pair, and 16 stack lines under the scrubbed path or Node internals, with no code frame. A grep for `\u001b` finds nothing.

Because routeserve is private, this failure text is exactly what the site must never show. The end-to-end leak checks (`tests/e2e/support/leaks.ts`) take the failed test's message and detail, as the parser reads them from this file, as hidden values and prove that none of them appears in any page's rendered HTML or network responses.

## testpulse

JUnit XML from this repo's own Playwright suite, captured 2026-09-21 on a developer machine (Chromium project, so `hostname="chromium"`). A temporary spec `tests/e2e/zz-deliberate-failure.spec.ts` held one test that fails on `expect(1).toBe(2)` and one `test.skip`; it was deleted after the capture and is not committed. The config's `webServer` built and started the site before the run.

```
PLAYWRIGHT_JUNIT_OUTPUT_FILE=<scratch>/playwright.xml npx playwright test --reporter=junit
```

| Path | Source | Counts |
|---|---|---|
| `testpulse/junit/playwright-one-failure.xml` | `tests/e2e`, Playwright `junit` reporter (`testsuites` wrapper, one `testsuite` per spec file) | 2 suites, 3 tests, 1 passed, 1 failed, 1 skipped, 0 errors |

The failing testcase carries `failure@message`, the full Playwright error in CDATA, and a `system-out` CDATA block listing the trace attachments; the skipped testcase has no `time` attribute and a `properties` child.

### Scrub

The failure stack and the attachment paths contain the absolute path of the local checkout. One plain string substitution was applied: that path prefix was replaced with `/home/runner/work/testpulse/testpulse/` (3 replacements: 1 in the failure stack, 2 in `system-out` attachment paths, where the relative `../../../../../../` that Playwright emits in front of the absolute path was left as is). Nothing else changed; a grep for `bobbyhelco`, `/Users/`, `/private/tmp` and `@gmail` finds nothing.

### Vitest and V8 coverage

testpulse's own Vitest output, captured 2026-10-07 on a developer machine from branch `feat/report-action-self-reporting` (based on `main` at `1a2f637`, with that branch's work in progress), with the reporters and output paths `.github/workflows/ci.yml` uses. Vitest writes the machine's name in every `testsuite`'s `hostname` (`Bobbys-MBP.lan`); it names a developer machine and nothing else, and stays because fixtures are never edited after capture.

```
npm run test -- --reporter=default --reporter=github-actions --reporter=junit --outputFile.junit=test-results/junit/unit.xml
npm run test:int -- --reporter=default --reporter=github-actions --reporter=junit --outputFile.junit=test-results/junit/integration.xml
```

The integration run was against local Supabase after `npm run db:reset` and `npm run db:seed`. The failing file came from a temporary `lib/zz-deliberate-failure.test.ts` holding one passing test, one that fails on `expect(1).toBe(2)` and one `it.skip`, run alone and deleted straight after; it is not committed:

```
npx vitest run lib/zz-deliberate-failure.test.ts --reporter=default --reporter=junit --outputFile.junit=<scratch>/vitest-one-failure.xml
```

| Path | Source | Counts |
|---|---|---|
| `testpulse/junit/vitest-unit.xml` | `test-results/junit/unit.xml`, the `checks` job's unit and component run (`testsuites` wrapper, one `testsuite` per test file, `classname` the repo-relative file, `name` the describe path joined by ` > `) | 138 suites, 2,168 tests, all passed; 655 in `*.test.tsx` files |
| `testpulse/junit/vitest-integration.xml` | `test-results/junit/integration.xml`, the `integration` job's run | 9 suites, 180 tests, all passed |
| `testpulse/junit/vitest-one-failure.xml` | the deliberate failure above | 1 suite, 3 tests: 1 passed, 1 failed, 1 skipped (`<skipped/>`, `time="0"`) |
| `testpulse/istanbul/unit.json` | `coverage/coverage-summary.json` from the unit run, Vitest's V8 coverage with the `json-summary` reporter | 189 files + `total`: lines 3125/3141, branches 2385/2497 |

The failing case carries `failure@message` and `failure@type="AssertionError"`, and its text is Vitest's diff and the repo-relative location, with no absolute path. A grep of the three XML files for `/Users/`, `/private/`, `/home/` and `@gmail` finds nothing.

Scrub: `unit.json` is keyed by each source file's absolute path. One plain string substitution was applied: the local checkout's path (under the developer's home directory) was replaced with `/home/runner/work/testpulse/testpulse/` (189 replacements). Nothing else changed; the file was re-parsed as JSON and the totals above are the raw ones. The JUnit files needed no scrub.

### Playwright, the full suite

Playwright's junit output for the whole e2e suite, as `playwright.config.ts` writes it (`test-results/e2e-junit.xml`, every project in one file), captured 2026-10-07 from the same branch as the Vitest files, run in the pinned Playwright image against local Supabase after `npm run db:reset`, `npm run db:seed` and `npm run test:int`:

```
npm run test:e2e:docker
```

Each `testsuite` is one spec file in one Playwright project, the project's name in `hostname`; each `testcase` has the spec file as `classname` and the describe path joined by ` › ` as `name`, with no project in it. So one test appears once per project that runs it, which is why the e2e job splits the file by project before reporting (`lib/ci/playwright-junit.ts`).

| Path | Source | Counts |
|---|---|---|
| `testpulse/junit/playwright-e2e.xml` | `test-results/e2e-junit.xml` | 36 suites in 8 projects, 882 testcases of 235 distinct tests: 879 passed, 1 failed, 2 errors. Per project: desktop-dark, desktop-light, phone-dark and phone-light 186 each, no-js 106, harness 18, leak-sweep 7, live 7 |

Three tests failed in this local run, on a machine running the amd64 image under emulation: two `phone-dark` run-page tests hit the 30 s test timeout, which Playwright writes as `<error message="Test timeout of 30000ms exceeded." type="Error">`, and one `desktop-light` test-history chart check found no marks within its 5 s wait (`<failure>`). They are kept as captured: they are the only `<error>` elements in the fixtures. Their `system-out` lists attachment paths relative to `test-results/`, and their stacks name `/work/`, the container's workspace. No scrub was needed: a grep for `bobby`, `/Users/`, `@gmail`, `sb_secret`, `sb_publishable` and `eyJhb` finds nothing.

## ATPR

Private repo `bhelco1/atpr`, its own Vitest suite, captured 2026-10-13 on a developer machine from a clean checkout of its `main` (its commit SHA is left out because the project is private) with Vitest 5.0.4 and Node 24, writing JUnit as its CI's test step does. CI also names the `github-actions` reporter, which writes annotations only and does not change the JUnit file.

```
npx vitest run --reporter=default --reporter=junit --outputFile.junit=<scratch>/junit.xml
```

| Path | Source | Counts |
|---|---|---|
| `atpr/junit/vitest.xml` | Vitest `junit` reporter (`testsuites` wrapper, one `testsuite` per test file, `classname` the repo-relative file, `name` the describe path joined by ` > `) | 7 suites, 39 tests, all passed; 3 in `tests/worktree.test.ts` |

Three CLI testcases carry a `system-err` block with the CLI's own log lines: a run id, a measure's status and, in one, a Zod validation error. No source text is in the file.

Scrub: two plain string substitutions. The machine's name in every `testsuite`'s `hostname` was replaced with `localhost` (7 replacements), and the macOS per-user temporary directory in one logged output path was replaced with `/tmp/` (1 replacement), the Linux runner's temporary directory. Nothing else changed; a diff against the raw capture shows those 8 lines only, and a grep for `bobby`, `helco`, `/Users/`, `/var/folders`, `/private`, `.lan`, `@gmail`, `token` and `secret` finds nothing. The raw capture is not committed.

## Fuelway

Public repo `bhelco1/fuelway`, the first project to report from Node's built-in test runner (`node:test`) and the first to send c8 coverage. Its CI does not upload result files, so the files were captured 2026-12-05 on a developer machine from a fresh `git clone` of the local checkout at commit `929a90afdea43cdc689ba6bcf717ec0923b39130`, the head of `main` whose CI run 47598295238 passed, with Node 24.18.0, c8 12.0.0, playwright-core 1.65.1 and Google Chrome 158, running the same scripts CI runs:

```
ELECTRON_SKIP_BINARY_DOWNLOAD=1 npm ci
npm run test:ci:core   # test-results/core.xml, coverage/core/coverage-summary.json
npm run test:ci:trip   # test-results/trip.xml
npm run test:ci:ui     # test-results/ui.xml
```

Every file is a `testsuites` root with the `testcase` elements directly inside it and no `testsuite`. Every testcase has `classname="test"`, a `time` in plain decimal seconds and a `file` attribute naming its test file; the counts are XML comments before the closing tag.

| Path | Source | Counts |
|---|---|---|
| `fuelway/junit/core.xml` | `test:ci:core`, `node --test --test-reporter=junit` | 39 tests, all passed: 34 logic tests and the 5 of `test/conformance.test.js` |
| `fuelway/junit/trip.xml` | `test:ci:trip` | 7 tests, all passed |
| `fuelway/junit/ui.xml` | `test:ci:ui`, the renderer in Google Chrome through playwright-core | 13 tests, all passed |
| `fuelway/istanbul/core.json` | `test:ci:core`, c8 `--reporter=json-summary` | 9 files + `total`: lines 521/525, branches 243/280 |

### Failing run

Deliberately induced and synthetic, not a Fuelway defect. In the same throwaway clone, one assertion in `test/trip.test.js` (line 16, "arrives above reserve") was inverted so that exactly one test fails, `npm run test:ci:trip` was run (it exited 1 and still wrote the file), and the edit was reverted with `git checkout -- .`. The passing `trip.xml` above was captured again after the revert, because the failing run overwrote it. The local Fuelway checkout was never touched.

| Path | Source | Counts |
|---|---|---|
| `fuelway/junit/trip-one-failure.xml` | `test:ci:trip` with the inverted assertion | 7 tests, 6 passed, 1 failed |

The failed testcase carries a `failure="arrives above reserve"` attribute and a `<failure type="testCodeFailure" message="arrives above reserve">` child whose text is node:test's inspected `ERR_TEST_FAILURE` error: the assertion's message, three stack lines under the test file or Node internals, and the `AssertionError` fields. No source text is in it.

### Scrub

One plain string substitution on all five files: the clone's absolute path (under the macOS temporary directory) was replaced with the GitHub Actions workspace path `/home/runner/work/fuelway/fuelway/` (39, 7, 13 and 8 replacements in `core.xml`, `trip.xml`, `ui.xml` and `trip-one-failure.xml`, all in `file` attributes and the one stack frame; 9 in `core.json`, its file keys). Nothing else changed: the testcase counts and the coverage totals are as the runs printed them, and a grep for `bobby`, `helco`, `/Users/`, `/private`, `/tmp`, `@gmail`, `token`, `secret` and `hostname` finds nothing. The raw captures are not committed.

## Known gaps

- No fixture contains a Jest `pending`/`todo`/`skipped` result. The only JUnit `<error>` elements are Playwright's timeouts in `testpulse/junit/playwright-e2e.xml`. The parser tests for the Jest branches, and the older `<error>` tests, rewrite one of the captured files in the test itself and say so in a comment; no hand-written result sample exists.
- Ostomate2's Gradle JUnit has never failed in CI: the nearest failed run (35643254905) failed in `xcodebuild` and Maestro, not in JUnit. The failing JUnit fixtures are Playwright's and the one crashed iOS Maestro flow, which uses `<failure>` despite its `status="ERROR"` attribute, so it adds no `<error>` element.
- Ostomate2 `shared` iOS-simulator results were not captured: the local copy was stale (July, 79 tests) and did not match HEAD.
