API integration guide (for backend devs)
========================================

Base URL
- Set `EXPO_PUBLIC_API_BASE` to the HTTPS API root for release builds. HTTP examples below apply only to development.
- In the mobile app, the base URL is read from `EXPO_PUBLIC_API_BASE` (recommended).
  - PowerShell: `$env:EXPO_PUBLIC_API_BASE="http://192.168.1.10:8000"`
  - cmd: `set EXPO_PUBLIC_API_BASE=http://192.168.1.10:8000`
- If unset, the app tries to auto-detect the Expo dev server host and uses `http://<host>:8000`.
- Final fallback: Android emulator -> `http://10.0.2.2:8000`, iOS/web -> `http://localhost:8000`.

Endpoints (as used by the app)
- POST `/auth/register` -> body `{ name, email, password }`, returns `{ token, user }`.
- POST `/auth/login-mobile` -> body `{ email, password }`, returns `{ token, user }`.
- GET `/auth/me` -> returns current user `{ id, name, email }`.
- POST `/auth/logout` revokes the current bearer session. When offline, the client signs out locally and warns that server revocation is unconfirmed.
- GET `/ping` -> health check `{ ok: true, service: "lingora-api" }`.
- GET `/api/curriculum` -> curriculum sections + lessons.
- GET `/api/units` -> list of quiz units.
- GET `/api/units/{unit_id}` -> lesson + quiz payload (answers hidden).
- POST `/api/units/{unit_id}/answer` grades the original API questions served by GET `/api/units/{unit_id}`.
- POST `/api/mobile/v1/units/{unit_id}/answer` grades bundled HTML/CSS questions. Send `{ "answer": 0 }` with the selected zero-based index. Both routes return `{ correct, progress }` and use existing progress IDs.
- Deploy the mobile route before updating the client. Never retry a mobile answer against the original route. [The answer keys differ](../docs/genesis/LEGACY.md). Run `node scripts/legacy.cjs` to verify the bundled questions against the frozen server snapshot. PHP Academy progress remains local.
- Send a UUIDv4 `attempt_id` with each answer. Repeat that ID on network retries for the same answer. A duplicate returns the original result. Reusing an ID for a different answer, course or question returns 409. Omitting it creates a new attempt for compatibility with older clients.
- GET `/api/progress` -> per-unit progress list.

Auth details
- Bearer token expected: `Authorization: Bearer <token>`.
- The native client binds tokens to the API base in SecureStore. The browser holds them in memory until reload. Legacy unbound tokens require a new sign-in.
- Axios attaches the bearer token to `/auth/me`, `/auth/logout` and `/api/` requests. The backend checks the signed session ID against `login_sessions`. Password changes revoke all sessions for that user.

Error handling (expected by app)
- On auth errors, return status 400/401 with a JSON `detail` field, e.g. `{ "detail": "Invalid credentials" }`.
- Validation errors should return 422 with `detail` as an array (FastAPI default).

Sample C# (HttpClient) call
```csharp
var client = new HttpClient { BaseAddress = new Uri("https://api.example.com") };
var payload = new { email = userEmail, password = userPassword };
var resp = await client.PostAsJsonAsync("/auth/login-mobile", payload);
resp.EnsureSuccessStatusCode();
var data = await resp.Content.ReadFromJsonAsync<LoginResponse>();
client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", data.token);
```
Where `LoginResponse` is `{ public string token { get; set; } public User user { get; set; } }`.

Expo/mobile notes
- If you change the backend URL, restart Expo after setting `EXPO_PUBLIC_API_BASE`.
- Network timeout in the app is 8s; slow/stuck requests will surface as errors.
- Offline mode bypasses the API and uses local content in the app bundle.
