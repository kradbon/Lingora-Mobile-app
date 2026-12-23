# Genesis baseline · 2aaef89

The governing specification was supplied inline, sections 1–25. No separate master prompt or AGENTS.md was present. This checkout is Lingora-Mobile-app. The enclosing Student-QA repository is unrelated. Paths and line numbers below refer to the baseline.

|Impact / effort|Evidence and reproduction|State and remedy|
|---|---|---|
|Critical / M|frontend-only/src/api/client.ts:3,21,38 imports two nonexistent exports from offline.ts. AuthProvider.tsx:23–32 clears both stores on any /me error. Disable network on launch.|Broken. Move bearer storage behind native secure adapter. Retry transient failures and preserve identity.|
|Critical / M|src/offline.ts:4–55,78–113 stores raw passwords, src/config.ts:5–7 and 62 embeds defaults. Inspect serialized schema with isolated data.|Broken. Eliminate seeded accounts and new offline credentials. Preserve legacy progress keys and migrate credentials before removing plaintext.|
|Critical / M|backend/app/config.py:9–23, main.py:24–46, routers/admin.py:31–38,161–242. Default JWT and admin settings, startup demo overwrite, insecure cookie, unchecked form origins, unescaped spreadsheet cells.|Broken. Fail closed outside development, constrain cookie and form scope, protect export, test on fixtures.|
|High / L|src/data/curriculum.ts:40–54, lessons.ts and units.ts. Enumerate IDs. All 14 lessons cover HTML/CSS, first answer correct on 137/140 mobile and 139/140 API questions. Even first choice lists differ. API studies use bundled questions with server grading.|Missing PHP. Preserve old IDs and isolate new content. Reconcile legacy rubric before relying on scores.|
|High / M|src/screens/LeagueScreen.tsx:52,104–112 creates opponents. ProfileScreen.tsx:139–223 extrapolates metrics and links dismiss without action. UnitScreen.tsx:168–170 blocks study at zero hearts.|Broken. Replace league with personal evidence, remove gates and dead actions.|
|High / L|src/api/study.ts:160–202, player.ts:3–8, offline.ts:131 onward. Content always local, progress split by build mode. Device-wide hearts and gems. No sync, invalidation protocol or durable outbox.|Partial. Keep local PHP explicitly separate. Add event sync only after conflict and recovery tests.|
|High / L|backend/app/models.py:8–35, main.py:24, routers/study.py:115–164. SQLAlchemy create_all, users and unit_progress, unique user/unit, read-modify-write. No migrations, attempts ledger, deduplication or concurrent write protection.|Existing. Add migrations and idempotent events in a later checkpoint.|
|Medium / M|src/navigation/index.tsx:41–121. Login, Register, Main → Home, Lessons, Practice, League, Profile plus Lesson and Unit. Study and Settings have no registered routes. Scheme declared, no URL map. Theme dark only, icon names unchecked.|Existing. Keep route compatibility, add accessible new learning flow and localized labels.|
|High / L|backend/app/routers/admin.py and templates, admin/README.md. Actual admin is Jinja with login/logout, list, create, password, delete, CSV. No curriculum authoring, editorial roles or audit log.|Partial. Separate security and editorial work.|

## Contracts and tooling

Auth register/login-mobile/login return token and public user. GET /auth/me requires bearer, POST /auth/logout only deletes a cookie. GET /ping is liveness. Authenticated /api/units, /api/curriculum, /api/units/{id}, POST answer and /api/progress use JSON content and PostgreSQL. Five data files feed units, curriculum and supplemental text. Frontend section shape differs from server units. No PHP runner, AI, project store or real leaderboard exists.

Reviewed README, codex, frontend, backend, database reports, subproject guides, Compose, Android resources and manifest, lockfile, navigation, hooks, data, translations, auth, screens, backend and templates. No baseline automated test suite. Lockfile resolves Expo 54.0.29, React 19.1.0, RN 0.81.5 and TypeScript 5.9.3. Web is advertised but lacks runtime dependencies. Native package com.lingora.frontend and scheme lingora must remain stable. Expo display name WebMaster differs from Android Lingora.
