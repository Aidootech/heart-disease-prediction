# Phase 3 — ML Communication and Clinical-Safety Remediation Report

**Project:** CardioCare Heart Disease Prediction System  
**Phase:** 3 — Machine-learning communication and clinical-safety remediation  
**Date:** 28 November 2026  
**Scope:** Prediction terminology, score presentation, score categories, model-performance presentation, explanations, clinical/dataset assumptions, measurement verification, health guidance and cross-edition consistency  
**Mode:** Presentation/communication changes only. No retraining, dataset change, threshold change, prediction-math change or architecture change.

> CardioCare remains an academic prototype. Phase 3 makes the existing model outputs more accurately described; it does not make the models clinically calibrated or validated.

---

## A. Executive summary

Phase 3 corrected the ways CardioCare communicates its existing machine-learning outputs:

1. **Diagnostic-sounding labels were removed** from the API, web result, history, notifications and Streamlit result. “Heart Disease Detected / No Heart Disease Detected” is replaced by **“Model classification: Positive / Negative.”**
2. **Probability terminology was corrected.** The UI now calls the output a **model output score** / **positive-class model score** and explicitly states that it is not a clinically calibrated probability.
3. **Score categories were relabelled** as lower/intermediate/higher **model-estimated score** categories. The existing 0.35/0.65 boundaries are unchanged and are explicitly described as application demonstration thresholds, not validated risk categories.
4. **Model performance is presented more accurately.** The web and Streamlit comparison views now distinguish positive-class F1, Macro F1, precision, recall, specificity, ROC-AUC and accuracy. The near-chance ROC-AUC and the SVM’s all-positive behaviour (recall 1.000, specificity 0.000, ROC-AUC 0.412) are explained.
5. **Unsupported calibration claims were removed** from model-card copy, published web data, README and Streamlit text. No calibration study was added.
6. **Explanation types are distinguished.** LR shows patient-specific coefficient contributions; Decision Tree and Random Forest show global feature importance only; SVM reports that no supported per-patient explanation exists. The web now surfaces the API’s `basis` field.
7. **Clinical assumptions are documented** in the UI and README: blood pressure is an application interpretation of systolic mmHg; cholesterol as total serum mg/dL; the stress questionnaire is an application-defined, non-validated mapping; the workbook has no separate data dictionary.
8. **Measurement uncertainty is explicit.** Guided assessment verification is preserved; direct prediction now warns that source/verification was not captured and shows the warning on the result; Streamlit warns that it does not capture measurement source.
9. **Health guidance remains non-diagnostic**, keeps urgent-care advice, explicitly avoids reassurance from a negative model classification, and states that symptoms should be evaluated regardless of the model score.
10. **Existing models and predictions are unchanged.** Python/JS parity and model probabilities remain identical; the dataset, artifacts, threshold and prediction arithmetic were preserved.

No critical functional regression was found.

---

## B. Audit findings register

| Audit Finding | Original Issue | Action Taken | Status | Evidence |
|---|---|---|---|---|
| AUD-09 | Diagnostic-sounding labels across API/UI/Streamlit | Replaced with “Model classification: Positive/Negative” and non-diagnostic explanatory text | **Resolved** | API sample returns `Model classification: Positive`; web result shows classification wording; Streamlit AppTest returns `Model classification:`; no old labels in rendered pages |
| AUD-08 / calibration communication | Scores presented as probabilities without calibration evidence | Renamed to model output score; added explicit “not a clinically calibrated probability” notes; preserved numeric values | **Partially resolved** (presentation corrected; calibration not performed) | Web result note; Streamlit caption; README/API note; calibration study remains absent |
| AUD-06 | Direct/Streamlit forms bypass measurement verification | Added direct-form source/verification warning and result banner; Streamlit warning and result note | **Partially resolved** (warnings added; source capture not added) | Web direct result includes “Measurement verification was not captured”; Streamlit `st.warning` + bottom note |
| AUD-07 | Explanations presented uniformly; SVM lacks patient drivers | Added basis-aware headings, global-vs-patient wording, SVM unavailable message, model-card explanation labels | **Resolved** (presentation); no new explanation library | LR “Patient-specific explanation”; DT/RF “Global feature importance”; SVM “Explanation unavailable”; API `basis` values confirmed |
| AUD-15 | “Well-calibrated”, “strongest tabular”, “High accuracy” model claims | Replaced model-card copy in config/published web data; added model-page signal callout | **Resolved** in active UI/docs; frozen artifact metadata retains legacy copy (see limitations) | `public/data/models.json`, `training.json`, `heart_ml/config.py`; UI test found no old claims |
| AUD-14 / clinical assumptions | BP, cholesterol, stress, BMI and rule-based thresholds not clearly documented | Added assumptions text to web Predict page, guided source notes, Streamlit caption, README and report | **Partially resolved** (documented; external clinical verification absent) | Web “Feature assumptions” callout; README section; Streamlit units/assumptions caption |
| AUD-09 / risk categories | 0.35/0.65 categories implied clinical risk | Preserved thresholds; relabelled lower/intermediate/higher model-estimated score; added non-validation note | **Resolved** | API bands; web result note; Streamlit caption; low/high API samples |
| AUD-15 / model evaluation | Metrics lacked clear positive/macro/specificity distinction and SVM caveat | Added Macro F1, precision, specificity columns; positive-class F1 labels; signal-quality callout; Streamlit warning | **Resolved** | Web table/callout; Streamlit evaluation AppTest; verified metrics |
| AUD-16 / documentation | Documentation described probability/calibration inaccurately | Corrected README, API example, model cards, Streamlit text | **Partially resolved** (ML/clinical docs corrected; historical audit reports intentionally retained) | README, API section, model cards, Phase 3 report |
| AUD-18 / health guidance | Negative classification could imply reassurance; urgent advice | Negative status made neutral, guidance says negative does not rule out disease, urgent notice retained and added to Streamlit | **Resolved** | Web negative result; Streamlit warning; urgent-care text |
| Phase 1 AUD-01/02/10/11/12/13/22/25 | Security/privacy controls could regress | Re-ran Phase 1 browser suite | **Preserved** | Account/assessment cleanup, invalid sessions, PBKDF2/legacy migration, storage errors, API statuses and privacy notices still pass |
| AUD-04 | No committed accessibility tests/CI | Phase 2 static a11y suite still passes; no full ML/clinical test suite added | **Partially resolved** (deferred) | `npm run test:a11y` 8/8; no CI |

---

## C. Prediction terminology changes

| Location | Before | After |
|---|---|---|
| API `label` (JS/Python) | “Heart Disease Detected” / “No Heart Disease Detected” | **“Model classification: Positive” / “Negative”** |
| Web result title | diagnostic label from API | **“Model classification: Positive/Negative”** |
| Web result subtitle | “probability of heart disease” | **“model output score (positive class)”** |
| Web probability boxes | “Heart disease / No heart disease” | **“Positive-class model score / Negative-class model score”** |
| Web comparison table | “Probability / Outcome” with Disease/No disease | **“Model score / Model classification”** with Positive/Negative |
| Web history table | “Probability / Outcome / Risk band” | **“Model score / Model classification / Score band”** |
| History filters | “Disease detected / No disease / Probability ≥65%” | **“Model positive / Model negative / Model score ≥65%”** |
| Notifications | “Heart disease detected / No heart disease detected” | **“Model classification: Positive/Negative”** |
| Web risk bands | Lower/Intermediate/Higher probability | **Lower/Intermediate/Higher model-estimated score** |
| Streamlit result header | “Heart Disease Detected / No Heart Disease Detected” | **“Model classification: Positive/Negative”** |
| Streamlit score label | “estimated probability of heart disease” | **“model output score (positive class)”** |
| Streamlit metric cards | P(heart disease) / P(no heart disease) / Decision | **Positive-class score / Negative-class score / Model classification** |
| Streamlit “What does this result mean?” | probability of disease class | **positive-class model score + model classification** |
| API README example | diagnostic label + “Intermediate probability” | **model classification + “Intermediate model-estimated score”** |

The API field names `probability` and `probability_no_disease` are retained for compatibility, but README and UI describe their values as model scores, not calibrated probabilities. The 0.50 decision threshold is unchanged.

---

## D. Model-performance presentation

The actual values were verified from `artifacts/metadata.json`; no metrics were edited or regenerated.

| Model | Accuracy | Precision | Recall | F1 (positive) | Macro F1 | Specificity | ROC-AUC | CV F1 (positive) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Logistic Regression | 0.560 | 0.562 | 0.774 | **0.651** | 0.528 | 0.319 | 0.505 | 0.614 |
| Decision Tree | 0.460 | 0.474 | 0.170 | 0.250 | 0.414 | 0.787 | 0.484 | 0.522 |
| Random Forest | 0.570 | 0.581 | 0.679 | 0.626 | 0.560 | 0.447 | 0.533 | 0.555 |
| Support Vector Machine | 0.530 | 0.530 | 1.000 | 0.693 | 0.346 | **0.000** | **0.412** | 0.582 |

- The web comparison table now shows **CV F1 (positive)**, **Test F1 (positive)**, **Macro F1**, **Precision**, **Recall**, **Specificity**, **ROC-AUC**, **Accuracy** and status, with a caption defining each.
- The Streamlit comparison table now shows positive-class test F1, Macro F1, Precision, Recall, Specificity, ROC-AUC and Accuracy.
- A web callout and Streamlit warning state that ROC-AUC close to 0.50 indicates weak discrimination; the selected LR held-out ROC-AUC is **0.505**; SVM recall **1.000** is paired with specificity **0.000** and ROC-AUC **0.412**, and its held-out predictions were all positive.
- Training/CV and held-out test performance are explicitly distinguished.
- The model cards no longer claim “well-calibrated probabilities”, “strongest tabular performance” or “High accuracy”; they describe interpretability, global importance, overfitting risk and the absence of patient-specific SVM explanations.

**Status: Resolved for presentation.** The underlying weak performance remains unchanged and is now communicated honestly.

---

## E. Model explanation improvements

| Model | Existing capability | New presentation |
|---|---|---|
| Logistic Regression | Patient-specific coefficient × standardised-feature contributions | Heading **“Patient-specific explanation”**; contribution scale explained; “toward positive/negative score”; explicitly not medical causation |
| Decision Tree | Global feature importance | Heading **“Global feature importance”**; note that these are model-level importance values, not patient-specific contributions or causes |
| Random Forest | Global feature importance | Same global-importance treatment; no patient-specific claim |
| SVM | No supported per-patient driver list | Heading **“Explanation unavailable”**; message that no supported per-patient explanation is available; rule-based input flags shown separately as non-attribution |

The web API `basis` field (`patient_contribution`, `global_importance`, or none) now drives the heading and note. Streamlit’s existing `driver_basis` distinction was retained and its wording corrected. No SHAP/LIME or new dependency was added.

---

## F. Clinical assumptions

Documented in the web Predict page, guided assessment source notes, Streamlit caption and README:

| Feature/assumption | Current implementation | Documentation status |
|---|---|---|
| Blood pressure | `blood_pressure` treated as **systolic mmHg** | Application interpretation; workbook has no separate clinical dictionary; not independently established |
| Cholesterol | `cholesterol` treated as **total serum mg/dL** | Application interpretation; workbook does not establish total/LDL/HDL |
| Stress | Three 1–5 questions mapped linearly to 1–10 `stress_level` | Application-defined approximation; questionnaire not clinically validated |
| BMI | Dataset records BMI directly; guided assessment calculates from height/weight; not clipped | Documented; existing calculation preserved |
| Physical activity | Direct dataset field (0–4 sessions/week in training data) | Direct dataset field |
| Smoking/diabetes/family history | Direct categorical dataset fields | Direct dataset fields; category meanings limited to workbook values |
| Rule-based flags | BP ≥140, cholesterol ≥240, BMI ≥30, activity ≤1, stress ≥7 | Separate from model attribution; not validated for the prototype; require clinical review |

No feature mapping, dataset record, category encoding or model input was changed.

---

## G. Measurement-verification safeguards

### Guided assessment

- Professional/self/unknown BP and laboratory/self/unknown cholesterol sources remain.
- Unverified values still require acknowledgement.
- Review/result banners still identify unverified measurements.
- The result does not present self-reported values as professionally verified.

### Direct prediction

- A visible warning now states that direct entry does not capture measurement source/verification.
- The direct result shows **“Measurement verification was not captured”** and advises using the guided assessment or obtaining professional measurements.
- The result does not claim professional verification.

### Streamlit

- A visible warning before the form states that source/verification is not captured; all entered BP/cholesterol should be treated as unverified.
- The result caption repeats that measurement verification was not captured.
- No new verification workflow or architecture was introduced.

### BMI

The existing BMI calculation and height-unit support are unchanged. Out-of-range BMI is still displayed and rejected transparently, not clipped.

---

## H. Files modified

| File | Purpose |
|---|---|
| `api/_engine.js` | Presentation-only classification label and score-band strings (no arithmetic change) |
| `api/predict.js` | GET decision-rule wording and API description |
| `heart_ml/inference.py` | Presentation-only classification label string |
| `heart_ml/validation.py` | Presentation-only score-band labels/descriptions |
| `heart_ml/config.py` | Corrected model-card copy and project tagline |
| `heart_ml/modeling.py` | Corrected metadata decision-rule string (no training change) |
| `public/data/models.json` | Corrected model descriptions/strengths/tagline/decision rule; metrics unchanged |
| `public/data/training.json` | Same presentation corrections; metrics unchanged |
| `public/assets/app.js` | Result terminology, score/band notes, explanation basis, direct-verification warning, feature assumptions, model performance table/callout, history/notification labels, model-card explanation labels, neutral negative state |
| `public/assets/styles.css` | Neutral blue negative result state; negative meter/score colour; no redesign |
| `public/index.html` | Meta description and auth-notice wording |
| `views/prediction.py` | Streamlit score/classification terminology, calibration note, measurement warning, explanation wording, urgent-care warning, assumptions |
| `views/evaluation.py` | Macro F1/Specificity/Precision columns, positive-class labels, ROC-AUC/SVM callout, metric explanations |
| `views/about.py` | Model-score terminology, assumptions, limits, model-card descriptions from config |
| `views/dashboard.py` | Model-score hero copy, positive-class F1 labels, calibration/signal note |
| `views/training.py` | Positive-class F1 labels and chart |
| `views/common.py` | Neutral negative result styling; earlier contrast correction retained |
| `README.md` | Corrected prediction/score/risk/metric/assumptions/API documentation |
| `docs/PHASE_3_ML_CLINICAL_SAFETY_REMEDIATION_REPORT.md` | This report (created) |

**Not changed:** `hospital_synthetic_dataset.xlsx`, `artifacts/*`, trained model files, hyperparameters, preprocessing, train/test split, CV, selection methodology, 0.50 threshold, inference arithmetic, dependencies, architecture or hosting.

---

## I. Testing results

### Model and dataset preservation

| Check | Result |
|---|---|
| Dataset/artifact diff | `git diff --quiet -- hospital_synthetic_dataset.xlsx artifacts` exited **0** |
| Model metrics | All four models match `artifacts/metadata.json`; no metric was edited |
| Threshold | Still `0.50` in Python, API and web |
| JS↔scikit-learn parity | **PASS** — max absolute difference ≤ **5.033e-13**; 0 label mismatches |
| Python edge parity | **PASS** — max difference ≤ **5.033e-13** |
| API probabilities | LR `0.501781`; DT `0.488479`; RF `0.547002`; SVM `0.532416` — unchanged |
| Model availability | All four models returned `200`; all four comparison entries present |

### API and UI

| Test | Actual | Status |
|---|---|---|
| API positive result | `Model classification: Positive`; probability `0.501781`; band **Intermediate model-estimated score** | PASS |
| API low band | score `0.338577`; **Lower model-estimated score**; non-validation note | PASS |
| API high band | score `0.723562`; **Higher model-estimated score**; non-confirmation note | PASS |
| Web positive result | Classification positive; model-output score; calibration note; demonstration boundaries | PASS |
| Web negative result | Classification negative; no “no heart disease” reassurance; urgent-care notice present | PASS |
| Direct prediction | “Measurement verification was not captured” result warning | PASS |
| Guided unverified | Acknowledgement notice and unverified result; no direct-entry warning | PASS |
| LR explanation | Patient-specific heading and coefficient note | PASS |
| DT/RF explanation | Global feature importance; not patient-specific | PASS |
| SVM explanation | Explanation unavailable; no fabricated drivers | PASS |
| History | Headers **Model score / Model classification / Score band**; filters updated | PASS |
| Model page | Macro F1, Specificity, Precision columns; positive-class labels; SVM caveat; calibration note; no old claims; explanation labels | PASS |
| CSV/JSON export | CSV downloads with “Model score / Model classification / Score band” headers; JSON export still works | PASS |
| Privacy/Phase 1 | Account/assessment cleanup, invalid sessions, PBKDF2/legacy migration, storage errors, API statuses and privacy notices still pass | PASS |

### Streamlit

- `python -m py_compile` over all 21 Python files: **PASS**
- `pip check`: **PASS**
- Streamlit dashboard AppTest: **no exceptions**; hero uses “Model-scored…”, score/calibration note present, old probability text absent.
- Streamlit Prediction page AppTest: **no exceptions**; button **“Score model”**; measurement warning present; submitted result uses **“Model classification”** and **“model output score”**, not the old diagnostic label.
- Streamlit Evaluation page AppTest: **no exceptions**; 3 dataframes rendered; signal/weak-discrimination text present.
- `streamlit run app.py`: **HTTP 200**.
- Existing web regression, height/BMI, modal accessibility, feet-range and audit-extra suites: **PASS**, no page errors.
- Phase 2 accessibility suite `npm run test:a11y`: **8/8 PASS**.

### Documentation search

A full source search excluding frozen artifacts found no remaining user-facing instances of:

- “Heart Disease Detected” / “No Heart Disease Detected”;
- “probability of heart disease” / “heart disease probability”;
- “well-calibrated” / “strongest tabular” / “High accuracy” model-card claims;
- “clinical risk screening” tagline.

The only remaining old phrases are the intentional legacy-key normalization map in `app.js` (`"Lower probability"` → `"Lower model-estimated score"`, etc.) and historical audit/Phase reports. `artifacts/metadata.json` retains legacy model-card text as a frozen trained artifact; see limitations.

---

## J. Remaining limitations

1. **No calibration was performed.** The output is still an uncalibrated model score. The UI now says so; calibration (reliability curves, Brier score, slope/intercept) remains future work.
2. **No external clinical validation or dataset dictionary.** Blood pressure, cholesterol, stress mapping and rule-based thresholds remain application interpretations requiring source/clinician confirmation.
3. **Frozen artifact metadata retains legacy model-card copy.** `artifacts/metadata.json` is a trained artifact and was not edited. Active UI uses corrected `heart_ml/config.py` and `public/data/*`; existing artifact text is not rendered by the current pages. A future approved retraining/publish run would regenerate it from the corrected config.
4. **Direct and Streamlit forms still do not capture measurement source.** They now warn clearly; they do not provide verification status. Guided assessment remains the only source-aware workflow.
5. **SVM still has no per-patient explanation.** It is now labelled unavailable rather than filled with global importance.
6. **DT/RF explanations remain global.** They are not patient-specific causal explanations.
7. **Rule-based input flags remain heuristics.** They are separated from model attribution but still require clinical review.
8. **No PDF/expanded reporting** was added. Result downloads remain CSV/JSON.
9. **Streamlit runtime was verified through AppTest and HTTP 200**, not through a full manual screen-reader/browser session on every page.
10. **API field names `probability` / `probability_no_disease` remain** for backward compatibility; their described meaning and UI labels are corrected.

---

## K. Architecture and model preservation confirmation

| Requirement | Confirmation |
|---|---|
| Dataset unchanged | **Yes** — no diff to `hospital_synthetic_dataset.xlsx` |
| Model artifacts unchanged | **Yes** — no diff to `artifacts/*` or `api/model_data.json` |
| Algorithms/hyperparameters unchanged | **Yes** — no model retraining or parameter change |
| Preprocessing unchanged | **Yes** — same scaler/encoder pipelines |
| Train/test split, CV, selection unchanged | **Yes** |
| Prediction calculations unchanged | **Yes** — only labels/descriptions in presentation paths changed; parity passes |
| Threshold unchanged | **Yes** — 0.50 in all editions |
| Existing models available | **Yes** — all four |
| Architecture unchanged | **Yes** — Streamlit/Python, static JS, Node API and Vercel structure preserved |
| Design identity preserved | **Yes** — no redesign; only wording, metadata, tables, notices and a neutral negative-result colour |
| Existing features preserved | **Yes** — dashboard, assessment, verification, prediction, history, profile, exports, health guidance and Streamlit pages remain operational |
| Phase 1 security preserved | **Yes** — Phase 1 browser suite passes |
| No new dependencies/services | **Yes** — no packages, database, auth provider or hosting change |
| Phase 4 not started | **Yes** |

---

*End of Phase 3 report. No Phase 4 work was started.*
