# Phase 1 — Security and Privacy Remediation Verification Report

**Project:** CardioCare Heart Disease Prediction System  
**Verification type:** Independent, evidence-based, read-only verification  
**Date:** 28 November 2026  
**Scope:** Original audit findings, Phase 1 remediation claims, source code, local runtime behaviour, API behaviour, regression status and architecture preservation  
**Source of truth for findings:** `docs/TECHNICAL_AUDIT_REPORT.md`  
**Claimed remediation record:** `docs/PHASE_1_SECURITY_PRIVACY_REMEDIATION_REPORT.md`

> No application source code, test, dataset, model artifact, configuration, styling or storage structure was modified during this verification. The only new file is this report.

---

## A. Executive summary

### Overall assessment

**Decision: CONDITIONALLY ACCEPTED**

Phase 1 addresses the critical acceptance conditions:

1. Previous-user assessment information no longer leaks into another user's session.
2. Logout clears temporary assessment state.
3. Account deletion clears assessment state and the account's local history/session, with an explicit warning if history removal fails.
4. API errors no longer expose stack traces, paths or internal exception messages.
5. The application does not claim to provide production-grade authentication.
6. The privacy notice accurately describes browser storage, API transmission and the academic/medical limitations.
7. No major functional or architectural regression was found.

The implementation is **not fully “resolved”** in a production-security sense. The client-side authentication architecture still permits a fully forged local session, browser storage remains unencrypted, the public API has no reliable rate limiting, password reset/lockout are absent, and production security headers were not deployed or tested. These limitations are documented in the Phase 1 report and in the application, so they do not constitute a false-security claim.

### What was independently confirmed

- The v2 session object, account IDs, expiry checks, deleted-account rejection and email-only tamper rejection are implemented and work.
- A fully forged session with an existing account ID + email + timestamps **still logs in as that account**. This is the central residual impersonation risk and is correctly described as a limitation.
- The assessment cleanup is real: a full assessment (age, sex, history, lifestyle, blood pressure, cholesterol, height/weight/BMI, stress answers, sources, acknowledgement) is cleared on logout, account switch, same-account re-login, deletion and refresh. No `cc_assessment_*` keys were found before or after logout.
- Previous prediction results and unverified-measurement notices are cleared on logout; a second user sees the empty “No assessment yet” state.
- Passwords are stored as salted `pbkdf2$150000$…` hashes, plaintext was absent from storage, legacy SHA-256 accounts upgrade on login, and the weak fallback is genuinely removed (account creation fails safely when `crypto.subtle` is unavailable).
- API validation is intact: valid `200`, missing/invalid/out-of-range/categorical `422`, malformed JSON/non-object `400`, method `405`, oversized declared and chunked bodies `413`, generic `500`, CORS allow/deny behaviour correct.
- Security headers and CSP are present in `vercel.json` and the local preview server; the application and downloads worked without CSP violations.
- No Python, ML, dataset, model artifact, threshold, requirements or package files changed.

### Principal residual limitations

- Full browser-storage session forgery remains possible (AUD-01 mitigated, not resolved).
- Health history remains unencrypted in browser storage (AUD-10 partially resolved).
- Client-side PBKDF2 remains offline-attackable if storage is stolen; no server KDF (AUD-11 partially resolved).
- No password reset/change, lockout or server-side rate limiting (AUD-12 partially resolved).
- Public API has no reliable rate limiting and CORS is not authentication (AUD-13 partially resolved).
- Production headers/CSP were configured but not deployment-tested.
- No committed automated test suite or CI; verification evidence was produced with an external harness (AUD-04 still unresolved/deferred).

---

## B. Original findings verification

### B.1 Identifier reconciliation

The Phase 1 prompt and the original audit report use different IDs for several areas. This was checked against the actual audit report before verification:

| Prompt ID | Actual audit ID(s) | Actual finding |
|---|---|---|
| AUD-01 | AUD-01 | Unsigned client-side session / impersonation |
| AUD-02 | AUD-02 | Assessment state survives session changes |
| AUD-10 (demo auth/password) | AUD-11, AUD-12 | Unsalted SHA-256/weak fallback; no expiry/reset/enumeration/rate limiting |
| AUD-11 (API security) | AUD-13 | Public CORS `*`, oversized-body reset, 500 detail disclosure, no rate limiting |
| AUD-12 (data transmission/storage explanations) | AUD-16, AUD-10 | Documentation inaccuracies; unencrypted history/privacy gaps |
| AUD-13 (patient-data warning) | AUD-10 (privacy subset) | No real-patient-data/privacy notice |
| AUD-25 | AUD-25 | No CSP/security headers |
| AUD-26 (storage errors) | AUD-22 | localStorage write failures silently ignored |
| AUD-26 (as written in original audit) | AUD-26 | No database; localStorage-only persistence |

The Phase 1 report’s mapping is accurate. The prompt’s AUD-26 description is not the original audit’s AUD-26; the storage-error finding is AUD-22.

### B.2 Verification table

| Audit ID (prompt → actual) | Original finding | Verification performed | Evidence | Status |
|---|---|---|---|---|
| AUD-01 → AUD-01 | Unsigned client session; email edit could impersonate another local account | Inspected `writeSession`, `resolveSession`, account migration; tested missing, malformed, nonexistent-account, deleted-account, expired, email-only-edited and fully forged sessions | Email-only edit rejected; deleted/nonexistent/expired sessions rejected; valid v2 session survives reload; fully forged session with existing account logs in as the target. Phase 1 report explicitly documents this residual. | **MITIGATED** |
| AUD-02 → AUD-02 | Assessment state survives logout/switch/delete | Filled a complete assessment to review, then tested logout, same-account re-login, account switch, deletion and refresh; inspected storage; tested previous result/red-notice cleanup | B saw age `""`, 0 sex selections, stage 1; no assessment keys; B history 0. Same-account and refresh empty. Delete followed by a new account showed blank stage 1. Previous result and red notice absent for B and for A after re-login. | **PASS — Resolved** |
| AUD-10 → AUD-11 | Unsalted SHA-256, weak fallback, 6-character minimum | Inspected hashing; created weak/strong accounts; checked storage; seeded legacy hash; signed in twice; disabled `crypto.subtle`; checked plaintext | Stored hash `pbkdf2$150000$…`; no plaintext; legacy upgraded and second login worked; legacy 6-character password worked; weak/letter-only new passwords rejected; without SubtleCrypto account creation failed with a clear message and stored no weak hash. | **PARTIAL PASS** |
| AUD-10 → AUD-12 | No expiry, enumeration, reset, rate limiting/lockout | Inspected session payload/TTL; tested 30-day remembered and 12-hour non-remembered sessions; tested wrong/unknown email, disabled account, expiry | 30-day/12-hour TTLs present; generic “Email or password is incorrect.”; disabled/rejected; expired rejected. No reset/change or lockout implemented; documented. | **PARTIAL PASS** |
| AUD-11 → AUD-13 | Public CORS `*`, oversized-body reset, 500 detail disclosure, no rate limiting | Ran valid, missing, invalid numeric, out-of-range, invalid categorical, malformed JSON, null/array, unknown model, method, oversized declared/chunked and patched-internal-error tests; checked CORS and source | Correct `200/422/400/405/413/500`; chunked 413 without `ECONNRESET`; CORS allow/deny; generic 500 with secret/path not leaked; rate limiting absent and documented. | **PARTIAL PASS** |
| AUD-12 → AUD-16 / AUD-10 | Inaccurate data-transmission/storage explanations | Captured actual `/api/predict` request bodies for direct and guided flows; inspected storage; compared notices/README to implementation | Exactly ten model features sent; height/weight absent; account/history not sent; API source has no file/DB writes; notices and README state the API is stateless and browser storage is unencrypted. Broader non-security documentation gaps remain deferred. | **PARTIAL PASS** (security subset passes) |
| AUD-13 → AUD-10 (privacy subset) | No explicit warning against real patient data / academic status / medical limits | Read auth, Predict, Profile notices; checked visibility and contrast | Auth notice states academic prototype, no real patient-identifiable data, browser storage not encrypted, API transmission and no clinician replacement. Predict/Profile notices repeat the key facts. Auth notice contrast 7.13:1 and within a 390×844 viewport. | **PASS** (privacy disclosure) |
| AUD-25 → AUD-25 | No CSP/security headers | Inspected `vercel.json` and `scripts/dev_server.cjs`; fetched local headers; ran full browser flows under CSP | CSP, nosniff, referrer policy, frame denial, HSTS (Vercel), permissions policy present; local headers present; no CSP console violations; routes/downloads worked. Production deployment not tested. | **PASS** (configuration/local; production not tested) |
| AUD-26 → AUD-22 | localStorage write failures silently ignored | Malformed history JSON, quota-throwing `setItem`, unavailable storage; observed UI and history | Warning toast on malformed JSON; warning and no false “saved” claim on quota failure; history stayed empty; unavailable storage did not crash and demo login explained the failure. | **PASS — Resolved** |
| AUD-26 → AUD-26 | No database; localStorage-only persistence | Inspected files/configuration | No database or put present; Phase 1 did not add one. This is a documented architectural limitation, not a Phase 1 defect. | **NOT APPLICABLE** (to Phase 1 remediation; documented) |
| AUD-04 (supporting) | No committed automated tests or CI | Inspected repository and package scripts | No test directory, test script or CI workflow; `package.json` only has `dev`/`verify`. Verification tests live outside the repository. | **FAIL — Not resolved (deferred)** |

**Severity assessment:** No confirmed Critical issue remains. The most important residual is High-impact only in the theoretical real-patient context (full local session forgery and unencrypted storage); in this synthetic demo it is a documented architectural limitation.

---

## C. Account-isolation results

### C.1 A → B account switching

Test: User A completed a full guided assessment to review (age 77, sex, diabetes, family history, smoking, activity, blood pressure, cholesterol, height, weight, BMI, three stress answers, sources and review state), closed the dialog and signed out. User B signed up and opened the assessment.

Result:

- B age field: **empty**
- B selected sex options: **0**
- B stage: **“Stage 1 of 8 — Personal information”**
- B history rows: **0**
- Assessment storage keys before sign-out: **none**
- Assessment storage keys after sign-out: **none**
- Session after sign-out: **absent** from both `localStorage` and `sessionStorage`
- Page/CSP errors: **none**

**Status: PASS.**

### C.2 Same-account re-login

User A completed an assessment, signed out and signed back in. The assessment reopened at stage 1 with an empty age and no sex selection.

**Status: PASS.**

### C.3 Account deletion

A user completed an assessment and a direct prediction, then deleted the account.

- Account record: absent
- History key `cc_history_v2:<email>`: absent
- Session: absent
- Assessment keys: none
- Assessment modal: hidden
- Login with deleted credentials: rejected with generic “Email or password is incorrect.”
- A new account created in the same browser opened a blank stage 1 assessment (age empty, no sex selection).

**Status: PASS.**

### C.4 Invalid sessions

| Session condition | Result | Status |
|---|---|---|
| Missing session | Auth screen shown | PASS |
| Malformed JSON | Auth screen shown | PASS |
| Valid shape, nonexistent account ID | Auth screen shown | PASS |
| Deleted account referenced by a previously valid session | Auth screen shown | PASS |
| Email changed but account ID left pointing at the original account | Auth screen shown; other account not displayed | PASS |
| Expired `expiresAt` | Auth screen shown with expiry message | PASS |
| v1-shaped `{email, at}` session | Auth screen shown | PASS |
| Valid v2 session after reload | App shell restored | PASS |
| Fully forged session (existing account ID + email + fresh timestamps) | **App shell restored as the target account** | **Residual AUD-01 limitation** |

The fully forged test used two existing local accounts. The forged session displayed the second account’s name. This confirms that client-side validation reduces accidental/casual tampering but cannot prevent deliberate impersonation by someone with browser developer tools.

### C.5 Session expiry

Remembered sessions carried a 30-day `issuedAt` → `expiresAt` window; non-remembered sessions used `sessionStorage` with a 12-hour window and survived reload within the same session. Expired sessions were rejected at load. The in-memory expiry check on navigation/prediction is present in source (`expireSessionIfNeeded()`), but a time-travel test of that in-memory path was not performed.

**Status: PASS for load-time expiry; source-inspected for in-memory expiry.**

---

## D. Assessment-data cleanup results

### D.1 Data examined

The current guided assessment collects and keeps in memory:

- Age, sex
- Diabetes, family history
- Smoking status, physical activity
- Blood pressure value and source
- Cholesterol value and source
- Height, weight, calculated BMI
- Three stress questionnaire answers and derived stress level
- Measurement verification flags
- Review state and acknowledgement
- Assessment step, stage errors, height unit, modal open/busy state
- Prediction result, last patient, result record ID, selected model and history search/filter

Blood sugar and symptom fields are not implemented in the current application; they are not stored or transmitted. This is a scope observation, not a failure.

### D.2 Cleanup mechanism

`freshAssessmentState()` and `resetSessionScopedState()` are called by:

- `signOut()`
- `finishLogin()` (successful login / account switch)
- `deleteAccount()`
- `expireSessionIfNeeded()` (in-memory expiry)
- Boot when restoring a valid session
- Boot/rejection path when no valid session remains

`resetSessionScopedState()` replaces the entire assessment object, clears verification, result, result record ID, last patient, predicting flag, selected model, history query/filter, hides the modal, removes `modal-open`, and clears `cc_assessment_*` keys from both storage areas.

### D.3 Scenario results

| Scenario | Age/sex/measurements | Sources/acknowledgement | Previous result/red notice | Assessment progress/modal | Status |
|---|---|---|---|---|---|
| A → logout → B | Clean | Clean | B saw empty state; no red notice | Stage 1, no modal | PASS |
| A → logout → A re-login | Clean | Clean | Empty state; no red notice | Stage 1 | PASS |
| A → refresh | Clean | Clean | Not applicable | Stage 1 after reload | PASS |
| A → delete → new account | Clean | Clean | No previous result | Stage 1 | PASS |
| Invalid session rejected | Fresh app state | Fresh | No stale account | Auth screen | PASS |

### D.4 Important boundary

Account history is intentionally not deleted on logout; it belongs to the account and is stored under `cc_history_v2:<email>`. It is not “temporary assessment state”. Under an honest session, B saw 0 rows and A returned to 1. Under a **fully forged session**, the attacker becomes the other account and can see that account's history. That is the AUD-01 limitation, not an AUD-02 cleanup failure.

**Overall assessment cleanup status: PASS — Resolved.**

---

## E. API security results

All tests were run against the local preview (`http://localhost:4173`) with the local Node function. No production service was contacted.

| # | Test / input | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Valid LR prediction | 200, valid prediction | 200; probability `0.501781`; threshold `0.5`; prediction `1`; 4-model comparison; drivers/indicators present | PASS |
| 2 | All four models | 200 each, threshold 0.5 | LR/DT/RF/SVM all 200; probabilities `0.501781 / 0.488479 / 0.547002 / 0.532416`; threshold `0.5` | PASS |
| 3 | Empty patient object | 422 with per-field errors | 422; all 10 fields reported missing | PASS |
| 4 | `age: "abc"` | 422 numeric error | 422 “Age must be a finite number.” | PASS |
| 5 | `bmi: 99` | 422 range error | 422 “BMI must be between 10 and 60 kg/m².” | PASS |
| 6 | `sex: "Other"` | 422 categorical error | 422 “Sex must be one of: Female, Male.” | PASS |
| 7 | Unknown model | 400 | 400 with available model list | PASS |
| 8 | Malformed JSON | 400 | 400 “Request body must be valid JSON.” | PASS |
| 9 | JSON `null` | 400 | 400 “Request body must be a JSON object.” | PASS |
| 10 | JSON array | 400 | 400 “Request body must be a JSON object.” | PASS |
| 11 | `PUT` | 405 + `Allow` | 405; `Allow: POST, GET, OPTIONS` | PASS |
| 12 | 1.1 MB declared body | 413 JSON | 413 “Request body too large. The limit is 1 MB.” | PASS |
| 13 | 1.1 MB chunked body (no Content-Length) | 413, no reset | 413 JSON; no `ECONNRESET` | PASS |
| 14 | CORS allowed localhost | 204 + ACAO | 204; ACAO `http://localhost:4173`; methods returned | PASS |
| 15 | CORS disallowed origin | 403, no ACAO | 403 “Origin not allowed.”; no ACAO | PASS |
| 16 | POST from disallowed origin | 403 | 403; no ACAO | PASS |
| 17 | `GET /api/predict` | 200 metadata | 200 service metadata/model catalogue | PASS |
| 18 | Patched internal exception | 500 generic | 500 “An internal error occurred while processing the prediction.”; injected secret/path/token absent; diagnostic logged server-side only | PASS |

### E.1 Validation preservation

`api/_engine.js` is unmodified. Missing, non-finite, out-of-range and invalid categorical inputs still produce per-field `422` responses. Valid predictions remain deterministic and match the prior model output.

### E.2 CORS

CORS is allowlisted, not wildcard. Same-origin and localhost preview origins are accepted; `ALLOWED_ORIGINS` supplies additional production origins. Disallowed browser origins receive `403` without an ACAO. CORS does not authenticate non-browser clients; this is stated in the documentation.

### E.3 Rate limiting

No in-memory or database-backed rate limiter is present. The API comment and README correctly state that reliable limits belong at the platform/CDN layer and were not implemented. This is a **known residual**, not a false claim.

### E.4 Statelessness

`api/predict.js` and `api/_engine.js` contain no filesystem, database, network or storage writes. Captured browser requests contained only `{ model, patient }`. The API response contains prediction metadata only. The statement that the API is stateless is accurate.

**API overall status: PARTIAL PASS** — validation, CORS, 413 and error disclosure pass; rate limiting and public-endpoint hardening remain open.

---

## F. Privacy verification

### F.1 Actual transmission and storage

| Data | Where it goes | Verified |
|---|---|---|
| Age, sex, BP, cholesterol, BMI, activity, stress, smoking, diabetes, family history | Sent to `/api/predict` as `patient` when a prediction is submitted | Captured payloads contained exactly these ten keys |
| Height and weight | Used only to calculate BMI; removed before prediction | Guided payload had no `height`/`weight`; stored patient record had none |
| Model key | Sent with the request | Present as `model` |
| Prediction response | Returned to the browser and displayed | Probability, threshold, drivers, indicators, comparison |
| Account records | Browser `localStorage` (`cc_accounts_v2`) | Inspected; includes email/hash/role/hospital/ID/status |
| Session | `localStorage`/`sessionStorage` v2 payload | Inspected; includes account ID, email, issue/expiry |
| History | Browser `localStorage` under `cc_history_v2:<email>` | Inspected; includes prediction and patient features |
| Assessment in progress | In-memory only | No assessment storage keys found; reset on session change |
| API persistence | None | Source has no writes; no server storage introduced |

### F.2 Notice accuracy

- **Academic status:** Auth notice states “Academic prototype — not a medical device”; Predict/Profile notices state the predictions are experimental.
- **Real patient data:** Auth, Predict and Profile notices explicitly say not to enter real patient-identifiable or confidential information.
- **Certified diagnostic system:** The notice states it must not be used for medical decisions and is not a substitute for a qualified clinician.
- **Browser storage:** The notice states accounts/history are stored in this browser and are not encrypted; Profile repeats “not secure medical-record storage.”
- **API transmission:** The notice states the health features are sent to the prediction API for scoring and that the API does not save them. Captured requests support this.
- **Medical decisions:** The notice states predictions do not replace qualified healthcare evaluation.
- **Demo authentication:** README states the demo button is passwordless and a teaching feature, not authentication. The Profile page calls it “Demo authentication.”

The notices are visible on the sign-in screen, Predict page and Profile page. The auth notice is within the initial 390×844 viewport (top 619 px, bottom 841 px) and has a measured contrast ratio of **7.13:1** for its text on its background.

### F.3 Documentation

The security/privacy-relevant README statements match the implementation: PBKDF2 parameters, 8+ letter+number signup policy, legacy upgrade, v2 sessions, 30-day/12-hour expiry, API payload, API statelessness, CORS `ALLOWED_ORIGINS`, 413/400/405/500 behaviour, no built-in rate limiting, client-side auth limitation and unencrypted browser storage.

**Minor observation:** the auth subtitle still says “Set up a private clinical workspace in seconds.” The detailed notice on the same screen immediately qualifies “private” with “not encrypted” and “not a security boundary.” This is a low-severity wording inconsistency, not a material misrepresentation.

**Privacy disclosure status: PASS.** Underlying unencrypted storage remains open as AUD-10.

---

## G. Architecture preservation

| Requirement | Verification | Result |
|---|---|---|
| No external database | No database configuration or dependency added; `git diff` has no DB files | Preserved |
| No external authentication provider | Auth remains browser-local; no provider dependency | Preserved |
| No replacement backend framework | Node serverless function and Streamlit remain | Preserved |
| No hosting migration | Vercel/static structure unchanged | Preserved |
| No ML algorithm replacement | `heart_ml/*`, `api/_engine.js`, `train_models.py`, `app.py`, `views/*` unmodified | Preserved |
| No dataset modification | `hospital_synthetic_dataset.xlsx` unmodified | Preserved |
| No model artifact replacement | `artifacts/*`, `api/model_data.json` unmodified | Preserved |
| No threshold change | API and source still use `0.5`; model outputs unchanged | Preserved |
| No major redesign | Only auth notice styling/markup and in-page privacy callouts added; layout/navigation preserved | Preserved |
| No dependency/manifest changes | `package.json`, `requirements.txt` unchanged; no new packages | Preserved |

Evidence:

- `git diff --quiet -- hospital_synthetic_dataset.xlsx artifacts heart_ml api/_engine.js app.py views requirements.txt package.json` exited `0`.
- Modified files are only `README.md`, `api/predict.js`, `public/assets/app.js`, `public/assets/styles.css`, `public/index.html`, `scripts/dev_server.cjs`, `vercel.json`.
- `node scripts/verify_js.cjs` passed all four models over 500 records with max absolute difference `5.033e-13` and zero label mismatches.
- Python and JavaScript produced the same sample probability: `0.5017814541228458` vs `0.501781`.
- All four API models returned `200` with threshold `0.5`.

**Architecture preservation: PASS.**

---

## H. Regression testing

### H.1 Independent verification tests

| Test | Expected | Actual | Status |
|---|---|---|---|
| A → B account switch after full assessment | B sees no A data | Empty age, 0 sex selections, stage 1, 0 B history, no assessment keys | PASS |
| Same-account re-login | Assessment cleared | Empty stage 1 | PASS |
| Refresh mid-assessment | Assessment cleared; session retained | Empty stage 1; app restored | PASS |
| Account deletion | Account/history/session/assessment cleared | All absent; login rejected; new account blank | PASS |
| Previous result/red notice cleanup | Not visible to B or after A re-login | B empty state; A empty state; no red notice | PASS |
| Missing/malformed/ghost/expired/v1 sessions | Rejected | Auth screen shown | PASS |
| Email-only session tamper | Rejected | Auth screen; other user not shown | PASS |
| Full session forgery | Residual limitation | Target account logged in | **PASS (limitation confirmed)** |
| Valid session reload | Restored | App shell shown | PASS |
| Password policy | Weak rejected | 6-char and letter-only rejected | PASS |
| PBKDF2 storage | Salted format, no plaintext | `pbkdf2$150000$…`; plaintext absent | PASS |
| Legacy password | Works and upgrades | Login works; hash upgraded; second login works | PASS |
| No-SubtleCrypto context | No weak fallback | Account creation failed with clear message; no account stored | PASS |
| Wrong password / unknown email | Generic error | Same generic message | PASS |
| 30-day/12-hour sessions | Correct TTL | 30 days local; 12 hours sessionStorage; reload works | PASS |
| Malformed history JSON | Warning, no crash | Warning; history empty | PASS |
| Quota failure on history write | Warning, no false save | Warning; 0 rows; result still displayed | PASS |
| Unavailable storage | No crash; clear feedback | Auth screen; demo failure message; warning toast; no page errors | PASS |
| Privacy notices | Visible and accurate | Auth/Predict/Profile text present; auth notice in viewport; 7.13:1 contrast | PASS |
| Routes | All six render | Dashboard/Predict/Models/Dataset/History/Profile all rendered | PASS |
| Direct prediction | Result and history | 1 result; 1 history row | PASS |
| Guided professional/lab | No acknowledgement required; result/history | Review showed professional/laboratory; result/history saved; 10 patient keys | PASS |
| Guided self/unverified | Acknowledgement required; red notice | Run disabled before ack, enabled after; red notice; record acknowledged; verification self/self; stress value 8 | PASS |
| CSV export | File downloads | `cardiocare-history-2026-11-28.csv`; header present | PASS |
| JSON export | File downloads and parses | `cardiocare-history-2026-11-28.json`; 1 record | PASS |
| Mobile | No overflow; drawer works | Regression suite: overflow 0; drawer opened/closed; no errors | PASS |
| Height units/BMI | Correct values and boundaries | 24.22, 21.53, 23.46; 9.98/60.04 rejected; 10/60 accepted | PASS |
| Modal accessibility basics | Backdrop close and focus trap | Backdrop closed; focus remained in dialog | PASS |
| Feet range | 0–8 enforced | “Use 0–8 ft.” | PASS |
| Missing vitals/partial stress | Blocked/incomplete | Missing BP/cholesterol errors; partial stress `1 incomplete`; run disabled | PASS |
| API validation and errors | Correct statuses | See Section E | PASS |
| Python compilation | 21 files compile | Passed | PASS |
| JS syntax | All checked files valid | Passed | PASS |
| `npm run verify` | Parity pass | Passed | PASS |
| `vercel.json` parse | Valid JSON | Passed | PASS |
| Web startup | HTTP 200 | Passed | PASS |
| Streamlit startup | HTTP 200 | Passed | PASS |

### H.2 Existing tests executed

The following existing harnesses were run and passed with no page errors:

- `regression.js` — six routes, direct prediction, history, mobile drawer
- `height-units-test.js` — cm/ft-in and BMI boundaries
- `bmi-correction-test.js` — BMI range/rejection behaviour
- `modal-a11y-test.js` — backdrop close and focus behaviour
- `feet-range-test.js` — feet validation
- `audit_extra.js` — missing vitals, partial stress, stored assessment metadata

### H.3 Tests intentionally not run

`modal-flow-test.js`, `fixes-test.js`, `modal-mobile-test.js` and the screenshot-generation scripts write image files into the project `screenshots/` directory. They were skipped to comply with the read-only verification requirement. The behaviours they cover were independently re-tested: full guided assessment, stress step, verification/acknowledgement, result, history and mobile layout.

### H.4 Not tested / unable to verify

- Production Vercel deployment, production headers/CSP and cold starts.
- Firefox and Safari.
- Real screen-reader behaviour.
- Real patient data (prohibited).
- A time-travel test of the in-memory session-expiry check after page load.
- A committed, repository-resident test suite (none exists).

### H.5 Test-quality assessment

The independent tests were not superficial:

- Account switching used two distinct accounts and filled a full assessment to review, not just a field.
- Cleanup was checked both through UI state and through actual `localStorage`/`sessionStorage` keys.
- Invalid-session tests used real malformed JSON, nonexistent IDs, deleted accounts, expired timestamps and email-only tampering.
- The oversize tests genuinely exceeded 1 MB and covered both declared and chunked bodies.
- API tests inspected actual HTTP status codes and response bodies.
- The “forged session” test deliberately verified the residual limitation rather than assuming the remediation was complete.
- Functional tests exercised direct prediction, guided assessment, stress, verification, history, profile, exports, routes and mobile behaviour.

**Weakness:** the project still has no committed test suite or CI (`AUD-04`), and the Phase 1 test harness is external. The Phase 1 report’s test claims are consistent with independently reproduced results, but the evidence is not reproducible from the repository alone.

---

## I. Remaining issues

| ID | Issue | Significance | Current status |
|---|---|---|---|
| AUD-01 | Fully forged local session can impersonate an existing account | A local attacker with developer tools can read/modify `localStorage`, forge `{v, accountId, email, issuedAt, expiresAt}` and access that account's history. Cannot be solved client-side. | **Mitigated / Partially resolved** |
| AUD-10 | Health history unencrypted in browser storage | Anyone with browser-profile access or a successful XSS/extension compromise can read health data. Not suitable for real PHI. Notices now disclose this. | **Partially resolved** |
| AUD-11 | Client-side PBKDF2 only | Hashes are salted and stronger, but offline attack remains possible if storage is stolen; no server KDF/pepper. | **Partially resolved** |
| AUD-12 | No password reset/change, lockout, server-side rate limiting | Users cannot rotate credentials; brute force is not server-throttled. Documented. | **Partially resolved** |
| AUD-13 | Public API, no reliable rate limiting | CORS and error handling improved; non-browser clients can still call the API; platform limits required. | **Partially resolved** |
| AUD-25 | Production header/CSP deployment unverified | Local headers and CSP pass; Vercel deployment not tested. | **PASS locally; production NOT TESTED** |
| AUD-04 | No committed tests/CI | Verification is external; regressions could recur without a repository test gate. | **Not resolved (deferred)** |
| AUD-16 | Broader documentation inaccuracies remain | Security/privacy sections corrected; hyperparameter/six-section/API-example/report-metric issues remain outside Phase 1 scope. | **Partially resolved** |
| — | “Private clinical workspace” auth subtitle | Slightly inconsistent with “not encrypted/not a security boundary”; detailed notice qualifies it. | **Low / informational** |
| — | Account deletion history-removal failure edge case | If history removal fails while account deletion succeeds, the UI warns rather than silently claiming full deletion. | **Handled with warning; low** |
| — | Demo button is passwordless | Intentional teaching feature; documented as not authentication. | **Documented limitation** |
| — | Session expiry is not a background timer | Enforced on load, navigation and before prediction; a page left idle does not auto-sign-out until the next action. | **Documented limitation** |

---

## J. Phase 1 acceptance decision

### **CONDITIONALLY ACCEPTED**

**Why not rejected:** The critical acceptance rules all pass:

1. Previous-user assessment data does not leak into another user's session.
2. Logout clears temporary assessment state.
3. Account deletion clears temporary state and local account history/session, with an explicit warning if history removal fails.
4. API errors do not expose internal paths, stack traces or exception details.
5. The application does not claim production-grade authentication.
6. The privacy notice accurately describes storage and transmission.
7. No major regression was introduced.

**Why not fully accepted:** Important documented limitations remain: full local-session forgery, unencrypted browser storage, client-side password hashing, no password reset/lockout, no reliable API rate limiting, unverified production headers, and no committed tests/CI. These are accurately disclosed and do not invalidate the Phase 1 work, but they mean the system is not production-secure.

### Conditions attached to acceptance

1. The residual findings above must remain documented and must not be reclassified as fully resolved.
2. Before any public production deployment, set `ALLOWED_ORIGINS` to the approved origin(s), verify the CSP/security headers on Vercel, and apply platform-level rate limits/quotas.
3. The application must continue to prohibit real patient-identifiable data while storage remains unencrypted and authentication remains client-side.
4. A later phase should add a committed automated test suite/CI so security and functionality regressions are reproducible from the repository.
5. The project owner—not this verifier—decides whether to accept these residual limitations.

---

## K. Recommended next action

1. **Accept Phase 1 conditionally** for the scoped security/privacy remediation.
2. **Do not describe AUD-01, AUD-10, AUD-11, AUD-12 or AUD-13 as fully resolved.** Keep them in the risk register as mitigated/partially resolved architectural limitations.
3. **Before deployment:** set `ALLOWED_ORIGINS`, verify production security headers/CSP, and configure platform rate limits.
4. **Before treating the system as production-capable:** move authentication, authorization and patient data to a server-side, encrypted design with server-side password hashing, session revocation, audit logging and rate limiting.
5. **Phase 2 may be considered by the project owner only after accepting the conditions above.** This verification does not authorize Phase 2, and no Phase 2 work was started.
6. If Phase 2 proceeds, prioritize the unresolved test/CI gap alongside its planned accessibility/ML/reporting work so that later changes can be verified reproducibly.

---

*End of independent verification report. No application source was modified.*
