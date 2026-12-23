# PostgreSQL recovery rehearsal

Run from `backend` in a development workspace. Python 3.11 and the test dependencies in requirements-test.txt are required. On Windows the test distribution can be installed under the virtual environment.

```powershell
npm.cmd install --prefix .venv/pgtools --ignore-scripts --no-audit --no-fund --no-save @embedded-postgres/windows-x64@16.16.0-beta.19
.\.venv\Scripts\python.exe -m pytest -q -p no:cacheprovider --local-postgres-bin=.venv/pgtools/node_modules/@embedded-postgres/windows-x64/native/bin
```

The fixture creates its own temporary cluster with SCRAM credentials and a random loopback port. Each API test uses a fresh database. No external database URL is accepted by the fixture. Omitting the flag runs SQLite.

The upgrade test starts from users and unit_progress and inserts a synthetic profile and completed unit. It creates the extra tables inside a transaction, rolls back, checks the original tables and then runs initialization twice. It stops the server before taking a physical copy. It restores into a different directory and starts from that directory to check the stored hash and progress. Never copy a live data directory using this procedure.

The test exercises a same-version cold restore. A live rollout still needs a versioned migration, an operator-approved backup and a rehearsal on the actual hosting stack. Older JWTs without a session record require a fresh login. Reverting to code that ignores revocations can reactivate old JWTs. Rotate signing keys before such a rollback.

Both grading endpoints accept an optional UUIDv4 attempt_id scoped to the authenticated user. Retries with the same course, unit and answer return the original response. Changing one of these fields returns HTTP 409. Older callers without an ID create a new attempt each time. Original progress totals remain the baseline.
