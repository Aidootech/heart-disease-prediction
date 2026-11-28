<!-- TITLEPAGE:START -->
# CardioCare: Design and Implementation of a Machine Learning-Based Heart Disease Prediction System

**A project report submitted in partial fulfilment of the requirements for the award of [DEGREE / PROGRAMME]**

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

# DECLARATION

I, **[STUDENT FULL NAME]**, hereby declare that this project report entitled **“CardioCare: Design and Implementation of a Machine Learning-Based Heart Disease Prediction System”** is my own original work, except where acknowledgements and references are made to the work of others. I further declare that this work has not been submitted, in whole or in part, for the award of any other degree or qualification at this or any other institution.

I understand that the institution may take disciplinary action if this declaration is later found to be untrue.

Signed: ........................................................

**[STUDENT FULL NAME]**

Date: ........................................................

<!-- PAGEBREAK -->

# DEDICATION

*[This section is optional. Insert a personal dedication here, or remove the section if the institution does not require it.]*

<!-- PAGEBREAK -->

# ACKNOWLEDGEMENT

I express my sincere gratitude to my supervisor, **[SUPERVISOR NAME AND TITLE]**, for the guidance, technical advice and constructive criticism provided throughout this project. I am grateful to **[INSTITUTION NAME]** and the **[DEPARTMENT NAME]** for the academic environment and resources that made the work possible.

I thank **[NAMES OF LECTURERS / REVIEWERS / COLLEAGUES]** for their comments on the system design and the presentation of the results. I also acknowledge the developers and maintainers of the open-source libraries used in this project, particularly scikit-learn, pandas, NumPy, Joblib and Streamlit, whose documentation and tooling supported the implementation.

Finally, I thank **[FAMILY / SPONSOR / OTHER ACKNOWLEDGEMENTS]** for their support during the project.

Any errors or omissions remain my own.

<!-- PAGEBREAK -->

# ABSTRACT

Cardiovascular diseases are the leading cause of death globally, and the early identification of people at elevated risk remains an important public-health objective. This project designed, implemented and evaluated CardioCare, a machine-learning-based heart-disease prediction system that combines a reproducible modelling workflow with two working software editions. The study used the supplied `hospital_synthetic_dataset.xlsx`, a synthetic hospital export containing 500 records, ten input features and a binary `heart_disease` target (266 positive and 234 negative cases). Four classifiers were trained under an identical leakage-safe protocol: logistic regression, decision tree, random forest and support vector machine. Numerical features were standardised and categorical features one-hot encoded inside a scikit-learn pipeline, and every model was assessed with five-fold stratified cross-validation on a 400-record training partition and a single evaluation on an untouched 100-record test partition. Logistic regression was selected by the pre-specified criterion of mean cross-validated F1-score (0.6137). On the held-out test set it achieved accuracy 0.560, precision 0.562, recall 0.774, F1-score 0.651 and ROC-AUC 0.505. All four models showed discrimination close to chance, which reflects the weak feature–target signal in the synthetic sample rather than evidence of clinical utility. The software contribution comprises a static web edition with a stateless Node.js prediction API that replays the trained pipelines in JavaScript, and a local Streamlit edition that loads the saved Joblib pipelines directly. JavaScript and scikit-learn predictions agreed to a maximum absolute difference of 5.033 × 10⁻¹³ across all 500 records, with no label mismatches. The system also provides dataset and model transparency pages, a direct prediction form, an eight-stage guided assessment with measurement provenance, browser-local history and export, and explicit non-diagnostic communication. The project demonstrates a complete and honest pipeline from data examination to deployed-style inference, while also documenting that the model is not clinically validated and must not be used for diagnosis or treatment decisions.

**Keywords:** heart disease; machine learning; logistic regression; random forest; support vector machine; model evaluation; cross-validation; clinical decision support; reproducibility; Streamlit; serverless inference

<!-- PAGEBREAK -->

# TABLE OF CONTENTS

<!-- TOC:START -->
<!-- TOC:END -->

<!-- PAGEBREAK -->

# LIST OF FIGURES

<!-- LOF:START -->
<!-- LOF:END -->

<!-- PAGEBREAK -->

# LIST OF TABLES

<!-- LOT:START -->
<!-- LOT:END -->

<!-- PAGEBREAK -->

# LIST OF ABBREVIATIONS

| Abbreviation | Meaning |
| --- | --- |
| API | Application Programming Interface |
| AUC | Area Under the Curve |
| BMI | Body Mass Index |
| CI | Confidence Interval |
| CORS | Cross-Origin Resource Sharing |
| CSP | Content Security Policy |
| CSV | Comma-Separated Values |
| CV | Cross-Validation |
| DT | Decision Tree |
| F1 | Harmonic mean of precision and recall |
| FN | False Negative |
| FP | False Positive |
| HSTS | HTTP Strict Transport Security |
| IEEE | Institute of Electrical and Electronics Engineers |
| JSON | JavaScript Object Notation |
| LR | Logistic Regression |
| ML | Machine Learning |
| PHI | Protected Health Information |
| RF | Random Forest |
| ROC | Receiver Operating Characteristic |
| SD | Standard Deviation |
| SVM | Support Vector Machine |
| TN | True Negative |
| TP | True Positive |
| TRIPOD | Transparent Reporting of a multivariable prediction model for Individual Prognosis Or Diagnosis |
| UAT | User Acceptance Testing |
| UI | User Interface |
| WCAG | Web Content Accessibility Guidelines |
| WHO | World Health Organization |

<!-- PAGEBREAK -->
