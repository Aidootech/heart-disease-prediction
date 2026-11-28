<!-- TITLEPAGE:START -->
# CardioCare: Machine Learning-Based Heart Disease Prediction System

**Report 2 — Abridged Academic Project Report**

**[STUDENT FULL NAME]**

**[STUDENT IDENTIFICATION NUMBER]**

**Supervisor: [SUPERVISOR NAME AND TITLE]**

**[INSTITUTION NAME]**

**[FACULTY / SCHOOL NAME]**

**[DEPARTMENT NAME]**

**[PROGRAMME NAME]**

**[MONTH AND YEAR OF SUBMISSION]**
<!-- TITLEPAGE:END -->

<!-- PAGEBREAK -->

# TABLE OF CONTENTS

<!-- TOC:START -->
- **CardioCare: Machine Learning-Based Heart Disease Prediction System**
- **1. TASK DESCRIPTION**
- **2. DATASET**
- **3. MODEL TRAINING**
- **4. MODEL EVALUATION**
- **5. SYSTEM DEVELOPMENT**
- **6. DEPLOYMENT**
- **7. DISCUSSION AND LIMITATIONS**
- **8. CONCLUSION**
- **REFERENCES**
<!-- TOC:END -->

<!-- PAGEBREAK -->

# LIST OF TABLES

<!-- LOT:START -->
- **Table 1.** Dataset features, types and observed values.
- **Table 2.** Stratified training and test partitions.
- **Table 3.** Implemented classifiers and key hyperparameters.
- **Table 4.** Held-out test performance at the 0.50 threshold (n = 100).
- **Table 5.** Deployment status.
<!-- LOT:END -->

<!-- PAGEBREAK -->

# LIST OF FIGURES

<!-- LOF:START -->
- **Figure 1.** Held-out confusion matrices for the four classifiers at the 0.50 threshold.
- **Figure 2.** CardioCare architecture: offline training, persisted artifacts, web client, serverless API, browser storage and local Streamlit edition.
- **Figure 3.** Dashboard for the signed-in local account.
- **Figure 4.** Models page showing the comparison table, ROC curves, confusion matrix and algorithm cards.
- **Figure 5.** Guided assessment review with measurement sources and an unverified-measurement warning.
- **Figure 6.** Prediction result showing the model classification, model output score, contributions, flags and cross-model comparison.
<!-- LOF:END -->

<!-- PAGEBREAK -->

# ABSTRACT

Cardiovascular diseases are the leading cause of death globally, and early risk identification is a public-health priority [1]. This project designed, implemented and evaluated CardioCare, a machine-learning system that classifies a binary heart-disease label from ten risk factors and presents results through web and local applications. The synthetic workbook contains 500 complete records (266 positive, 234 negative). Logistic regression, decision tree, random forest and support vector machine pipelines were trained with preprocessing fitted inside each fold. A stratified 80/20 split produced 400 training and 100 test records; five-fold cross-validation supported selection by mean F1. Logistic regression was selected (F1 = 0.6137) and achieved held-out accuracy 0.560, precision 0.562, recall 0.774, F1 0.651 and ROC-AUC 0.505. All models showed discrimination near chance. The web edition uses a stateless Node.js API that replays exported pipelines; its scores matched scikit-learn over 500 records to 5.033 × 10⁻¹³ with no label mismatches. The system includes dataset and model transparency pages, direct prediction, an eight-stage guided assessment with measurement provenance, history and export. It is deployed on Vercel and presented as an academic prototype, not a diagnostic tool.

**Keywords:** heart disease; machine learning; logistic regression; model evaluation; clinical decision support; reproducible inference; Vercel; Streamlit

<!-- PAGEBREAK -->

# 1. TASK DESCRIPTION

Cardiovascular diseases accounted for an estimated 19.8 million deaths in 2022, approximately 32% of global deaths [1]. Many behavioural and intermediate risk factors can be measured in primary care. Machine learning can combine them into a reproducible estimate, but clinical usefulness depends on data quality, validation and integration rather than algorithmic novelty alone [2]. Routine-data studies report modest improvements over established risk equations [3], while meta-analyses report high pooled discrimination across heterogeneous cohorts [4]. These findings motivate a system whose evidence chain is inspectable.

The project addresses two problems. Substantively, it examines whether four standard classifiers can estimate a binary heart-disease label from ten risk factors and generalise to held-out records. Technically, it examines how such models can be packaged into a reproducible, usable application with transparent limitations. The aim was to design, implement and evaluate CardioCare as an end-to-end system. The objectives were to: (i) characterise the dataset; (ii) build leakage-safe pipelines for four classifiers; (iii) compare models using cross-validation and a held-out test set; (iv) implement a web edition with serverless inference; (v) implement a local Streamlit edition; and (vi) provide dataset, model, prediction and provenance information with appropriate disclaimers.

The scope is restricted to the supplied synthetic workbook, binary record-level classification, the four implemented algorithms and the two software editions. CardioCare is an experimental classification system. It is not a diagnosis or treatment aid and has not been externally validated, calibrated or reviewed as a medical device.

# 2. DATASET

The dataset is `hospital_synthetic_dataset.xlsx`, a 500-record synthetic hospital export with ten input features and one binary target (`heart_disease`). It contains no missing cells and no duplicate rows. The target has 266 positive (53.2%) and 234 negative (46.8%) records. Table 1 summarises the schema.

*Table 1. Dataset features, types and observed values.*

| Feature | Type | Description | Observed values |
| --- | --- | --- | --- |
| age | Integer | Age in completed years | 30–79 |
| sex | Categorical | Recorded biological sex | Female, Male |
| blood_pressure | Integer | Systolic pressure (documented interpretation) | 90–179 mmHg |
| cholesterol | Integer | Total serum cholesterol (documented interpretation) | 150–299 mg/dL |
| bmi | Float | Body mass index | 18.1–40.0 kg/m² |
| smoker | Categorical | Current smoking status | No, Yes |
| diabetes | Categorical | Recorded diabetes diagnosis | No, Yes |
| physical_activity | Integer | Activity sessions per week | 0–4 |
| family_history | Categorical | First-degree family history | No, Yes |
| stress_level | Integer | Self-reported stress score | 1–9 |
| heart_disease | Integer | Binary target | 0, 1 |

The workbook has no separate data dictionary, so blood pressure is treated as systolic pressure in mmHg and cholesterol as total serum cholesterol in mg/dL; these are documented interpretations. Associations are very weak: the largest absolute Pearson correlation between a numerical feature and the target is 0.067, and the largest between two numerical features is 0.063. This limits achievable discrimination.

The data were split into 400 training and 100 test records using a stratified 80/20 split with `random_state=42`. Table 2 shows the class composition. The test partition was reserved for one final evaluation and was not used for preprocessing or model selection.

*Table 2. Stratified training and test partitions.*

| Partition | Negative (0) | Positive (1) | Total |
| --- | --- | --- | --- |
| Training | 187 | 213 | 400 |
| Test | 47 | 53 | 100 |
| Full dataset | 234 | 266 | 500 |

# 3. MODEL TRAINING

Four scikit-learn pipelines were trained: logistic regression [5], decision tree, random forest [6] and support vector machine [7]. Each contained a `ColumnTransformer` with `StandardScaler` for numerical features and `OneHotEncoder(handle_unknown="ignore")` for categorical features, followed by the classifier. Because preprocessing was fitted inside the pipeline on each training fold, no test information influenced scaling or encoding. Table 3 reports the configurations.

*Table 3. Implemented classifiers and key hyperparameters.*

| Model | Key hyperparameters | Explanation |
| --- | --- | --- |
| Logistic Regression | `C=1.0`, `solver="lbfgs"`, `max_iter=2000` | Linear log-odds model; patient-specific contributions |
| Decision Tree | `max_depth=5`, `min_samples_leaf=8` | Interpretable partitions; global importance |
| Random Forest | `n_estimators=300`, `max_features="sqrt"`, `min_samples_leaf=2` | Averaged trees; global importance |
| Support Vector Machine | `kernel="rbf"`, `C=1.0`, `gamma="scale"`, `probability=True` | Kernel boundary with Platt scores |

Training used five-fold `StratifiedKFold` with shuffling and seed 42 on the training partition. Model selection used mean cross-validated F1, a criterion that balances precision and recall on the positive class. Logistic regression achieved the highest mean F1 (0.6137), followed by the SVM (0.5816), random forest (0.5548) and decision tree (0.5220). The highest mean cross-validated ROC-AUC was 0.5383 for the SVM, showing that different criteria can rank models differently.

The selected model was refitted on all 400 training records and evaluated once on the test records. Fitted pipelines were persisted with Joblib and exported to a compact JSON bundle containing scaler parameters, encoder categories, coefficients, tree arrays and SVM support vectors. A parity script compares the JavaScript replay with scikit-learn over all 500 records; this is the acceptance test for the export [8].

# 4. MODEL EVALUATION

Table 4 reports held-out performance at the fixed 0.50 threshold. Logistic regression achieved the highest positive-class F1 (0.651) and recall (0.774), but specificity was only 0.319: it missed 12 positive records and produced 32 false positives. The random forest achieved the highest accuracy (0.570) and macro F1 (0.560), with F1 0.626 and ROC-AUC 0.533. The decision tree was conservative, with specificity 0.787 but recall 0.170. The SVM classified every record as positive (recall 1.000, specificity 0.000, ROC-AUC 0.412), a degenerate operating point rather than useful performance.

*Table 4. Held-out test performance at the 0.50 threshold (n = 100).*

| Model | Accuracy | Precision | Recall | F1 | Specificity | ROC-AUC |
| --- | --- | --- | --- | --- | --- | --- |
| Logistic Regression | 0.560 | 0.562 | 0.774 | 0.651 | 0.319 | 0.505 |
| Decision Tree | 0.460 | 0.474 | 0.170 | 0.250 | 0.787 | 0.484 |
| Random Forest | 0.570 | 0.581 | 0.679 | 0.626 | 0.447 | 0.533 |
| Support Vector Machine | 0.530 | 0.530 | 1.000 | 0.693 | 0.000 | 0.412 |

All ROC-AUC values are close to 0.50, indicating near-chance discrimination. With only 100 test records, the 95% Wilson interval for logistic regression accuracy is approximately 46.2%–65.3%, and the other intervals overlap substantially. Figure 1 shows the trade-offs: logistic regression favours sensitivity, the decision tree specificity, the random forest sits between them and the SVM collapses to one class.

![Held-out confusion matrices](figures/confusion_matrices.png)

*Figure 1. Held-out confusion matrices for the four classifiers at the 0.50 threshold.*

Selection by cross-validated F1 does not establish clinical superiority. No calibration, decision-curve, subgroup fairness or external validation study was performed. The scores are model outputs, not calibrated clinical probabilities, and the 0.50 threshold is a transparency choice rather than a clinically justified operating point [9], [10], [11].

# 5. SYSTEM DEVELOPMENT

CardioCare has two editions that share one set of verified artifacts. The web edition is a static HTML, CSS and vanilla JavaScript application with a Node.js serverless API. The Streamlit edition is a local Python application that loads the Joblib pipelines directly [12]. Figure 2 shows the architecture.

![System architecture](figures/system_architecture.png)

*Figure 2. CardioCare architecture: offline training, persisted artifacts, web client, serverless API, browser storage and local Streamlit edition.*

The web client provides six sections: Dashboard, Predict, Models, Dataset, History and Profile. The dashboard presents cohort KPIs, mean vitals and cross-validated performance (Figure 3). The Models page exposes the comparison table, ROC curves, confusion matrix, classification report and algorithm cards (Figure 4). Metrics are generated from published JSON, not hard-coded.

![Dashboard](../screenshots/dashboard.png)

*Figure 3. Dashboard for the signed-in local account.*

![Models page](figures/ui_models.png)

*Figure 4. Models page showing the comparison table, ROC curves, confusion matrix and algorithm cards.*

The prediction page accepts the ten features and calls `POST /api/predict`. The API validates the body, model key, bounds and categories, then replays standardisation, one-hot encoding and model arithmetic without retraining. It returns the classification, scores, threshold, contributions or global importance, rule-based flags and a four-model comparison (Figure 6).

The guided assessment is an eight-stage dialog covering personal information, history, lifestyle, blood pressure, cholesterol, height and weight, stress and review. It records whether blood pressure and cholesterol were professionally measured, self-measured/reported or unknown, calculates BMI, maps a stress questionnaire to the 1–10 feature and requires acknowledgement when measurements are unverified (Figure 5). Height and weight are not sent to the API. The provenance layer is an application contribution, but the stress mapping and rule-based flags are not clinically validated.

![Guided assessment review](../screenshots/assessment-dialog-review.png)

*Figure 5. Guided assessment review with measurement sources and an unverified-measurement warning.*

![Prediction result](figures/ui_predict_result.png)

*Figure 6. Prediction result showing the model classification, model output score, contributions, flags and cross-model comparison.*

Accounts, sessions and history are stored in browser `localStorage`/`sessionStorage`, with passwords hashed using PBKDF2-SHA-256 (150,000 iterations) [13]. This demonstrates local account separation but is not a security boundary. The API is stateless and does not save patient values. The interface includes a skip link, labelled fields, error associations, a focus-trapped dialog and keyboard controls; eight automated tests protect these contracts, but no formal WCAG 2.2 audit has been completed [14].

# 6. DEPLOYMENT

The web edition is deployed on Vercel at `https://heart-disease-prediction-ten-chi.vercel.app` [15]. Vercel serves `public/` as static content and `api/predict.js` as a Node function with a 10-second maximum duration and 1024 MB of memory. The Python training code and raw workbook are not deployed. The Streamlit edition is not hosted publicly. Table 5 summarises the status.

*Table 5. Deployment status.*

| Component | Status |
| --- | --- |
| Static web edition | Deployed; production alias returns HTTP 200 |
| Prediction API | Deployed; valid requests return 200 and invalid requests return 422 |
| Streamlit edition | Local only; no public host configured |
| Database | None; the API is stateless |
| Monitoring and rate limiting | Not configured |
| Custom security headers | Configured in `vercel.json` but not applied under the legacy build configuration |

The alias serves the current interface and API labels. An inspection found that the Content Security Policy, X-Frame-Options and related headers were missing; only Vercel's automatic HSTS header was returned. The likely cause is the legacy `builds` configuration taking precedence over the modern `headers` block. The deployment is current in content but not fully hardened, and has no service-level agreement, monitoring or regulatory approval.

Inference parity is the key deployment control. The JavaScript engine matched scikit-learn over all 500 records: maximum absolute differences were 4.989 × 10⁻¹³ (logistic regression), 0 (decision tree), 5.033 × 10⁻¹³ (random forest) and 4.995 × 10⁻¹³ (SVM), with zero label mismatches. The reported metrics therefore describe the model the API serves [16].

# 7. DISCUSSION AND LIMITATIONS

The project achieved a complete, reproducible path from data examination to deployed inference. The engineering results are stronger than the modelling results: leakage-safe preprocessing, deterministic splits, persisted pipelines, a second-runtime replay and a parity test are all verifiable. The model results are weak because the synthetic sample contains little stable signal. A functioning interface does not establish clinical accuracy.

The main limitations are the synthetic 500-record dataset, the absence of a data dictionary, near-chance discrimination, no calibration or external validation, no subgroup fairness analysis and no clinical or user study. Browser-local authentication and unencrypted storage are unsuitable for real patient data. The API has no identity, rate limiting or audit trail, and the deployment's security headers are incomplete. The Streamlit edition lacks authentication, history and the guided assessment.

# 8. CONCLUSION

CardioCare demonstrates a sound machine-learning and software-engineering workflow, not a clinically useful predictor. Four classifiers were trained under one leakage-safe protocol; logistic regression was selected by mean cross-validated F1 (0.6137) and achieved held-out F1 0.651 and ROC-AUC 0.505. The near-chance results reflect the weak associations in the synthetic data and are reported without adjustment. The web and Streamlit editions, guided assessment, parity-verified JavaScript engine and public deployment show how a model can be made inspectable and reproducible. The system must not be used for diagnosis, triage or treatment decisions. Future work should obtain a representative clinical cohort, perform external validation and calibration, involve clinicians, replace browser-local authentication with secure server-side identity and storage, apply rate limiting and the intended headers, and complete accessibility and usability testing.

<!-- PAGEBREAK -->

# REFERENCES

<!-- REFERENCES:START -->
[1] World Health Organization, “Cardiovascular diseases (CVDs),” fact sheet, Jul. 31, 2025. [Online]. Available: https://www.who.int/news-room/fact-sheets/detail/cardiovascular-diseases-(cvds)

[2] A. Rajkomar, J. B. Dean, and I. S. Kohane, “Machine learning in medicine,” N. Engl. J. Med., vol. 380, no. 14, pp. 1347–1358, Apr. 2019, doi: 10.1056/NEJMra1814259.

[3] S. F. Weng, J. Reps, J. Kai, J. M. Garibaldi, and N. Qureshi, “Can machine-learning improve cardiovascular risk prediction using routine clinical data?,” PLoS ONE, vol. 12, no. 4, p. e0174944, Apr. 2017, doi: 10.1371/journal.pone.0174944.

[4] C. Krittanawong et al., “Machine learning prediction in cardiovascular diseases: a meta-analysis,” Sci. Rep., vol. 10, no. 1, p. 16057, Sep. 2020, doi: 10.1038/s41598-020-72685-1.

[5] D. W. Hosmer, S. Lemeshow, and R. X. Sturdivant, Applied Logistic Regression, 3rd ed. Hoboken, NJ, USA: Wiley, 2013, doi: 10.1002/9781118548387.

[6] L. Breiman, “Random forests,” Mach. Learn., vol. 45, no. 1, pp. 5–32, Oct. 2001, doi: 10.1023/A:1010933404324.

[7] C. Cortes and V. Vapnik, “Support-vector networks,” Mach. Learn., vol. 20, no. 3, pp. 273–297, Sep. 1995, doi: 10.1007/BF00994018.

[8] F. Pedregosa et al., “Scikit-learn: machine learning in Python,” J. Mach. Learn. Res., vol. 12, pp. 2825–2830, 2011.

[9] T. Fawcett, “An introduction to ROC analysis,” Pattern Recognit. Lett., vol. 27, no. 8, pp. 861–874, Jun. 2006, doi: 10.1016/j.patrec.2005.10.010.

[10] G. S. Collins, J. B. Reitsma, D. G. Altman, and K. G. M. Moons, “Transparent reporting of a multivariable prediction model for individual prognosis or diagnosis (TRIPOD): the TRIPOD statement,” Ann. Intern. Med., vol. 162, no. 1, pp. 55–63, Jan. 2015, doi: 10.7326/M14-0697.

[11] E. W. Steyerberg and Y. Vergouwe, “Towards better clinical prediction models: seven steps for development and an ABCD for validation,” Eur. Heart J., vol. 35, no. 29, pp. 1925–1931, Aug. 2014, doi: 10.1093/eurheartj/ehu207.

[12] Streamlit, “Streamlit documentation,” 2026. [Online]. Available: https://docs.streamlit.io/ (accessed Nov. 28, 2026).

[13] Mozilla, “Window: localStorage property,” MDN Web Docs. [Online]. Available: https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage (accessed Nov. 28, 2026).

[14] W3C, Web Content Accessibility Guidelines (WCAG) 2.2, W3C Recommendation, Oct. 2023. [Online]. Available: https://www.w3.org/TR/WCAG22/

[15] Vercel, “Project configuration,” Vercel Docs. [Online]. Available: https://vercel.com/docs/project-configuration (accessed Nov. 28, 2026).

[16] National Institute of Standards and Technology, Artificial Intelligence Risk Management Framework (AI RMF 1.0), NIST AI 100-1, Gaithersburg, MD, USA, Jan. 2023, doi: 10.6028/NIST.AI.100-1.
<!-- REFERENCES:END -->
