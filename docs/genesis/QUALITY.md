# Verification ledger

Windows, Node 24.16, npm 11.13, PHP CLI 8.5.12, Python 3.11.9. Docker, Android SDK, JDK and iOS signing unavailable. No baseline web runtime or emulator. No screenshot can be inferred from source.

## 2026-12-23

In Chrome 160.0.8195.45 on Windows, Escape originally dropped focus to the document when closing the plan. Moving backward from Cancel landed on the scroll container. Space and arrow keys left quiz answers unchanged. Submitting a short password with Enter showed the validation error but lost focus after a delayed blur.

From `frontend-only`, run `npm.cmd run build -- --keyboard` to repeat the [keyboard test](../../frontend-only/scripts/verify-keyboard.cjs). It drives a fresh 390 × 844 page with keys, checks the focused element, its outline and whether the center is obscured. It exercises both ends of the plan dialog with Save enabled and disabled, Escape, saving, returning from the lesson, a hint, retry, empty and correct typed answers, and completion. It also checks tab navigation after switching to English, Russian and Tajik. Inspected the [light quiz](screens/keyboard-choice.png) and [dark Studio tab](screens/keyboard-studio-ru.png).

The keyboard test also replaces a selection in Studio using the dollar sign button. The web textarea originally threw an error calling a native selection method and placed the next character at the end. Verified the corrected insertion point, saved two drafts, [opened the older version](screens/keyboard-version.png), saved it and reloaded the editor. The test treats the draft as text.

`npm.cmd run build -- --accounts` passed with intercepted HTTP responses. The 320 px form checks cover Enter between fields, missing email and short password focus, password visibility and returning from registration. The library quiz checks arrow selection, Space, [feedback](screens/library-incorrect.png), retry and advance. These journeys also use pointer actions to reach the forms and library.

The full `npm.cmd run build` passed 432 layout checks, two-tab and recovery cases, and 10/10 exercises after reload in all three languages. The English receipt test uses Space and Enter to select lines, undo and finish an interrupted answer. Focus moves to the first available line in display order, to the restored line after Undo, and to Check answer after the final selection.

TypeScript and 26/26 Node tests passed. Android and iOS Hermes exports passed at 4,201,930 and 4,193,435 bytes. The web and account bundles measured 2,393,291 and 2,393,342 bytes. All four contained the receipt, plan and bookmark keys. The fixture domain appeared only in the account build. Native installation, device keyboards, screen readers and real SecureStore recovery remain unverified.

## 2026-12-16

Latest interface pass before the 10:07 pause. TypeScript and all 26 Node tests passed. The 432 Chrome checks covered nine views, three languages, light and dark themes, seven viewports and one additional 135% web text simulation. These check control dimensions, separation in the same scroll container and horizontal overflow. A Russian theme label overflowed at 320 px and passed after changing the wrapping rules. The account build also exercised library tabs in three languages and tested feedback, reading, sign-in and registration validation against intercepted requests.

Final sizes in bytes were 2,389,342 for web, 2,389,393 for test accounts, 4,197,755 for Android and 4,189,288 for iOS. Only the test export contained the fixture domain. The adaptive icon fits a simulated circular mask. Physical devices, native keyboard and text scaling, launcher rendering, signing and installation remain unverified.

TypeScript, 24/24 Node tests and 13/13 approved PHP outputs passed. The production Chrome 160 run restored [walkthrough step 3](screens/resume-learn.png), a checked choice, hint, incorrect and correct feedback, [typed output with trailing spaces](screens/resume-answer.png) and the first ordered line of the receipt. The text comparison includes both spaces. Inspected the two new screenshots and the [Tajik receipt](screens/receipt-tg.png) at 360 px. EN, RU and TG each ended with ten solved exercises and no outstanding bookmarks.

The Chrome suite also exercised a blocked write, Back while unsaved, retry, corrupted storage, two competing drafts and a scheduled review ten minutes later. The review had no preselected answer or visible hint. The draft of a different question was unchanged. A separate export with intercepted API requests confirmed isolation for the guest and two accounts, including a restored radio selection on sign-in.

The final web, account-test and Hermes exports measured 2,397,519, 2,397,570 and 4,208,002 bytes. Each contained the plan, receipt and bookmark keys. Only the account-test export contained the test host. Native installation, background termination during a write, real SecureStore and cross-device recovery remain unverified.

## 2026-12-15

Latest web build passed the full 10-exercise journey in all three languages, including reload. TypeScript and 20/20 Node tests passed. Inspected the [Russian](screens/plan-ru.png) and [Tajik](screens/plan-tg.png) plan forms, [diagnostic](screens/plan-check.png) and [saved plan](screens/plan-learn.png) at 360 px. The form scrolls vertically. Simulated a quota error, retried, opened the saved plan from two tabs and verified that a stale editor could not overwrite a newer plan. Completing one exercise moved the daily count from 0/2 to 1/2.

The mocked accounts build verified a skipped guest plan, a saved plan for account 1, a fresh account 2 and restoration after signing back in. The app, account-test and Android exports were 2,390,940, 2,390,991 and 4,194,853 bytes respectively. All contained the receipt and plan keys. Only the account-test export contained the test API host. No Android SDK, adb, JDK or native device test was available. Native storage and real proxy behavior remain open.

After resuming, TypeScript, 15 Node tests, eight checksum-approved PHP fixtures and the Chrome learning and concurrency journeys passed on the two-lesson baseline.

The expanded course passed TypeScript, 17 Node tests and 13 reviewed PHP examples. The order test covers all 24 permutations. Chrome 160 restored 10/10 after completing all three lessons independently in [English](screens/receipt-en.png), [Russian](screens/receipt-ru.png) and [Tajik](screens/receipt-tg.png). At 360 px the buttons remained legible. The Russian retry recorded two attempts and no independent credit. This checks functionality, not learning outcomes.

`npm.cmd run build` passed in Chrome 160. Two double clicks on one exercise produced one event. Distinct questions kept both writes. A conflicting draft was recoverable after reload without overwriting the primary. The fallback queue without Web Locks only serializes writes in one runtime.

Run the [PostgreSQL procedure](POSTGRES.md). 12/12 passed on a temporary loopback cluster. Verified a user, password hash and progress after restore. Forwarded HTTPS was tested with ASGI middleware. The production proxy and production data were never used.

SQLite pytest 11/11. Eight simultaneous submissions with one UUID counted once. Twelve additional IDs produced 13 attempts and seven correct. Reusing the UUID with changed content returned 409. An injected commit failure left no partial receipt.

After switching to mobile v1, both Chrome suites and the Android export passed again. The final web bundle was 2,345,616 bytes and Hermes was 4,148,293 bytes. The versioned route was present in all three exports. Only dist-accounts contained the test hostname.

Final TypeScript, Node 15/15 and pytest 9/9 passed. Mobile grading accepted every matching correct index on temporary SQLite. Tested all three conflicting original indices, invalid option bounds, unauthorized requests and progress preservation.

`node scripts/legacy.cjs` passed for 14 lessons and 140 quiz IDs. After wording fixes, 132 English prompts, 140 option lists, 63 answer strings and 3 indices differ from the original API. Distinct options verified in each language. Editorial accuracy remains open.

Final checks passed for Studio undo, redo, reset cancellation and 48 px Tab target at 390 px. [Studio](screens/studio.png) now groups its controls in rows of four and three. The Android Hermes export was 4,146,381 bytes. The web bundle was 2,341,373 bytes. Only the dedicated accounts export contained the test API hostname. No native installation was attempted.

The backend suite now passes 8/8 including an idempotent SQLite upgrade from the two existing tables. The Starlette test client emits an AnyIO deprecation warning.

`npm.cmd run build -- --accounts` passed in Chrome after adding the public API base and offline mode to the Metro cache key. The test uses a separate dist-accounts export and intercepts all remote requests. Checked guest and two accounts, refresh offline, retry, 401, logout, local-only logout and blocked legacy web storage. No live server or native keystore in this test.

`.venv/Scripts/python.exe -m pytest -q -p no:cacheprovider` from backend covered registration, duplicate email, password validation, disabled accounts, JWT and session expiry, role boundaries, progress isolation, Origin, password reset and logout replay. PostgreSQL migration and proxy behavior remain unverified.

`npm.cmd run typecheck` and 14/14 Node tests passed. Failure injection covered each migration operation, an 8 KiB fixture, duplicate IDs and conflicts. Real device vault behavior and recovery of unscoped online drafts remain open.

TypeScript, Node (11/11) and Chrome passed. [Restored hint](screens/restored-hint.png) follows a simulated quota error, retry, exit and reload. The controlled clock gave 0 due at 599999 ms and [2 due](screens/review-due.png) at 600000 ms. After one independent review, 1 remained due and retention stayed zero. Backend virtual environment passed `pip check`.

The 24 Learn renders passed the width assertion. Inspected [RU 360](screens/learn-360-ru-dark.png), [TG 360](screens/learn-360-tg-light.png), [EN 768](screens/learn-768-en-light.png), Skills, Studio and Profile. Text wraps legibly. Studio’s Tab key wraps alone at 390 px. `npm.cmd run check:php` passed 8/8 with CLI launch permission.

After icon generation, `npm.cmd run typecheck`, `npm.cmd test` (9/9) and `npm.cmd run build` passed. Chrome 160 required permission to launch outside the sandbox. The first lesson ended with 3/6 solved, 2/3 independent and zero due. The [draft](screens/studio.png) survived reload. [Profile](screens/profile-tg.png) switched to Tajik in dark mode.
