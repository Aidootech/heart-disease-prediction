# Heart Disease Prediction System

A complete, reproducible machine-learning system that produces a model-estimated score for
heart-disease classification from ten clinical inputs, compares four classifiers,
and exposes the full workflow through a healthcare analytics interface.

The project ships **two front ends that share one set of verified model artifacts**:

| Edition | Tech | Where it runs |
| --- | --- | --- |
| **Streamlit app** (academic edition) | Python · Streamlit · scikit-learn · Joblib | Local / any Python host |
| **Vercel web edition** | Static HTML/CSS/JS + a Node.js serverless function | Vercel (no Python at runtime) |

Both editions share the same verified artifacts and the same six-section
workspace — **Dashboard, Predict, Models, Dataset, History and Profile** — and
produce identical predictions. The web edition adds a local account layer with a
per-user prediction history.

> **This is an academic prototype, not a medical device.** It is trained on a
> 500-record *synthetic* dataset whose feature–target signal is close to chance.
> Do not use it for diagnosis, triage or treatment decisions.

---

## Live demo

- Web app: <https://heart-disease-prediction-ten-chi.vercel.app>
- Prediction API: `POST /api/predict`

### Screenshots

| Sign in / create account | Dashboard |
| --- | --- |
| ![Authentication](screenshots/auth.png) | ![Dashboard](screenshots/dashboard.png) |

| Prediction result | Models |
| --- | --- |
| ![Prediction result](screenshots/predict-result.png) | ![Models](screenshots/models.png) |

| Dataset | History |
| --- | --- |
| ![Dataset](screenshots/dataset.png) | ![History](screenshots/history.png) |

| Profile | Mobile dashboard |
| --- | --- |
| ![Profile](screenshots/profile.png) | ![Mobile dashboard](screenshots/dashboard-mobile.png) |

---

## Web workspace

The web edition opens on a sign-in screen. Accounts are **client-side only**:
account records, sessions and prediction history are kept in the browser's
`localStorage`/`sessionStorage`. Passwords are stored as salted
PBKDF2-SHA-256 hashes (150,000 iterations); plaintext passwords are never
stored. Accounts created with the earlier unsalted digest are upgraded
transparently on their next successful sign-in. New passwords require at least
8 characters with at least one letter and one number.

Browser-local authentication is a demonstration, **not a security boundary**.
Anyone with access to the browser profile can modify local storage, so this
edition must not be used with real patient-identifiable or confidential
information. Browser storage is not an encrypted medical-record store.
Password creation and verification require Web Crypto (`crypto.subtle`), which
is available on HTTPS and localhost; the app refuses to store a weak hash when
it is unavailable. Sessions created by older versions are rejected once; sign
in again to create a v2 session.

When a prediction is run, the ten model features are sent to `POST /api/predict`
for scoring. The API is stateless and does not save submitted values. Account
records and prediction history are not sent to the API. Sessions expire after
30 days with "Keep me signed in" or 12 hours without it; signing out clears
session-scoped assessment state.

- **Sign in** with an existing local account.
- **Create account** with a name, email and password (8+ characters, including
  a letter and a number).
- **Explore the demo** with the seeded account `demo@cardiocare.app` /
  `demo1234`. The demo button opens this seeded local account without a
  password; it is a teaching feature, not authentication.

Predictions can be entered directly on the Predict page or through a guided,
step-by-step assessment that records how blood pressure and cholesterol were
obtained. See [Guided patient health assessment](#guided-patient-health-assessment)
below.

Every prediction is saved per user under `cc_history_v2:<email>` (capped at 60
records). The History section supports search and risk filtering, per-row
**CSV/JSON download**, whole-history **CSV/JSON export**, single-row deletion and
clear-all. The Profile section lets a signed-in user update their name, role and
hospital, download their account data, clear history, sign out or delete the
account. Export and download actions are green; destructive actions are red.

The signed-in shell contains exactly six navigation items:

| Section | Contents |
| --- | --- |
| **Dashboard** | Image slideshow, cohort KPIs, heart overview, average vitals, cross-validated F1 by model, selected model, recent predictions, target distribution |
| **Predict** | Ten-field patient form, model picker, serverless scoring, model-score meter, explanation type, rule-based input flags, cross-model comparison, result download, and a guided-assessment dialog |
| **Models** | Model KPIs, comparison table, ROC curves, confusion matrix, classification report, algorithm cards, training timeline and run record |
| **Dataset** | Record preview, target distribution, disease rate by sex, numeric summaries, IQR bars, correlation heatmap, data-quality notes |
| **History** | Per-user records with search, risk filter, count badge, CSV/JSON export, row download and deletion |
| **Profile** | Editable clinician details, account statistics, data download, sign out, clear history and account deletion |

---

## Guided patient health assessment

The Predict page keeps the direct ten-field form and adds a **Guided assessment**
button that opens a centered dialog over the page. The dialog walks a patient
through the same ten model features in eight stages, records how key
measurements were obtained, and reuses the existing prediction API without
changing the model, feature order, preprocessing or decision rule. The
`#/assessment` route opens the same dialog with the Predict page behind it.

### Assessment stages

1. Personal information — age and sex.
2. Medical & family history — diabetes and family history of heart disease.
3. Lifestyle — smoking status and physical activity.
4. Blood pressure — source and value.
5. Cholesterol — source and value.
6. Weight & height — BMI is calculated automatically.
7. Stress assessment — a short self-reported questionnaire.
8. Assessment review — every feature, its value, its source, and a warning /
   acknowledgement step.

A stage loader at the top of the dialog shows **Stage N of 8**, the stage name,
a percentage, a progress bar and eight stage dots. Previous/Next navigation
preserves entered values, and the final review marks any incomplete requirement
before prediction is allowed. A scoring loader is shown while the model is
running. The dialog can be closed with the **X**, the backdrop or `Escape`.

### Blood pressure and cholesterol sources

Blood pressure can be recorded as:

- **Professionally measured** — hospital, clinic, pharmacy or qualified
  healthcare professional.
- **Self-measured** — a personal monitor, clearly labelled as unverified.
- **Unknown or not tested** — guidance is shown, but the dialog does not
  advance until a measured value is entered.

Cholesterol can be recorded as:

- **Laboratory tested** — a laboratory or healthcare-provider result, labelled
  as laboratory reported.
- **Self-reported / unverified** — a value the patient cannot confirm was
  laboratory-verified.
- **Unknown or not tested** — guidance is shown, but the dialog does not
  advance until a measured value is entered.

The Blood pressure step includes measurement guidance: rest before measuring,
sit with back support and feet flat, place the cuff on the bare upper arm, keep
the arm at heart level, and avoid talking.

### Measurement ambiguity

The published feature schema defines `blood_pressure` as **systolic blood
pressure in mmHg** and `cholesterol` as **total serum cholesterol in mg/dL**.
The interface collects a single value for each, matching the trained model. The
original workbook does not include a separate data dictionary beyond this
schema, so these definitions are treated as the established project
definitions and are not reinterpreted.

### Missing, unverified and ineligible values

- All ten model features remain required. No values are invented, estimated or
  inferred from symptoms.
- Blood pressure and cholesterol must have a valid value before the dialog
  advances from their stages. Selecting “Unknown or not tested” shows guidance
  but does not allow the assessment to continue until a measured value is
  entered.
- BMI must fall within **10–60 kg/m²**. Implausible height/weight combinations
  are blocked at the measurement stage with an explicit message, so an invalid
  BMI is never sent to the API.
- A prediction is blocked when a required feature is missing or invalid. The
  review page lists exactly what remains incomplete.
- Self-measured or self-reported values are allowed, but the patient must
  acknowledge a verification warning before the prediction runs.
- The results page adds a dynamic **health information notice** naming the
  unverified measurement(s). If both are professionally verified, that notice
  is omitted; the general academic/non-diagnostic disclaimer always remains.

### BMI and stress

- Height can be entered in **centimetres** or **feet and inches** using a clear
  unit switch. Feet/inches are converted internally as
  `cm = (feet × 30.48) + (inches × 2.54)`, then to metres for BMI. Inches are
  limited to 0–11 and feet to 0–8.
- The canonical height is always stored in centimetres, so switching between
  centimetres and feet/inches does not change the actual height. The stage shows
  the selected height in both the chosen unit and its centimetre equivalent.
- Weight is entered in **kilograms**. BMI is calculated as
  `weight / height(m)²`, displayed to two decimals, and labelled **system
  calculated**. Examples: 170 cm / 70 kg → 24.22; 5 ft 0 in / 50 kg → 21.53;
  5 ft 8 in / 70 kg → 23.46.
- BMI between **10 and 60 kg/m²** is accepted. Values below 10 or above 60, and
  missing, zero or negative height/weight, are rejected. The message shows the
  calculated BMI, the supported range, the required units, and asks the user to
  verify the measurements. If the measurements are correct, it explains that the
  current prediction model cannot reliably process that BMI.
- Measurements are **never clipped, capped or replaced**, and an out-of-range
  BMI is never sent to the API. Height and weight themselves are not sent to the
  API.
- Unusual but supported height/weight combinations show a verification warning
  rather than being silently corrected.
- The **50–250 cm** and **20–250 kg** bounds are interface constraints. The
  dataset records BMI directly and does not contain height or weight, so no
  narrower adult-only restriction is inferred.
- The stress questionnaire uses three 1–5 frequency questions. All three answers
  are required; the average is mapped linearly to the model's 1–10
  `stress_level` as `round((average − 1) / 4 × 9 + 1)` and labelled
  **questionnaire derived**. This mapping is an application-defined
  approximation, the questionnaire is not a validated clinical instrument, and
  the result is not a diagnosis.

### Clinical and dataset assumptions

The source workbook does not include a separate clinical data dictionary, so the
following are documented application interpretations rather than independently
verified dataset definitions:

- **Blood pressure** — `blood_pressure` is treated as systolic pressure in mmHg.
  The workbook does not establish whether it is systolic, diastolic or a
  composite.
- **Cholesterol** — `cholesterol` is treated as total serum cholesterol in mg/dL.
  The workbook does not establish total, LDL or HDL.
- **Stress** — `stress_level` is a model feature. The guided questionnaire's
  three-question mapping is application-defined and not clinically validated.
- **BMI** — directly recorded in the dataset; the guided assessment calculates it
  from height and weight and does not clip values to the training range.
- **Physical activity, smoking, diabetes and family history** — taken directly
  from the dataset columns; category definitions are limited to the workbook's
  values.
- **Rule-based input flags** — common reference thresholds (for example systolic
  BP ≥ 140 mmHg, cholesterol ≥ 240 mg/dL, BMI ≥ 30 kg/m²) are shown separately
  from model attribution. They have not been validated for this prototype and
  require qualified clinical review.

### After prediction

The result page keeps the existing model score, explanation, rule-based input
flags and model comparison, and adds:

- a plain-language explanation of the model classification and score;
- a statement that the score is not a calibrated clinical probability;
- professional-measurement and lifestyle guidance;
- an urgent-care notice for chest pain, severe breathing difficulty, fainting
  or stroke-like symptoms;
- a reminder that the tool is an academic prototype, not a diagnosis.

Measurement source and verification are captured only in the guided assessment.
The direct form and the Streamlit form accept user-entered values without
capturing source, so those results are explicitly presented as unverified.

### Persistence

Assessment answers live in memory while the page is open. Closing the dialog
keeps the current stage for the session; refreshing the page resets the
assessment, consistent with the existing client-side design. A completed
prediction is saved to the same per-user history store as direct-form
predictions, with the measurement sources, verification statuses, units and
acknowledgement flag attached. No new database or server-side patient store is
introduced.

---

## The dataset

`hospital_synthetic_dataset.xlsx` — the real synthetic hospital export supplied
with the project. Nothing is generated or substituted.

| Property | Value |
| --- | --- |
| Records | 500 |
| Columns | 11 (10 features + 1 target) |
| Missing cells | 0 |
| Duplicate rows | 0 |
| Target | `heart_disease` — 266 positive (53.2%), 234 negative (46.8%) |

**Features**

| Numerical | Categorical |
| --- | --- |
| `age`, `blood_pressure`, `cholesterol`, `bmi`, `physical_activity`, `stress_level` | `sex`, `smoker`, `diabetes`, `family_history` |

---

## Models

Four scikit-learn pipelines are trained under one identical protocol:

1. 80 / 20 **stratified** train–test split (`random_state=42`).
2. `StandardScaler` (numerical) + `OneHotEncoder` (categorical) inside a
   `Pipeline`, fitted on training folds only — **no leakage**.
3. 5-fold `StratifiedKFold` cross-validation on the training partition.
4. One final evaluation on the untouched 100-patient test set.
5. Fitted pipelines persisted with **Joblib**.

| Algorithm | Key hyperparameters |
| --- | --- |
| Logistic Regression | `C=1`, `solver=liblinear`, `max_iter=2000` |
| Decision Tree | `max_depth=5`, `min_samples_leaf=8` |
| Random Forest | `n_estimators=300`, `max_depth=8`, `min_samples_leaf=2` |
| Support Vector Machine | `kernel=rbf`, `C=1`, `gamma=scale`, `probability=True` (Platt) |

### Honest, measured results

Held-out test set (n = 100). Decision rule: **positive-class score ≥ 0.50** for every
model and every metric. Scores are model outputs, not calibrated clinical probabilities.

| Model | Accuracy | Precision | Recall | F1 (positive) | Macro F1 | Specificity | ROC-AUC | CV F1 (positive) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Logistic Regression | 0.560 | 0.562 | 0.774 | **0.651** | 0.528 | 0.319 | 0.505 | 0.614 |
| Decision Tree | 0.460 | 0.474 | 0.170 | 0.250 | 0.414 | 0.787 | 0.484 | 0.522 |
| Random Forest | 0.570 | 0.581 | 0.679 | 0.626 | 0.560 | 0.447 | 0.533 | 0.555 |
| Support Vector Machine | 0.530 | 0.530 | 1.000 | 0.693 | 0.346 | 0.000 | 0.412 | 0.582 |

Models are selected by **mean cross-validated F1** on the training set, which
chooses **Logistic Regression** (CV F1 = 0.614). The highest cross-validated
ROC-AUC across all models is **0.538**. All held-out ROC-AUC values are close to
0.50, indicating weak discrimination. SVM recall 1.000 is paired with specificity
0.000 and ROC-AUC 0.412 because it classified all held-out patients as positive.

**Interpretation.** Discrimination is close to chance on this synthetic sample.
These numbers are reported unchanged, precisely so the project demonstrates a
sound *workflow* rather than a clinically meaningful model. All values are stored
in `artifacts/metadata.json` and rendered from that file — none are hard-coded
into the UI.

---

## Repository layout

```
Heart-disease-prediction/
├── app.py                    # Streamlit entry point
├── train_models.py           # Reproducible training CLI
├── heart_ml/                 # Data, preprocessing, modelling, inference, export
│   ├── config.py             # Schema, bounds, model specs, paths, palette
│   ├── data.py               # Excel loading + dataset profiling
│   ├── preprocessing.py      # ColumnTransformer / pipeline construction
│   ├── modeling.py           # Training, cross-validation, evaluation
│   ├── inference.py          # Pure-Python replay of saved pipelines
│   ├── persistence.py        # Joblib save / load
│   ├── validation.py         # Input bounds + clinical flags
│   ├── export.py             # Portable JSON inference bundle
│   ├── publish.py            # Static JSON for the web edition
│   └── parity.py             # Python ⇄ scikit-learn parity checks
├── views/                    # Six Streamlit pages + shared design system
├── artifacts/                # Joblib pipelines, metadata, verification
├── public/                   # Vercel static front end + published data
│   ├── index.html            # Auth screen + six-section app shell
│   ├── assets/
│   │   ├── styles.css        # Blue/white design system
│   │   ├── app.js            # Auth, routing, guided assessment, charts, history, export
│   │   └── images/           # Login visual, slideshow slides, heart graphic
│   └── data/{dataset,models,training}.json
├── screenshots/              # Refreshed UI captures
├── api/
│   ├── predict.js            # Serverless prediction endpoint
│   ├── _engine.js            # Dependency-free arithmetic replay + validation
│   └── model_data.json       # Exported inference bundle (~2 MB)
├── scripts/
│   ├── verify_js.cjs         # JS ⇄ scikit-learn parity verifier
│   └── dev_server.cjs        # Local preview of the Vercel site
├── hospital_synthetic_dataset.xlsx
├── requirements.txt
├── package.json
└── vercel.json
```

---

## Run the Streamlit app (local)

```bash
python -m venv .venv
# Windows
.venv\Scripts\activate
# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt

# Reproduce training and regenerate every artifact (≈10 s)
python -W ignore::FutureWarning train_models.py

# Launch the app
streamlit run app.py
```

`train_models.py` writes:

- `artifacts/models/*.joblib` — fitted pipelines
- `artifacts/metadata.json` — metrics, environment, feature schema
- `artifacts/verification.json` — Python replay parity
- `artifacts/edge_models.json` + `artifacts/parity_reference.json`
- `public/data/*.json` and `api/model_data.json` — web edition inputs

---

## Run the Vercel web edition (local)

The static site can be previewed with the bundled zero-dependency server, which
also mounts the real serverless handler:

```bash
node scripts/dev_server.cjs
# → http://localhost:4173
```

Or use the Vercel CLI, which reproduces production routing exactly:

```bash
npx vercel dev
```

### Verify numerical parity

```bash
node scripts/verify_js.cjs
```

This replays all four exported pipelines in JavaScript and compares them with the
scikit-learn reference over **all 500 patient records**:

```
PASS  logistic_regression    max |dp| = 4.989e-13
PASS  decision_tree          max |dp| = 0.000e+0
PASS  random_forest          max |dp| = 5.033e-13
PASS  svm                    max |dp| = 4.995e-13
PASS  validation accepted a real dataset row
Overall: PASS
```

### Verify accessibility contracts

```bash
npm run test:a11y
```

This dependency-free check protects the keyboard/ARIA contracts for the stress
questionnaire, form labels and error associations, modal focus handling, dataset
tabs, responsive navigation and contrast tokens. It supplements, but does not
replace, manual keyboard testing and a browser-based accessibility audit.

---

## Why a separate Vercel edition?

Streamlit needs a long-running WebSocket server; Vercel Functions are short-lived
and serverless. scikit-learn + SciPy + Pandas also exceed Vercel's 250 MB
function limit. The web edition therefore:

1. Exports each fitted pipeline to a compact arithmetic JSON representation once,
   offline, and
2. Replays the exact same arithmetic in a dependency-free Node.js function
   (standardisation, one-hot encoding, float32 tree traversal, libsvm Platt
   score mapping).

The replay is continuously checked against scikit-learn, so the live API and the
notebooks produce the same scores to ~1e-13.

---

## API

`POST /api/predict`

```json
{
  "model": "logistic_regression",
  "patient": {
    "age": 68,
    "blood_pressure": 152,
    "cholesterol": 275,
    "bmi": 33.5,
    "physical_activity": 0,
    "stress_level": 8,
    "sex": "Male",
    "smoker": "Yes",
    "diabetes": "Yes",
    "family_history": "Yes"
  }
}
```

Response (abridged):

```json
{
  "ok": true,
  "model": "logistic_regression",
  "model_name": "Logistic Regression",
  "prediction": 1,
  "label": "Model classification: Positive",
  "probability": 0.5024,
  "probability_no_disease": 0.4976,
  "threshold": 0.5,
  "risk_band": { "key": "moderate", "label": "Intermediate model-estimated score" },
  "drivers": [ ... ],
  "clinical_indicators": [ ... ],
  "comparison": { "...": "all four models scored on the same inputs" },
  "warnings": []
}
```

The `probability` and `probability_no_disease` field names are retained for API
compatibility; their values are model output scores, not calibrated clinical
probabilities. `label` is a model classification, not a diagnosis.

- `GET /api/predict` → service metadata and the model catalogue.
- Invalid input → `422` with a per-field `errors` array.
- Unknown model → `400`; malformed JSON or a non-object body → `400`.
- Request bodies over 1 MB → `413`.
- Unsupported methods → `405` with an `Allow` header.
- Unexpected failures → a generic `500` without stack traces or internal paths.

Input bounds are enforced server-side, and values outside the observed training
range come back as `warnings` (an extrapolation notice) without failing.

Cross-origin access is allowlisted. Set `ALLOWED_ORIGINS` to a comma-separated
list of approved deployment origins (for example
`ALLOWED_ORIGINS=https://cardiocare.example.edu`). Same-origin requests and the
localhost preview origins are always accepted. The public endpoint has no
built-in rate limiter because serverless instances do not share memory; apply
platform-level rate limits or quotas if it is exposed publicly.

---

## Deploy to Vercel

```bash
npx vercel --prod
```

`vercel.json` serves `public/` as the static output and `api/predict.js` as a
Node function. `.vercelignore` excludes the Python training code and raw data, so
Vercel never tries to build a heavy Python function.

---

## Methodology notes

- **Leakage-safe:** scaler and encoder are fitted inside the pipeline, per fold.
- **Selection:** cross-validation on training data only; the test set is never
  used to choose a model.
- **Reproducible:** every split, fold and estimator uses `random_state=42`; the
  environment is recorded in the metadata.
- **Consistent decision rule:** the same 0.50 threshold drives metrics and live
  predictions, including for SVM (Platt scores, not the raw margin).
- **Fail-loud validation:** numeric ranges, categorical options and missing
  fields are checked in both Python and JavaScript with the same bounds.

---

## Limitations

- Synthetic 500-row cohort with near-zero learnable signal.
- No external validation, calibration study or fairness audit.
- Not reviewed as a medical device; no privacy or regulatory clearance.
- Client-side authentication cannot provide server-enforced authorization.
  Local accounts and sessions can be modified by anyone with browser developer
  tools; account separation is a demo convenience, not a security boundary.
- Browser storage is not encrypted. Do not enter real patient-identifiable or
  confidential information.
- The public prediction API has no built-in rate limiting. Public deployments
  should apply platform-level rate limits, quotas and monitoring.
- A real deployment would require a representative clinical cohort, prospective
  validation, calibration analysis, subgroup auditing and regulatory review.

---

## License and attribution

Academic machine-learning project. Dataset supplied for coursework; models are
provided for demonstration and research only.
