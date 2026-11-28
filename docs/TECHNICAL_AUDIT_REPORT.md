# Technical Audit Report — Heart Disease Prediction System

**Project:** CardioCare Heart Disease Prediction System  
**Audit date:** 28 November 2026  
**Audit type:** Independent technical, functional, security, privacy, ML and QA audit  
**Scope:** Existing Streamlit/Python edition, Vercel static + Node.js edition, dataset, model artifacts, API, browser persistence and documentation  
**Mode:** Audit only. No application source code, model, dataset, database schema, navigation or visual design was modified.

> This report distinguishes **confirmed defects**, **potential weaknesses**, **design limitations**, **missing tests** and **recommendations**. No remediation has been implemented.

---

## Scope, Method and Constraints

### Method

1. Full repository inventory and dependency inspection.
2. Static review of the frontend, API, ML pipeline, training/export scripts, Streamlit edition and documentation.
3. Read-only dataset integrity audit.
4. Read-only model/artifact inspection and metric cross-checks.
5. Local API tests (validation, status codes, determinism, warnings, model comparison).
6. Isolated local browser tests (Playwright + installed Chrome) for the 15 required journeys, XSS, session integrity, history isolation, responsiveness and accessibility basics.
7. Existing safe checks: JavaScript syntax, Python compilation, JS↔scikit-learn parity, Python dependency check.
8. Documentation cross-check against the implementation and published metadata.

### Constraints observed

- No source files, models, dataset, schemas or authentication behaviour were changed.
- No model was retrained; `train_models.py` was not executed.
- No production service was tested. Production headers, cold starts and live behaviour are explicitly marked **not verified**.
- No real patient records were used. All test data was synthetic or isolated local test data.
- `.env.local` exists locally but is gitignored and was **not read**; no secrets are reproduced in this report.

### Environment inspected

| Item | Value |
|---|---|
| Python | 3.15.1 |
| scikit-learn | 1.9.1 |
| pandas | 3.1.0 |
| numpy | 2.5.4 |
| Streamlit | 1.67.0 |
| Node.js | 26.13.0 (local audit runtime) |
| Dataset | `hospital_synthetic_dataset.xlsx` — 500 rows × 11 columns |
| Web app | `public/index.html`, `public/assets/app.js`, `public/assets/styles.css` |
| API | `api/predict.js`, `api/_engine.js`, `api/model_data.json` |
| ML | `heart_ml/*`, `train_models.py`, `artifacts/*` |
| Streamlit | `app.py`, `views/*` |

---

## A. Executive Summary

### Overall condition

The application is a **functional, polished academic prototype** with a clean, leakage-safe ML pipeline, a parity-verified JavaScript inference engine, strong server-side input validation, a responsive blue/white interface and an unusually honest presentation of near-chance model performance. It is not production-ready for clinical use and has several material privacy, authorization, accessibility, reporting and QA gaps.

### Major strengths

- The dataset is clean and reproducible: 500 rows, 11 columns, 0 missing cells, 0 duplicate rows, target 266 positive / 234 negative, no impossible numeric values.
- Preprocessing is fitted inside each pipeline and each CV fold; no test-set leakage was found in model fitting or selection.
- Model selection is fixed to mean cross-validated F1 on the training partition; the test set is not used for selection.
- The same 0.50 probability threshold is used in Python training, the JS engine, the API and the UI.
- JS↔scikit-learn parity passes for all four models over all 500 records; a non-dataset sample also matched.
- API validation is strong: required fields, numeric bounds, categorical coercion, 422 errors, unknown-model 400, method 405 and a 1 MB body cap.
- XSS testing with HTML/event-handler payloads in profile name/hospital showed proper escaping and no execution.
- The guided assessment collects all ten model features, validates BMI without clipping, supports cm and ft/in height, blocks missing BP/cholesterol, requires acknowledgement for unverified values, and shows a dynamic reliability notice.
- Health guidance includes a non-diagnostic disclaimer and an urgent-care notice.
- Responsive testing passed at 390 × 844 and desktop widths with no horizontal overflow; the modal focus trap and Escape/backdrop close work.
- The dataset is synthetic and the UI repeatedly states that the system is not a medical device.

### Major weaknesses and most important risks

1. **Client-side authentication and session integrity (High).** The session is an unsigned email in `localStorage`/`sessionStorage`. Editing the session email and reloading signs the browser in as another local account without a password. A direct test exposed another account's saved history.
2. **Cross-user assessment state leakage (High).** The guided-assessment wizard state is not cleared on sign-out or account deletion. A previous user's entered age persisted into the next user's session.
3. **Keyboard accessibility of the stress questionnaire (High).** The stress radio inputs use `display:none`; the visible labels are not focusable. A keyboard-only user cannot answer the stress questions and therefore cannot complete the assessment.
4. **No committed automated test suite or CI (High for maintainability).** The repository contains only a parity script; no unit, integration, API, frontend, e2e, security or ML tests are committed. The audit's Playwright tests live outside the repository.
5. **PDF reporting is not implemented (High relative to the audit scope).** There is no PDF library, template, button or generator. Exports are CSV/JSON. The CSV omits measurement sources, verification statuses, units, acknowledgement and disclaimers.
6. **Explainability is narrower than the interface suggests (Medium).** Only Logistic Regression produces patient-specific contributions. Decision Tree and Random Forest return global feature importance; SVM returns none. The web UI labels these collectively as “Model drivers” and does not display the API's `basis` field.
7. **No probability calibration evidence (Medium).** No reliability curve, Brier score or calibration-in-the-large is reported. The UI presents model scores as “probability of heart disease,” and risk bands use arbitrary 0.35/0.65 cut-offs.
8. **Diagnostic-sounding labels (Medium).** “Heart Disease Detected” and “No Heart Disease Detected” conflict with the surrounding “not a diagnosis” guidance.
9. **Direct Predict and Streamlit forms bypass measurement verification (Medium).** Only the guided assessment records professional/self/lab status and shows the unverified-measurement warning.
10. **Documentation inconsistencies (Medium).** The README claims both editions share the same six-section workspace (the Streamlit edition has different pages), lists `solver=liblinear` and `max_depth=8` for models that actually use `lbfgs` and no max depth, gives an API response probability that does not match the current model, and states “8+ characters” while the code enforces 6. The academic report mislabels binary metrics as macro averages and does not document the guided assessment or height units.

### Most important risks

- **Privacy/authorization:** cross-user local history and assessment-input exposure on a shared browser.
- **Accessibility:** stress questionnaire cannot be completed by keyboard.
- **Quality:** no committed tests or CI for a health-related ML workflow.
- **Clinical communication:** diagnostic labels, uncalibrated probabilities and overbroad explainability wording.
- **Reporting:** no PDF and incomplete CSV context for verification/disclaimers.

---

## B. Project Architecture Review

### Existing architecture

```
Browser (HTML/CSS/vanilla JS)
  ├─ public/index.html          auth shell + six-nav app shell + assessment dialog
  ├─ public/assets/app.js       auth, routing, dashboard, predict, models,
  │                             dataset, history, profile, guided assessment,
  │                             charts, CSV/JSON downloads, localStorage
  ├─ public/assets/styles.css   flat blue/white design system
  └─ public/data/*.json         published dataset/models/training metadata
        │
        ├─ POST /api/predict ──► api/predict.js
        │                          └─ api/_engine.js + model_data.json
        │                             (dependency-free arithmetic replay)
        │
        └─ localStorage: cc_accounts_v2, cc_session_v2,
                         cc_session_temp_v2, cc_history_v2:<email>
                         + sessionStorage for non-remembered sessions

Offline Python:
  train_models.py → heart_ml/{data,preprocessing,modeling,export,publish,verify}
  artifacts/models/*.joblib, artifacts/metadata.json, artifacts/verification.json
  public/data/*.json, api/model_data.json

Streamlit:
  app.py → views/{dashboard,data_overview,training,evaluation,prediction,about}
  Uses joblib pipelines directly; no auth/history/PDF.
```

### Strengths

- Clear separation between offline training and runtime inference.
- Shared model artifacts and a single feature schema in `heart_ml/config.py`.
- No Python runtime on Vercel; the serverless function is dependency-free.
- Strong parity discipline: exported arithmetic is checked against scikit-learn.
- Consistent blue/white design system; no gradients; cards with hover/shadow; responsive layout.
- The Streamlit edition remains available as the academic/local edition.

### Weaknesses

1. **Monolithic frontend.** `public/assets/app.js` is **4,426 lines / ~190 KB** and contains auth, routing, six pages, assessment, charts, CSV/JSON export and DOM helpers. This makes isolated testing and maintenance difficult.
2. **No server-side persistence or authorization.** All accounts and history are browser-local. This is acceptable for a demo but cannot support multi-device use, shared clinical teams, audit trails or real PHI.
3. **Duplicated model metadata.** Model colors exist in `heart_ml/config.py` (`#0E7C86`, `#E4572E`, `#2F6B8F`, `#8A5CF6`), in `public/data/models.json`, and in the frontend `MODEL_COLORS` (`#1d4ed8`, `#64748b`, `#0ea5e9`, `#0f172a`). The web and Streamlit editions therefore use different model colors.
4. **Custom inference engine maintenance.** The JS replay of libsvm/tree arithmetic is correct at audit time but must be re-verified on every sklearn/export change. Parity is a script, not CI.
5. **Client-side auth boundary.** The UI presents account separation, but the session is neither signed nor server-validated; account separation is not a security boundary.
6. **No build/minification step.** `app.js` and `styles.css` are served unminified; the logo is 290.8 KB at 1300 × 576 and is used in multiple contexts.
7. **Hard-coded demo configuration.** A fixed demo account and demo credential are embedded in client code (intentional for the demo, but should never be treated as production auth).
8. **No PDF/reporting layer.** The report/download functions only produce CSV/JSON.
9. **No committed test/CI configuration.** No `.github/workflows`, test directory, pytest suite, Vitest/Jest, Playwright suite or API test collection exists.

### Recommendations

- If this is to handle real data, move authentication, history and authorization server-side with signed sessions, server-side access checks and encrypted storage.
- Split `app.js` into modules (auth, API, pages, assessment, exports) with a small build step and unit tests.
- Make the published model metadata the single source of truth for colors, hyperparameters and descriptions.
- Add CI that runs `scripts/verify_js.cjs`, Python tests, API tests, a Playwright smoke/e2e suite and a dependency scan.
- Add a PDF/reporting layer (or explicitly document CSV/JSON as the only supported export).
- Add security headers (CSP, X-Content-Type-Options, Referrer-Policy, frame-ancestors) at the host/CDN.
- Add a boot/loading state so the page is not blank while the three JSON files load.

---

## C. Machine-Learning Audit

### C.1 Dataset integrity

Read-only audit of `hospital_synthetic_dataset.xlsx`:

| Property | Result |
|---|---|
| Shape | 500 rows × 11 columns |
| Columns | 10 features + `heart_disease` target |
| Missing cells | 0 |
| Duplicate rows | 0 |
| Duplicate feature rows | 0 |
| Target values | 0 / 1 only |
| Target distribution | 266 disease (53.2%) / 234 no disease (46.8%) |
| Categorical values | `Female/Male`, `No/Yes`, `No/Yes`, `No/Yes` only |
| Numeric ranges | age 30–79; BP 90–179; cholesterol 150–299; BMI 18.1–40.0; activity 0–4; stress 1–9 |
| Negative/zero values | None except `physical_activity = 0` (valid) |
| Values outside model input bounds | 0 |
| Correlation with target | all |r| ≤ 0.067 (BP −0.067, age −0.052, activity 0.051, BMI 0.034, cholesterol 0.009, stress −0.006) |

No impossible values, no mixed categorical labels and no orphan target codes were found. The dataset is synthetic and contains no patient identifiers.

**Caveats**

- `heart_ml/data.py` does not explicitly validate categorical values against `CATEGORY_OPTIONS`; an unexpected category would enter training and be one-hot encoded. The current dataset is clean.
- Numeric values are coerced with `pd.to_numeric(errors="coerce")` and rows with missing numeric values are silently dropped (`dropna(subset=NUMERIC_FEATURES)`). The current dataset has no such rows, so no current data loss occurs.
- The dataset workbook contains no data dictionary. The project's own `FEATURE_HELP` asserts **systolic** blood pressure and **total serum** cholesterol; this is a project assumption, not independently evidenced by the workbook. See D.3/D.4 and Findings.

### C.2 Preprocessing and leakage

- `build_preprocessor()` uses `StandardScaler` for the six numeric features and `OneHotEncoder(handle_unknown="ignore", sparse_output=False)` for the four categorical features.
- The preprocessor is inside each `Pipeline`, and `cross_validate` refits it per fold. `train_test_split` is stratified with `random_state=42`.
- No feature selection is performed outside CV. `_feature_importance` is computed after fitting and is not used to choose features or models.
- The target is never included in `X`.
- Duplicate feature rows = 0, so no exact train/test duplicates exist.
- **No data leakage was found in fitting, CV or selection.**

**Caveats**

- `reference_ranges` and `feature_schema.observed_*` are computed from the full 500-row dataset, not the training split. For this split the training and full-cohort min/max are identical for every numeric feature, so the practical effect is nil; the API wording “observed training range” is nevertheless slightly inaccurate.
- The export reuses the first pipeline's preprocessor for all four models. This is safe because all pipelines are built with the same preprocessor and fit on the same training rows; it would be unsafe if a future model used a different preprocessing configuration.

### C.3 Training configuration

| Model | Actual configuration (`artifacts/metadata.json`) |
|---|---|
| Logistic Regression | `C=1.0`, `solver=lbfgs`, `max_iter=2000` |
| Decision Tree | `max_depth=5`, `min_samples_leaf=8` |
| Random Forest | `n_estimators=300`, `max_depth=null`, `min_samples_leaf=2`, `max_features=sqrt` |
| Support Vector Machine | `kernel=rbf`, `C=1.0`, `gamma=scale`, `probability=true`, `max_iter=-1` |

- `random_state=42` is used for the split, CV and estimators; the run is reproducible.
- The training CLI `train_models.py` prints “Selected model (highest mean CV ROC-AUC)”, but the actual selection rule in `heart_ml/modeling.py` is **mean cross-validated F1** (`DEFAULT_CRITERION = "f1"`). The metadata correctly records LR by F1 0.6137. The CLI message is wrong.
- `SVC(probability=True)` is deprecated in scikit-learn 1.9 (scheduled for removal in 1.11); requirements pin `<1.11` indirectly by pinning 1.9.1, and the training script suppresses FutureWarnings. Upgrades require retraining and parity revalidation.

### C.4 Model evaluation

The held-out set contains 100 patients (53 positive, 47 negative), evaluated at the same 0.50 threshold used in live prediction.

| Model | CV F1 | Test accuracy | Precision (positive) | Recall (positive) | F1 (positive) | ROC-AUC | Macro F1 | Specificity |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Logistic Regression | 0.614 | 0.560 | 0.562 | 0.774 | 0.651 | 0.505 | 0.528 | 0.319 |
| Decision Tree | 0.522 | 0.460 | 0.474 | 0.170 | 0.250 | 0.484 | 0.414 | 0.787 |
| Random Forest | 0.555 | 0.570 | 0.581 | 0.679 | 0.626 | 0.533 | 0.560 | 0.447 |
| Support Vector Machine | 0.582 | 0.530 | 0.530 | 1.000 | 0.693 | **0.412** | 0.346 | **0.000** |

- Accuracy, precision, recall and F1 in the metadata are **binary positive-class** metrics, not macro averages. Macro values are available in the classification report (LR macro F1 0.5281, SVM macro F1 0.3464).
- The SVM predicts **all 100 patients positive**: recall 1.000, specificity 0.000, F1 0.693, ROC-AUC 0.412 (below chance). Its headline F1 is therefore misleading without specificity/AUC context.
- The highest cross-validated ROC-AUC is 0.5383 (SVM), close to chance. The selected LR has test ROC-AUC 0.5046.
- The 0.50 threshold is applied consistently in Python and JS; predicted labels match `probability >= 0.5` in all tested cases.
- No calibration analysis (reliability curve, Brier score, calibration slope/intercept) exists. The near-chance AUC is reported honestly, but the UI still calls the output “probability of heart disease.”
- Class imbalance is mild (53/47); stratified split/CV is appropriate. False negatives and specificity are visible in the selected-model confusion matrix, but the web comparison table omits precision and specificity.

### C.5 Prediction consistency

- `scripts/verify_js.cjs` passed for all four models over all 500 records: maximum absolute probability difference ≤ **5.033e-13**, zero label mismatches, tolerance 1e-8.
- A non-dataset sample (age 68, BP 152, cholesterol 275, BMI 33.5, activity 0, stress 8, Male, smoker/diabetes/family history Yes) produced **0.5017814541** in Python and **0.501781** in JS.
- The JS engine uses the same feature order, scaler means/scales, one-hot categories and drop indices as the exported preprocessor.
- The API rounds numeric inputs to two decimals before scoring and is deterministic (five identical requests returned the same probability).
- The direct Predict form, guided assessment and Streamlit form all use the same ten features and 0.50 threshold. The guided assessment derives BMI from height/weight and does not send height/weight to the API.

### C.6 Explainability

- **Logistic Regression:** returns patient-specific log-odds contributions (`coef × standardised feature`). The implementation is aligned with the design vector; a manual recomputation matched the API's top five drivers exactly for the test patient.
- **Decision Tree / Random Forest:** return **global feature importance** (`basis: "global_importance"`, `impact: "associated"`), not patient-specific contributions.
- **Support Vector Machine:** returns no drivers (`basis: []`); the UI shows that the model does not expose additive per-patient contributions.
- The web UI labels all of these under “Model drivers” and displays only “associated” for global importance; it does not display the `basis` field. The Streamlit edition is clearer (“Patient-specific log-odds contributions” vs “Model-level feature importance”).
- No SHAP or LIME is implemented. The explanations are coefficient/importance based, not local model-agnostic explanations.
- The auth visual says “Patient-level explanations and indicators,” which is overbroad for DT/RF/SVM.
- Driver strengths are log-odds contributions, not percentage risk; the UI does not state the scale.

---

## D. Functional Audit

### D.1 Guided assessment workflow

The guided assessment is a centered modal over the Predict page with 8 stages: Personal information, Medical & family history, Lifestyle, Blood pressure, Cholesterol, Weight & height, Stress assessment, Assessment review.

Verified:

- All ten model features are collected; height/weight are auxiliary and used only to calculate BMI.
- Stage progress (`Stage N of 8`, percentage, progress bar, dots) updates correctly.
- Previous/Next retains values; the height unit persists across stages; the stage name and values are retained.
- Missing BP or cholesterol blocks progression at that stage with a specific message.
- Missing height/weight or an invalid BMI blocks at Weight & height.
- Partial stress answers produce `Stress level: –`, a `1 incomplete` badge and a disabled Run button.
- The review table shows feature, value, unit and source; BMI is labelled System calculated; stress is labelled Questionnaire derived.
- Unverified BP/cholesterol requires acknowledgement; the Run button stays disabled until acknowledged.
- The result page shows a dynamic red notice naming the unverified measurement(s); verified-only results omit the unverified notice.
- Closing via X, backdrop or Escape works; focus is trapped inside the dialog; body scrolling is locked.
- Refreshing resets the assessment; closing and reopening resumes the current stage.
- The assessment is reset after a successful prediction; the result appears on the Predict page.

Issues found:

- **Cross-user state leakage:** `signOut()` clears result/lastPatient but not `APP.ui.assessment`/`assessmentVerification`; the next user can see the previous user's assessment inputs. A test showed age 77 persisting from user A to user B.
- **Stress keyboard inaccessibility:** `.stress-btn input { display: none; }` removes the radios from the focus order and the labels are not focusable. A keyboard-only user cannot answer the stress questions.
- **Radio group semantics:** four radio groups have no `<fieldset>`/`<legend>` or `role="radiogroup"`/`aria-labelledby`; group questions are not programmatically associated.
- **No model context in the dialog:** the assessment does not show which model will be used until scoring; the Predict page picker is behind the backdrop.
- **No focus restoration:** closing the dialog does not return focus to the opening button.
- **The direct Predict form bypasses verification:** users can enter BP/cholesterol directly and receive a prediction with no source/verification warning and no acknowledgement.

### D.2 Blood pressure and cholesterol

- The model expects a single `blood_pressure` value and a single `cholesterol` value.
- The project's `FEATURE_HELP` asserts **systolic** BP (mmHg) and **total serum** cholesterol (mg/dL). The dataset workbook has no separate data dictionary, so these are project assumptions rather than independently verified dataset semantics.
- The guided assessment offers Professional/Self/Unknown for BP and Laboratory/Self/Unknown for cholesterol; Unknown blocks progression, so a value is required for prediction.
- Verification statuses are stored in the history record (`verification`, `sources`) and drive the result notice.
- The direct form and Streamlit form only collect the values; they do not record source/verification.

### D.3 BMI calculation

- Formula preserved: `BMI = weight (kg) / height (m)²`.
- Height can be entered in cm or ft/in; `cm = (feet × 30.48) + (inches × 2.54)`; the canonical height is stored in cm.
- Switching units does not change the canonical height (`170 cm → 5 ft 6.93 in → 170 cm`).
- BMI is displayed to two decimals and labelled system calculated.
- Values are **never clipped, capped or replaced**; 65.31 and 9.98 are displayed and rejected, not altered.
- BMI 10–60 is accepted; below/above is blocked with the calculated BMI, range, units, verification request and a model-limitation explanation.
- Missing, zero, negative or out-of-range height/weight is rejected; inches are restricted to 0–11 and feet to 0–8.
- The 50–250 cm and 20–250 kg bounds are interface constraints, not dataset-derived adult restrictions; the dataset records BMI directly and has no height/weight columns.
- Frontend and API both enforce BMI 10–60; out-of-range BMI never reaches the API.

### D.4 Prediction results and health guidance

- Result card shows model name, label, probability, threshold, risk band, drivers, indicators, cross-model comparison and download.
- The result does not show a generated-at timestamp or model version; history records do have timestamps.
- The result card's “Heart Disease Detected” / “No Heart Disease Detected” labels are diagnostic-sounding. The guidance below says it is not a diagnosis; the labels should be softened to probability language.
- “Model drivers” are patient-specific only for LR; DT/RF are global importance; SVM has none. The UI does not display the API's `basis`.
- “Clinical indicators” are rule-based thresholds (BP ≥ 140, cholesterol ≥ 240, BMI ≥ 30, activity ≤ 1, stress ≥ 7), not model-derived and not cited. They could be read as clinical advice.
- The result page includes educational guidance, a recommendation to obtain professional BP/cholesterol measurements, and an urgent-care notice for chest pain, severe breathing difficulty, fainting or stroke-like symptoms. It does not prescribe medication or dosages.
- The general academic/non-diagnostic disclaimer remains visible on the Predict page, result guidance and footer.
- Probability calibration has not been evaluated; the displayed probability is a model score, not a clinically calibrated disease probability.

### D.5 History and reporting

- History is stored per user under `cc_history_v2:<email>` in `localStorage`, capped at 60 records, newest first.
- The UI isolates the current user's records when the session is honest: test A=1 record, B=0, A=1 on return.
- **Authorization weakness:** editing the session email to another existing local account and reloading logs in as that account; a test exposed Bob's history (age 70) while acting as Alice. This is a client-side authorization bypass, not merely an IDOR.
- Record fields include: id, timestamp, model key/name, probability, prediction, label, risk key/label, patient (10 features), assessment flag, assessment status, acknowledged, units, sources, verification.
- The record does **not** store the raw height/weight values or the three stress questionnaire answers; it stores only BMI and stress_level. It also does not store the model version/trained_at or app version, so a mixed-version history cannot be fully audited.
- History CSV export columns: Recorded, Model, Probability, Prediction, Label, Risk band, Age, Sex, Blood pressure, Cholesterol, BMI, Physical activity, Stress level, Smoker, Diabetes, Family history, Record ID. It **omits** sources, verification status, acknowledgement, units and disclaimers.
- History JSON export contains the full records (including sources/verification/acknowledged) and the account email.
- Per-row CSV download uses the same header and omits the same metadata.
- **No PDF generation exists anywhere** (web or Streamlit). There is no PDF library, template, button or generator. The only downloads are CSV, JSON and account JSON.
- The academic `report/gen` Word document is not a patient PDF report; it is a separate project report and is untracked in git.

### D.6 Streamlit edition

- Six pages: Dashboard, Dataset Overview, Model Training, Model Evaluation, Heart Disease Prediction, About the Project.
- Uses the saved joblib pipelines directly; no retraining in the prediction page.
- Local runtime smoke test: `streamlit run app.py` served HTTP 200; interactive browser flows were not exercised.
- No authentication, per-user history, guided assessment, measurement verification, height-unit conversion or PDF reporting.
- The prediction result uses the same diagnostic-sounding labels and has a non-diagnostic disclaimer, but does not include the web edition's urgent-care notice.
- The README's top-level claim that both editions share the same six-section workspace is inaccurate for the Streamlit edition.

---

## E. Security and Privacy Audit

Severity scale used: **Critical / High / Medium / Low / Informational**.

### E.1 Authentication

| Component | Finding (weakness) | Severity | Evidence | Impact | Recommendation |
|---|---|---|---|---|---|
| `public/assets/app.js` — `readSession()` / `writeSession()` | Unsigned client-side session | **High** | `readSession()` trusts `{email}` from localStorage/sessionStorage; `writeSession()` stores no token/signature | Anyone with browser access can set the session to another existing local account and reload; test signed in as Bob by editing the session email | Use server-side auth with signed, expiring sessions; do not treat client state as an authorization boundary |
| `public/assets/app.js` — session payload | No session expiry | Medium | Session payload has only email + `at`; `at` is never checked | “Keep me signed in” persists indefinitely on a shared device | Add idle/absolute expiry and server-side revocation |
| `public/assets/app.js` — `hashPassword()` / `fallbackHash()` | Unsalted SHA-256 password hash with fixed prefix | Medium | `hashPassword()` hashes `cardiocare:v1:` + password; no per-user salt; fallback is non-cryptographic | Offline brute force if localStorage is stolen; weak fallback | Use a server-side password KDF (Argon2/bcrypt/scrypt) with per-user salt; remove fallback for real auth |
| `public/assets/app.js` — `handleAuthSubmit()` / `README.md` | Password minimum 6, README says 8+ | Low | `app.js` checks `< 6`; `README.md` says 8+ | Weak password policy and documentation mismatch | Align policy and docs; enforce a stronger minimum |
| `public/assets/app.js` — `forgotButton` handler | No password reset/change | Low | `forgotButton` only shows a toast; no reset flow | Users cannot recover or rotate credentials | Implement a real reset/change flow or remove the control |
| `public/assets/app.js` — auth error messages | Account enumeration | Low | “No account found for this email” vs password error | Reveals whether an email is registered | Use a generic sign-in error |
| `public/assets/app.js` — client-side auth | No rate limiting / lockout | Medium | Client-side login; no server endpoint | Brute-force attempts are not throttled | Server-side rate limiting/lockout |

### E.2 Authorization and record ownership

| Component | Finding (weakness) | Severity | Evidence | Impact | Recommendation |
|---|---|---|---|---|---|
| `public/assets/app.js` — session + `historyKey()`/`getHistory()` | Cross-user history access via session edit | **High** | Test: Alice signed in, session email changed to Bob, reload, history showed Bob's age-70 record | Another local account's assessment history is readable on a shared browser | Server-side session validation and ownership checks |
| `public/assets/app.js` — `signOut()` / `deleteAccount()` / `APP.ui.assessment` | Assessment state not cleared on sign-out/delete | **High** | `signOut()` / `deleteAccount()` do not reset `APP.ui.assessment`; test showed age 77 persisting from A to B | Previous user's health inputs visible to the next user | Reset all assessment state on sign-out, account switch and account deletion |
| Architecture — no server-side patient store | No server-side authorization | High (if real data) / Informational (demo) | No server-side patient store; API is stateless | No server-enforced ownership; client is the only boundary | Add server-side auth/persistence before real use |
| `api/predict.js` | No protected API endpoints | Informational | `POST /api/predict` is public; no auth middleware | Public inference service; no patient records exposed | Add auth/rate limits if the API is not intentionally public |

### E.3 Application security

| Component | Finding (weakness) | Severity | Evidence | Impact | Recommendation |
|---|---|---|---|---|---|
| `public/assets/app.js` — `esc()` + render functions | XSS escaped | **Pass** | Profile name/hospital payloads `<img onerror=…>` rendered as text; no `window.__xss` execution; `esc()` used in chrome/profile/history/result | No XSS found in tested surfaces | Keep escaping; add CSP as defense in depth |
| `vercel.json` / `public/index.html` | No CSP/security headers | Low/Medium | `vercel.json` only sets `Cache-Control` for `/data/*`; local headers lack CSP, X-Content-Type-Options, Referrer-Policy, frame-ancestors | Weaker XSS/clickjacking mitigation | Add headers at Vercel/CDN |
| `api/predict.js` — CORS headers | Public API CORS `*` | Low | `api/predict.js` sets `Access-Control-Allow-Origin: *` | Any origin can call the public model; no credentials | Restrict origins if not intentionally public |
| `api/predict.js` — handler | No API rate limiting | Medium | No auth/rate limit in `predict.js` | Cost/abuse risk on a public serverless function | Add rate limiting/quotas |
| `api/predict.js` — `readBody()` | Oversize body resets connection | Low | 1.1 MB POST produced `ECONNRESET`; `readBody()` calls `req.destroy()` | Client gets no clean 413/400 JSON | Return a 413 JSON response before closing, or rely on platform limits |
| `api/predict.js` — catch block | 500 exposes `error.message` | Low | `catch` returns `Prediction failed: ${error.message}` | Potential implementation detail leakage | Return a generic error and log internally |
| `public/assets/app.js` — `csvCell()` | CSV formula injection not neutralized | Low/Informational | `csvCell()` quotes/escapes but does not prefix `=`, `+`, `-`, `@`; current exported fields are controlled | Low because patient categorical values are fixed and IDs generated | Prefix risky cells if free-text fields are ever exported |
| N/A | SQL injection | N/A | No SQL database | N/A | N/A |
| N/A | CSRF | N/A | No cookie-based auth/server mutation | N/A | N/A |
| N/A | File upload handling | N/A | No upload feature | N/A | N/A |

### E.4 Privacy

| Component | Finding (weakness) | Severity | Evidence | Impact | Recommendation |
|---|---|---|---|---|---|
| `public/assets/app.js` — `writeStore()` / `historyKey()` | Health history stored unencrypted in localStorage | **High** (if real data) / Medium (synthetic demo) | `writeStore` stores JSON plaintext under `cc_history_v2:<email>`; records include age, sex, BP, cholesterol, BMI, activity, stress, smoker, diabetes, family history | Any script on the origin or anyone with device/browser-profile access can read it; no server-side access control | Server-side encrypted storage with access controls; explicit demo-only warning and data minimisation |
| `public/assets/app.js` + browser same-origin storage | Health history accessible to any local script | High | Same origin `localStorage`; no encryption | XSS or malicious extension could exfiltrate | CSP, encryption, server-side storage |
| `public/index.html` / `public/assets/app.js` auth legal note | No privacy policy/consent | Medium | Only “Demo authentication…stored only in this browser” and academic disclaimers | No formal consent, retention or deletion policy | Add privacy notice/consent appropriate to the deployment |
| `public/assets/app.js` — assessment/demo notices | No warning against real patient data | Medium | The app accepts free-form assessment values and stores them locally; it says academic prototype but not “do not enter real PHI” | Users could enter real patient data into an insecure demo | Add an explicit “do not enter real patient data” notice |
| `README.md` / `public/assets/app.js` — fetch to `/api/predict` | “Nothing is sent to a server” is ambiguous | Low/Medium | README auth paragraph says nothing is sent; the app POSTs patient features to `/api/predict` | Users may believe patient features never leave the browser | Clarify that prediction payloads are sent to a stateless API, while account/history stay local |
| `public/index.html` / `public/assets/images` / Google Fonts | Third-party font/image provenance | Low | Google Fonts external; login image includes a visible external hospital brand; no license/attribution file | Privacy/legal/branding risk | Document licenses/attribution; self-host fonts if required |

### E.5 Secrets and credentials

- No tracked `.env` files or private keys were found by `git ls-files` and a source secret-pattern scan.
- `.env.local` exists locally but is gitignored and was **not read**. It should remain out of version control.
- A fixed demo account/credential is embedded in client source for the demo (intentional). It must not be reused as production authentication. The value is not reproduced here.
- The API has no server secrets; `api/model_data.json` contains model parameters only.
- `public/data/*.json` contains synthetic data and metrics only; no patient identifiers.

---

## F. Performance Audit

### Measured local results

| Metric | Result | Notes |
|---|---|---|
| Dashboard DOMContentLoaded | 453 ms | Local dev server, warm cache |
| Dashboard load event | 463 ms | Local dev server |
| Resources | 14 | Includes images, fonts, JS, CSS, JSON |
| Total decoded resource size | 1,684 KB | Includes repeated logo requests |
| Largest resources | logo 297.8 KB (×3 entries), heart 268.6 KB, app.js 190.3 KB, styles.css 69.9 KB, slide 1 54.1 KB, login 50.2 KB | Logo is 1300×576 PNG for a ~200 px display |
| API GET (first) | 86.7 ms | Includes module load/first request |
| API POST warm | median 2.4 ms; min 2.1; max 5.2 | 10 requests, same process |
| API response size | 2,227 bytes | Includes comparison, drivers, indicators |
| `api/model_data.json` | 1,998,846 bytes (~1.9 MB) | Parsed at module load |

### Bottlenecks and recommendations

1. **Image weight.** The logo (290.8 KB) and anatomical heart (262.3 KB) dominate the first load. The logo is loaded in favicon, apple-touch-icon and brand contexts. Resize/compress and use responsive variants; consider WebP/AVIF.
2. **Unminified frontend.** `app.js` 190 KB and `styles.css` 70 KB are served unminified. Minify/compress in a build step.
3. **No explicit asset cache policy.** `vercel.json` sets `Cache-Control` only for `/data/*`. Add long-lived caching for hashed/static images/fonts and no-cache only for data.
4. **Cold start not measured.** The 1.9 MB model bundle is parsed at function load. Local GET 86.7 ms suggests modest load, but Vercel cold-start latency was not tested (production testing prohibited). Add a bundle-size/cold-start budget.
5. **No PDF generation**, so PDF time is N/A; if PDF is added, it should be generated server-side or via a lazy client library to avoid bloating the main bundle.
6. **Initial blank screen.** Both `#authScreen` and `#appShell` are hidden while `boot()` awaits the three JSON files; on slow networks the page is blank. Add a boot skeleton/loader.
7. **No database**, so query efficiency is N/A. LocalStorage reads are synchronous and small; the 60-record cap bounds rendering work.

---

## G. Testing Report

### Required journeys

| Test | Expected Result | Actual Result | Status |
|---|---|---|---|
| 1. Normal assessment with professionally measured BP and laboratory cholesterol | Prediction succeeds; no unverified notice | Professional/lab assessment completed; record verification professional/laboratory; no acknowledgement required; prediction succeeded | **Pass** |
| 2. Self-reported/unverified BP and cholesterol | Warning, acknowledgement required, prediction allowed, result notice | Amber warning; Run disabled until acknowledgement; prediction succeeded; red reliability notice shown | **Pass** |
| 3. Missing blood pressure | Prediction blocked with specific message | Blood pressure stage blocked: “A blood pressure reading is required…” | **Pass** |
| 4. Missing cholesterol | Prediction blocked with specific message | Cholesterol stage blocked: “A cholesterol reading is required…” | **Pass** |
| 5. Both measurements missing | No prediction | First missing stage blocks; both are mandatory; no prediction possible | **Pass (blocked at first stage)** |
| 6. BMI using centimetres | 170 cm / 70 kg → 24.22 | 24.22; accepted | **Pass** |
| 7. BMI using feet/inches | 5 ft 0 in / 50 kg → 21.53; 5 ft 8 in / 70 kg → 23.46 | 21.53 and 23.46; accepted; unit switch preserved 170 cm | **Pass** |
| 8. BMI below 10 | Reject with calculated value | 9.98 and 5.00 shown and rejected; no prediction | **Pass** |
| 9. BMI above 60 | Reject with calculated value | 60.04 and 65.31 shown and rejected; no prediction | **Pass** |
| 10. Invalid/incomplete submission | Validation blocks prediction | Missing vitals, invalid height/weight, partial stress all blocked with specific messages | **Pass** |
| 11. Successful prediction and explanation | Result + explanation | Result, drivers, indicators, comparison, guidance, urgent notice; LR drivers patient-specific; DT/RF global; SVM none | **Pass with caveat** |
| 12. PDF report generation/download | Downloadable PDF report | **No PDF implementation**; result/history downloads are CSV; JSON export available | **Fail / Not implemented** |
| 13. History retrieval | User sees own records | A=1, B=0, A=1; per-user key isolation works when session is honest | **Pass** |
| 14. Unauthorized access to another user's records | Denied | UI isolation works, but editing the session email exposes another account's history | **Fail (authorization bypass)** |
| 15. Mobile and desktop responsiveness | No overflow; usable | 390×844 and 1440×1000; no horizontal overflow; modal fits; drawer closes; stress labels fit | **Pass** |

### Additional checks

| Check | Actual Result | Status |
|---|---|---|
| XSS in profile name/hospital | Payloads rendered as text; no event execution | **Pass** |
| XSS in search/result/history surfaces | Values escaped; no execution found | **Pass** |
| API GET/OPTIONS/POST/405/400/422 | 200/204/200/405/400/422 as expected | **Pass** |
| API oversize body | Connection reset (ECONNRESET), not a clean 413 | **Pass with caveat** |
| API determinism | 5 identical requests → identical probability | **Pass** |
| API model comparison | All four models returned; threshold consistent | **Pass** |
| Extrapolation warnings | Six warnings for age/BP/cholesterol/BMI/activity/stress outside observed ranges | **Pass** |
| JS↔scikit-learn parity | 4/4 models; max diff ≤ 5.033e-13; 0 label mismatches | **Pass** |
| Python vs JS non-dataset sample | 0.5017814541 vs 0.501781 | **Pass** |
| Dataset integrity | 500×11; 0 missing; 0 duplicates; 266/234; no impossible values | **Pass** |
| Python compilation | 21 files compiled | **Pass** |
| JavaScript syntax | app.js, api, scripts pass `node --check` | **Pass** |
| `pip check` | No broken requirements | **Pass** |
| Streamlit runtime smoke | HTTP 200 at localhost:8501 | **Pass (not interactively exercised)** |
| Stress keyboard operability | 0 focusable stress controls; Tab skips them | **Fail (accessibility)** |
| Radio group semantics | 4 groups, 0 fieldsets/radiogroups | **Fail (accessibility)** |
| Color contrast | slate-400 2.56:1; amber 3.19:1; white-on-green 3.3:1 | **Fail (WCAG AA normal text)** |
| Modal focus trap/backdrop/Escape | Focus cycles; backdrop and Escape close | **Pass** |
| Mobile layout | No overflow; modal fits; stress buttons fit | **Pass** |

### Test harness notes

- Two legacy audit scripts (`partial-stress.js`, `history-check.js`) still targeted the removed full-page `.stepper` selector and timed out. They were superseded by modal-based scripts; the current workflows were re-tested and passed. This is a **test-artifact mismatch**, not an application defect.
- `npm audit` could not run because there is no `package-lock.json` and no npm dependencies. `npm ls --depth=0` is empty.
- Only Chrome (installed) was used for browser tests; Firefox/Safari were not tested.
- No real screen reader (NVDA/JAWS/VoiceOver) was used; keyboard/DOM checks only.
- Production Vercel headers, cold starts and live behaviour were not tested per audit constraints.

---

## H. Findings Register

**Severity summary:** no confirmed **Critical** issue was found because there is no server-side patient-data store. **High** issues are AUD-01 through AUD-05, plus AUD-10 if real patient data is entered. The remaining entries are Medium, Low or Informational.

| ID | Finding | Category | Severity | Evidence | Recommended Action |
|---|---|---|---|---|---|
| AUD-01 | Unsigned client session can be edited to sign in as another local account; cross-user history exposed | Security / Authorization | **High** | `readSession()`/`writeSession()`; test: session email edit → Bob's history | Server-side signed sessions/authorization; never trust client email |
| AUD-02 | Assessment wizard state survives sign-out/delete/account switch | Privacy | **High** | `signOut()`/`deleteAccount()` omit `APP.ui.assessment`; test: age 77 leaked A→B | Clear assessment/verification state on every session change |
| AUD-03 | Stress questionnaire cannot be answered by keyboard | Accessibility | **High** | `.stress-btn input { display:none }`; labels tabIndex −1; focus path skips stress | Keep radios visually hidden but focusable, or use keyboard-operable buttons/radiogroup |
| AUD-04 | No committed automated tests or CI; only parity script | QA / Maintainability | **High** | No test directory/CI; `package.json` has no test script | Add unit/API/e2e/ML tests and CI |
| AUD-05 | PDF reporting absent; CSV omits verification/source/units/disclaimers | Functional / Reporting | **High** | No PDF code/button; `CSV_HEADER`; downloads are CSV/JSON | Implement PDF or document CSV/JSON-only; enrich CSV metadata |
| AUD-06 | Direct Predict/Streamlit forms bypass measurement verification and result warnings | Functional / Clinical safety | Medium | Direct form has no source fields; `assessmentVerification` only set by guided path | Add source fields or clearly label direct form limitation |
| AUD-07 | Explainability limited; DT/RF global importance, SVM none; web UI hides basis | ML / Explainability | Medium | `_engine.js` drivers; `basis` unused in web; auth visual overbroad | Show basis labels; match Streamlit wording; consider SHAP/LIME |
| AUD-08 | No calibration evidence; risk bands arbitrary; probability wording | ML / Clinical communication | Medium | No Brier/reliability; `riskBand` 0.35/0.65; UI “probability” | Add calibration analysis; label as model score; justify bands |
| AUD-09 | Diagnostic-sounding labels contradict non-diagnostic guidance | Health guidance | Medium | “Heart Disease Detected” in API/UI/Streamlit; “not a diagnosis” nearby | Use “Higher/Lower probability” wording |
| AUD-10 | Health history/account data unencrypted in localStorage; no consent/privacy policy | Privacy | **High** (real data) / Medium (demo) | `writeStore`, `historyKey`; localStorage record; no privacy policy | Server-side encrypted storage; consent; demo-only warning |
| AUD-11 | Unsalted SHA-256/fixed-prefix password hash; weak fallback; 6-char minimum | Security | Medium | `hashPassword`/`fallbackHash`; README says 8+ | Server-side KDF with per-user salt; align policy |
| AUD-12 | No session expiry, password reset/change; account enumeration; no rate limiting | Security | Medium | `readSession`; `forgotButton` toast; login errors | Add expiry/reset/lockout/generic errors |
| AUD-13 | Public API CORS `*`, no auth/rate limiting; oversize body resets; 500 message | API security/reliability | Medium | `predict.js` headers/readBody/catch; 1.1 MB test ECONNRESET | Restrict CORS; rate limit; clean 413; generic 500 |
| AUD-14 | BP= systolic, cholesterol= total, stress mapping and clinical thresholds are project assumptions | Clinical / ML | Medium | `FEATURE_HELP`; workbook has no dictionary; `calculateStress`; `CLINICAL_FLAGS` | Obtain dataset dictionary/clinical review; label assumptions |
| AUD-15 | “Well-calibrated” and “strongest tabular” model claims unverified/contradicted | ML communication | Medium | `config.py` strengths/description; LR/SVM metrics | Remove/qualify claims; report calibration and specificity |
| AUD-16 | Documentation inaccuracies and gaps | Documentation | Medium | README six-section claim, hyperparameters, API probability, password length; report macro label/missing guided assessment | Correct docs; regenerate report; add security/NFR sections |
| AUD-17 | Accessibility: no fieldsets/radiogroups, tabs lack roles, no focus restore, contrast failures | Accessibility | Medium | a11y audit; contrast calc; CSS variables | Add fieldset/legend/roles, focus restore, darker microcopy/button colors |
| AUD-18 | Initial page load blank until JSON fetch completes | UX / Performance | Low/Medium | `#authScreen`/`#appShell` hidden; `boot()` awaits `loadData()` | Add boot skeleton/loader |
| AUD-19 | Large images/logo, unminified JS/CSS, no asset cache headers | Performance | Low/Medium | 290.8 KB logo, 262.3 KB heart, 190 KB app.js, 1.68 MB total; `vercel.json` headers only `/data` | Optimize images; minify; cache static assets |
| AUD-20 | Models page has no model selector; table omits precision/specificity; only selected CM/report | UX / Evaluation | Low | `renderModels`; `selectedModelKey` controlled by Predict | Add selector; show precision/specificity/per-model CM |
| AUD-21 | History record lacks raw height/weight/stress answers and model version; CSV omits verification | Data integrity / Reporting | Medium/Low | Record fields; `CSV_HEADER` | Store full assessment inputs/model version; enrich CSV/PDF |
| AUD-22 | localStorage write failures silently ignored | Data integrity | Low | `writeStore` returns false; `addHistory`/`saveAccounts` ignore | Surface storage errors; queue/retry or warn |
| AUD-23 | Model colors/metadata duplicated across Python config/published JSON/frontend | Maintainability | Low | `config.py` colors vs `MODEL_COLORS` vs `models.json` | Single source of truth |
| AUD-24 | Dev server path check uses string prefix; malformed URI can throw | Info / Local tooling | Low | `scripts/dev_server.cjs` | Use `path.relative`/URL parsing; local-only |
| AUD-25 | No CSP/security headers; Google Fonts external; no SRI | Security | Low | `vercel.json`; `index.html` | Add CSP/headers; self-host/verify fonts |
| AUD-26 | No database; localStorage-only persistence | Architecture | Informational | No DB files/config; localStorage keys | Document as demo limitation; server DB for production |
| AUD-27 | Streamlit edition lacks auth/history/guided assessment/urgent-care notice | Feature parity | Medium/Low | `app.py` six pages; `views/prediction.py` | Document parity differences; add safety notice |

**Confirmed strengths (not findings):** dataset integrity, leakage-safe preprocessing, consistent 0.50 threshold, JS↔sklearn parity, deterministic API, strong API validation, XSS escaping, responsive layout, modal focus trap, BMI no-clipping, cm/ft-in conversion, dynamic reliability notice, urgent-care guidance, no gradients, pip check.

---

## I. Prioritized Remediation Roadmap

### Priority 1 — Critical/High

1. **Replace client-side auth/session with server-side authentication and authorization** (or explicitly remove the account-separation claim). Signed, expiring sessions; server-side ownership checks for history/reports.
2. **Clear all assessment state on sign-out, account switch and account deletion**; close any open modal; reset `assessment`, `assessmentVerification`, `selectedModel`, `result`, `lastPatient`.
3. **Make the stress questionnaire keyboard-operable**: keep radios visually hidden but focusable (e.g., `.sr-only` pattern), or use a role=radiogroup with keyboard handlers; add fieldset/legend/aria-labelledby.
4. **Add a committed test suite and CI**: unit tests for `heart_ml`, API tests, Playwright e2e for the 15 journeys, parity check, dependency scan, accessibility checks.
5. **Implement PDF reporting or explicitly scope exports to CSV/JSON**; if PDF is required, include verification statuses, units, disclaimers, timestamp and model version. Enrich CSV with the same metadata.

### Priority 2 — Medium

6. **Extend measurement verification to the direct Predict and Streamlit forms** (or clearly state they are unverified-by-design).
7. **Clarify explainability**: display `basis` (patient vs global) in the web UI; label DT/RF as model-level importance and SVM as unavailable; match the Streamlit wording; consider SHAP/LIME for local explanations.
8. **Evaluate calibration** (reliability curve, Brier, calibration slope) and label probabilities as model scores; justify or remove the 0.35/0.65 risk bands.
9. **Soften diagnostic labels** to “Higher probability of heart disease” / “Lower probability”; keep the non-diagnostic disclaimer adjacent.
10. **Encrypt or server-store health history**; add a privacy notice/consent and a “do not enter real patient data” warning for the demo.
11. **Harden auth**: server-side KDF with per-user salt, stronger password policy, reset/change flow, generic errors, rate limiting, session expiry.
12. **Harden the API**: restrict CORS, add rate limiting/quotas, return clean 413, generic 500 messages.
13. **Resolve clinical semantics**: obtain a dataset dictionary/clinical review for systolic BP, total cholesterol, stress mapping and clinical thresholds; document assumptions.
14. **Remove/qualify unverified model-card claims** (“well-calibrated”, “strongest tabular”).
15. **Correct documentation**: README six-section claim, LR/RF hyperparameters, API example probability, password policy, “nothing sent” wording; report macro-vs-binary metrics; add guided assessment/height units/PDF status; fix training CLI message.
16. **Improve accessibility**: fieldsets/legends, tab roles, focus restoration, darker slate-400/amber/green text, tested contrast; screen-reader testing.
17. **Add a boot loader**; optimize images, minify assets, add cache headers.
18. **Complete the history audit trail**: store raw height/weight/stress answers, model version/trained_at, app version; enrich CSV/PDF.

### Priority 3 — Low

19. Add a model selector on the Models page and show precision/specificity/per-model confusion matrices.
20. Surface localStorage write failures; handle quota/private-mode gracefully.
21. Consolidate model colors/metadata into one source of truth.
22. Add CSP/security headers; self-host or verify Google Fonts; add license/attribution for images/fonts.
23. Harden the local dev server path handling.
24. Document the Streamlit edition's feature differences and add the urgent-care notice there if it is retained as a user-facing edition.

### Priority 4 — Informational

25. Document that there is no database and that localStorage is a demo-only persistence layer.
26. Keep the honest near-chance reporting; do not “improve” metrics by changing the dataset or model without a new protocol.

---

## J. Overall Readiness Assessment

| Dimension | Status | Assessment |
|---|---|---|
| Functional completeness | **Verified with issues** | Core assessment, prediction, models, dataset, history, profile and guidance work. PDF reporting is absent; direct forms bypass verification. |
| ML reliability | **Verified with issues** | Leakage-safe pipeline; parity verified; metrics honest. Near-chance signal; no calibration; limited explainability for non-LR. |
| Data integrity | **Verified with issues** | Dataset clean; history per-user key isolation works; record lacks raw height/weight/stress answers/model version; silent write failures. |
| Security | **Verified with issues** | API validation/escaping strong; client-side auth/session bypass and weak password/session hardening are High/Medium risks. |
| Privacy | **Verified with issues** | No real data used; history is plaintext localStorage; cross-user state leak; no consent/privacy policy. |
| Performance | **Verified with issues** | Fast local API (2.4 ms median); 1.68 MB first load, large images, unminified assets; production cold start not verified. |
| Maintainability | **Verified with issues** | Clear ML modules; monolithic 4,426-line frontend; duplicated model metadata; no tests/CI. |
| Usability | **Verified with issues** | Polished responsive UI; modal/focus trap good; stress keyboard inaccessible; initial blank load; some contrast failures. |
| Academic readiness | **Verified with issues** | Strong workflow, reproducibility and honesty; report contains metric-label errors and omits the guided assessment/height units; no test suite. |
| Clinical/production readiness | **Not ready** | Requires server-side auth/storage/encryption, calibration/external validation, clinical review, accessibility remediation, tests, security hardening and reporting. |

### Status definitions

- **Verified and passed:** The behaviour was executed and met the expected result.
- **Verified with issues:** The behaviour works but has material limitations or defects.
- **Not tested:** Not executed within this audit (e.g., production Vercel, Firefox/Safari, real screen reader).
- **Unable to verify:** Requires external data/tools (e.g., CVE database scan, clinical validity, real patient data).
- **Requires external review:** Clinical/legal/privacy review by qualified professionals.

### Features that passed verification

- Dataset integrity (500×11, 0 missing, 0 duplicates, target 266/234).
- Leakage-safe preprocessing and CV; selection by CV F1.
- JS↔scikit-learn parity (4 models, 500 rows, max diff ≤ 5.033e-13).
- Deterministic API and consistent 0.50 threshold.
- API validation/status codes (GET/OPTIONS/POST/405/400/422).
- XSS escaping in tested profile/name/history surfaces.
- BMI formula/range/no-clipping; cm and ft/in conversion; inch/feet validation.
- Guided assessment completeness, review, warnings, acknowledgement and result notice.
- History per-user isolation when the session is honest.
- Responsive desktop/mobile layout; modal focus trap/backdrop/Escape.
- Health guidance includes non-diagnostic disclaimer and urgent-care notice.
- Streamlit runtime smoke (HTTP 200) and Python compilation.

### Features that could not be verified or are missing

- **PDF reporting:** not implemented.
- **Server-side authorization/persistence:** not present.
- **Calibration/external clinical validation:** not performed.
- **Production Vercel headers/cold starts/live behaviour:** not tested per audit rules.
- **Firefox/Safari and real screen-reader behaviour:** not tested.
- **Dependency CVE scan:** no scanner/lockfile; pip versions pinned and `pip check` clean.
- **Streamlit interactive flows:** only HTTP 200 smoke-tested.
- **Real patient data:** not used (synthetic/demo only).

---

## Appendix 1 — Commands and Tests Executed

### Static and build checks

```text
node --check public/assets/app.js
node --check api/predict.js
node --check api/_engine.js
node --check scripts/dev_server.cjs
node --check scripts/verify_js.cjs
python -m py_compile (21 Python files)
node scripts/verify_js.cjs
python -m pip check
npm ls --depth=0
npm audit --omit=dev   (failed: ENOLOCK; no npm deps/lockfile)
```

### Read-only data/model checks

```text
python dataset_audit.py        # shape, missing, duplicates, ranges, categories, correlations
python metadata cross-check    # binary vs macro metrics, best model, CM
node driver_audit.js           # LR feature/coef alignment; driver basis
python joblib vs node _engine  # non-dataset sample parity
```

### Local API tests

```text
node api_audit.js              # GET/OPTIONS/POST/405/400/422, CORS, oversize,
                               # determinism, model comparison, drivers basis
```

### Local browser tests (Playwright + Chrome, isolated contexts)

```text
node regression.js             # six routes, direct form, history, mobile drawer
node modal-flow-test.js        # assessment self/unverified, loader, result, history
node height-units-test.js      # cm/ft-in, 170/24.22, 5ft0/21.53, 5ft8/23.46, 50/200 reject
node bmi-correction-test.js    # normal, boundaries 10/60, below/above, invalid, unusual
node fixes-test.js             # unknown BP/cholesterol gates, BMI gate, stress fit, typography
node modal-mobile-test.js      # 390x844 modal; no overflow; review ack visible
node modal-a11y-test.js        # backdrop close, focus trap
node audit_extra.js            # missing vitals, partial stress, stored history metadata
node authz_history_test.js     # session edit exposes another user's history
node browser_audit.js          # XSS, auth bypass, state leak, PDF absence, perf, a11y
node a11y_stress.js            # stress keyboard focusability, fieldsets/radiogroups
node feet-range-test.js        # feet 9 -> "Use 0–8 ft."
```

### Streamlit smoke

```text
python -m streamlit run app.py --server.port 8501 --server.headless true
Invoke-WebRequest http://localhost:8501   -> 200
```

### Contrast calculation

```text
slate-400 #94a3b8 on white = 2.56:1
amber #d97706 on white = 3.19:1
green #16a34a on white = 3.30:1
slate-500 #64748b on white = 4.76:1
slate-600 #475569 on white = 7.58:1
red #dc2626 on white = 4.83:1
```

### Secret hygiene

```text
git ls-files | grep .env/secret/credential/.pem/.key/id_rsa  -> no matches
source secret-pattern scan (sk-..., AKIA..., api_key=..., PRIVATE KEY) -> no matches
```

---

## Appendix 2 — Test Harness Notes and Failures

- **Legacy `.stepper` scripts failed:** two older local scripts (`partial-stress.js`, `history-check.js`) still targeted the pre-dialog full-page stepper; they timed out on `.stepper`. They are test artifacts, not product failures. Equivalent modal-based tests (`audit_extra.js`, `modal-flow-test.js`) passed.
- **`npm audit` failed with `ENOLOCK`:** the project has no npm dependencies and no lockfile. This is not an application failure; no Node package vulnerability scan was possible.
- **No production tests:** per audit rules, the live Vercel URL was not exercised. Production headers, cold start and deployment protection remain unverified.
- **No real screen reader:** only DOM/keyboard focus checks were used.
- **No Firefox/Safari:** only Chrome was available.
- **No clinical validation:** synthetic data only; no calibration/external cohort.

---

## Appendix 3 — Dataset and Metric Evidence

### Dataset

- 500 rows, 11 columns (10 features + target).
- 0 missing cells, 0 duplicate rows, 0 duplicate feature rows.
- Target: 266 disease (53.2%), 234 no disease (46.8%).
- Categorical distributions: sex Female 266 / Male 234; smoker Yes 266 / No 234; diabetes No 263 / Yes 237; family history No 261 / Yes 239.
- Numeric ranges: age 30–79, BP 90–179, cholesterol 150–299, BMI 18.1–40.0, activity 0–4, stress 1–9.
- Target correlations: all |r| ≤ 0.067.
- No values outside model input bounds.

### Held-out metrics (n = 100; 53 positive / 47 negative)

- LR: accuracy 0.560, precision 0.562, recall 0.774, F1 0.651, ROC-AUC 0.505; macro F1 0.528; specificity 0.319.
- DT: accuracy 0.460, precision 0.474, recall 0.170, F1 0.250, ROC-AUC 0.484; macro F1 0.414; specificity 0.787.
- RF: accuracy 0.570, precision 0.581, recall 0.679, F1 0.626, ROC-AUC 0.534; macro F1 0.560; specificity 0.447.
- SVM: accuracy 0.530, precision 0.530, recall 1.000, F1 0.693, ROC-AUC 0.412; macro F1 0.346; specificity 0.000.
- Selected model: LR by mean CV F1 0.6137.
- Best CV ROC-AUC: 0.5383 (SVM).
- Parity: max absolute probability difference 5.033e-13; zero label mismatches.

---

## Appendix 4 — Assumptions and Unresolved Ambiguities

1. **Blood pressure semantics:** the project config says systolic; the workbook has no data dictionary. The source dataset author should confirm systolic vs diastolic and measurement protocol.
2. **Cholesterol semantics:** the project config says total serum cholesterol; the workbook has no dictionary. Confirm total vs LDL/HDL and units.
3. **Stress feature:** the dataset's `stress_level` is a numeric variable; the guided questionnaire's three 1–5 questions and linear mapping are a design assumption, not validation of the dataset's original stress construct.
4. **Clinical thresholds:** BP ≥140, cholesterol ≥240, BMI ≥30, activity ≤1, stress ≥7 are generic reference thresholds, not model outputs and not cited to a clinical guideline. A qualified reviewer should confirm or qualify them.
5. **Patient population:** age 30–79 suggests adults, but height/weight are absent from the dataset. The UI's 50–250 cm / 20–250 kg bounds are interface constraints, not dataset-derived adult restrictions.
6. **Model probability semantics:** the model output is a score from a synthetic near-chance cohort; calibration and clinical validity are not established.
7. **PDF reporting:** the audit scope assumed PDF reporting; the implementation provides CSV/JSON only. The README correctly describes CSV/JSON, so this is a scope/feature gap rather than a false UI claim.
8. **Authentication scope:** the README calls the account layer “demo”; the security findings should be read in that context. If the same design were used with real patient data, the severity would be higher.

---

## Appendix 5 — Documentation Cross-Check

| Document claim / area | Implementation | Status |
|---|---|---|
| Both editions share the same six-section workspace (Dashboard/Predict/Models/Dataset/History/Profile) | Streamlit has Dashboard/Dataset Overview/Model Training/Model Evaluation/Prediction/About | **Inaccurate** |
| LR `solver=liblinear` | Actual `solver=lbfgs` | **Inaccurate** |
| RF `max_depth=8` | Actual `max_depth=None`, `max_features=sqrt` | **Inaccurate** |
| Create account with 8+ characters | Code enforces 6 | **Inaccurate** |
| API example probability 0.5024 | Actual 0.501781 for the documented request | **Inaccurate/illustrative** |
| “Nothing is sent to a server” | Patient features are POSTed to `/api/predict` (stateless, no storage) | **Ambiguous** |
| Academic report: “Precision, recall and F1 are macro averages” | Metrics are binary positive-class; macro values differ (LR macro F1 0.5281) | **Inaccurate** |
| Academic report covers guided assessment/height units/PDF | It predates/omits these web-edition features; no PDF | **Gap** |
| Training CLI: “Selected model (highest mean CV ROC-AUC)” | Selection uses mean CV F1 | **Inaccurate** |
| “Well-calibrated probabilities” (LR card) | No calibration analysis | **Unverified** |
| “Usually delivers the strongest tabular performance” (RF card) | LR has higher test F1; RF has slightly higher AUC | **Generic/unsupported** |
| README describes dataset, pipeline, parity, limitations, API | Accurate and detailed | **Pass** |
| README describes CSV/JSON history export | Accurate; no PDF claim | **Pass** |
| README describes BMI 10–60 and no clipping | Accurate | **Pass** |
| README describes demo auth/localStorage | Accurate; security limitations should be explicit | **Pass with caveat** |

---

## Appendix 6 — Audit Artifacts

- This report: `docs/TECHNICAL_AUDIT_REPORT.md`.
- No application source files were modified.
- The audit's temporary Playwright/API scripts were kept outside the project tree (audit temp directory) and are not part of the application.
- The existing `IMAGES/` and `report/` directories remain untracked local assets; they were not modified.

---

*End of report. No remediation was implemented. Await explicit approval before modifying application code.*
