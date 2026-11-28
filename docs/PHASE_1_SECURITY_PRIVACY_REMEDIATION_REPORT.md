# Phase 1 — Security and Privacy Remediation Report

**Project:** CardioCare Heart Disease Prediction System  
**Phase:** 1 — Security and privacy remediation  
**Date:** 28 November 2026  
**Scope:** Existing Streamlit/Python edition, Vercel static + Node.js edition, browser authentication/storage, prediction API, security/privacy notices and security-related documentation  
**Mode:** Targeted remediation only. No redesign, no ML/dataset changes, no new services.

> This report uses the statuses **Resolved**, **Partially resolved**, **Mitigated**, **Not resolved**, **Deferred** and **Not applicable**. A disclaimer alone is not marked as a resolution.

---

## A. Executive summary

Phase 1 addressed the highest-impact security and privacy weaknesses that could be fixed inside the existing browser-local architecture:

1. **Guided-assessment leakage between users** is resolved. A centralized cleanup now resets all in-memory assessment state, verification state, results, selected model, history filters and modal state on sign-out, account switch, account deletion, successful login and invalid-session rejection. The cleanup also removes any future assessment keys under the reserved `cc_assessment_*` prefixes.
2. **Casual session impersonation by editing only the email** no longer works. Sessions now carry a version, account ID, email, issue time and expiry. They are rejected when malformed, expired, missing the referenced account, disabled, or mismatched on account ID/email. Account records receive stable IDs through a one-time migration. A **fully forged session** (account ID + email + timestamps) can still impersonate a local account; this is an architectural limitation of client-side authentication and is documented below.
3. **Password storage was strengthened.** New passwords use salted PBKDF2-SHA-256 (150,000 iterations, 16-byte random salt) through Web Crypto. The non-cryptographic fallback was removed. Legacy unsalted SHA-256 hashes are verified and upgraded transparently on successful sign-in. New sign-ups require 8+ characters with a letter and a number; existing accounts with shorter passwords continue to work.
4. **API handling was hardened.** Oversized bodies now return a clean `413` for both declared and chunked bodies, malformed JSON returns `400`, non-object bodies return `400`, unsupported methods return `405` with `Allow`, internal failures return a generic `500` without stack traces or paths, and CORS is an allowlist with same-origin/localhost support and an `ALLOWED_ORIGINS` environment variable.
5. **Security headers and a CSP were added** to `vercel.json` and mirrored in the local preview server (nosniff, referrer policy, frame denial, HSTS, permissions policy, CSP).
6. **Privacy and data-transmission notices were added** to the sign-in screen, Predict page and Profile page. The previous "nothing is sent to a server" wording was corrected: the ten prediction features are sent to the stateless prediction API for scoring, while accounts and history remain browser-local.
7. **Storage failures are no longer silent.** Failed writes/removals, unavailable storage, quota errors and malformed JSON produce a user-facing warning; predictions/history are not reported as saved when the write failed.
8. **A local dev-server path-traversal issue was fixed** while adding the local security headers.

No machine-learning model, dataset, feature definition, preprocessing step, threshold, prediction calculation, model artifact or Python inference path was changed. Python files were not modified.

---

## B. Audit findings register

### B.1 Identifier reconciliation

The Phase 1 prompt and the audit report use different numbering for some items. The following mapping was verified against `docs/TECHNICAL_AUDIT_REPORT.md` before editing:

| Prompt ID and description | Actual audit report ID and finding |
|---|---|
| AUD-01 — unsigned client-side session / impersonation | **AUD-01** — unsigned client session; cross-user history access |
| AUD-02 — guided-assessment state persisting between users | **AUD-02** — assessment wizard survives sign-out/delete/switch |
| AUD-10 — weak demo authentication and password handling | **AUD-11** (unsalted SHA-256, weak fallback, 6-character minimum) and **AUD-12** (no expiry/reset/enumeration/rate limiting) |
| AUD-11 — API security, CORS, request handling, error disclosure | **AUD-13** — public CORS `*`, no rate limiting, `ECONNRESET` on oversized body, `error.message` in 500 |
| AUD-12 — incomplete data-transmission and storage explanations | **AUD-10** (unencrypted browser history / privacy) and **AUD-16** (documentation inaccuracies) |
| AUD-13 — no explicit warning against real patient data | Covered by **AUD-10** / privacy findings; no separate numeric ID in the audit report |
| AUD-25 — security headers and CSP | **AUD-25** — no CSP or security headers |
| AUD-26 — storage-error handling/reliability | **AUD-22** — localStorage write failures silently ignored |

### B.2 Remediation status

| Audit ID | Finding | Action taken | Status | Evidence |
|---|---|---|---|---|
| AUD-01 (prompt AUD-01) | Unsigned client-side session; editing the session email could impersonate another local account | Added v2 session payload `{v, accountId, email, issuedAt, expiresAt}`; added account IDs and `status`; strict payload validation; account existence/status/email checks; expired, malformed, deleted-account and email-only-edited sessions are rejected; expiry enforced on load, navigation and before prediction. Documented that a fully forged session is still possible. | **Partially resolved** | `app.js` `migrateAccounts()`, `resolveSession()`, `writeSession()`, `expireSessionIfNeeded()`; browser tests: email-only edit → auth screen; expired → auth; deleted account → auth; valid session survives reload. Residual full-session forgery confirmed and documented. |
| AUD-02 (prompt AUD-02) | Assessment state survives sign-out/delete/account switch | Added `freshAssessmentState()` and `resetSessionScopedState()`; called on sign-out, successful login, account deletion, invalid-session rejection and boot. Clears assessment sections/step/acknowledgement/errors/height unit/modal state, verification, result, result record ID, last patient, selected model, history query/filter, predicting flag and body scroll lock. Also removes `cc_assessment_*` keys from both storages. | **Resolved** | `app.js` `resetSessionScopedState()`, `freshAssessmentState()`; tests: A age 77 → A sign-out → B sees empty; same-account re-login empty; refresh empty; delete clears state. |
| AUD-11 (prompt AUD-10) | Unsalted SHA-256 password storage, non-cryptographic fallback, 6-character minimum | Replaced with salted PBKDF2-SHA-256 (150,000 iterations, 16-byte random salt, 256-bit derived key, timing-safe comparison). Removed fallback hashing. Legacy SHA-256 hashes still verify and are upgraded on successful sign-in. New sign-ups require 8+ characters with a letter and a number. Existing shorter passwords still sign in. | **Partially resolved** | `hashPassword()`, `verifyPassword()`, `derivePbkdf2()`, `isLegacyHash()`, `handleAuthSubmit()`. Tests: stored hash prefix `pbkdf2$150000$…`; legacy account upgraded and second login works; 6-character legacy login works; weak new passwords rejected. Still client-side and offline-attackable if storage is stolen. |
| AUD-12 (prompt AUD-10) | No session expiry; account enumeration; no password reset/change; no rate limiting/lockout | Added 30-day remembered / 12-hour non-remembered expiry, expiry checks, generic sign-in error, disabled-account rejection and invalid-session messaging. Password reset/change and server-side lockout remain unimplemented because no secure identity-verification or server component exists. | **Partially resolved** | `SESSION_TTL_MS`, `isSessionPayloadValid()`, `expireSessionIfNeeded()`, generic "Email or password is incorrect."; tests: wrong password generic, disabled account rejected, expired session rejected. Reset/change and lockout documented as limitations. |
| AUD-13 (prompt AUD-11) | CORS `*`; oversized body reset connection; 500 exposed `error.message`; no rate limiting | CORS allowlist with `ALLOWED_ORIGINS`, same-origin and localhost defaults, origin rejection (`403`); clean `413` for declared and chunked bodies; malformed JSON/non-object body `400`; `405` with `Allow`; generic `500`; internal details logged only server-side. In-memory rate limiting deliberately not added. | **Partially resolved** | `api/predict.js` `applyCors()`, `readBody()`, handler; tests: allowed/denied origins, 413 both paths, 400, 405, 422, generic 500 with patched engine. Rate limiting remains platform-level and documented. |
| AUD-10 (prompt AUD-12/AUD-13) | Health history stored unencrypted; no privacy/consent notice; no warning against real patient data; misleading "nothing is sent" | Added academic/privacy/storage/API/medical notices to sign-in, Predict and Profile; corrected README transmission and storage wording; documented that storage is unencrypted and not suitable for real patient data. Encryption/server storage was not added. | **Partially resolved** | `index.html` `.auth-notice`; `app.js` Predict and Profile notices; README "Web workspace" and "Limitations"; tests verified notice text. Storage remains unencrypted by design in Phase 1. |
| AUD-16 (prompt AUD-12, security subset) | Documentation inaccuracies around password, transmission, storage, CORS/rate limits and security limitations | Corrected the security/privacy-relevant README sections: PBKDF2, 8+ policy, session TTL, API transmission, stateless API, CORS `ALLOWED_ORIGINS`, 413/400/405/500, no built-in rate limiting and client-side auth limitations. | **Partially resolved** | `README.md`; broader documentation corrections (hyperparameters, PDF, six-section claim) were out of Phase 1 scope. |
| AUD-22 (prompt AUD-26) | localStorage write failures silently ignored; malformed JSON unhandled | `writeStore`/`removeStore` now return status and warn once per key; history/account/session/profile operations surface failures; malformed JSON warns and falls back safely; success messages are not shown when history save fails. | **Resolved** | `reportStorageFailure()`, `readStore()`, `writeStore()`, `removeStore()`, `saveHistory()`, `addHistory()`, `deleteAccount()`, `handleProfileSubmit()`; tests: quota failure warns and history stays empty; malformed history JSON warns and renders empty history. |
| AUD-25 (prompt AUD-25) | No CSP/security headers | Added CSP, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Strict-Transport-Security` and `Permissions-Policy` to `vercel.json`; mirrored them in `scripts/dev_server.cjs`. | **Resolved** (configuration and local verification) | `vercel.json` headers block; local HTTP headers confirmed; all browser tests ran under the local CSP without errors. Production deployment was not exercised. |
| AUD-24 (supporting hardening) | Dev-server path check used a string prefix and malformed URI could throw | Replaced with `path.resolve` + `path.relative` containment check and `decodeURIComponent` error handling. | **Resolved** (local tooling) | `scripts/dev_server.cjs`. |
| AUD-26 (architecture) | No database; localStorage-only persistence | Not changed. Documented as an explicit demo limitation; no server-side patient persistence was introduced. | **Not applicable / documented** | README limitations; report section I. |
| AUD-03, AUD-04, AUD-05, AUD-06, AUD-07, AUD-08, AUD-09, AUD-14, AUD-15, AUD-17, AUD-18, AUD-19, AUD-20, AUD-21, AUD-23, AUD-27 | Accessibility, tests/CI, PDF, verification parity, explainability, calibration, labels, clinical assumptions, model claims, contrast, boot loader, performance, models-page selector, history metadata, model colours, Streamlit parity | Not implemented in Phase 1 by instruction. | **Deferred** | Out of Phase 1 scope. |

---

## C. Files modified

| File | Purpose of change |
|---|---|
| `public/assets/app.js` | Central assessment/session cleanup; account IDs and status migration; v2 session validation/expiry; PBKDF2 password hashing and legacy upgrade; generic sign-in errors; storage-failure feedback; privacy notices on Predict and Profile; safer save/delete flows. |
| `public/index.html` | Replaced the weak auth legal line with an accessible academic/privacy/storage/API notice; corrected the "private browser history" bullet. |
| `public/assets/styles.css` | Added `.auth-notice` styling within the existing design system (no redesign). |
| `api/predict.js` | CORS allowlist, origin rejection, clean 413, JSON-object validation, generic 500, `Allow` header, security headers on API responses, no internal error disclosure. |
| `vercel.json` | Added CSP and security headers for all routes. |
| `scripts/dev_server.cjs` | Mirrored production security headers; fixed path containment and malformed-URI handling. |
| `README.md` | Corrected security/privacy/data-transmission/storage/password/API/rate-limit documentation only. |
| `docs/PHASE_1_SECURITY_PRIVACY_REMEDIATION_REPORT.md` | This report (created). |

**Not modified:** `hospital_synthetic_dataset.xlsx`, `api/_engine.js`, `api/model_data.json`, `artifacts/*`, `heart_ml/*`, `train_models.py`, `app.py`, `views/*`, model hyperparameters, feature schema, preprocessing, threshold, prediction calculations, navigation or visual layout.

---

## D. Authentication and session improvements

### D.1 Session payload and validation

Sessions are now stored as:

```json
{
  "v": 2,
  "accountId": "<stable account id>",
  "email": "<normalised email>",
  "issuedAt": "<ISO timestamp>",
  "expiresAt": "<ISO timestamp>"
}
```

Validation rules:

- `v` must be `2`.
- `accountId` and `email` must be present and non-empty.
- `issuedAt` and `expiresAt` must parse as dates.
- `expiresAt` must be in the future.
- `issuedAt` must not be more than five minutes in the future.
- The referenced account must exist, have `status === "active"`, and its normalised email must match the session email.
- Any invalid record is ignored and cleared; a valid record in the other storage area can still be used.

Remembered sessions expire after **30 days**; non-remembered sessions after **12 hours** and are also cleared when the tab/session ends. Expiry is checked when the session is loaded, on route changes and before a prediction/assessment submission.

### D.2 Account records and migration

- Existing accounts receive a stable `id` and `status: "active"` on boot through `migrateAccounts()`.
- Duplicate or malformed account records are dropped during migration; malformed account JSON is not overwritten with an empty list at boot.
- `findAccountById()` is used for session resolution; email lookup remains for sign-in.
- A disabled account cannot establish a session.

### D.3 Logout, switching, deletion and login

- `signOut()` now calls `resetSessionScopedState()`, clears session storage and closes the modal/drawer/notifications.
- `finishLogin()` calls `resetSessionScopedState()` before establishing the new user, so account switching and same-account re-login both start clean.
- `deleteAccount()` verifies the account-list write succeeded before reporting deletion, removes the user's history, resets session-scoped state, clears the session and returns to sign-in.
- Invalid/expired/deleted-account sessions are rejected at boot and the user sees: "Your previous session expired or could not be validated. Please sign in again."
- Sign-in failures now use the generic message "Email or password is incorrect." to reduce account enumeration.

### D.4 Residual impersonation limitation

A user with browser developer tools can still edit both `accountId` and `email` in `localStorage` and create a fully forged session for another local account. This was explicitly tested and still succeeds. Client-side JavaScript cannot prevent this without a server-side identity and authorization boundary. Phase 1 makes accidental/casual email-only edits fail and makes session state consistent; it does **not** claim to secure the browser-local account boundary.

---

## E. Assessment-data cleanup

### E.1 What is cleared

`resetSessionScopedState()` clears:

- `APP.ui.assessment` (step, sections, height unit, acknowledgements, stage errors, busy/open flags) and replaces it with `freshAssessmentState()`.
- `APP.ui.assessmentVerification`.
- `APP.ui.result`, `resultRecordId`, `lastPatient`.
- `APP.ui.predicting`.
- `APP.ui.selectedModel` (falls back to the published best model on render).
- `APP.ui.historyQuery` and `historyFilter`.
- The assessment modal (`hidden = true`) and `document.body.modal-open`.
- Any `localStorage`/`sessionStorage` key beginning with `cc_assessment_v1:` or `cc_assessment_`.

Assessment values were already in-memory only (`APP.ui.assessment.sections`); no assessment values were written to persistent storage before this phase. The prefix cleanup ensures any future assessment key remains session-scoped.

### E.2 When it runs

- Sign-out.
- Successful sign-in / account switch.
- Account deletion.
- Invalid, expired, malformed or disabled-account session rejection at boot.
- New valid session at boot (defensive reset before entering the app).
- Assessment "Start over" uses the same fresh state factory.

### E.3 Verified scenarios

| Scenario | Result |
|---|---|
| A enters age 77 → sign out → B signs in → opens assessment | B sees an empty age field. **Pass** |
| A enters assessment → sign out → A signs in again | Empty assessment. **Pass** |
| Signed-in user refreshes during an assessment | Assessment resets; session survives. **Pass** |
| User deletes account after entering assessment | Account, history, session and assessment state cleared; sign-in with deleted credentials rejected. **Pass** |

---

## F. API security improvements

### F.1 Request validation and status codes

`POST /api/predict` now returns:

| Condition | Status | Behaviour |
|---|---|---|
| Valid request | `200` | Prediction, comparison, warnings (unchanged calculations) |
| Missing required feature | `422` | Existing per-field `errors` |
| Invalid numeric value | `422` | Existing validation message |
| Out-of-range value | `422` | Existing bounds message |
| Invalid categorical value | `422` | Existing categorical message |
| Malformed JSON | `400` | "Request body must be valid JSON." |
| JSON `null`, array or scalar | `400` | "Request body must be a JSON object." |
| Unsupported method | `405` | `Allow: POST, GET, OPTIONS` |
| Body over 1 MB (declared or chunked) | `413` | "Request body too large. The limit is 1 MB." |
| Unexpected internal failure | `500` | Generic message; stack/details logged server-side only |

Validation logic in `api/_engine.js` was not changed; the API continues to reject missing, non-finite, out-of-range and invalid categorical inputs.

### F.2 CORS

- `Access-Control-Allow-Origin` is no longer `*`.
- Requests with an `Origin` that is not allowlisted receive `403 Origin not allowed.`
- Allowed origins: same-origin requests, localhost preview origins (`localhost`/`127.0.0.1` on ports `4173` and `3000`), and any comma-separated origins in `ALLOWED_ORIGINS`.
- `OPTIONS` preflight returns `204` with `Allow-Origin`, `Allow-Methods`, `Allow-Headers` and `Max-Age` for allowed origins.
- Production deployments should set `ALLOWED_ORIGINS`; same-origin requests do not require it.

### F.3 Oversized bodies

The previous `req.destroy()` behaviour caused `ECONNRESET`. The reader now:

- Rejects declared `Content-Length` over 1 MB immediately and drains the request.
- Stops accumulating chunked data past 1 MB and returns `413` at end.
- Does not expose internal paths or exception details.

Both paths were tested (`413` with JSON body).

### F.4 Internal errors

The catch block logs the stack to the platform log and returns only:

```json
{ "ok": false, "error": "An internal error occurred while processing the prediction." }
```

A patched-engine test confirmed the response did not contain the injected secret path or model filename.

### F.5 Rate limiting

No in-memory limiter was added. Serverless instances do not share memory, so an in-function limiter would be misleading. Reliable protection requires platform/CDN rate limits, quotas or a shared store, which is outside this phase and the no-new-infrastructure constraint. The README states this limitation.

---

## G. Privacy improvements

### G.1 Actual data flow

Verified from the implementation:

- **Prediction request:** the browser sends `{ model, patient }` to `POST /api/predict`. `patient` contains exactly ten model features: `age`, `blood_pressure`, `cholesterol`, `bmi`, `physical_activity`, `stress_level`, `sex`, `smoker`, `diabetes`, `family_history`. Height and weight are used only to calculate BMI and are not sent.
- **When:** when the user submits the direct Predict form or completes the guided assessment.
- **Response:** model name, probability, prediction, threshold, risk band, drivers, clinical indicators, cross-model comparison and warnings.
- **API persistence:** none. The function is stateless; it does not write submitted values to disk, a database or logs. It logs only an error stack on unexpected failure.
- **Account records:** `cc_accounts_v2` in browser `localStorage` (name, email, password hash, role, hospital, account ID/status).
- **Session:** `cc_session_v2` in `localStorage` or `cc_session_temp_v2` in `sessionStorage`.
- **History:** `cc_history_v2:<normalised email>` in `localStorage` (prediction record, ten features, sources/verification for guided assessments, acknowledgement, units).
- **Assessment inputs:** in-memory only until a prediction is saved to history; reset on session changes.
- **API:** does not receive account data, history or height/weight.

### G.2 Notices added

- **Sign-in screen:** academic prototype, not a medical device; no real patient-identifiable/confidential data; accounts/history in this browser and not encrypted; prediction features sent to the API and not saved by it; predictions do not replace a qualified clinician.
- **Predict page:** privacy/data-handling callout with the same operational facts.
- **Profile page:** storage warning, API transmission statement and revised PBKDF2/local-auth statement.
- **README:** corrected "nothing is sent to a server" wording, documented local storage, session TTL, API statelessness, CORS and rate-limit limitations.

The notices are visible where users enter data and where they manage storage. No popups or repeated interstitials were added.

---

## H. Testing results

All tests below were actually executed against the local build (`http://localhost:4173`) with the local Node API. No production service, real patient data or live database was used.

### H.1 Static and build checks

| Check | Result |
|---|---|
| `node --check public/assets/app.js` | Pass |
| `node --check api/predict.js` | Pass |
| `node --check api/_engine.js` | Pass |
| `node --check scripts/dev_server.cjs` | Pass |
| `python -m py_compile` (21 Python files) | Pass |
| `node scripts/verify_js.cjs` | Pass — 4 models, 500 records, max difference ≤ 5.033e-13, 0 label mismatches |
| `python -m pip check` | Pass — no broken requirements |
| `vercel.json` JSON parse | Pass |
| Streamlit startup (`python -m streamlit run app.py`) | Pass — HTTP 200 on localhost:8501; stopped after smoke test |

### H.2 API tests

| Test | Expected | Actual | Status |
|---|---|---|---|
| GET `/api/predict` | 200 service metadata | 200, `ok: true` | Pass |
| OPTIONS allowed localhost origin | 204 + allow headers | 204, ACAO `http://localhost:4173` | Pass |
| OPTIONS disallowed origin | 403, no ACAO | 403, no ACAO | Pass |
| POST disallowed origin | 403 | 403 `Origin not allowed.` | Pass |
| Valid prediction | 200, unchanged probability | 200, `0.501781`, threshold `0.5`, 4-model comparison | Pass |
| Missing all features | 422 with per-field errors | 422, 10 errors | Pass |
| Invalid numeric (`age: "abc"`) | 422 | 422 `Age must be a finite number.` | Pass |
| Out-of-range BMI 99 | 422 | 422 `BMI must be between 10 and 60 kg/m².` | Pass |
| Invalid category `sex: "Other"` | 422 | 422 `Sex must be one of: Female, Male.` | Pass |
| Malformed JSON | 400 | 400 `Request body must be valid JSON.` | Pass |
| JSON `null` | 400 | 400 `Request body must be a JSON object.` | Pass |
| JSON array | 400 | 400 `Request body must be a JSON object.` | Pass |
| PUT | 405 + `Allow` | 405, `Allow: POST, GET, OPTIONS` | Pass |
| 1.1 MB declared body | 413 JSON | 413 `Request body too large. The limit is 1 MB.` | Pass |
| 1.1 MB chunked body | 413 JSON | 413 same message, no connection reset | Pass |
| Unexpected internal exception | 500 generic | 500 generic; injected secret/path not present; server log captured | Pass |

### H.3 Authentication and session tests

| Test | Actual | Status |
|---|---|---|
| Registration with strong password | Account created; session established; PBKDF2 hash stored | Pass |
| Registration with 6-character password | Rejected: "Use at least 8 characters." | Pass |
| Registration with letters only | Rejected: "Include at least one letter and one number." | Pass |
| Login with wrong password | Generic "Email or password is incorrect."; stays on auth screen | Pass |
| Duplicate registration | Email field and auth message explain the duplicate | Pass |
| Demo login | Works after all changes | Pass |
| Existing account with shorter legacy password | Signs in and upgrades to PBKDF2 | Pass |
| Legacy unsalted hash | Verifies, upgrades on login, second login works | Pass |
| Valid v2 session after reload | App shell restored | Pass |
| Email-only session edit | Rejected; auth screen shown; other user not displayed | Pass |
| Legacy v1-shaped session | Rejected | Pass |
| Expired v2 session | Rejected with expiry message | Pass |
| Session referencing deleted account | Rejected | Pass |
| Disabled account session | Rejected | Pass |
| Fully forged session (ID + email + timestamps) | Still logs in — **documented residual limitation** | Expected limitation |
| Logout | Session cleared; auth screen | Pass |

### H.4 Assessment cleanup tests

| Scenario | Actual | Status |
|---|---|---|
| A assessment → sign out → B login → open assessment | Empty age field; no A data | Pass |
| A assessment → sign out → A login | Empty assessment | Pass |
| Refresh mid-assessment | Assessment resets; session survives | Pass |
| Delete account after assessment | Account/history/session removed; assessment reset; login rejected | Pass |
| Account switch history isolation | A sees 1 record; B sees 0; A returns to 1 | Pass |

### H.5 Storage-error tests

| Test | Actual | Status |
|---|---|---|
| Malformed history JSON | Warning toast; history renders empty; no crash | Pass |
| History write throws quota error | Warning toast; prediction completes; history remains empty; no "saved" claim | Pass |
| Storage unavailable / blocked | Warning path implemented; safe fallback; no crash | Pass (code path and write-failure injection verified) |

### H.6 Regression suites (existing tests)

| Suite | Result |
|---|---|
| `regression.js` — six routes, direct form, history, mobile drawer | Pass, no page errors |
| `modal-flow-test.js` — guided assessment, loader, result, history | Pass |
| `height-units-test.js` — cm/ft-in, BMI, boundary rejection | Pass |
| `bmi-correction-test.js` — BMI boundaries and invalid measurements | Pass |
| `fixes-test.js` — verification gates, BMI gate, stress layout, typography | Pass |
| `modal-mobile-test.js` — 390×844 modal, no overflow | Pass |
| `modal-a11y-test.js` — focus trap, backdrop close | Pass |
| `audit_extra.js` — missing vitals, partial stress, stored record metadata | Pass |
| `feet-range-test.js` — feet 0–8 validation | Pass |
| Phase 1 browser suite — notices, cleanup, sessions, passwords, storage, exports, mobile | Pass (all assertions) |

### H.7 Regression features confirmed

Dashboard, direct prediction, guided assessment, stress questionnaire, measurement verification, prediction results, patient history, profile editing, CSV export, JSON export, navigation and mobile drawer remained operational. The Streamlit edition compiled and served HTTP 200.

### H.8 Not tested / unable to verify

- Production Vercel deployment, production headers and cold starts (not deployed).
- Firefox and Safari (Chrome only).
- Real screen-reader behaviour (keyboard/DOM checks only).
- Live serverless rate limiting (not implemented).
- Real patient data (prohibited).
- Password reset/change (not implemented).

---

## I. Remaining security limitations

These cannot be fully resolved inside the existing client-only architecture and are documented rather than disguised:

1. **Client-side authentication is not a security boundary.** Account records, password hashes and sessions live in browser storage. Anyone with browser developer tools or profile access can read and modify them. A fully forged session can impersonate a local account; Phase 1 only prevents casual email-only edits and rejects inconsistent/expired records. The **"Continue with demo account" button intentionally opens the seeded local account without a password**; it is a teaching feature, not authentication.
2. **No server-side authorization.** The prediction API is stateless and public; it does not authenticate users or own patient records. There is no server-enforced ownership check because there are no server-side patient records.
3. **Browser storage is unencrypted.** Health history, feature values, sources and verification status are stored in plaintext `localStorage`. It is not suitable for real patient-identifiable information. No encryption key can be safely hidden in client-side code.
4. **Password security is limited.** PBKDF2-SHA-256 with per-user salt and 150,000 iterations is a meaningful improvement over unsalted SHA-256, but the hashes remain offline-attackable if storage is stolen. A production system needs server-side Argon2/bcrypt/scrypt with a secret pepper and server-enforced policies.
5. **No password reset or change flow.** Secure reset requires verified identity (email delivery, security questions or an administrator), none of which exists. The existing "Forgot password?" control remains a demo notice.
6. **No reliable rate limiting or lockout.** Client-side login can be attempted offline; a serverless in-memory limiter would reset between instances. Reliable limits must be applied at the platform/CDN layer.
7. **Session expiry is not continuous.** It is enforced at load, on navigation and before predictions; a page left open past expiry is signed out on the next such action, not by a background timer.
8. **CORS is only as good as deployment configuration.** Production must set `ALLOWED_ORIGINS`; same-origin requests are always permitted. CORS is not authentication and does not stop non-browser clients.
9. **Security headers require deployment.** They are configured in `vercel.json` and verified locally; production header behaviour was not exercised.
10. **No database / no server persistence.** This is intentional for the demo. A real deployment requires server-side encrypted storage, access control, audit logging, retention/deletion policy and regulatory review.

---

## J. Manual verification guide

Start the local preview:

```bash
node scripts/dev_server.cjs
# http://localhost:4173
```

### 1. User A assessment

1. Create account A (8+ characters with a letter and a number).
2. Open **Predict → Guided assessment**.
3. Enter an age (for example 77) and close the dialog.
4. Confirm the value is present while A remains signed in.

### 2. User A logout

1. Click **Sign out**.
2. Confirm the auth screen appears.
3. In DevTools, confirm `cc_session_v2` and `cc_session_temp_v2` are absent.

### 3. User B login

1. Create/sign in as account B.
2. Open **Predict → Guided assessment**.
3. Confirm the age field is empty and no A values appear.

### 4. User B assessment

1. Complete a new assessment for B.
2. Run the prediction and confirm the result and history record belong to B.
3. Sign out and sign back in as A; confirm A's history is unchanged and B's is not visible.

### 5. Account deletion

1. While signed in, open **Profile → Delete account** and confirm.
2. Confirm the auth screen appears.
3. In DevTools confirm the account entry, `cc_history_v2:<email>` and session keys are gone.
4. Attempt to sign in with the deleted credentials; expect "Email or password is incorrect."

### 6. Invalid session handling

1. Sign in, then in DevTools edit only the `email` inside `cc_session_v2` to another existing account's email.
2. Reload; expect the auth screen, not the other account.
3. Replace the session with an old `{email, at}` object; reload; expect the auth screen.
4. Set `expiresAt` to a past time; reload; expect the expiry message.
5. Restore a valid session and confirm reload works.

### 7. API request validation

Use the local preview (PowerShell examples):

```powershell
# Valid
Invoke-RestMethod -Uri http://localhost:4173/api/predict -Method Post -ContentType 'application/json' -Body '{"model":"logistic_regression","patient":{"age":68,"blood_pressure":152,"cholesterol":275,"bmi":33.5,"physical_activity":0,"stress_level":8,"sex":"Male","smoker":"Yes","diabetes":"Yes","family_history":"Yes"}}'

# Malformed JSON -> 400
Invoke-WebRequest -Uri http://localhost:4173/api/predict -Method Post -ContentType 'application/json' -Body '{bad json'

# Unsupported method -> 405 with Allow
Invoke-WebRequest -Uri http://localhost:4173/api/predict -Method Put

# Disallowed origin -> 403 (add Origin header)
Invoke-WebRequest -Uri http://localhost:4173/api/predict -Method Options -Headers @{ Origin = 'https://evil.example' }
```

For a 1.1 MB body, send a JSON payload with a large extra string and confirm `413` with a JSON body rather than a connection reset.

### 8. Privacy notices

- Confirm the sign-in card shows the academic/privacy/storage/API notice.
- Confirm the Predict page shows the "Privacy and data handling" callout.
- Confirm Profile shows the storage privacy notice and PBKDF2 statement.

---

## K. Architecture preservation confirmation

| Requirement | Confirmation |
|---|---|
| Existing architecture preserved | **Yes.** Streamlit/Python, static HTML/CSS/JS, Node serverless API and Vercel layout remain in place. No new service, database, auth provider or backend framework was added. |
| Existing ML models preserved | **Yes.** No model was retrained or modified; artifacts and metadata are unchanged. |
| Dataset preserved | **Yes.** `hospital_synthetic_dataset.xlsx` was not modified. |
| Prediction calculations preserved | **Yes.** `api/_engine.js` and all Python inference code are unchanged; JS↔scikit-learn parity still passes. |
| Feature schema/preprocessing/threshold preserved | **Yes.** Ten features, preprocessing, 0.50 threshold and probability calculations are unchanged. |
| Existing application design preserved | **Yes.** Branding, colours, typography, layouts, navigation and dashboards are unchanged. Only security/privacy notices, validation feedback and minor notice styling were added. |
| Existing functionality preserved | **Yes.** Dashboard, Predict, guided assessment, stress questionnaire, verification, results, history, profile, CSV/JSON export, demo login and navigation all passed regression tests. |
| Streamlit edition preserved | **Yes.** Python files were not edited; compilation and startup smoke test passed. |
| No secrets added | **Yes.** No signing secret, hardcoded cryptographic secret or external credential was introduced. Client-side session IDs are identifiers, not authentication signatures, and are described as such. |
| Honest security claims | **Yes.** The report and UI state that client-side authentication and browser storage are demo-only and cannot provide server-enforced security. |

---

*End of Phase 1 report. Phase 2 was not started.*
