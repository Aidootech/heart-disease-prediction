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
- **CHAPTER ONE: INTRODUCTION**
  - 1.1 Background of the Study
  - 1.2 Problem Statement
  - 1.3 Aim of the Project
  - 1.4 Specific Objectives
  - 1.5 Scope of the Project
  - 1.6 Significance of the Project
  - 1.7 Limitations of the Project
  - 1.8 Organisation of the Report
- **CHAPTER TWO: LITERATURE REVIEW**
  - 2.1 Overview of Heart Disease
  - 2.2 Machine Learning in Healthcare
  - 2.3 Supervised Learning
  - 2.4 Classification
  - 2.5 Relevant Machine-Learning Algorithms
  - 2.6 Model Evaluation Techniques
  - 2.7 Related Studies
  - 2.8 Research Gap
  - 2.9 Conceptual and Theoretical Foundation
- **CHAPTER THREE: RESEARCH METHODOLOGY AND MACHINE-LEARNING DEVELOPMENT**
  - 3.1 Research and Development Approach
  - 3.2 Dataset Description
  - 3.3 Dataset Characteristics
  - 3.4 Data Preprocessing
  - 3.5 Feature Description
  - 3.6 Target Variable
  - 3.7 Training and Testing Data
  - 3.8 Machine-Learning Models
  - 3.9 Model Training Process
  - 3.10 Model Selection
  - 3.11 Model Persistence
- **CHAPTER FOUR: SYSTEM ANALYSIS, DESIGN AND IMPLEMENTATION**
  - 4.1 System Overview
  - 4.2 System Requirements
  - 4.3 System Architecture
  - 4.4 Technologies Used
  - 4.5 System Design
  - 4.6 User Interface Design
  - 4.7 System Implementation
  - 4.8 Guided Assessment
  - 4.9 Prediction Workflow
  - 4.10 Security and Privacy Considerations
- **CHAPTER FIVE: SYSTEM TESTING, MODEL EVALUATION AND DEPLOYMENT**
  - 5.1 Software Testing Strategy
  - 5.2 Functional Testing
  - 5.3 API Testing
  - 5.4 Model Evaluation
  - 5.5 Confusion Matrix Analysis
  - 5.6 Comparative Model Analysis
  - 5.7 Python and JavaScript Inference Consistency
  - 5.8 Deployment and Execution
  - 5.9 Installation and Execution Requirements
  - 5.10 Deployment Limitations
- **CHAPTER SIX: DISCUSSION, CONCLUSION AND RECOMMENDATIONS**
  - 6.1 Discussion of Findings
  - 6.2 Project Achievements
  - 6.3 Limitations
  - 6.4 Conclusion
  - 6.5 Recommendations
- **REFERENCES**
<!-- TOC:END -->

<!-- PAGEBREAK -->

# LIST OF FIGURES

<!-- LOF:START -->
- **Figure 1.** Machine-learning development workflow implemented in the project, from dataset loading to the publication of artifacts for the web and Streamlit editions.
- **Figure 2.** Distribution of the binary target variable in the 500-record dataset (234 negative, 266 positive).
- **Figure 3.** CardioCare system architecture, showing the offline training path, persisted artifacts, web edition, serverless API, browser storage and local Streamlit edition.
- **Figure 4.** Prediction workflow in the web edition, from user input and validation to serverless inference and result rendering.
- **Figure 5.** Authentication screen with local sign-in, account creation and the academic and privacy notice.
- **Figure 6.** Dashboard for the signed-in local account, showing cohort KPIs, mean vitals, cross-validated model performance and cohort composition.
- **Figure 7.** Dataset page showing the 500-record synthetic cohort, class distribution, disease rate by sex and data-quality indicators.
- **Figure 8.** Models page (upper section) showing the model comparison, ROC curves, confusion matrix and algorithm cards. Cropped from the full-page screenshot for legibility.
- **Figure 9.** Direct prediction result (upper section) showing the model classification, model output score, patient-specific contributions, rule-based flags and cross-model comparison. Cropped from the full-page screenshot.
- **Figure 10.** Guided assessment, stage 4: blood-pressure source and reading, with measurement guidance and the self-measured label.
- **Figure 11.** Guided assessment, stage 8: review of entered values and their sources, with an unverified-measurement warning and acknowledgement requirement.
- **Figure 12.** Result after a guided assessment, showing the health-information notice, model classification and model output score. Cropped from the full-page screenshot.
- **Figure 13.** Prediction history for the local account, with two saved assessments, export controls and per-record actions.
- **Figure 14.** Profile page for the local account, showing editable details, storage statistics and the privacy notice.
- **Figure 15.** Held-out accuracy, precision, recall and positive-class F1 for the four classifiers at the 0.50 threshold.
- **Figure 16.** Receiver operating characteristic curves for the four classifiers on the held-out test partition, with the chance diagonal.
- **Figure 17.** Held-out confusion matrices for the four classifiers at the 0.50 threshold, with specificity and ROC-AUC annotated.
<!-- LOF:END -->

<!-- PAGEBREAK -->

# LIST OF TABLES

<!-- LOT:START -->
- **Table 1.** Selected related studies and their relevance to CardioCare.
- **Table 2.** Class distribution in the full dataset and in the stratified training and test partitions.
- **Table 3.** Descriptive statistics of the numerical features (n = 500).
- **Table 4.** Preprocessing and data-handling steps implemented in the project.
- **Table 5.** Feature definitions, types, roles and observed values.
- **Table 6.** Training and test partition sizes and class composition.
- **Table 7.** Implemented classifiers and their configurations.
- **Table 8.** Five-fold stratified cross-validation results on the 400-record training partition (mean ± standard deviation).
- **Table 9.** Implemented functional requirements.
- **Table 10.** Non-functional requirements and implementation status.
- **Table 11.** Technology stack and implementation roles.
- **Table 12.** Proposed functional test-case template for future execution (not a record of completed tests).
- **Table 13.** API behaviour and error contract.
- **Table 14.** Held-out test performance at the 0.50 decision threshold (n = 100).
- **Table 15.** Confusion-matrix counts and derived measures at the 0.50 threshold.
- **Table 16.** Verification activities and observed results (28 November 2026).
- **Table 17.** Deployment status summary.
- **Table 18.** Objectives and supporting evidence.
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

# CHAPTER ONE: INTRODUCTION

## 1.1 Background of the Study

Cardiovascular diseases (CVDs) are a group of disorders of the heart and blood vessels, including coronary heart disease, cerebrovascular disease, peripheral arterial disease, rheumatic heart disease, congenital heart disease and venous thromboembolism. The World Health Organization reports that CVDs are the leading cause of death globally, accounting for an estimated 19.8 million deaths in 2022, approximately 32% of all global deaths, with 85% of those deaths attributable to heart attack and stroke [1]. More than three quarters of CVD deaths occur in low- and middle-income countries, where access to early detection and continuous care is often limited [1].

The WHO fact sheet identifies unhealthy diet, physical inactivity, tobacco use and harmful use of alcohol as the most important behavioural risk factors, with raised blood pressure, raised blood glucose, raised blood lipids and overweight or obesity acting as measurable intermediate risk factors [1]. Many of these variables can be collected in primary care without specialised equipment. This creates a practical opportunity for computational methods that examine several risk factors together rather than relying on a single measurement. It also creates a responsibility: a model that estimates risk from routinely collected variables must be developed, evaluated and presented with a clear account of its limitations.

Machine learning (ML) has become a widely investigated approach to prediction in medicine. Rajkomar, Dean and Kohane describe ML as a family of methods that learn patterns from data in order to make predictions, and they emphasise that clinical usefulness depends on data quality, problem formulation, validation and integration into care processes rather than on algorithmic novelty alone [2]. A systematic review and meta-analysis of 103 cohorts covering 3,377,318 individuals reported pooled areas under the curve of 0.88 for boosting algorithms and 0.93 for custom-built algorithms in the prediction of coronary artery disease, with comparably high pooled values for stroke and heart failure in some algorithm subgroups [3]. Such results indicate the potential of ML, but they also illustrate why external validation and transparent reporting are essential: pooled estimates from heterogeneous cohorts do not establish that a model will generalise to a new hospital, population or data-collection process.

Studies using routine clinical data have shown that ML can produce cardiovascular risk estimates that are comparable with, or modestly better than, established risk equations. Weng and colleagues applied four ML algorithms to routinely collected primary-care data and evaluated discrimination and calibration against a conventional risk model, concluding that ML merits further investigation but requires careful validation before clinical adoption [4]. At the same time, research on algorithmic bias has shown that prediction systems can encode inappropriate proxies. Obermeyer and colleagues found that a widely used commercial algorithm, which used health-care expenditure as a proxy for need, substantially underestimated the illness burden of Black patients and would have increased the proportion of Black patients receiving additional help only modestly if the target variable had been corrected [5]. These findings frame the central concern of the present project: a prediction system is not merely a classifier; it is a socio-technical artefact whose variables, thresholds, interface and claims all require scrutiny.

The motivation for CardioCare arose from the gap between a trained model and a usable, honestly presented prediction system. Many student and research projects stop at a notebook that reports a single accuracy value. Such work rarely demonstrates how the model behaves on a held-out sample, how preprocessing is kept free of leakage, how the model is persisted and replayed in a different runtime, how input provenance is captured, or how uncertainty and non-diagnostic status are communicated to a user. CardioCare was therefore conceived as an end-to-end system: a reproducible training pipeline, four classifiers trained under one protocol, a transparent evaluation layer, a serverless web edition and a local Streamlit edition, all sharing the same verified artifacts. The project deliberately reports weak discrimination on its synthetic sample because the purpose is to demonstrate a sound workflow and an honest evidence chain, not to assert clinical effectiveness.

## 1.2 Problem Statement

Assessing heart-disease risk requires the integration of demographic characteristics, physiological measurements, lifestyle exposure and medical history. In routine practice, a clinician combines these factors with examination findings, laboratory results and judgement. When the number of factors increases, informal integration becomes harder to reproduce, and different assessors may weight the same information differently. A machine-learning classifier offers a systematic way to combine a fixed set of variables, but only if the data, preprocessing, decision rule and evaluation protocol are specified and preserved.

Three problems motivated this project. First, the relationship between common risk factors and a binary heart-disease label is not known in advance, and it may be weak in a small or synthetic sample. A credible system must therefore measure performance rather than assume it, and it must report discrimination, threshold-dependent classification performance and error patterns together. Second, a model that exists only as a Python object in a notebook is difficult to inspect, reproduce or use. Persisting the complete preprocessing-and-classifier pipeline, recording the environment and exporting the same arithmetic to a second runtime are necessary engineering steps if the model is to be integrated into an application. Third, prediction interfaces often present a score without explaining its basis, without distinguishing a model output from a calibrated clinical probability, and without recording whether the inputs were professionally measured or self-reported. Such presentation can encourage over-interpretation.

The problem addressed by CardioCare is therefore twofold. Substantively, the project examines whether four standard supervised classifiers can estimate a binary heart-disease label from ten tabular risk factors, and it quantifies their performance on a held-out partition of the supplied dataset. Technically, the project investigates how such classifiers can be embedded in a reproducible, inspectable and usable software system that presents model outputs as experimental classifications rather than diagnoses.

It is necessary to distinguish three concepts that are sometimes conflated. Clinical diagnosis is a determination made by a qualified professional using history, examination, investigations and clinical reasoning. Risk assessment is an estimate of the probability of a future event or of the presence of a condition, usually produced by a validated model and used alongside clinical judgement. Experimental machine-learning classification is the output of a statistical model trained on a particular dataset, evaluated on a particular sample and valid only within the assumptions of that design. CardioCare implements the third category. Its outputs are described as model classifications and model-estimated scores, and the application states repeatedly that it is not a medical device and does not replace a healthcare professional. The synthetic dataset and the near-chance discrimination reported in Chapter Five reinforce this position: the system is a demonstration of method and software engineering, not a clinical instrument.

## 1.3 Aim of the Project

The aim of the project was to design, implement and evaluate CardioCare, a machine-learning-based heart-disease prediction system that trains and compares several supervised classifiers on a structured risk-factor dataset, selects a model using a pre-specified validation criterion, and exposes the complete workflow through a web application and a local analytical application with appropriate transparency and non-diagnostic communication.

## 1.4 Specific Objectives

The objectives below were derived from the implemented system and are each linked to verifiable evidence in later chapters.

1. **To examine and characterise the supplied heart-disease dataset.** This objective required verifying the number of records and features, the data types, the target distribution, missing values, duplicate records, category levels, observed ranges and basic associations, without substituting or generating data.
2. **To construct a leakage-safe preprocessing and training pipeline for multiple classifiers.** This objective required fitting numerical scaling and categorical encoding inside each training fold, training logistic regression, decision tree, random forest and support vector machine models under an identical protocol, and persisting the fitted pipelines.
3. **To evaluate and compare the classifiers using appropriate metrics and a pre-specified selection rule.** This objective required five-fold stratified cross-validation on the training partition, a single held-out test evaluation, and reporting of accuracy, precision, recall, F1-score, specificity, ROC-AUC and confusion matrices.
4. **To implement a web-based prediction system with a stateless inference service.** This objective required a browser interface for entering the ten model features, a serverless endpoint that validates requests, and a JavaScript inference engine that reproduces the trained pipelines without retraining.
5. **To implement a second, analytical application for dataset and model inspection.** This objective required a Streamlit edition that loads the saved Joblib pipelines and provides dashboard, dataset, training, evaluation, prediction and project-information pages.
6. **To provide transparent model communication, measurement provenance and appropriate safeguards.** This objective required dataset and model pages, patient-specific or global explanations according to model type, rule-based input flags presented separately from model attribution, a guided assessment that records measurement source and verification, explicit non-diagnostic notices, and browser-local history with export and deletion.
7. **To verify numerical consistency between the Python and JavaScript inference paths and to document the system's limitations.** This objective required replaying all exported pipelines over all 500 records and comparing scores and labels with the scikit-learn reference, together with an honest account of dataset, validation, security and deployment constraints.

All seven objectives were implemented to the extent described in this report. The evaluation results are weak, but the objectives concern the design, implementation and assessment of the system rather than the achievement of a particular performance threshold.

## 1.5 Scope of the Project

The scope of the project is defined by the dataset, the prediction task, the models, the software editions and the intended use.

**Dataset scope.** The system uses the single workbook `hospital_synthetic_dataset.xlsx` supplied with the project. It contains 500 records and eleven columns: ten input features (`age`, `sex`, `blood_pressure`, `cholesterol`, `bmi`, `smoker`, `diabetes`, `physical_activity`, `family_history`, `stress_level`) and one binary target (`heart_disease`). The workbook is treated as a synthetic hospital export. It is not linked to an electronic health record, and no external, publicly available or institutionally governed clinical dataset was used.

**Prediction task.** The task is binary classification at the patient-record level. The positive class represents the recorded `heart_disease` label. The model output is a score in the interval [0, 1] and a classification produced by applying a fixed threshold of 0.50. The score is not calibrated and is not interpreted as an individual's clinical probability.

**Model scope.** Four algorithms are implemented: logistic regression, a single decision tree, a random forest and a support vector machine with a radial basis function kernel. All four use the same ten features, the same preprocessing structure and the same decision threshold. The project does not implement deep learning, gradient boosting, feature selection by wrapper methods, hyperparameter search, stacking or survival modelling.

**Software scope.** Two editions are provided. The web edition is a static HTML, CSS and vanilla JavaScript application with a Node.js serverless prediction endpoint; it includes a browser-local account layer, a dashboard, dataset and model inspection, a direct prediction form, an eight-stage guided assessment, per-user prediction history and a profile page. The Streamlit edition is a local Python application with six pages: dashboard, dataset overview, model training, model evaluation, prediction and about. The editions share the same model artifacts but differ in authentication, history and assessment features.

**Intended users.** The intended users are students, researchers and technical reviewers who wish to examine a complete applied machine-learning workflow, and clinicians or health-informatics practitioners who wish to inspect how model outputs and uncertainty are communicated in a prototype. The system is not intended for patients to self-diagnose, for triage, for treatment selection or for any operational clinical decision.

**Out of scope.** The project does not provide diagnosis, treatment advice, medication recommendations, prospective clinical validation, calibration analysis, subgroup fairness auditing, regulatory approval, integration with hospital systems, real-time monitoring, medical-image analysis, electrocardiogram interpretation or longitudinal risk tracking. It does not store patient records on a server and does not implement server-enforced authentication or authorisation.

## 1.6 Significance of the Project

The project has academic, technical, educational and research significance.

**Academic significance.** The work demonstrates how a machine-learning study can be reported as an evidence chain rather than a headline metric. Dataset characteristics, split strategy, cross-validation, model selection, held-out evaluation and error analysis are connected explicitly. The weak results are retained and interpreted, which is consistent with the principle that prediction-model reports should describe how the model was developed, how it performed and for whom it is intended [6], [7].

**Technical significance.** The dual-runtime design addresses a practical deployment problem. Streamlit requires a long-running Python process, whereas the web edition runs on a serverless platform that cannot host the full scientific Python stack within its size and execution constraints. Exporting the fitted pipelines to a compact arithmetic representation and replaying them in dependency-free JavaScript demonstrates a reproducible path from a Python model to a lightweight inference service. The parity check over all 500 records provides stronger evidence than a small set of spot checks.

**Educational significance.** The interface makes model behaviour inspectable. Users can view the class distribution, descriptive statistics, correlation structure, cross-validated results, confusion matrices, ROC curves and per-model characteristics. The prediction screen separates the model score from rule-based input flags and explains whether an explanation is patient-specific or global. The guided assessment records whether blood pressure and cholesterol were professionally measured, self-measured or self-reported, and it requires acknowledgement before scoring unverified values. These design choices illustrate how uncertainty and provenance can be communicated without implying diagnostic authority.

**Research significance.** The project provides a reproducible baseline for the supplied dataset and a documented negative result: a 500-record synthetic sample with very weak associations does not support clinically meaningful discrimination. This is useful for teaching, for replication and for discussions about dataset quality. It also provides a concrete example of why synthetic data should not be treated as a substitute for representative clinical data.

## 1.7 Limitations of the Project

The principal limitations are summarised here and examined in detail in Section 6.3.

- **Synthetic and small dataset.** The workbook contains 500 records generated for academic use. Its feature–target associations are very weak: the largest absolute Pearson correlation between a numeric feature and the target is 0.067, and the largest between any two numeric features is 0.063. The data therefore cannot support a clinically useful classifier.
- **Near-chance predictive performance.** All held-out ROC-AUC values are close to 0.50, and the selected model's test ROC-AUC is 0.505. Accuracy, precision, recall and F1 vary with the threshold and do not establish discriminative ability.
- **No external validation or calibration.** The model has not been tested on another cohort, has not been calibrated, and has not been subjected to decision-curve or subgroup analysis. The reported scores are model outputs, not clinical probabilities.
- **No clinical or regulatory review.** The system has not been reviewed as a medical device and has no clinical approval, ethics clearance for patient data or regulatory certification.
- **Client-side authentication.** Web accounts, sessions and history are stored in browser storage. Passwords are salted and hashed with PBKDF2-SHA-256, but the account layer is not a security boundary because anyone with access to the browser profile can modify local storage.
- **No server-side patient storage.** The prediction API is stateless and does not save submitted values. This is a privacy-conscious design choice, but it also means there is no audit trail, no multi-device history and no clinical record integration.
- **Edition differences.** The Streamlit edition does not implement authentication, history or the guided assessment, and it does not capture measurement source. The web edition implements these features but depends on browser storage.
- **Deployment configuration drift.** A public Vercel deployment is referenced in the project README and was reachable during verification. The production alias was refreshed after the clinical-safety revisions and now serves the current interface and API labels. However, the deployment still uses the legacy `builds` configuration, and the custom security headers defined in `vercel.json` were not applied. The deployment is therefore current in content but not fully hardened.
- **Documentation drift.** Some project documentation retains earlier hyperparameter values and an earlier model-selection description. The authoritative values are those in the training code and `artifacts/metadata.json`, which are used throughout this report.

## 1.8 Organisation of the Report

The report is organised into six chapters.

**Chapter One** introduces the background, problem, aim, objectives, scope, significance, limitations and structure of the project.

**Chapter Two** reviews the relevant literature and technical concepts. It covers heart disease and its risk factors, machine learning in healthcare, supervised learning and binary classification, the four implemented algorithms, evaluation metrics, related studies, the research gap and the conceptual foundation of the system.

**Chapter Three** documents the research methodology and machine-learning development. It describes the actual workflow, the dataset and its characteristics, preprocessing, feature definitions, target formulation, train–test partitioning, model configurations, training, selection and persistence.

**Chapter Four** presents system analysis, design and implementation. It covers requirements, architecture, technologies, design artefacts, the user interface, the guided assessment, the prediction workflow, implementation details and security and privacy considerations.

**Chapter Five** presents testing, model evaluation and deployment. It distinguishes the tests that were actually conducted from tests that were not, reports the held-out and cross-validated results, analyses confusion matrices, compares the models, documents Python–JavaScript parity, and describes local execution and the deployment arrangement.

**Chapter Six** discusses the findings, relates achievements to objectives, examines limitations, concludes and offers recommendations. The report ends with an IEEE-style reference list.

<!-- PAGEBREAK -->

# CHAPTER TWO: LITERATURE REVIEW

## 2.1 Overview of Heart Disease

Cardiovascular disease is an umbrella term for disorders of the heart and blood vessels. Coronary heart disease affects the vessels that supply the heart muscle; cerebrovascular disease affects the vessels that supply the brain; peripheral arterial disease affects the limbs; and other forms include rheumatic heart disease, congenital heart disease, deep vein thrombosis and pulmonary embolism [1]. Acute events such as myocardial infarction and stroke usually result from a blockage that prevents blood from reaching the heart or brain, most commonly through the build-up of fatty deposits on the inner walls of blood vessels [1].

The principal behavioural risk factors are unhealthy diet, physical inactivity, tobacco use and harmful use of alcohol. These behaviours manifest as measurable intermediate risk factors: raised blood pressure, raised blood glucose, raised blood lipids and overweight or obesity. The WHO also identifies air pollution as an important environmental risk factor and notes that poverty, stress and hereditary factors contribute to the underlying determinants of CVDs [1]. The fact that several of these variables can be measured in primary care is what makes tabular risk-factor datasets suitable for statistical modelling.

The dataset used in this project reflects this conventional risk-factor structure. It records age, sex, systolic blood pressure, total cholesterol, body mass index, smoking status, diabetes status, physical activity, family history and stress level. These variables do not capture the full clinical picture: they omit symptoms, electrocardiographic findings, cardiac imaging, kidney function, inflammatory markers, medication adherence and many social determinants. A model trained on them can therefore, at best, estimate an association between a limited risk-factor profile and a recorded label. It cannot diagnose an individual.

## 2.2 Machine Learning in Healthcare

Machine learning is the study of algorithms that improve their performance on a task through experience, typically by fitting a parameterised model to data. In healthcare, ML has been applied to diagnosis from images, risk prediction from structured records, early warning of deterioration, drug discovery, operational scheduling and patient stratification. Rajkomar, Dean and Kohane group the principal applications into diagnosis, prognosis and treatment, and emphasise that the value of a model depends on the availability of representative data, a clearly defined prediction target, appropriate validation and a plan for clinical integration [2].

Two features distinguish healthcare applications from many other ML domains. First, the consequences of error are asymmetric and consequential: a false negative may delay care, while a false positive may cause anxiety, unnecessary testing or overtreatment. Second, the data are often observational rather than experimental. A model may learn associations produced by clinical practice rather than causal relationships. Obermeyer and colleagues demonstrated this problem in a commercial population-health algorithm that used health-care costs as a proxy for clinical need; because less was spent on Black patients with the same level of illness, the algorithm systematically underestimated their need [5]. The lesson is not that ML is inherently biased, but that the choice of target variable and the provenance of labels require explicit justification.

The evidence base for ML in cardiovascular prediction is substantial but heterogeneous. A meta-analysis of 103 cohorts with 3,377,318 individuals reported pooled areas under the curve of 0.88 for boosting algorithms and 0.93 for custom-built algorithms in coronary artery disease prediction, and 0.92 for support vector machines in stroke prediction [3]. These pooled values are high, but they aggregate studies with different populations, outcome definitions, feature sets and validation procedures. They therefore indicate potential rather than guarantee transportability. Weng and colleagues provided a more controlled comparison in a single large primary-care cohort: using 378,256 patients and 24,970 incident cardiovascular events, they compared random forest, logistic regression, gradient boosting and neural networks with an established risk equation. The established equation achieved an AUC of 0.728, while the ML models achieved 0.745 to 0.764, with neural networks highest [4]. The improvement was statistically significant but modest, and the authors noted the need for further validation in other populations.

For the present project, the literature supports three conclusions. First, logistic regression remains a strong and interpretable baseline for tabular binary classification. Second, more complex models do not automatically outperform simpler ones, particularly when the sample is small and the signal is weak. Third, reporting only a single aggregate metric is insufficient; discrimination, threshold-dependent performance, calibration and the intended use must be considered together [6], [7].

## 2.3 Supervised Learning

Supervised learning is the branch of ML in which a model is fitted to labelled examples. Given a training set of input–output pairs (xᵢ, yᵢ), the learner searches for a function f that maps inputs to outputs and generalises to unseen examples. In this project, xᵢ is a ten-dimensional vector of risk factors and yᵢ ∈ {0, 1} is the recorded heart-disease label.

The supervised workflow has several stages: problem formulation, data collection and cleaning, feature construction, splitting into training and evaluation partitions, model fitting, hyperparameter selection, performance estimation and deployment. Each stage introduces assumptions. If preprocessing is fitted on the full dataset before splitting, information from the test set leaks into training and the reported performance is optimistic. If hyperparameters are tuned on the test set, the test set ceases to be an independent estimate. If the training and test partitions differ in class balance, aggregate metrics may conceal important differences. For these reasons, the project fixes the split before training, places preprocessing inside a pipeline, uses stratified sampling and reserves the test partition for a single final evaluation.

Supervised learning is not the only paradigm relevant to healthcare. Unsupervised methods can identify clusters or latent structure, semi-supervised methods can exploit unlabelled records, and reinforcement learning can optimise sequential decisions. These are outside the scope of CardioCare, which is deliberately restricted to supervised binary classification so that the evidence chain remains tractable.

## 2.4 Classification

Classification is the task of assigning an input to one of a finite set of categories. In binary classification, the categories are conventionally labelled 0 (negative) and 1 (positive). A probabilistic classifier produces an estimate p(y = 1 | x), and a decision rule converts that estimate into a class label. The rule is usually a threshold τ: the prediction is positive when p ≥ τ.

The threshold is a design choice, not an intrinsic property of the model. Lowering the threshold increases sensitivity but also increases false positives; raising it does the opposite. Consequently, a classifier does not have a single accuracy, precision or recall. It has a family of operating points, and the metrics reported for one threshold may not describe behaviour at another. CardioCare fixes τ = 0.50 for every model and for both evaluation and live prediction, so that the reported test metrics and the application's classifications share the same rule. This consistency is important: if the evaluation used one threshold and the interface another, the displayed behaviour would not correspond to the published evidence.

Binary classification also requires attention to class imbalance. The dataset is only mildly imbalanced (53.2% positive, 46.8% negative), so accuracy is not grossly misleading, but precision and recall still describe different aspects of performance. A model that predicts every case as positive achieves recall 1.000 and specificity 0.000; its accuracy equals the prevalence. The support vector machine in this project behaves in exactly that way on the test partition, which illustrates why a single metric can be deceptive.

## 2.5 Relevant Machine-Learning Algorithms

Four algorithms were selected because they represent distinct model families and because scikit-learn provides stable, well-documented implementations [8]. The selection is intentionally conventional: the project compares a linear model, a single tree, a bagged ensemble and a kernel method, rather than pursuing maximum predictive performance.

### 2.5.1 Logistic Regression

Logistic regression models the log-odds of the positive class as a linear function of the input features [9]. For a feature vector x and coefficients β, the model is:

*Eq. (2.1):* p(y = 1 | x) = 1 / (1 + exp(−(β0 + β1x1 + β2x2 + ... + βpxp)))

The coefficients are estimated by maximising the log-likelihood of the observed labels, usually with regularisation to control overfitting. In scikit-learn, the strength of L2 regularisation is controlled by the inverse regularisation parameter C; the project uses C = 1.0, the LBFGS solver and a maximum of 2,000 iterations. Numerical features are standardised before fitting, so the magnitude of a coefficient reflects the effect of a one-standard-deviation change in that feature, conditional on the other features.

The strengths of logistic regression are interpretability, computational efficiency and a well-understood statistical foundation. A fitted model yields additive contributions: for a given patient, the product of each standardised feature value and its coefficient indicates how that feature pushes the log-odds up or down. CardioCare uses these patient-specific contributions on the prediction screen. The main weakness is the assumption of a linear relationship on the log-odds scale; interactions and non-linear effects must be specified manually. In a small dataset with weak associations, regularisation also shrinks coefficients towards zero, which further limits discrimination.

### 2.5.2 Decision Tree

A decision tree recursively partitions the feature space into rectangular regions. At each internal node, the algorithm selects a feature and a threshold that maximally reduce impurity, and it sends each observation to the left or right child. Common impurity criteria are Gini impurity and entropy. For a node with class proportions p₀ and p₁, Gini impurity is:

*Eq. (2.2):* Gini = 1 − (p0² + p1²)

The tree grows until a stopping criterion is met, such as a maximum depth or a minimum number of samples per leaf. CardioCare uses `max_depth = 5` and `min_samples_leaf = 8`. These settings limit the complexity of the tree and reduce, but do not eliminate, overfitting.

Decision trees are attractive because their decision rules can be displayed and traced. They require little preprocessing and can capture non-linearities and interactions. However, a single tree is unstable: small changes in the training data can produce a different structure, and the learned thresholds may reflect idiosyncrasies of the sample. In this project, the tree achieves high specificity but very low recall, indicating that it rarely predicts the positive class at the 0.50 threshold. Its global feature importance describes the tree's overall reliance on features, not the reason for an individual prediction.

### 2.5.3 Random Forest

A random forest is an ensemble of decision trees [10]. Each tree is trained on a bootstrap sample of the training data, and at each split only a random subset of features is considered. The predictions of the trees are then aggregated, usually by averaging the predicted probabilities. For B trees with predicted probabilities p̂b(x), the forest estimate is:

*Eq. (2.3):* p̂(x) = (1 / B) Σ(b = 1 to B) p̂b(x)

The randomness decorrelates the trees and reduces variance relative to a single tree. The method can capture non-linear effects and interactions without manual specification, and it is relatively robust to irrelevant features. Its weaknesses are reduced interpretability, greater computational cost and a tendency to overfit in small samples if trees are deep. CardioCare uses 300 trees, `max_features = "sqrt"`, `min_samples_leaf = 2` and no maximum depth. The ensemble is therefore relatively flexible, but the limited sample and weak signal constrain what it can learn. Feature importance is computed globally and is not patient-specific.

### 2.5.4 Support Vector Machine

A support vector machine finds a decision boundary that maximises the margin between classes [11]. In the non-linear form used here, the input is mapped implicitly into a higher-dimensional space by a kernel function. The radial basis function kernel is:

*Eq. (2.4):* K(x, x′) = exp(−γ ‖x − x′‖²)

where γ controls the width of the kernel. CardioCare uses `kernel = "rbf"`, `C = 1.0` and `gamma = "scale"`. Because the application needs probabilities, the implementation enables Platt scaling (`probability = True`), which fits a logistic function to the decision scores.

SVMs can represent complex boundaries and often perform well when the number of features is moderate. They are, however, sensitive to feature scaling, costly to train on large samples and difficult to interpret. The fitted model does not provide additive per-patient contributions in the same way as logistic regression. CardioCare therefore shows the SVM's global feature reliance, or states that no supported per-patient explanation is available, rather than inventing an explanation. On the test partition, the SVM predicts every record as positive; its recall is 1.000, its specificity is 0.000 and its ROC-AUC is 0.412, which is below chance. This is a clear example of why recall must be interpreted alongside specificity.

## 2.6 Model Evaluation Techniques

### 2.6.1 Confusion Matrix and Threshold Metrics

For a binary classifier and a fixed threshold, the confusion matrix counts true positives (TP), true negatives (TN), false positives (FP) and false negatives (FN). From these counts, the following metrics are defined:

*Eq. (2.5):* Accuracy = (TP + TN) / (TP + TN + FP + FN)

*Eq. (2.6):* Precision = TP / (TP + FP)

*Eq. (2.7):* Recall (sensitivity) = TP / (TP + FN)

*Eq. (2.8):* Specificity = TN / (TN + FP)

*Eq. (2.9):* F1 = 2 × (Precision × Recall) / (Precision + Recall)

Accuracy summarises overall correctness but can conceal imbalance. Precision answers the question: among patients classified positive, what proportion are actually positive? Recall answers: among patients who are actually positive, what proportion were detected? Specificity answers the complementary question for the negative class. F1 is the harmonic mean of precision and recall and therefore emphasises performance on the positive class. Macro F1 averages the F1 score of both classes and gives each class equal weight:

*Eq. (2.10):* Macro F1 = (F1(negative) + F1(positive)) / 2

No single metric is universally appropriate. Chicco and Jurman argue that the Matthews correlation coefficient provides a more balanced summary of all four confusion-matrix cells, while F1 remains widely used and easier to communicate [12]. CardioCare reports accuracy, precision, recall, positive-class F1, macro F1, specificity and ROC-AUC, and it presents the confusion matrix so that readers can reconstruct the trade-offs.

### 2.6.2 Receiver Operating Characteristic and AUC

The receiver operating characteristic (ROC) curve plots the true positive rate (recall) against the false positive rate (1 − specificity) as the threshold varies across all possible values [13]. The area under the curve (AUC) has a useful probabilistic interpretation: it is the probability that a randomly selected positive case receives a higher score than a randomly selected negative case. An AUC of 0.50 corresponds to random ranking; 1.00 corresponds to perfect separation.

*Eq. (2.11):* ROC-AUC = P(score(x⁺) > score(x⁻))

AUC is threshold-independent, which makes it useful for comparing the ranking quality of models. It does not, however, describe calibration, and it can be optimistic when the positive class is rare. Saito and Rehmsmeier show that precision–recall curves can be more informative than ROC curves on imbalanced datasets [14]. In this project, the positive prevalence is 53.2%, so ROC-AUC is a reasonable summary, but it is reported alongside threshold metrics rather than instead of them.

### 2.6.3 Cross-Validation

A single train–test split can produce a performance estimate that depends heavily on which records happen to fall into the test set. k-fold cross-validation reduces this dependence by partitioning the training data into k folds, fitting the model k times and averaging the results. Stratified k-fold preserves the class proportions in each fold, which is important for binary outcomes.

*Eq. (2.12):* CV̄ = (1 / k) Σ(i = 1 to k) Metric(i)

CardioCare uses five-fold stratified cross-validation with shuffling and a fixed random seed (42) on the 400-record training partition. The mean cross-validated F1 score is the model-selection criterion. The standard deviation across folds is also recorded, because a high variance indicates that the estimate is unstable. Cross-validation is used only for selection; the 100-record test partition is evaluated once, after selection, and is never used to choose a model.

### 2.6.4 Calibration and Decision Analysis

Discrimination and calibration are different properties. A model can rank patients correctly while systematically overestimating or underestimating their risk. Calibration describes the agreement between predicted probabilities and observed frequencies, and it is often assessed with a calibration plot, calibration slope or Brier score [15]. Decision-curve analysis extends this by evaluating the net benefit of using a model across a range of threshold probabilities [16].

CardioCare does not perform a calibration study. Its scores are therefore described as model outputs rather than calibrated probabilities. The interface uses 0.35 and 0.65 as demonstration boundaries for presentation, and it states that these boundaries are not clinically validated risk categories. This distinction is essential: a score of 0.60 is not a claim that the patient has a 60% probability of disease. The omission of calibration analysis is a limitation of the project, not a property that can be inferred from the AUC.

## 2.7 Related Studies

Table 1 summarises the studies that most directly inform the project. The selection is deliberately small and focuses on peer-reviewed work that addresses cardiovascular risk prediction, ML in medicine, algorithmic bias or reporting standards.

*Table 1. Selected related studies and their relevance to CardioCare.*

| Study | Objective | Data and methods | Main finding | Relevance to CardioCare |
| --- | --- | --- | --- | --- |
| Weng et al. (2017) [4] | Test whether ML improves 10-year cardiovascular risk prediction using routine primary-care data | 378,256 UK primary-care patients; 24,970 events; random forest, logistic regression, gradient boosting and neural networks compared with an ACC/AHA risk equation | Baseline AUC 0.728; ML AUC 0.745–0.764, with neural networks highest; modest but statistically significant improvement | Demonstrates a rigorous comparison of conventional and ML models, and the importance of a large, representative cohort |
| Krittanawong et al. (2020) [3] | Summarise the predictive ability of ML algorithms for cardiovascular disease | Meta-analysis of 103 cohorts and 3,377,318 individuals; CAD, stroke, heart failure and arrhythmia outcomes | Pooled AUC 0.88 for boosting and 0.93 for custom algorithms in CAD; 0.92 for SVM in stroke | Shows the potential of ML while illustrating heterogeneity across studies and the need for external validation |
| Rajkomar et al. (2019) [2] | Review the application of ML to medicine | Narrative review of diagnosis, prognosis and treatment applications | Clinical value depends on data quality, problem formulation, validation and integration, not only algorithmic performance | Provides the conceptual frame for an end-to-end, evidence-based system rather than a model-only project |
| Obermeyer et al. (2019) [5] | Examine racial bias in a commercial population-health algorithm | Analysis of a widely used algorithm that used health-care costs as a proxy for need | At a given risk score, Black patients were substantially sicker; correcting the target variable would increase the proportion identified for additional help | Motivates explicit scrutiny of target variables, proxy labels and subgroup effects |
| Collins et al. (2015) [6] | Improve the transparency of prediction-model reports | TRIPOD statement derived from a systematic review and Delphi process | Reports should describe development, validation, participants, predictors, outcome, performance and intended use | Informs the structure of Chapters Three to Five and the reporting of limitations |

## 2.8 Research Gap

The literature contains many studies that report high predictive performance for cardiovascular disease, and many tutorials that demonstrate a classifier on a small tabular dataset. There is, however, a persistent gap between these two genres. Studies that report strong performance rarely expose the complete software path from data preparation to a usable interface, while tutorials that demonstrate an interface rarely provide a rigorous evaluation, a reproducible artifact chain or an honest account of failure.

CardioCare addresses a narrower gap. It provides an end-to-end, inspectable example in which the dataset, preprocessing, model configurations, cross-validation, test evaluation, persistence, JavaScript replay, interface behaviour and limitations are all documented and linked. It does not claim to resolve the general problems of clinical validation, calibration, fairness or deployment. On the contrary, its main finding is negative: the supplied synthetic sample does not contain enough signal for clinically meaningful discrimination. The contribution is therefore methodological and educational. It shows how a system can be built so that weak results are visible rather than hidden, and how a user interface can present model outputs without implying diagnostic authority.

A second gap concerns measurement provenance. Many prediction demonstrations accept a blood-pressure or cholesterol value without recording whether it was professionally measured, self-measured or self-reported. CardioCare's guided assessment captures this information, displays it at review, requires acknowledgement when values are unverified and carries the provenance into the result. The feature is application-level and not clinically validated, but it illustrates a design principle that is often missing from prototype systems.

## 2.9 Conceptual and Theoretical Foundation

The system rests on four theoretical commitments.

**Statistical learning.** The classifiers are empirical risk minimisers: they choose parameters that fit the training data while controlling complexity through regularisation, depth limits or margin maximisation [17], [18]. Generalisation is estimated by holding out data, and the estimate is only valid for the population and sampling process represented by that data.

**Probabilistic decision-making.** A model produces a score, and a threshold converts the score into a classification. The threshold reflects a trade-off between false positives and false negatives, not a property of the disease. The project fixes the threshold at 0.50 for transparency and reports the resulting confusion matrix.

**Evidence-based reporting.** Prediction-model studies should report how the model was developed, how it was validated and how it performed, with enough detail for replication [6]. The project therefore records the environment, the random seed, the split, the cross-validation folds, the hyperparameters, the confusion matrices and the ROC curves.

**Socio-technical safety.** A model is embedded in an interface, an organisation and a set of expectations. The interface must distinguish model output from diagnosis, state the limits of the evidence, capture the provenance of inputs and provide a route to professional care. This commitment is informed by critiques of algorithmic bias [5] and by the need for human oversight in clinical ML [2]. It is also reflected in the application's repeated non-diagnostic notices and in the separation between model attribution and rule-based input flags.

These commitments connect the machine-learning component to the software-engineering component. The model is not treated as a standalone object whose accuracy is the only measure of success. It is treated as one component of a system whose credibility depends on the traceability of its data, the validity of its evaluation and the honesty of its presentation.

<!-- PAGEBREAK -->

# CHAPTER THREE: RESEARCH METHODOLOGY AND MACHINE-LEARNING DEVELOPMENT

## 3.1 Research and Development Approach

The project followed a structured, iterative workflow that combined applied machine-learning research with software engineering. It did not adopt a formally named methodology such as CRISP-DM, and the report does not claim that it did. The actual workflow consisted of seven stages: dataset examination, data preparation, stratified partitioning, pipeline construction and cross-validation, model selection and held-out evaluation, artifact persistence and export, and application integration. Figure 1 summarises the sequence.

![Machine-learning development workflow](figures/ml_workflow.png)

*Figure 1. Machine-learning development workflow implemented in the project, from dataset loading to the publication of artifacts for the web and Streamlit editions.*

The workflow was iterative in two respects. First, the dataset profile informed the schema, the validation bounds and the interface labels. Second, the web edition required a second inference implementation in JavaScript, which in turn required an export format and a parity test. These feedback loops are characteristic of applied ML: the model is not produced in isolation and then handed to a separate software team; the requirements of the application shape how the model is packaged and verified.

The methodological principles that guided the work were:

- **Single source of truth.** The Excel workbook is the only data source. No synthetic rows, external datasets or imputed outcomes were introduced.
- **Leakage-safe preprocessing.** Scaling and encoding are part of each model pipeline and are fitted only on training data, including within each cross-validation fold.
- **Pre-specified evaluation.** The split, random seed, cross-validation strategy and selection metric are fixed in code before the final evaluation. The test partition is used once.
- **Reproducibility.** Every random operation uses `random_state = 42`, and the training environment is recorded in the metadata.
- **Traceability.** Metrics, confusion matrices, ROC points, hyperparameters and feature importance are written to a single metadata file from which the interfaces read.
- **Honest reporting.** Weak results are retained and interpreted. The interface describes scores as model outputs, not clinical probabilities.

The development environment recorded in `artifacts/metadata.json` was Python 3.15.1, scikit-learn 1.9.1 [19], pandas 3.1.0 [20], NumPy 2.5.4 [21] and Joblib 1.6.0. The recorded training run began at 2026-11-19T01:56:57Z and took 7.1 seconds for all four models, including cross-validation.

## 3.2 Dataset Description

The dataset is the file `hospital_synthetic_dataset.xlsx`, supplied with the project and read with the `openpyxl` engine. It contains 500 records and 11 columns: ten input features and one target. The workbook is described in the project documentation as a synthetic hospital export. No external clinical dataset, public registry or institutional record linkage was used, and the workbook does not include a separate data dictionary.

The ten features are:

- **Numerical:** `age`, `blood_pressure`, `cholesterol`, `bmi`, `physical_activity`, `stress_level`.
- **Categorical:** `sex`, `smoker`, `diabetes`, `family_history`.

The target is `heart_disease`, encoded as 0 (no recorded heart disease) or 1 (recorded heart disease). The loading code normalises column names to lower case with underscores, checks that all required columns are present, coerces numerical columns with `pd.to_numeric`, strips categorical strings, rejects target values outside {0, 1}, drops rows in which all values are missing and drops rows with missing numerical features. On this workbook, no rows were removed by those steps.

The features are recorded at a single point in time. There is no patient identifier, no admission date, no follow-up and no repeated measurement. The dataset therefore supports cross-sectional classification only. It cannot support survival analysis, temporal validation or claims about the effect of a change in a risk factor.

## 3.3 Dataset Characteristics

### 3.3.1 Size, completeness and duplicates

The workbook contains 500 rows and 11 columns. A direct inspection found 0 missing cells and 0 duplicate rows. All 500 records are therefore usable, and no imputation was required. The absence of missing values is convenient but should not be interpreted as evidence of data quality in a broader sense: a synthetic export may have been generated to be complete, and completeness does not establish clinical plausibility or representativeness.

The file size is approximately 31 KB. The dataset is small by clinical standards. A 500-record sample yields a 100-record test set, so each test record represents one percentage point of accuracy. Sampling variation is therefore substantial. For the selected model's accuracy of 0.560, the 95% Wilson interval is approximately 46.2% to 65.3%; for the random forest's 0.570, it is approximately 47.2% to 66.3%. These intervals overlap widely, which means that the ranking of models by a single test metric is unstable.

### 3.3.2 Class distribution

The target is mildly imbalanced: 266 records (53.2%) are positive and 234 (46.8%) are negative. Stratification preserved this ratio in the training and test partitions, as Table 2 shows.

*Table 2. Class distribution in the full dataset and in the stratified training and test partitions.*

| Partition | Negative (0) | Positive (1) | Total | Positive share |
| --- | --- | --- | --- | --- |
| Full dataset | 234 | 266 | 500 | 53.2% |
| Training partition (80%) | 187 | 213 | 400 | 53.3% |
| Test partition (20%) | 47 | 53 | 100 | 53.0% |

![Class distribution of the target variable](figures/class_distribution.png)

*Figure 2. Distribution of the binary target variable in the 500-record dataset (234 negative, 266 positive).*

Because the classes are nearly balanced, accuracy is not as misleading as it would be in a 1:100 dataset. Nevertheless, the project reports precision, recall, specificity and F1 alongside accuracy, and it examines the confusion matrix for every model.

### 3.3.3 Descriptive statistics

Table 3 reports the distribution of the six numerical features. The values are the observed values in the workbook, not values reconstructed from a data dictionary.

*Table 3. Descriptive statistics of the numerical features (n = 500).*

| Feature | Mean | SD | Min | Q1 | Median | Q3 | Max |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Age (years) | 54.86 | 14.32 | 30 | 43.00 | 55.0 | 66.25 | 79 |
| Blood pressure (mmHg) | 132.87 | 26.42 | 90 | 111.00 | 132.0 | 155.00 | 179 |
| Cholesterol (mg/dL) | 221.50 | 43.86 | 150 | 183.75 | 221.0 | 258.00 | 299 |
| BMI (kg/m²) | 29.02 | 6.40 | 18.1 | 23.28 | 29.2 | 34.52 | 40.0 |
| Physical activity (sessions/week) | 2.05 | 1.42 | 0 | 1.00 | 2.0 | 3.00 | 4 |
| Stress level (1–10) | 4.88 | 2.60 | 1 | 3.00 | 5.0 | 7.00 | 9 |

The ranges are plausible for an adult clinical sample, but they are also conspicuously regular: blood pressure spans 90–179 mmHg, cholesterol spans 150–299 mg/dL and BMI spans 18.1–40.0 kg/m². Such rounded boundaries are consistent with a generated dataset. The observed ranges are narrower than the validation bounds used by the application, which are 18–100 years, 70–250 mmHg, 100–600 mg/dL, 10–60 kg/m², 0–7 sessions per week and 1–10 for stress. Values outside the observed training range but inside the validation bounds are accepted with an extrapolation warning.

### 3.3.4 Associations and data quality

The associations in the workbook are very weak. The largest absolute Pearson correlation between any numerical feature and the target is 0.067 (blood pressure), and the largest absolute correlation between any two numerical features is 0.063. The categorical features show small differences in positive rate: 57.5% for smokers versus 48.3% for non-smokers, 54.7% for males versus 51.9% for females, 52.3% for patients with diabetes versus 54.0% without, and 53.1% for patients with a family history versus 53.3% without. These differences are small relative to sampling variation in a 500-record sample.

The weak associations explain the near-chance discrimination reported in Chapter Five. They also justify the project's framing: the dataset is useful for demonstrating a pipeline, not for building a clinically effective classifier. A model trained on these variables can learn the training sample's idiosyncrasies, but there is little stable signal to generalise.

Two data-quality limitations should be recorded. First, the workbook has no data dictionary, so the clinical meaning of `blood_pressure` and `cholesterol` is not independently established. The project treats blood pressure as systolic pressure in mmHg and cholesterol as total serum cholesterol in mg/dL, consistent with the published feature schema and the interface labels. These are documented interpretations, not verified dataset definitions. Second, the provenance of the synthetic records is not documented in the repository. The report therefore does not claim a generating process, a source hospital or a sampling frame.

## 3.4 Data Preprocessing

Preprocessing is implemented inside a scikit-learn `Pipeline` so that it is fitted separately on each training partition and each cross-validation fold. This prevents information from the test data or from the held-out fold influencing the scaling and encoding parameters. Table 4 summarises the steps.

*Table 4. Preprocessing and data-handling steps implemented in the project.*

| Step | Technique | Configuration | Purpose |
| --- | --- | --- | --- |
| Column normalisation | String normalisation | Lower case, spaces and hyphens replaced with underscores, surrounding whitespace removed | Makes column names consistent and predictable |
| Schema validation | Required-column check | All ten features and the target must be present | Fails early instead of training on an incomplete table |
| Row filtering | Missing-value handling | Drop all-empty rows; drop rows missing any numerical feature; reject invalid target values | Ensures a usable modelling table; no rows were removed in this dataset |
| Type coercion | Numeric conversion | `pd.to_numeric` on numerical features and target; string strip on categorical features | Prevents text-formatted numbers from breaking the pipeline |
| Numerical scaling | `StandardScaler` | Zero mean and unit variance, fitted on the training fold | Puts features on a comparable scale, which is required for logistic regression and SVM |
| Categorical encoding | `OneHotEncoder` | `handle_unknown="ignore"`, `sparse_output=False` | Converts categories into numeric indicator columns without failing on unseen levels |
| Column composition | `ColumnTransformer` | Numerical and categorical transformers; `remainder="drop"` | Applies the correct transformation to each column group |
| Model packaging | `Pipeline` | Preprocessor followed by classifier | Ensures identical preprocessing at training, evaluation and inference |
| Partitioning | `train_test_split` | `test_size=0.2`, `stratify=y`, `random_state=42` | Creates a representative hold-out set before any fitting |
| Cross-validation | `StratifiedKFold` | 5 folds, shuffle, `random_state=42` | Estimates variability and supports model selection on training data only |

The numerical scaler is not strictly necessary for the tree-based models, which are invariant to monotonic transformations of individual features. It is retained because all four models share the same preprocessing structure, which simplifies comparison and keeps the exported inference bundle uniform. The encoder uses `handle_unknown="ignore"`, so an unseen category at inference time produces an all-zero indicator block rather than an error. In practice, the API validation restricts categorical inputs to the known levels, so this is a defensive measure rather than an expected path.

No feature selection, dimensionality reduction, outlier removal, class weighting, resampling, SMOTE or target transformation was applied. These are legitimate techniques, but they were not part of the implemented pipeline, and the report does not claim them. The dataset contained no missing values, so no imputation method was used. The only transformation of the target was the validation that it contains only 0 and 1.

## 3.5 Feature Description

Table 5 defines each feature as it is used by the model and the interface. The descriptions combine the project's schema with the observed values. Where the workbook does not establish a clinical definition, the table says so.

*Table 5. Feature definitions, types, roles and observed values.*

| Feature | Type | Description | Role | Observed values or range |
| --- | --- | --- | --- | --- |
| `age` | Integer | Patient age in completed years | Numerical input | 30–79 |
| `sex` | Categorical text | Biological sex recorded in the dataset | Categorical input | Female, Male |
| `blood_pressure` | Integer | Systolic blood pressure in mmHg (documented interpretation) | Numerical input | 90–179 |
| `cholesterol` | Integer | Total serum cholesterol in mg/dL (documented interpretation) | Numerical input | 150–299 |
| `bmi` | Float | Body mass index in kg/m² | Numerical input | 18.1–40.0 |
| `smoker` | Categorical text | Whether the patient currently smokes | Categorical input | No, Yes |
| `diabetes` | Categorical text | Whether the patient has a recorded diabetes diagnosis | Categorical input | No, Yes |
| `physical_activity` | Integer | Moderate-to-vigorous activity sessions per week | Numerical input | 0–4 |
| `family_history` | Categorical text | Whether a first-degree relative has a history of heart disease | Categorical input | No, Yes |
| `stress_level` | Integer | Self-reported stress score, 1 (low) to 10 (high) | Numerical input | 1–9 |
| `heart_disease` | Integer | Recorded binary heart-disease label | Target | 0, 1 |

The dataset does not contain height or weight. BMI is recorded directly. The web edition's guided assessment calculates BMI from height and weight for user convenience, but the calculated value is sent as the `bmi` feature and neither height nor weight is transmitted to the API. The Streamlit edition and the direct web form accept BMI directly. This difference is described in Chapter Four.

The stress feature also has an important qualification. The dataset records a single 1–10 score. The web guided assessment derives that score from three 1–5 frequency questions using the linear mapping described in Section 4.8. The mapping is an application-defined approximation, not a validated clinical instrument. The Streamlit edition and the direct web form accept a stress score directly.

## 3.6 Target Variable

The target is `heart_disease`, a binary indicator. The dataset contains 266 positive and 234 negative records, and the positive prevalence is 53.2%. The prediction task is formulated as:

*Eq. (3.1):* Given x = (age, sex, blood_pressure, cholesterol, bmi, smoker, diabetes, physical_activity, family_history, stress_level), estimate p(y = 1 | x) and classify the record as positive when p ≥ 0.50.

The target is a recorded label, not a prospectively adjudicated outcome. The workbook does not document how the label was assigned, whether it refers to prevalent or incident disease, or whether it was clinically confirmed. These omissions limit interpretation. A positive label may mean different things in different source systems, and the model inherits any label noise or definitional inconsistency.

The project uses the same threshold for test-set metrics and live predictions. This is a deliberate design decision. If the evaluation had used one threshold and the interface another, the displayed classifications would not correspond to the published confusion matrices. The threshold is fixed at 0.50 in `heart_ml/config.py` (`DECISION_THRESHOLD = 0.5`), in `api/_engine.js` and in the exported model bundle.

## 3.7 Training and Testing Data

The 500 records were divided into a 400-record training partition (80%) and a 100-record test partition (20%) using `train_test_split` with `stratify=y` and `random_state=42`. Stratification preserves the class ratio: the training partition contains 213 positive and 187 negative records, and the test partition contains 53 positive and 47 negative records. Table 6 summarises the partition.

*Table 6. Training and test partition sizes and class composition.*

| Partition | Records | Negative (0) | Positive (1) | Role |
| --- | --- | --- | --- | --- |
| Training | 400 | 187 | 213 | Pipeline fitting and five-fold stratified cross-validation |
| Test | 100 | 47 | 53 | Single held-out evaluation after model selection |
| Total | 500 | 234 | 266 | Full dataset |

The test partition is not used for preprocessing, hyperparameter selection, model selection or threshold selection. It is evaluated once for each of the four fitted models, and the resulting metrics are stored in the metadata. This design keeps the test estimate independent of the selection process, although the estimate remains subject to sampling variation because the test set contains only 100 records.

The split is random but stratified, not temporal. Because the dataset has no dates, a temporal split is impossible. A random split is appropriate for an independent cross-sectional sample, but it can overestimate performance if records from the same patient appear in both partitions. The dataset has no patient identifier, so this possibility cannot be checked.

## 3.8 Machine-Learning Models

Four classifiers were trained. All use the same ten features, the same preprocessing pipeline and the same decision threshold. Table 7 records the configurations that are actually present in the training code and the metadata.

*Table 7. Implemented classifiers and their configurations.*

| Model | Family | Key hyperparameters | Output and explanation |
| --- | --- | --- | --- |
| Logistic Regression (LR) | Linear model | `C=1.0`, `solver="lbfgs"`, `max_iter=2000`, `random_state=42` | Probability from the logistic function; patient-specific coefficient contributions |
| Decision Tree (DT) | Tree-based model | `max_depth=5`, `min_samples_leaf=8`, `random_state=42` | Class probability from leaf frequencies; global feature importance |
| Random Forest (RF) | Ensemble model | `n_estimators=300`, `max_features="sqrt"`, `min_samples_leaf=2`, `max_depth=None`, `random_state=42` | Averaged tree probabilities; global feature importance |
| Support Vector Machine (SVM) | Kernel model | `kernel="rbf"`, `C=1.0`, `gamma="scale"`, `probability=True`, `random_state=42` | Platt-scaled class score; no native patient-specific attribution |

The logistic regression uses L2 regularisation with the LBFGS solver. The decision tree is constrained by depth and minimum leaf size. The random forest grows 300 fully expanded trees with a square-root feature subset at each split. The SVM uses the radial basis function kernel and Platt scaling so that `predict_proba` returns a score that can be thresholded consistently with the other models. The SVM's `max_iter` is recorded as −1, which is the scikit-learn default meaning no iteration limit.

Two documentation discrepancies should be noted. The repository README lists the logistic regression solver as `liblinear` and the random forest `max_depth` as 8. The training code and the metadata use `lbfgs` and no maximum depth. The README also describes the selected model as chosen by cross-validated ROC-AUC in one line of `train_models.py`, while the code and metadata select by mean cross-validated F1. In this report, the code and metadata are treated as authoritative. The discrepancies do not affect the fitted pipelines, but they illustrate why documentation must be checked against artifacts.

## 3.9 Model Training Process

Training is orchestrated by `heart_ml/training_service.py`, which calls `train_all` in `heart_ml/modeling.py` and then persists the results. The process is as follows.

1. **Load and validate the dataset.** `load_dataset` reads the Excel workbook, normalises column names, validates the schema, coerces types, rejects invalid target values and removes unusable rows. It returns a 500 × 11 DataFrame.
2. **Separate features and target.** `split_features_target` returns the ten-feature DataFrame and the integer target series.
3. **Create the stratified split.** `train_test_split` produces the 400/100 partitions described in Section 3.7. The split is created once and reused for all models.
4. **Build one pipeline per algorithm.** Each pipeline contains a `ColumnTransformer` (standard scaler for numerical features, one-hot encoder for categorical features) and a classifier.
5. **Cross-validate on the training partition.** `cross_validate` runs five-fold `StratifiedKFold` with shuffling and seed 42, computing accuracy, precision, recall, F1 and ROC-AUC on each fold. The pipeline is refitted inside each fold, so preprocessing never sees the held-out fold.
6. **Fit the final pipeline.** Each pipeline is fitted on the full 400-record training partition.
7. **Evaluate once on the test partition.** `_evaluate` computes the positive-class score with `predict_proba`, applies the 0.50 threshold, and records metrics, the confusion matrix, the classification report, ROC points and test-set composition.
8. **Record metadata.** The metadata includes the dataset shape, split configuration, cross-validation configuration, environment versions, feature schema, observed ranges, reference ranges, model results, feature importance, the selected model and a signal assessment.
9. **Persist artifacts.** Fitted pipelines are written to `artifacts/models/*.joblib` with compression level 3. Metadata is written to `artifacts/metadata.json`.
10. **Export portable artifacts.** `heart_ml/export.py` writes `artifacts/edge_models.json`, `artifacts/parity_reference.json` and `api/model_data.json`, and `heart_ml/publish.py` writes the static JSON files used by the web interface.

The recorded run trained all four models in 7.1 seconds. This is consistent with the small dataset and the modest model sizes. The random forest is the largest artifact at approximately 773 KB; the decision tree is approximately 3 KB, the logistic regression approximately 2 KB and the SVM approximately 13 KB.

## 3.10 Model Selection

Model selection uses the mean cross-validated F1 score on the training partition. The criterion is defined in `heart_ml/config.py` as `DEFAULT_CRITERION = "f1"`, and `train_all` selects the model with the highest mean value across the five folds. The test partition is not involved.

Table 8 reports the cross-validation results for all four models. Logistic regression has the highest mean F1 (0.6137), followed by the SVM (0.5816), the random forest (0.5548) and the decision tree (0.5220). The selected model is therefore logistic regression, with a selection score of 0.6137.

*Table 8. Five-fold stratified cross-validation results on the 400-record training partition (mean ± standard deviation).*

| Model | Accuracy | Precision | Recall | F1 | ROC-AUC |
| --- | --- | --- | --- | --- | --- |
| Logistic Regression | 0.535 ± 0.031 | 0.552 ± 0.027 | 0.695 ± 0.054 | **0.614 ± 0.024** | 0.531 ± 0.043 |
| Decision Tree | 0.488 ± 0.035 | 0.516 ± 0.033 | 0.535 ± 0.106 | 0.522 ± 0.063 | 0.497 ± 0.043 |
| Random Forest | 0.493 ± 0.033 | 0.521 ± 0.025 | 0.602 ± 0.099 | 0.555 ± 0.047 | 0.508 ± 0.052 |
| Support Vector Machine | 0.513 ± 0.053 | 0.538 ± 0.046 | 0.639 ± 0.077 | 0.582 ± 0.046 | 0.538 ± 0.052 |

F1 was chosen because the positive class is the clinically relevant class in this framing and because accuracy alone can reward a model that favours the majority class. F1 balances precision and recall and is therefore more informative than accuracy when the costs of false positives and false negatives are both non-trivial. The choice is a project convention, not a clinical recommendation. A real clinical application would require an explicit decision-analytic justification for the threshold and the metric, ideally involving clinicians and patients.

The highest cross-validated ROC-AUC belongs to the SVM (0.5383), not to the selected logistic regression (0.5311). This is not a contradiction: the selection rule is F1, and the two criteria rank the models differently. The difference is small and within the fold-to-fold variation. The report presents both and does not describe the selected model as the best clinical model. It is the model chosen by the project's pre-specified rule.

## 3.11 Model Persistence

The fitted pipelines are persisted with Joblib. Each artifact contains the complete pipeline, including the fitted scaler, encoder and classifier, so that inference does not require manual preprocessing. The Streamlit edition loads these artifacts directly with `joblib.load`. The metadata file stores the metrics, hyperparameters, feature schema, observed ranges and environment versions.

The web edition cannot load Joblib files, because it runs in Node.js without the scientific Python stack. The export layer therefore converts each fitted pipeline into a compact arithmetic representation: scaler means and scales, encoder categories, logistic coefficients and intercept, tree arrays, forest tree arrays, and SVM support vectors, dual coefficients, intercept, gamma and Platt parameters. This representation is written to `api/model_data.json` (approximately 2 MB) and `artifacts/edge_models.json`. The parity reference file stores the scikit-learn probabilities and labels for all 500 records, which allows the JavaScript engine to be checked against the Python reference.

The export is a faithful replay, not a retraining. `api/_engine.js` implements standardisation, one-hot encoding, logistic sigmoid, tree traversal with float32 feature values and the libsvm Platt score mapping. Chapter Five reports the parity results.

The persistence design has three consequences. First, the Python and JavaScript paths can be compared exactly, because they share the same parameters. Second, a change to the training code requires regenerating the exported bundle; otherwise the web edition will continue to serve the old parameters. Third, the bundle is a build artifact and should be treated as such: it is not edited by hand, and its provenance is the training run recorded in the metadata.

The repository README's directory tree lists `heart_ml/persistence.py` and `heart_ml/parity.py`. These files do not exist in the current tree; persistence is implemented in `modeling.py` and parity verification is implemented in `verify.py` and `scripts/verify_js.cjs`. This is documentation drift rather than a missing capability. The report records it so that a reader attempting to reproduce the project is not misled.

<!-- PAGEBREAK -->

# CHAPTER FOUR: SYSTEM ANALYSIS, DESIGN AND IMPLEMENTATION

## 4.1 System Overview

CardioCare is a software system built around a trained machine-learning pipeline. It has two front ends that share one set of verified model artifacts: a browser-based web edition with a serverless prediction API, and a local Streamlit edition for analytical inspection. The system was designed to make the complete modelling workflow visible rather than to hide it behind a single prediction form. A user can inspect the dataset, examine the class distribution and descriptive statistics, compare the four classifiers, review cross-validated and held-out metrics, read confusion matrices and ROC curves, enter a patient profile, obtain a model score, examine the explanation available for the selected model, and review the provenance of the measurements used.

The web edition is a static application built with HTML, CSS and vanilla JavaScript. It is served from the `public/` directory and communicates with a single Node.js function at `POST /api/predict`. The function validates the request, replays the exported arithmetic of the trained pipelines and returns a score, a model classification, a presentation band, rule-based input flags, patient-specific or global explanations and a comparison across all four models. The API does not train anything and does not persist the submitted values. Accounts, sessions and prediction history are kept in the browser's local storage, which makes the edition self-contained but also limits its security and portability.

The Streamlit edition is a Python application with six pages: Dashboard, Dataset Overview, Model Training, Model Evaluation, Heart Disease Prediction and About the Project [22]. It loads the saved Joblib pipelines directly and applies the same preprocessing and threshold. It does not implement authentication, per-user history or the guided assessment, and it does not capture measurement provenance. Its purpose is analytical and educational: it exposes the dataset and the model results in a Python environment where the pipelines can be inspected and retrained.

The distinction between the editions is intentional. Streamlit is well suited to data exploration and model development, but it requires a long-running Python process and a WebSocket connection. The web edition is designed for a serverless environment in which the scientific Python stack is unavailable or too large. The two editions therefore demonstrate different deployment strategies around the same model contract.

## 4.2 System Requirements

### 4.2.1 Functional Requirements

The functional requirements were derived from the implemented features. Table 9 lists each requirement, the implementation that satisfies it and the evidence a reviewer can inspect.

*Table 9. Implemented functional requirements.*

| ID | Requirement | Implementation | Evidence |
| --- | --- | --- | --- |
| FR1 | Create a local account and sign in | Web form with name, email and password; PBKDF2-SHA-256 hashing; local account record | `public/index.html`, `public/assets/app.js` |
| FR2 | Present a cohort dashboard | KPI cards, slideshow, cohort means, cross-validated F1 bars, selected model, recent predictions and target distribution | Dashboard page; Figure 6 |
| FR3 | Explore the dataset | Record preview, target distribution, disease rate by sex, numerical summaries, IQR bars, correlation heatmap and data-quality notes | Dataset page; Figure 7 |
| FR4 | Inspect model performance | Model KPIs, comparison table, ROC curves, confusion matrix, classification report, algorithm cards and training record | Models page; Figure 8 |
| FR5 | Score a patient from a direct form | Ten required inputs, model selector, client and server validation, API request and rendered result | Predict page; Figure 9 |
| FR6 | Conduct a guided assessment | Eight-stage dialog with personal, history, lifestyle, blood pressure, cholesterol, measurement, stress and review stages | Guided assessment; Figures 10–12 |
| FR7 | Record measurement provenance | Source selection for blood pressure and cholesterol; professional, self-measured/self-reported or unknown; acknowledgement for unverified values | Assessment review and result notice |
| FR8 | Explain the model output | Patient-specific logistic contributions or global feature importance; separation of model attribution from rule-based flags | Result panel |
| FR9 | Compare all four models for one patient | API computes all four scores and returns a comparison table | `api/predict.js`, result panel |
| FR10 | Save and review prediction history | Per-user records in browser storage, capped at 60; search, filter, row download, deletion and clear-all | History page; Figure 13 |
| FR11 | Manage a local profile | Edit name, role and hospital; view account statistics; download account data; sign out or delete account | Profile page; Figure 14 |
| FR12 | Export results | CSV and JSON export for individual records and the whole history | `downloadFile`, `recordToCsv`, export actions |
| FR13 | Provide health guidance and disclaimers | Non-diagnostic notices, urgent-care guidance, calibration disclaimer, measurement verification notice | Result panel, footer, authentication notice |
| FR14 | Provide a local analytical edition | Six Streamlit pages for dashboard, dataset, training, evaluation, prediction and project information | `app.py`, `views/` |
| FR15 | Reproduce training and publish artifacts | CLI training script, Joblib persistence, metadata, edge bundle and parity reference | `train_models.py`, `heart_ml/` |

The web edition contains exactly six navigation items: Dashboard, Predict, Models, Dataset, History and Profile. Each item is a hash route, which keeps the application compatible with static hosting. The Streamlit edition contains six pages but a different set: Dashboard, Dataset Overview, Model Training, Model Evaluation, Heart Disease Prediction and About the Project. The two sets overlap but are not identical, and the report does not describe them as interchangeable.

### 4.2.2 Non-Functional Requirements

Table 10 summarises the non-functional qualities that were addressed and the extent to which they were implemented. The status column distinguishes implemented qualities from targets that remain aspirational.

*Table 10. Non-functional requirements and implementation status.*

| ID | Quality | Implementation or target | Status |
| --- | --- | --- | --- |
| NFR1 | Usability | Consistent six-section workspace, clear labels, inline errors, guided assessment, empty states and plain-language notices | Implemented |
| NFR2 | Accessibility | Semantic landmarks, skip link, labelled fields, fieldsets and legends, ARIA error associations, dialog focus trap and restoration, keyboard-operable tabs and radios, visible focus, contrast tokens | Partially implemented and regression-tested; no formal WCAG audit |
| NFR3 | Responsiveness | CSS breakpoints, mobile drawer, stacked cards, scrollable tables and mobile assessment layout | Implemented; tested through screenshots and markup checks |
| NFR4 | Performance | Static assets, client-side routing, a single serverless call, cached JSON data and a compact inference bundle | Implemented; no formal load test |
| NFR5 | Reliability | Server-side validation, explicit error codes, fail-loud schema checks and deterministic seeds | Implemented; limited by browser storage |
| NFR6 | Maintainability | Central configuration, modular `heart_ml` package, separated views, metadata-driven UI and documented commands | Implemented |
| NFR7 | Security | Salted PBKDF2 hashes, session expiry, CORS allowlist, request-size limit, generic errors and security-header configuration | Partially implemented; client-side authentication is not a security boundary |
| NFR8 | Privacy | Stateless prediction API, no server-side patient store, local history with deletion and export | Implemented at the application level; browser storage is unencrypted |
| NFR9 | Transparency | Dataset, model and evaluation pages; metric definitions; limitations and disclaimers | Implemented |
| NFR10 | Portability | Python edition for local analysis; Node edition for serverless hosting | Implemented, with different feature sets |

The application targets the WCAG 2.2 principles of perceivable, operable, understandable and robust content [23], but it has not been certified against WCAG 2.2 AA. The automated tests protect specific contracts, such as keyboard-focusable stress radios, dialog semantics and tab arrow-key behaviour. They do not replace manual keyboard testing, screen-reader testing or a full audit.

## 4.3 System Architecture

Figure 3 shows the architecture that is actually implemented. The system has six logical layers: an offline dataset and training layer, a persisted artifact layer, a static web client, a serverless inference service, a browser-local storage layer and a local Streamlit application.

![Actual system architecture](figures/system_architecture.png)

*Figure 3. CardioCare system architecture, showing the offline training path, persisted artifacts, web edition, serverless API, browser storage and local Streamlit edition.*

The **offline layer** consists of the Excel workbook, the `heart_ml` package and `train_models.py`. It loads and validates the dataset, builds the pipelines, performs cross-validation, fits the final models, evaluates them on the test partition and writes the artifacts. This layer is not deployed to Vercel; `.vercelignore` excludes the Python code and the raw workbook.

The **artifact layer** contains the Joblib pipelines used by Streamlit, the metadata file that drives both interfaces, the exported edge bundle that drives the JavaScript engine and the parity reference used by the verification script. The metadata is the single source of truth for metrics, hyperparameters, feature schema and observed ranges. Neither interface hard-codes the metrics.

The **web client** is a static application. It loads `public/data/dataset.json`, `models.json` and `training.json` to render the dataset and model pages, and it sends prediction requests to the API. It does not contain a trained model. The client stores accounts, sessions and history in `localStorage` and `sessionStorage`.

The **serverless API** is a single Node.js function. It imports `api/model_data.json` and `api/_engine.js`, validates the patient payload, computes the selected model score and returns it together with the other three model scores. It is stateless: it does not write to a database or a file system.

The **browser storage layer** holds account records, the active session and the per-user prediction history. The account record contains a salted PBKDF2 hash, not a plaintext password. The history key is scoped by email and capped at 60 records. This layer is a convenience for a demonstration, not a security boundary.

The **Streamlit edition** loads the Joblib pipelines directly. It shares the same metadata and the same decision threshold, but it has no authentication, history or guided assessment. It is intended for local use or a Python-capable host.

The architecture deliberately avoids a database, a server-side session store and a model server. These omissions reduce deployment complexity and the risk of retaining patient data, but they also limit the system's suitability for multi-user or clinical use. The report treats those limits as design boundaries, not as hidden features.

## 4.4 Technologies Used

Table 11 lists the technologies that are actually present in the repository. Versions are taken from `requirements.txt` and from the environment recorded in `artifacts/metadata.json`.

*Table 11. Technology stack and implementation roles.*

| Technology | Version | Purpose | Where used |
| --- | --- | --- | --- |
| Python | 3.15.1 | Training, inference and Streamlit runtime | `train_models.py`, `heart_ml/`, `views/` |
| scikit-learn | 1.9.1 | Pipelines, classifiers, metrics and cross-validation | `heart_ml/modeling.py` |
| pandas | 3.1.0 | Tabular loading, profiling and transformation | `heart_ml/data.py` |
| NumPy | 2.5.4 | Numerical arrays, histograms and coefficients | `heart_ml/`, `views/evaluation.py` |
| Joblib | 1.6.0 | Persistence of fitted pipelines | `artifacts/models/*.joblib` |
| openpyxl | 3.1.5 | Reading the Excel workbook | `pd.read_excel(..., engine="openpyxl")` |
| Streamlit | 1.67.0 | Local analytical application | `app.py`, `views/` |
| Matplotlib | 3.11.2 | Evaluation charts in Streamlit | `views/evaluation.py` |
| Seaborn | 0.13.2 | Confusion-matrix heatmaps | `views/evaluation.py` |
| HTML5 | Living standard | Web application structure | `public/index.html` |
| CSS3 | Living standard | Layout, responsive design and design tokens | `public/assets/styles.css` |
| JavaScript | ES2020+ | Routing, state, assessment, charts, storage and export | `public/assets/app.js` |
| Node.js | ≥ 20 | Serverless function and local preview server | `api/`, `scripts/` |
| Vercel | Platform | Static hosting and serverless deployment | `vercel.json`, deployment |
| Web Crypto | Browser API | PBKDF2-SHA-256 password hashing | `public/assets/app.js` |
| localStorage / sessionStorage | Browser API | Accounts, sessions and prediction history | `public/assets/app.js` [24] |
| Google Fonts | Web service | Inter and Plus Jakarta Sans typography | `public/index.html` |
| Node test runner | Node.js built-in | Accessibility contract tests | `tests/accessibility.test.cjs` |

The web edition does not use a front-end framework, a bundler, a database driver or a charting library. Charts on the Models page are drawn as inline SVG by application code. This keeps the deployment small and makes the arithmetic and rendering inspectable, but it also means that features such as component reuse, type checking and automated browser testing depend on project discipline rather than framework support.

## 4.5 System Design

### 4.5.1 Architectural Design

The architecture follows a client–server pattern with a stateless server. The client owns presentation, routing, local state and browser storage. The server owns validation, inference and response construction. The model artifacts are read-only inputs to the server. This separation has three consequences.

First, the server can be scaled horizontally without shared state, because it does not retain sessions or predictions. Second, the client can continue to function for dataset and model inspection even if the API is unavailable, although prediction will fail. Third, any feature that requires persistent, cross-device or auditable state cannot be implemented without adding a server-side store.

The Streamlit edition is a monolithic Python application: each page runs in the same process and accesses the dataset and artifacts directly. It is simpler to develop but harder to expose safely to multiple users, because Streamlit sessions and Python objects live in the server process.

### 4.5.2 Data Flow

The data flow for a prediction is shown in Figure 4 and described in Section 4.9. At a higher level, three flows coexist:

1. **Training flow.** Excel workbook → validated DataFrame → stratified split → pipeline fitting and cross-validation → fitted pipelines and metadata → exported bundle and parity reference.
2. **Inspection flow.** Published JSON → web client → dataset and model pages. The client does not call the API for these pages.
3. **Prediction flow.** User input → client validation → `POST /api/predict` → server validation → inference replay → JSON response → result rendering → optional history record.

The three flows are deliberately decoupled. A change to the training data requires retraining and re-export, but it does not require a change to the client's rendering code, provided the schema and metadata contract remain stable. A change to the interface does not require retraining, provided it sends the same ten features.

![Prediction workflow](figures/prediction_workflow.png)

*Figure 4. Prediction workflow in the web edition, from user input and validation to serverless inference and result rendering.*

### 4.5.3 Storage Design

The system has no relational database and no server-side patient store. The storage design therefore consists of files and browser storage.

**File storage.** The dataset is stored as an Excel workbook. Fitted pipelines are stored as compressed Joblib files. Metrics, schema and provenance are stored in JSON. The web edition reads static JSON files for dataset and model pages and a compact JSON bundle for inference.

**Browser storage.** The web edition uses four keys: `cc_accounts_v2` for the account list, `cc_session_v2` for a remembered session, `cc_session_temp_v2` for a session-scoped session and `cc_history_v2:<email>` for per-user history. The account record contains an identifier, name, email, password hash, status, creation time, role and hospital. The history record contains the patient features, model key, score, classification, band, timestamp and, for guided assessments, the measurement sources, units and acknowledgement flag. History is capped at 60 records per account.

The storage design is appropriate for a demonstration because it requires no infrastructure and keeps data on the user's device. It is not appropriate for clinical use because browser storage is unencrypted, can be modified by anyone with access to the browser profile, is not backed up centrally and is not auditable in the way a clinical record system would be.

### 4.5.4 Component and Interface Design

The main components and their interfaces are:

- **`heart_ml.config`** defines paths, schema, bounds, model specifications, thresholds and palette. It is the contract shared by training, Streamlit and export.
- **`heart_ml.data`** loads, validates and profiles the workbook. It raises a `DatasetError` when the schema is invalid.
- **`heart_ml.preprocessing`** builds the `ColumnTransformer` with scaling and one-hot encoding.
- **`heart_ml.modeling`** builds estimators, runs cross-validation, evaluates on the test set, selects a model, writes metadata and persists pipelines.
- **`heart_ml.export`** converts fitted pipelines into an arithmetic bundle and a parity reference.
- **`heart_ml.publish`** writes the static JSON files used by the web client.
- **`heart_ml.validation`** validates patient dictionaries and produces rule-based clinical flags and score bands. The API reimplements the same bounds in JavaScript.
- **`api/predict.js`** defines the HTTP contract, CORS policy, body limit and error responses.
- **`api/_engine.js`** replays standardisation, one-hot encoding, logistic, tree, forest and SVM arithmetic.
- **`public/assets/app.js`** implements authentication, routing, rendering, the assessment state machine, history and export.
- **`views/*.py`** implement the six Streamlit pages and the shared visual system.

The interface between Python and JavaScript is the exported JSON bundle. Its schema is versioned (`schema_version: 1`) and contains the preprocessing parameters, model order, feature names, trained ranges and per-model parameters. The parity test is the acceptance criterion for this interface: if the bundle and the engine do not reproduce the scikit-learn scores within 10⁻⁸, the export is not considered valid.

### 4.5.5 Actors and Use Cases

The web edition has two actors: a local account holder and the prediction API. The account holder can sign in, create an account, open the demo workspace, view the dashboard, inspect the dataset, inspect the models, run a direct prediction, run a guided assessment, review history, export records, edit the profile and delete local data. The API exposes `GET /api/predict` for service metadata and `POST /api/predict` for prediction; it has no user identity and no session.

The Streamlit edition has one actor: a local analyst. The analyst can view the dashboard and dataset, trigger retraining, inspect evaluation results, run a prediction and read project information. There is no authentication, so any user with access to the process can use all pages.

The use cases are intentionally narrow. There is no administrator role, no clinician–patient relationship, no appointment workflow, no prescription workflow and no integration with an electronic health record. Adding any of these would require a different architecture, including identity management, authorization, audit logging and a secure data store.

## 4.6 User Interface Design

The interface uses a restrained clinical-analytics visual language: a light background, a dark navy sidebar, teal as the primary accent, coral for positive model classifications and amber for warnings. Typography is Inter for body text and Plus Jakarta Sans for headings. The design is not decorative; colour is used to distinguish model classes, status and severity, and every colour-coded element also has a text label.

The authentication screen (Figure 5) combines a sign-in form with an academic, privacy and data-handling notice. The notice states that the application is not a medical device, that real patient-identifiable information must not be entered, that accounts and history are stored in the browser and that model outputs do not replace professional evaluation. The screen also offers a demo account, which is a teaching feature rather than authentication.

![Authentication screen](../screenshots/auth.png)

*Figure 5. Authentication screen with local sign-in, account creation and the academic and privacy notice.*

The dashboard (Figure 6) is the landing page after sign-in. It presents cohort size, disease prevalence, the number of verified models and the selected model. It includes a three-slide health-education carousel, a cohort summary with mean values, a cross-validated F1 chart, the selected model's evidence, recent predictions and the target distribution. The dashboard is a navigation and orientation aid; it does not make clinical claims.

![Dashboard](../screenshots/dashboard.png)

*Figure 6. Dashboard for the signed-in local account, showing cohort KPIs, mean vitals, cross-validated model performance and cohort composition.*

The dataset page (Figure 7) provides a record preview, target distribution, disease rate by sex, data-quality indicators and tabs for numerical profiles, categorical associations and correlations. The page is driven by `public/data/dataset.json`, which is generated from the workbook. It allows a reviewer to see the data that produced the model rather than relying on a summary in the report.

![Dataset page](../screenshots/dataset.png)

*Figure 7. Dataset page showing the 500-record synthetic cohort, class distribution, disease rate by sex and data-quality indicators.*

The models page (Figure 8) is the principal evaluation interface. It shows the selected model, the best cross-validated ROC-AUC, the size of the held-out set and the parity status. The comparison table reports cross-validated F1, test F1, macro F1, precision, recall, specificity, ROC-AUC and accuracy. The page also shows ROC curves, a confusion matrix, a classification report, algorithm cards, the training pipeline and a run record. A warning states that discrimination is close to chance and that no model has been calibrated or externally validated.

![Models page](figures/ui_models.png)

*Figure 8. Models page (upper section) showing the model comparison, ROC curves, confusion matrix and algorithm cards. Cropped from the full-page screenshot for legibility.*

The prediction page (Figure 9) contains the ten-field form, a model selector, a three-step explanation of preprocessing, scoring and decision, and the result panel. The result panel shows the model classification, the positive-class model score, the negative-class score, the threshold, the presentation band, the patient-specific explanation (for logistic regression) or global importance (for other models), rule-based input flags, a comparison across all four models, a plain-language interpretation and an urgent-care notice. The screen distinguishes the model output from a calibrated clinical probability.

![Prediction result](figures/ui_predict_result.png)

*Figure 9. Direct prediction result (upper section) showing the model classification, model output score, patient-specific contributions, rule-based flags and cross-model comparison. Cropped from the full-page screenshot.*

The guided assessment is a modal dialog rather than a separate page. Figure 10 shows the blood-pressure stage, including the source selector, the value field and measurement guidance. Figure 11 shows the review stage for an assessment with self-reported blood pressure and cholesterol; the amber warning names the unverified measurements, and the acknowledgement checkbox must be selected before the prediction button is enabled. Figure 12 shows the result after an assessment, including the health-information notice that names the unverified measurements.

![Guided assessment: blood pressure](../screenshots/assessment-dialog-blood-pressure.png)

*Figure 10. Guided assessment, stage 4: blood-pressure source and reading, with measurement guidance and the self-measured label.*

![Guided assessment: review](../screenshots/assessment-dialog-review.png)

*Figure 11. Guided assessment, stage 8: review of entered values and their sources, with an unverified-measurement warning and acknowledgement requirement.*

![Guided assessment: result](figures/ui_assessment_result.png)

*Figure 12. Result after a guided assessment, showing the health-information notice, model classification and model output score. Cropped from the full-page screenshot.*

The history page (Figure 13) lists the signed-in account's saved assessments. Each row shows a patient summary, the model, the model score, the model classification, the score band, the recording time and actions to download or delete the record. The page supports search, filtering, CSV and JSON export, and clear-all. The profile page (Figure 14) shows the local account identity, editable name, role and hospital, account statistics, data export, sign-out and account deletion.

![History page](../screenshots/history.png)

*Figure 13. Prediction history for the local account, with two saved assessments, export controls and per-record actions.*

![Profile page](../screenshots/profile.png)

*Figure 14. Profile page for the local account, showing editable details, storage statistics and the privacy notice.*

The interface is responsive. At mobile widths the sidebar becomes a drawer, the top bar collapses, cards stack, tables scroll horizontally and the assessment dialog uses a full-height layout. These behaviours were checked visually and through the accessibility contract tests; they were not tested on a matrix of physical devices.

## 4.7 System Implementation

### 4.7.1 Front-End Implementation

The front end is a single-page application with hash routing. `public/index.html` provides the authentication screen, the application shell, the six navigation items, the top bar, the notification panel, the main view container and the assessment dialog. `public/assets/app.js` contains the application logic, and `public/assets/styles.css` contains the design system and responsive rules.

The application state is held in an `APP` object with three parts: user, data and UI. The data object is populated from the published JSON files at start-up. The UI object holds the current route, selected model, prediction result, history query and assessment state. Rendering functions build HTML strings and assign them to the view container. Event delegation handles clicks, form submissions, input events and keyboard shortcuts.

Routing uses `window.location.hash`. The routes are `#/dashboard`, `#/predict`, `#/models`, `#/dataset`, `#/history`, `#/profile` and `#/assessment`. The assessment route opens the Predict page with the dialog open. Unknown routes fall back to the dashboard. This approach works on static hosting without server-side rewrites, which is why the SPA can be served by Vercel's static layer.

The interface does not use a framework, so it implements its own escaping (`esc`), formatting (`pct`, `num`, `score`), chart drawing (`hbars`, `donut`, `rocChart`) and modal focus management. Input values are escaped before insertion into HTML. The API response is rendered through the same escaping functions. This reduces the risk of DOM-based injection, but it is not a substitute for a security review.

### 4.7.2 API Implementation

`api/predict.js` exports an asynchronous handler with the signature expected by Vercel's Node runtime. It applies CORS headers, handles `OPTIONS`, responds to `GET` with service metadata and handles `POST` with the prediction flow. The request body is read with a 1 MB limit. A declared `Content-Length` above the limit is rejected immediately; a streamed body that exceeds the limit is drained and rejected with `413`.

The handler validates the model key against the bundle's model order. An unknown model returns `400`. The patient payload is validated by `_engine.validatePatient`, which checks required numeric fields, finiteness, bounds and categorical options. Invalid input returns `422` with a per-field `errors` array. Values outside the observed training range but inside the validation bounds produce `warnings` and are still scored.

The handler calls `predict` for the selected model and `predictAll` for the comparison. It returns the model key, model name, prediction, label, positive-class score, negative-class score, threshold, risk band, drivers, clinical indicators, inputs, comparison and warnings. Unexpected errors are logged on the server and returned as a generic `500` without a stack trace or internal path.

The API is stateless. It does not read cookies, does not require an account and does not write the patient values anywhere. This is a deliberate privacy choice, but it also means that the API has no notion of who is calling it and cannot enforce per-user authorization.

### 4.7.3 Inference Implementation

`api/_engine.js` reproduces the fitted pipelines in JavaScript. It reads the exported bundle once at module load. For numerical features it applies `(x − mean) / scale`, using the scaler parameters recorded during training. For categorical features it builds one-hot vectors from the recorded categories, respecting the encoder's drop index if one exists. It then applies the model-specific arithmetic:

- **Logistic regression:** a dot product of coefficients and the design vector, plus the intercept, passed through a numerically stable sigmoid.
- **Decision tree:** iterative traversal of the exported `children_left`, `children_right`, `feature` and `threshold` arrays, with feature values converted to float32 to match scikit-learn's internal representation.
- **Random forest:** traversal of every exported tree, averaging the positive-class leaf probabilities.
- **Support vector machine:** computation of the RBF kernel between the input and the exported support vectors, combination with the dual coefficients and intercept, and application of the Platt `probA` and `probB` parameters.

The engine also computes the presentation band (below 0.35, between 0.35 and 0.65, above 0.65), the rule-based clinical flags and the model drivers. Logistic regression drivers are the product of the standardised feature value and the coefficient, sorted by absolute magnitude. Tree and kernel drivers are the global feature importance values exported from the training run. The response labels the basis so that the interface does not present global importance as a patient-specific cause.

### 4.7.4 Validation Implementation

Validation exists in two places. The Python function `validate_patient` is used by Streamlit. The JavaScript function `validatePatient` is used by the API. Both enforce the same bounds: age 18–100 years, blood pressure 70–250 mmHg, cholesterol 100–600 mg/dL, BMI 10–60 kg/m², physical activity 0–7 sessions per week and stress 1–10. Both accept the categorical options Female/Male, No/Yes, No/Yes and No/Yes, and both accept common aliases for the binary fields.

The bounds are wider than the observed training ranges. A value inside the bounds but outside the observed range is accepted with an extrapolation warning. This is a deliberate usability choice: a clinician may need to score a patient whose value is just outside the synthetic sample. The warning makes the extrapolation visible. BMI is treated differently in the guided assessment: a calculated BMI outside 10–60 is blocked at the measurement stage and never sent to the API.

The direct form and the Streamlit form accept values without capturing their source. The interface therefore labels their results as unverified. Only the guided assessment records whether blood pressure and cholesterol were professionally measured, self-measured/self-reported or unknown.

### 4.7.5 Authentication and Storage Implementation

Account creation requires a name of at least two characters, a valid email address and a password of at least eight characters containing at least one letter and one number. The password is hashed with PBKDF2-SHA-256 using a 16-byte random salt, 150,000 iterations and a 256-bit derived key. The stored value has the form `pbkdf2$<iterations>$<salt>$<hash>`. Verification recomputes the derivation and compares the result in constant time. Legacy unsalted SHA-256 hashes are upgraded transparently on the next successful sign-in.

Sessions have two lifetimes: 30 days when "Keep me signed in" is selected and 12 hours otherwise. A remembered session is stored in `localStorage`; a session-only session is stored in `sessionStorage`. Sessions carry a version number and are rejected if they are malformed or expired. Signing out clears the session and session-scoped state.

The account list and history are stored as JSON in `localStorage`. The history key includes the account email. Records are capped at 60, and the oldest records are removed when the cap is reached. The profile page can export the account data, clear history or delete the account. Deletion removes the account record and the associated history.

This implementation is a demonstration of local account separation. It is not a security boundary: anyone with access to the browser profile can read or modify local storage, and the API does not authenticate the caller. The interface states this limitation in the authentication notice and the profile page.

### 4.7.6 Prediction Result Processing

When the API returns a successful response, the front end stores the result in `APP.ui.result` and renders the result panel. The panel uses the model classification to choose a positive or negative style, displays the score as a percentage with the label "model output score", and adds the presentation band with its disclaimer. It then renders the drivers, the rule-based flags, the comparison table and the interpretation.

For a guided assessment, the front end also stores the measurement sources and verification status in `APP.ui.assessmentVerification`. The result renderer uses this object to add a health-information notice that names the unverified measurements. The notice is omitted when both measurements are professionally verified, but the general non-diagnostic disclaimer remains.

A successful prediction is appended to the per-user history. The record includes the patient features, the model, the score, the classification, the band, the timestamp and, for assessments, the sources, units and acknowledgement flag. The history page reads this record and renders it in the table.

### 4.7.7 Export Implementation

The export functions build CSV or JSON content in the browser and trigger a download through a temporary object URL. CSV cells are quoted and escaped. The history export includes the patient features, model, score, classification, band, timestamp and assessment metadata. Individual records can be downloaded from the history table, and the current result can be downloaded from the result panel. The account export includes the account profile and the history.

The export is a convenience feature. It does not encrypt the file, and the user is responsible for storing it securely. The interface warns that browser storage is not a medical-record store.

## 4.8 Guided Assessment

The guided assessment is the most distinctive interaction in the web edition. It was designed to collect the same ten model features while preserving information that the direct form loses: how blood pressure and cholesterol were obtained.

### 4.8.1 Stages

The dialog has eight stages:

1. **Personal information.** Age and sex.
2. **Medical and family history.** Diabetes and family history of heart disease.
3. **Lifestyle.** Smoking status and physical activity.
4. **Blood pressure.** Source and reading.
5. **Cholesterol.** Source and reading.
6. **Weight and height.** BMI is calculated automatically.
7. **Stress assessment.** Three frequency questions.
8. **Assessment review.** Every value, its source, any warning and the acknowledgement step.

A stage loader shows "Stage N of 8", the stage name, a percentage, a progress bar and eight dots. Previous and Next preserve entered values. The final review lists incomplete requirements and disables prediction until they are resolved. The dialog can be closed with the close button, the backdrop or Escape, and focus is trapped inside the dialog while it is open.

### 4.8.2 Measurement Sources

Blood pressure can be recorded as professionally measured (hospital, clinic, pharmacy or qualified professional), self-measured (a personal monitor, labelled unverified) or unknown/not tested. Cholesterol can be recorded as laboratory tested (a laboratory or provider result, labelled laboratory reported), self-reported/unverified or unknown/not tested. Selecting "unknown" shows guidance but does not allow the stage to advance until a measured value is entered.

The blood-pressure stage includes measurement guidance: rest before measuring, sit with back support and feet flat, place the cuff on the bare upper arm, keep the arm at heart level and avoid talking. The cholesterol stage explains that cholesterol is obtained through a blood test and cannot be determined from symptoms or a questionnaire.

### 4.8.3 BMI Calculation

Height can be entered in centimetres or feet and inches. Feet and inches are converted as:

*Eq. (4.1):* height(cm) = feet × 30.48 + inches × 2.54

BMI is calculated as:

*Eq. (4.2):* BMI = weight(kg) / height(m)²

The result is displayed to two decimals and labelled "system calculated". The canonical height is stored in centimetres, so switching units does not change the value. Inches are limited to 0–11 and feet to 0–8. Weight is entered in kilograms. BMI between 10 and 60 kg/m² is accepted. Values outside that range, and missing, zero or negative measurements, are blocked with an explanatory message. Measurements are never clipped, capped or replaced, and height and weight are not sent to the API.

### 4.8.4 Stress Questionnaire

The stress questionnaire contains three questions about feeling overwhelmed, difficulty relaxing and feeling under pressure. Each is answered on a five-point frequency scale from Never to Always. The three answers are required. Their average is mapped linearly to the model's 1–10 stress score:

*Eq. (4.3):* stress_level = round(((average − 1) / 4) × 9 + 1)

The result is labelled "questionnaire derived". The mapping is an application-defined approximation; the questionnaire is not a validated clinical instrument.

### 4.8.5 Review and Verification

The review stage shows every feature, its value and its source. If blood pressure or cholesterol is self-measured, self-reported or unknown, an amber warning names the unverified measurements and an acknowledgement checkbox becomes mandatory. The prediction button remains disabled until the box is checked. If both measurements are professionally verified, the warning is replaced by a note that the prediction still comes from an academic prototype.

The result carries the provenance forward. A health-information notice names the unverified measurements and explains that the reliability of the result may be affected. The notice is dynamic: it is omitted when both measurements are verified. The general prototype disclaimer is always shown.

### 4.8.6 Persistence

Assessment answers live in memory while the page is open. Closing the dialog keeps the current stage for the session; refreshing the page resets the assessment. A completed prediction is saved to the same per-user history store as a direct prediction, with the measurement sources, verification statuses, units and acknowledgement flag attached. No new database or server-side patient store is introduced.

## 4.9 Prediction Workflow

Figure 4 shows the prediction workflow. The steps are:

1. **User input.** The user completes the direct form or the guided assessment. The client reads the values and performs field-level validation.
2. **Client validation.** Required fields, numeric bounds, categorical options and, in the assessment, measurement sources and BMI support are checked. Invalid input is highlighted and the request is not sent.
3. **Feature preparation.** The client builds a patient object containing exactly the ten model features. Height and weight are excluded; BMI is included.
4. **API request.** The client sends `POST /api/predict` with the selected model key and the patient object.
5. **Server validation.** The API checks the body size, JSON shape, model key, required fields, numeric finiteness, bounds and categorical options.
6. **Inference.** `_engine.js` standardises the numerical features, one-hot encodes the categorical features and applies the selected model's arithmetic. It also scores the other three models for comparison.
7. **Response.** The API returns the classification, scores, band, drivers, flags, comparison and warnings.
8. **Rendering.** The client displays the result, adds the measurement-verification notice where applicable, and saves the record to history.

The workflow has two important properties. First, the client never computes the model score. It only validates and renders. This prevents the browser from diverging from the trained model. Second, the server never trusts the client's validation. It repeats the checks with the same bounds. The duplication is intentional: the client check improves usability, and the server check protects the API.

## 4.10 Security and Privacy Considerations

The project implements several security and privacy measures, and it also has clear limitations. The report distinguishes the two.

**Implemented measures.**

- Passwords are salted and hashed with PBKDF2-SHA-256 (150,000 iterations, 256-bit output) using the Web Crypto API. Plaintext passwords are never stored.
- Password verification uses a constant-time comparison.
- Sessions have a version, an expiry and a storage scope. Expired or malformed sessions are rejected.
- New passwords must be at least eight characters and contain a letter and a number.
- Account records and history are scoped to the browser and can be deleted by the user.
- The API is stateless and does not persist patient values.
- The API enforces a 1 MB body limit, validates every field server-side, returns generic `500` errors and does not expose stack traces.
- Cross-origin access is allowlisted. Same-origin and localhost preview origins are accepted; other origins are rejected unless listed in `ALLOWED_ORIGINS`.
- The Vercel configuration and the local preview server define a Content Security Policy, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy` and HSTS. The deployed configuration's header behaviour is discussed in Chapter Five.
- The interface displays academic, privacy and non-diagnostic notices at authentication, prediction, assessment and profile points.

**Limitations.**

- Browser-local authentication is not a security boundary. Anyone with access to the browser profile can modify local storage, and the API does not authenticate the caller.
- Browser storage is not encrypted. The interface instructs users not to enter real patient-identifiable or confidential information.
- There is no server-side audit trail, no role-based authorization and no multi-device account.
- The public API has no built-in rate limiter. Serverless instances do not share memory, so rate limiting must be applied at the platform or CDN layer.
- The API's CORS policy reduces browser-based cross-origin calls but does not prevent direct HTTP clients from calling the endpoint.
- The system has not undergone a penetration test, a threat-model review or a regulatory security assessment.

These measures are consistent with the project's status as an academic prototype. They are not sufficient for a production clinical system. The NIST AI Risk Management Framework emphasises that trustworthy AI requires attention to validity, reliability, safety, security, privacy, fairness, explainability and accountability across the system lifecycle [25]. CardioCare addresses some of these dimensions at the demonstration level, but it does not implement the governance, monitoring and accountability structures that a clinical deployment would require.

<!-- PAGEBREAK -->

# CHAPTER FIVE: SYSTEM TESTING, MODEL EVALUATION AND DEPLOYMENT

## 5.1 Software Testing Strategy

The project used a combination of automated verification and manual inspection. The automated checks focus on two high-risk areas: numerical consistency between the Python and JavaScript inference paths, and accessibility contracts that are easy to remove during interface changes. Manual inspection covered the rendering of the dashboard, dataset, models, prediction, assessment, history and profile pages, together with the responsive layout at desktop and mobile widths.

The testing that was actually conducted can be grouped as follows.

- **Model inference verification.** `scripts/verify_js.cjs` replays all four exported pipelines over all 500 records and compares the JavaScript scores with the scikit-learn reference. It checks the maximum absolute probability difference, label agreement and a validation case.
- **Accessibility regression testing.** `tests/accessibility.test.cjs` uses Node's built-in test runner to check markup and CSS contracts for the stress questionnaire, form fields and error associations, modal focus handling, dataset tabs, navigation and notifications, skip link and main content, contrast tokens, and slideshow controls.
- **API behaviour checks.** The API was exercised with valid requests, missing fields, out-of-range values and an unknown model. The observed status codes and response shapes are reported in Section 5.3.
- **Deployment checks.** The production alias was requested over HTTPS, and the API was exercised with `GET` and `POST` after deployment. The served JavaScript bundle was inspected to confirm that it contained the current terminology.
- **Python syntax and import checks.** The Python packages and entry points were compiled to confirm that they are syntactically valid in the recorded environment.
- **Manual interface review.** The pages were inspected at 1440 × 1000 and 390 × 844 to confirm layout, labels, notices and account identity. This is visual inspection, not a formal usability study.

The project did **not** conduct a formal unit-test suite for the Python modules, an automated browser end-to-end suite, a cross-browser compatibility matrix, a load or stress test, a penetration test, a clinical usability study or a user acceptance test with external participants. The report does not claim that these activities occurred. The absence of formal functional test records is addressed in Section 5.2 by providing a test-case template that can be executed in a future evaluation.

## 5.2 Functional Testing

The repository does not contain a formal functional test log with test identifiers, expected results, actual results and pass/fail status for each interface feature. The features were exercised during development and during the screenshot capture described in Chapter Four, but those interactions were not recorded as a structured test suite. To avoid inventing results, Table 12 provides a proposed functional test-case template rather than claiming that every case was formally executed.

*Table 12. Proposed functional test-case template for future execution (not a record of completed tests).*

| Test ID | Feature | Input or action | Expected result | Actual result | Status |
| --- | --- | --- | --- | --- | --- |
| FT-01 | Create account | Valid name, email and password | Account created; dashboard opens; session stored | To be recorded | Not executed as a formal test |
| FT-02 | Reject weak password | Password shorter than 8 characters or without a digit | Inline error; account not created | To be recorded | Not executed as a formal test |
| FT-03 | Sign in | Valid local credentials | Dashboard opens; session restored | To be recorded | Not executed as a formal test |
| FT-04 | Reject invalid sign-in | Unknown email or wrong password | Generic “Email or password is incorrect” message | To be recorded | Not executed as a formal test |
| FT-05 | Direct prediction | Ten valid features | Model classification, score and comparison rendered | To be recorded | Not executed as a formal test |
| FT-06 | Direct prediction validation | Missing age or out-of-range BMI | Field error; no API request | To be recorded | Not executed as a formal test |
| FT-07 | Guided assessment | Complete all eight stages with verified measurements | Review shows sources; prediction enabled without acknowledgement | To be recorded | Not executed as a formal test |
| FT-08 | Unverified measurement | Self-reported BP and cholesterol | Amber warning; acknowledgement required; result notice names both | To be recorded | Not executed as a formal test |
| FT-09 | BMI boundary | Height 150 cm, weight 140 kg | BMI 62.22; blocked as outside 10–60 kg/m² | To be recorded | Not executed as a formal test |
| FT-10 | Height unit switch | 5 ft 8 in, 70 kg | BMI 23.46; centimetre equivalent shown | To be recorded | Not executed as a formal test |
| FT-11 | History persistence | Run two predictions, open History | Both records listed for the signed-in account | To be recorded | Not executed as a formal test |
| FT-12 | Export history | Select Export CSV | CSV download contains the visible records | To be recorded | Not executed as a formal test |
| FT-13 | Delete record | Select the delete action on one row | Record removed; count decreases | To be recorded | Not executed as a formal test |
| FT-14 | Profile update | Change name and role, save | Workspace reflects the new values | To be recorded | Not executed as a formal test |
| FT-15 | Sign out | Select Sign out | Session cleared; authentication screen shown | To be recorded | Not executed as a formal test |

The template is deliberately conservative. It distinguishes the expected behaviour, which is known from the code, from the actual result, which was not captured in a formal log. A future evaluation should execute each case, record the observed result and preserve screenshots or logs as evidence. The template can also be extended with non-functional cases for keyboard navigation, screen-reader output, browser compatibility and API latency.

## 5.3 API Testing

The API contract is defined in `api/predict.js` and implemented by `api/_engine.js`. Table 13 summarises the behaviours that were verified by direct requests and by reading the handler. The requests were sent to the local preview server and to the production alias.

*Table 13. API behaviour and error contract.*

| Case | Request | Observed or specified response |
| --- | --- | --- |
| Service metadata | `GET /api/predict` | `200` with service name, training timestamp, decision rule, model catalogue and usage note |
| Valid prediction | `POST` with model and ten valid features | `200` with prediction, label, positive and negative scores, threshold, band, drivers, clinical indicators, inputs and four-model comparison |
| Missing fields | `POST` with only an age | `422` with `errors` naming each missing or invalid field |
| Out-of-range value | Age 5, or BMI above 60 | `422` with a bounds message for the field |
| Unknown model | `model: "unknown"` | `400` with an error and the available model keys |
| Malformed JSON | Invalid JSON body | `400` with “Request body must be valid JSON.” |
| Non-object body | JSON array or scalar | `400` with “Request body must be a JSON object.” |
| Oversized body | Body above 1 MB | `413` with a size-limit message |
| Unsupported method | `PUT` or `DELETE` | `405` with an `Allow` header |
| Unexpected failure | Internal exception | `500` with a generic message; details logged server-side |
| Cross-origin request | Origin not allowlisted | `403` with “Origin not allowed.” |

A representative successful request used the model `logistic_regression` and the profile age 68, systolic blood pressure 152 mmHg, cholesterol 275 mg/dL, BMI 33.5 kg/m², physical activity 0, stress 8, male, smoker, diabetes and family history. Both the local and deployed APIs returned `200` with a score of `0.501781`, the label “Model classification: Positive” and the band “Intermediate model-estimated score”. This is the same value that the parity reference produces for the logistic regression pipeline, which is expected because the API replays the exported arithmetic.

A representative invalid request contained only `age: 5`. The API returned `422` with field-level errors for age, blood pressure, cholesterol and BMI. This confirms that validation is performed server-side and that the error shape is usable by the client.

The API does not implement authentication, per-user quotas or a rate limiter. The handler comments and the README state that reliable rate limiting belongs at the platform or CDN layer because serverless instances do not share memory. No such platform-level rate limit was configured or verified.

## 5.4 Model Evaluation

The model evaluation uses the 100-record held-out test partition. The partition contains 53 positive and 47 negative records. Every model uses the positive-class score from `predict_proba` and the same decision threshold of 0.50. Table 14 reports the held-out results.

*Table 14. Held-out test performance at the 0.50 decision threshold (n = 100).*

| Model | Accuracy | Precision | Recall | F1 (positive) | Macro F1 | Specificity | ROC-AUC | CV F1 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Logistic Regression | 0.560 | 0.562 | 0.774 | **0.651** | 0.528 | 0.319 | 0.505 | 0.614 |
| Decision Tree | 0.460 | 0.474 | 0.170 | 0.250 | 0.414 | 0.787 | 0.484 | 0.522 |
| Random Forest | 0.570 | 0.581 | 0.679 | 0.626 | 0.560 | 0.447 | 0.533 | 0.555 |
| Support Vector Machine | 0.530 | 0.530 | 1.000 | 0.693 | 0.346 | 0.000 | 0.412 | 0.582 |

The cross-validated F1 column repeats the selection evidence from Table 8. The held-out F1 is not the selection criterion; it is the final estimate for each fitted model. The two columns are presented together so that a reader does not confuse selection performance with test performance.

![Held-out classification metrics by model](figures/model_metrics.png)

*Figure 15. Held-out accuracy, precision, recall and positive-class F1 for the four classifiers at the 0.50 threshold.*

Several observations follow from Table 14 and Figure 15.

First, the logistic regression has the highest positive-class F1 (0.651) and the highest recall (0.774), but its specificity is only 0.319. It classifies 41 of 53 positive records correctly and 15 of 47 negative records correctly. It therefore misses 12 positive records and raises 32 false alarms. This is a high-sensitivity, low-specificity operating point.

Second, the decision tree has the highest specificity (0.787) but the lowest recall (0.170). It correctly identifies 37 of 47 negative records but only 9 of 53 positive records. Its F1 is 0.250. A clinician would see a model that is reassuring for most negative patients but misses four out of five positive ones.

Third, the random forest is the most balanced on accuracy (0.570) and macro F1 (0.560), but its ROC-AUC is only 0.533 and its positive-class F1 is 0.626. It is not clearly superior to logistic regression on the positive class, and its ranking ability remains close to chance.

Fourth, the SVM has recall 1.000 because it classifies every test record as positive. Its specificity is 0.000, its macro F1 is 0.346 and its ROC-AUC is 0.412, which is below chance. The high recall is an artefact of a degenerate operating point, not evidence of a useful model. The interface and the report state this explicitly.

The accuracy values have wide confidence intervals because the test set is small. The 95% Wilson interval for logistic regression accuracy is approximately 46.2% to 65.3%; for the decision tree, 36.6% to 55.7%; for the random forest, 47.2% to 66.3%; and for the SVM, 43.3% to 62.5%. These intervals overlap substantially, so the ranking of models by a single test metric is unstable.

![Held-out ROC curves](figures/roc_curves.png)

*Figure 16. Receiver operating characteristic curves for the four classifiers on the held-out test partition, with the chance diagonal.*

Figure 16 shows that all four ROC curves lie close to the diagonal. The logistic regression AUC is 0.505, the decision tree 0.484, the random forest 0.533 and the SVM 0.412. An AUC of 0.50 means that the model's ranking is no better than chance. The random forest is marginally above chance, but the difference is small relative to the uncertainty of a 100-record test set. The SVM curve lies below the diagonal because its ranking is inversely related to the outcome on this sample.

The cross-validated results in Table 8 tell a similar story. The highest mean cross-validated ROC-AUC is 0.538 for the SVM, followed by 0.531 for logistic regression, 0.508 for the random forest and 0.497 for the decision tree. The highest mean cross-validated F1 is 0.614 for logistic regression. The selection rule chooses logistic regression because F1 is the pre-specified criterion. The model is therefore the best of four weak models under the project's rule, not a clinically validated classifier.

## 5.5 Confusion Matrix Analysis

Table 15 expands the confusion matrices into counts and derived error rates. The false positive rate is FP / (FP + TN); the false negative rate is FN / (FN + TP); the negative predictive value is TN / (TN + FN).

*Table 15. Confusion-matrix counts and derived measures at the 0.50 threshold.*

| Model | TN | FP | FN | TP | False positive rate | False negative rate | PPV | NPV |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Logistic Regression | 15 | 32 | 12 | 41 | 68.1% | 22.6% | 56.2% | 55.6% |
| Decision Tree | 37 | 10 | 44 | 9 | 21.3% | 83.0% | 47.4% | 45.7% |
| Random Forest | 21 | 26 | 17 | 36 | 55.3% | 32.1% | 58.1% | 55.3% |
| Support Vector Machine | 0 | 47 | 0 | 53 | 100.0% | 0.0% | 53.0% | Not defined |

![Confusion matrices](figures/confusion_matrices.png)

*Figure 17. Held-out confusion matrices for the four classifiers at the 0.50 threshold, with specificity and ROC-AUC annotated.*

The confusion matrices make the trade-offs visible. The logistic regression's high recall comes at the cost of a 68.1% false-positive rate: more than two thirds of patients without the recorded label are classified positive. The decision tree does the opposite, with an 83.0% false-negative rate. The random forest sits between them, with a 55.3% false-positive rate and a 32.1% false-negative rate. The SVM collapses to a single-cell pattern: all 100 records are predicted positive.

These patterns have different implications. A false negative may delay investigation or reassurance; a false positive may cause anxiety, unnecessary tests or overtreatment. Neither error is acceptable in a clinical setting without evidence that the benefits outweigh the harms at a specified operating point. The project does not perform a decision-curve analysis or a cost-benefit analysis, so it cannot justify a particular threshold on clinical grounds [16]. The 0.50 threshold is a transparent default, not a clinical recommendation.

The negative predictive values are also modest. For logistic regression, the NPV is 55.6%, which means that among patients classified negative, only about 56% are actually negative in this test sample. For the decision tree, the NPV is 45.7%. These values reflect the near-chance discrimination and the class balance; they are not evidence of a useful rule-out tool.

## 5.6 Comparative Model Analysis

The four models represent different inductive biases, and their behaviour on this sample reflects those differences.

**Logistic regression** is the most stable and interpretable model. It has the highest cross-validated F1 (0.614) and the highest test F1 (0.651). Its coefficients can be converted into patient-specific contributions, which the interface displays. Its weakness is that it assumes a linear relationship on the log-odds scale and that its high recall is achieved at a low specificity. In a larger sample with real signal, regularisation and feature engineering might change its behaviour, but the current result is limited by the data.

**Decision tree** is the most conservative model. Its depth and leaf-size constraints produce a small tree that predicts positive only for a narrow region of feature space. This yields high specificity and low recall. The tree is easy to inspect, but a single tree is unstable and its global importance does not explain an individual prediction. Its test ROC-AUC of 0.484 is below chance.

**Random forest** is the most flexible model. It captures non-linearities and interactions and produces the highest accuracy and macro F1 on the test set. However, its positive-class F1 (0.626) is lower than logistic regression's, and its ROC-AUC (0.533) is only marginally above chance. The ensemble does not overcome the weak signal in the data. Its global feature importance is not patient-specific.

**Support vector machine** is the least suitable model for this application at the chosen threshold. The RBF kernel produces a flexible boundary, but on this sample the Platt-scaled scores lead to a degenerate classification in which every test record is positive. The model's recall of 1.000 is therefore meaningless without its specificity of 0.000. The SVM also lacks a native per-patient explanation, which limits its usefulness in an interface that aims to show why a score was produced.

The project selects logistic regression by mean cross-validated F1. This is a defensible choice under the stated criterion: it balances precision and recall on the positive class, it is interpretable and it is the best-performing model on the held-out positive-class F1. It is not a claim that logistic regression is the best clinical model. A clinical evaluation would need to specify the decision threshold, the relative costs of false positives and false negatives, the calibration of the scores and the intended care pathway before any model could be recommended.

## 5.7 Python and JavaScript Inference Consistency

The web edition does not run Python. It replays the fitted pipelines in JavaScript using parameters exported from scikit-learn. The parity test is therefore essential: without it, the web edition could display scores that differ from the model that was evaluated.

`scripts/verify_js.cjs` loads `artifacts/parity_reference.json`, which contains the scikit-learn positive-class probability and label for all 500 records under each model. It runs the JavaScript engine on the same records and compares the results. The tolerance is 10⁻⁸. Table 16 reports the observed results.

*Table 16. Verification activities and observed results (28 November 2026).*

| Activity | Command or method | Observed result |
| --- | --- | --- |
| JavaScript inference parity | `node scripts/verify_js.cjs` | PASS for all four models over 500 records; maximum absolute differences: LR 4.989 × 10⁻¹³, DT 0, RF 5.033 × 10⁻¹³, SVM 4.995 × 10⁻¹³; zero label mismatches |
| Validation acceptance | Included in parity script | A real dataset row was accepted by the JavaScript validator |
| Accessibility contracts | `node --test tests/accessibility.test.cjs` | 8 tests passed, 0 failed |
| Python compilation | `python -m compileall -q heart_ml views app.py train_models.py` | Completed without syntax errors |
| API metadata | `GET /api/predict` | `200`; four models returned |
| API prediction | `POST /api/predict` with a valid profile | `200`; score 0.501781; label “Model classification: Positive” |
| API validation | `POST /api/predict` with only `age: 5` | `422`; per-field errors for age, blood pressure, cholesterol and BMI |
| Production page | HTTPS request to the alias | `200`; expected title and application bundle |

The maximum difference of 5.033 × 10⁻¹³ is far below the 10⁻⁸ tolerance and is consistent with floating-point rounding differences between the two runtimes. A difference of this size cannot change a label unless a score lies within 10⁻¹³ of the threshold, which did not occur in the 500-record sample. The zero label mismatches confirm that the web edition and the Python edition produce the same classifications on the dataset used for training and evaluation.

Parity matters for three reasons. First, it allows the reported metrics to describe the model that the web edition actually serves. Second, it makes the export auditable: a reviewer can compare the JSON parameters with the scikit-learn objects and re-run the test. Third, it catches accidental changes to the engine, such as a different scaler formula or a different tree traversal rule.

The parity test does not cover every possible input. It covers the 500 dataset records and one validation case. It does not cover out-of-range values, unseen categories or malformed payloads. Those paths are covered by validation tests and by the API's error handling, but not by a property-based or fuzzing test.

## 5.8 Deployment and Execution

The web edition is configured for Vercel [26]. `vercel.json` defines a static build for `public/**`, a Node function for `api/predict.js` with a 10-second maximum duration and 1024 MB of memory, a route for `/api/predict`, a catch-all route to the static files, cache-control for `/data/*` and a set of security headers. `.vercelignore` excludes the Python training code, the raw dataset, the Streamlit views, the screenshots and the report so that Vercel does not attempt to build a Python function.

A public deployment exists. The project README lists `https://heart-disease-prediction-ten-chi.vercel.app`, and the alias returned `200` during verification. The deployment was refreshed after the Phase 1–3 changes. The served JavaScript bundle contained the current model-classification wording, and the API returned the current labels and band names. Table 17 records the deployment status.

*Table 17. Deployment status summary.*

| Component | Status | Evidence or note |
| --- | --- | --- |
| Static web edition | Deployed on Vercel | Production alias returns `200`; bundle contains current UI code |
| Prediction API | Deployed as a Node function | `GET` and `POST` return `200`; validation returns `422` |
| Production alias | Active | `https://heart-disease-prediction-ten-chi.vercel.app` |
| Custom domain | Not configured | No custom domain was verified |
| Streamlit edition | Local only | No public Streamlit host was configured or verified |
| Database | None | No server-side patient store |
| Environment variables | Optional `ALLOWED_ORIGINS` | Same-origin and localhost previews are accepted by default |
| Monitoring and alerting | Not configured | No uptime monitor, error tracker or analytics were verified |
| Rate limiting | Not configured | Serverless instances do not share memory; platform-level limits would be required |
| Custom security headers | Configured but not applied by the current Vercel build | The legacy `builds` configuration takes precedence; only Vercel's automatic HSTS header was observed |

The last row is an important qualification. The `vercel.json` file defines a Content Security Policy, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy` and HSTS. A header inspection of the production alias showed Vercel's automatic HSTS header but not the project-defined headers. The likely cause is the legacy `builds` configuration, which takes precedence over the modern `headers` block. The application and API function correctly, but the intended header policy is not enforced in production. This should be corrected before the deployment is treated as security-hardened.

The deployment is a demonstration, not a production clinical service. It has no service-level agreement, no monitoring, no incident response plan, no backup and no regulatory approval. The report does not claim that it is suitable for real patient use.

## 5.9 Installation and Execution Requirements

The following commands are taken from the repository's README and configuration. They assume a Windows environment with Python and Node.js installed; equivalent commands apply on macOS and Linux.

**Prerequisites.**

- Python 3.15 or a compatible version.
- Node.js 20 or later.
- A modern browser with Web Crypto support (HTTPS or localhost).
- Approximately 200 MB of free disk space for the virtual environment and dependencies.

**Streamlit edition.**

```
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python train_models.py
streamlit run app.py
```

`train_models.py` retrains all four models, writes the Joblib pipelines and metadata, exports the edge bundle and parity reference, and publishes the static JSON files. The README estimates approximately 10 seconds for training; the recorded run took 7.1 seconds.

**Web edition.**

```
node scripts/dev_server.cjs
```

The local preview server serves the static site and mounts the real serverless handler at `http://localhost:4173`. Alternatively, the Vercel CLI reproduces the production routing:

```
npx vercel dev
```

**Verification.**

```
node scripts/verify_js.cjs
node --test tests/accessibility.test.cjs
```

The first command checks inference parity over all 500 records. The second runs the accessibility contract tests. On systems where PowerShell blocks `npm.ps1`, the tests can be invoked directly with `node`, as shown.

**Deployment.**

```
npx vercel --prod
```

The deployment uses the linked Vercel project and the configuration in `vercel.json`. It does not require the Python environment.

## 5.10 Deployment Limitations

The deployment arrangement has several constraints.

- **Serverless execution.** The API function has a 10-second maximum duration and 1024 MB of memory. Inference is fast because the bundle is loaded once per instance, but cold starts and platform limits still apply.
- **Bundle size.** `api/model_data.json` is approximately 2 MB. This is acceptable for the current function but would grow with a larger forest or additional models.
- **No Python at runtime.** The web edition cannot use the Joblib pipelines directly. Any change to the model must be followed by an export and a parity check.
- **Browser storage.** Accounts and history are local to the browser. They are not synchronized across devices and can be lost when browser data is cleared.
- **Authentication.** The web edition's authentication is a local demonstration. The API has no identity and cannot enforce authorization.
- **No rate limiting.** The public endpoint could be called repeatedly by a direct client. Platform-level quotas or a gateway would be required.
- **Header configuration.** The intended security headers are not applied under the current legacy build configuration, as noted in Section 5.8.
- **No monitoring.** There is no error tracking, uptime monitoring or usage analytics. A failure would be visible only to a user.
- **Single region and platform dependency.** The deployment depends on Vercel's platform, routing and function runtime. There is no documented fallback.
- **Streamlit hosting.** The Streamlit edition is not deployed. A Python-capable host with WebSocket support would be required.
- **No clinical governance.** There is no ethics approval for patient data, no clinical safety case, no regulatory review and no data-processing agreement.

These limitations are consistent with the project's academic scope. They should be resolved before any attempt to use the system with real patients or in a clinical workflow.

<!-- PAGEBREAK -->

# CHAPTER SIX: DISCUSSION, CONCLUSION AND RECOMMENDATIONS

## 6.1 Discussion of Findings

The project set out to design, implement and evaluate a machine-learning-based heart-disease prediction system. The findings must be read at two levels: the performance of the models and the behaviour of the software system. The two levels are related but not equivalent. A working interface does not validate a model, and a weak model does not imply that the software engineering is unsound.

### 6.1.1 Dataset Characteristics

The dataset is small, complete and synthetic. It contains 500 records, ten features and a binary target, with no missing cells and no duplicate rows. The class balance is mild: 266 positive and 234 negative records. The numerical features have plausible ranges for an adult clinical sample, but the boundaries are regular (blood pressure 90–179 mmHg, cholesterol 150–299 mg/dL, BMI 18.1–40.0 kg/m²), which is consistent with a generated dataset.

The most important finding is the weakness of the associations. The largest absolute Pearson correlation between a numerical feature and the target is 0.067, and the largest between any two numerical features is 0.063. The categorical features show only small differences in positive rate: 57.5% for smokers versus 48.3% for non-smokers, and 54.7% for males versus 51.9% for females. These values are compatible with sampling noise in a 500-record sample.

This weak signal explains the model results. A supervised learner can memorise the training sample, but it cannot learn a stable relationship that generalises to the test partition. The near-chance ROC-AUC values are therefore not a failure of the algorithms; they are an honest reflection of the data. The project reports them unchanged because the alternative—selecting a favourable split, tuning on the test set or omitting weak results—would misrepresent the evidence.

### 6.1.2 Model Performance

Logistic regression was selected by mean cross-validated F1 (0.6137). On the held-out test set it achieved accuracy 0.560, precision 0.562, recall 0.774, positive-class F1 0.651 and ROC-AUC 0.505. The high recall is paired with low specificity (0.319): the model identifies most positive records but misclassifies most negative ones. The random forest achieved the highest accuracy (0.570) and macro F1 (0.560), but its ROC-AUC (0.533) remained close to chance and its positive-class F1 (0.626) was lower than logistic regression's. The decision tree was conservative, with high specificity (0.787) and very low recall (0.170). The SVM predicted every test record as positive, producing recall 1.000, specificity 0.000 and ROC-AUC 0.412.

The differences among the models are small relative to the uncertainty of a 100-record test set. The 95% Wilson intervals for accuracy overlap widely. The ranking of models by a single metric is therefore unstable, and the selection should be understood as a choice under a stated criterion rather than a definitive ordering. The highest cross-validated ROC-AUC belonged to the SVM (0.5383), not to the selected logistic regression (0.5311), which illustrates that different criteria can rank the same models differently.

The project did not perform calibration analysis, decision-curve analysis, subgroup fairness analysis or external validation. These omissions limit what can be concluded. A model with an AUC near 0.50 has no demonstrated ability to discriminate between patients with and without the recorded label, and a model with a high recall but low specificity may cause more harm than benefit if used to trigger investigations. The scores are model outputs, not clinical probabilities, and the interface states this repeatedly.

### 6.1.3 Software Implementation

The software component achieved its objectives. The web edition provides a complete workflow from local authentication to dataset inspection, model comparison, direct prediction, guided assessment, history and profile management. The Streamlit edition provides a complementary analytical workflow with direct access to the Joblib pipelines. The two editions share the same metadata and decision rule.

The dual-runtime design is technically successful. The JavaScript engine reproduces the scikit-learn scores over all 500 records with a maximum absolute difference of 5.033 × 10⁻¹³ and zero label mismatches. This is stronger evidence than a handful of spot checks and demonstrates that the exported arithmetic is faithful. The parity test also provides a regression guard: a change to the export or the engine that breaks consistency will be detected.

The guided assessment is the most substantial interface contribution. It collects the same ten features as the direct form but adds measurement provenance, unit conversion, BMI calculation, a stress questionnaire, a review stage and a verification acknowledgement. The design responds to a real weakness in many prediction demonstrations: a blood-pressure or cholesterol value is accepted without any indication of whether it was professionally measured, self-reported or estimated. CardioCare does not solve the underlying clinical problem, but it makes the provenance visible and carries it into the result.

The accessibility work is partial but concrete. The interface has a skip link, semantic landmarks, labelled fields, fieldsets and legends, error associations, a focus-trapped dialog, keyboard-operable tabs and radios, visible focus styles and contrast tokens. Eight automated contract tests protect these behaviours. The project does not claim WCAG conformance, and a full audit with assistive technology remains outstanding.

The security work is also partial. Passwords are salted and hashed with PBKDF2-SHA-256, sessions have expiry and scope, the API validates input and limits body size, and CORS is allowlisted. However, authentication is browser-local, storage is unencrypted, the API has no identity and there is no rate limiting. These are acceptable for an academic demonstration only because the interface instructs users not to enter real patient information.

### 6.1.4 Testing Outcomes

The verification activities that were actually performed passed. The parity test passed for all four models. The accessibility contract tests passed 8 of 8. The Python code compiled without syntax errors. The API returned the expected status codes for valid, invalid and unknown-model requests. The production alias returned `200` and served the current bundle.

These results do not constitute a comprehensive test programme. There is no formal functional test log, no automated browser end-to-end suite, no cross-browser matrix, no load test, no penetration test, no clinical usability study and no user acceptance test. The report provides a test-case template for future work rather than presenting unrecorded interactions as formal tests.

### 6.1.5 Practical and Academic Implications

The practical implication is that a complete ML system can be built and deployed with a small technology stack, but that deployment does not create clinical validity. The model's performance is limited by the data, and the interface's disclaimers are not a substitute for validation. A real clinical system would require a representative cohort, external validation, calibration, a prospective evaluation, clinical governance and regulatory review.

The academic implication is that negative results are informative. The project demonstrates a reproducible workflow, a leakage-safe pipeline, a pre-specified selection rule, a held-out evaluation and a parity check. It also demonstrates how to report weak performance without hiding it. This is a more useful contribution than a single optimistic accuracy value, because it shows where the evidence stops and what would be required to go further.

## 6.2 Project Achievements

Table 18 maps each objective from Section 1.4 to the evidence that supports it.

*Table 18. Objectives and supporting evidence.*

| Objective | Evidence | Extent achieved |
| --- | --- | --- |
| Examine and characterise the dataset | 500 × 11 records verified; 0 missing cells; 0 duplicates; class distribution, ranges, descriptive statistics and correlations reported | Achieved |
| Build a leakage-safe pipeline and train four classifiers | `Pipeline(StandardScaler, OneHotEncoder, classifier)`; stratified 80/20 split; five-fold stratified CV; four fitted pipelines persisted | Achieved |
| Evaluate and compare the classifiers | Accuracy, precision, recall, F1, macro F1, specificity, ROC-AUC, confusion matrices and ROC curves reported from the held-out partition | Achieved |
| Select a model using a defined criterion | Mean cross-validated F1; logistic regression selected at 0.6137 | Achieved |
| Implement a web-based prediction system | Static web edition, six sections, serverless API and JavaScript inference engine | Achieved |
| Implement a second analytical application | Streamlit edition with six pages and direct Joblib loading | Achieved |
| Provide transparent communication and provenance | Dataset and model pages, explanations, rule-based flags, guided assessment, verification notices and disclaimers | Achieved |
| Verify Python–JavaScript consistency | 500-record parity test, maximum difference 5.033 × 10⁻¹³, zero label mismatches | Achieved |
| Document limitations and deployment status | Limitations in Chapters One, Five and Six; deployment status and header issue recorded | Achieved |

The objectives concerned the design, implementation and evaluation of the system, not the achievement of a clinical performance target. On that basis, all objectives were met. The model's discrimination is weak, but the project does not claim otherwise.

## 6.3 Limitations

The limitations of the project can be grouped into data, model, software, evaluation and deployment.

**Data limitations.**

- The dataset is synthetic and contains only 500 records. It does not represent a real clinical population, a hospital catchment area or a care pathway.
- The workbook has no data dictionary. The meanings of `blood_pressure` and `cholesterol` are documented interpretations, not verified definitions.
- The target label's provenance, timing and clinical confirmation are unknown.
- The features omit symptoms, examination findings, electrocardiography, cardiac imaging, kidney function, inflammatory markers, medication use and social determinants.
- The dataset has no patient identifier, no dates and no repeated measurements, so temporal validation and patient-level splitting are impossible.
- The associations are very weak, which limits what any model can learn.

**Model limitations.**

- All held-out ROC-AUC values are close to chance, and the selected model's AUC is 0.505.
- The models have not been calibrated. Scores are not clinical probabilities.
- No decision-curve, cost-benefit or net-benefit analysis was performed.
- No subgroup fairness analysis was performed. Performance may differ by sex, age or other groups, but the sample is too small to estimate subgroup effects reliably.
- Hyperparameters were not tuned by search; they were fixed at conventional values. A search might change the results, but it would also increase the risk of overfitting the small sample.
- The models use a single 0.50 threshold, which is a transparency choice rather than a clinical optimum.

**Software limitations.**

- Browser-local authentication is not a security boundary, and local storage is unencrypted.
- There is no server-side patient store, audit trail, role-based authorization or multi-device history.
- The API has no authentication, no rate limiting and no monitoring.
- The Streamlit edition lacks authentication, history and the guided assessment.
- The two editions have different feature sets and are not interchangeable.
- The interface relies on client-side rendering and has no automated browser end-to-end test suite.
- Accessibility has been improved but not formally audited.
- The deployment's custom security headers are not applied under the current Vercel configuration.

**Evaluation limitations.**

- The test set contains 100 records, so the confidence intervals are wide.
- The evaluation uses a single random split. A repeated nested cross-validation would give a more stable estimate.
- There is no external validation cohort.
- There is no prospective or silent-mode evaluation in a clinical workflow.
- There is no user study with clinicians or patients.
- The report's testing evidence is limited to the parity test, accessibility contracts, API probes and manual inspection.

**Deployment limitations.**

- The public deployment is a demonstration with no service-level agreement, monitoring or incident response.
- The Streamlit edition is not hosted.
- The system has no regulatory approval, clinical safety case or data-processing agreement.
- The deployment depends on a single platform and has no documented fallback.

These limitations do not invalidate the project as an academic exercise, but they define the boundary between a demonstration and a clinical system. The report states that boundary explicitly.

## 6.4 Conclusion

This project designed, implemented and evaluated CardioCare, a machine-learning-based heart-disease prediction system. The study used a 500-record synthetic hospital dataset with ten risk-factor features and a binary target. Four classifiers—logistic regression, decision tree, random forest and support vector machine—were trained under an identical leakage-safe protocol with a stratified 80/20 split, five-fold stratified cross-validation and a fixed 0.50 decision threshold. Logistic regression was selected by mean cross-validated F1 (0.6137). On the held-out test set it achieved accuracy 0.560, precision 0.562, recall 0.774, F1 0.651 and ROC-AUC 0.505. All four models showed discrimination close to chance, which reflects the weak feature–target signal in the synthetic sample.

The software contribution comprises a static web edition with a stateless Node.js prediction API, and a local Streamlit edition that loads the saved Joblib pipelines. The web edition includes local authentication, a dashboard, dataset and model inspection, direct prediction, an eight-stage guided assessment with measurement provenance, per-user history and profile management. The JavaScript engine reproduces the scikit-learn scores over all 500 records with a maximum absolute difference of 5.033 × 10⁻¹³ and zero label mismatches. The system is deployed on Vercel, and the public alias was reachable during verification.

The project demonstrates that a complete ML system can be built with a small, inspectable stack; that preprocessing can be kept leakage-safe; that model selection can be separated from held-out evaluation; that inference can be replayed faithfully in a second runtime; and that an interface can communicate uncertainty and provenance without implying diagnostic authority. It also demonstrates that these engineering achievements do not create clinical validity. The model is not calibrated, externally validated or clinically evaluated, and it must not be used for diagnosis, triage or treatment decisions.

The appropriate conclusion is therefore measured. CardioCare succeeds as an academic prototype and as a demonstration of reproducible machine-learning engineering. It does not succeed as a clinical prediction tool, and it was not intended to. Its value lies in the completeness of the evidence chain and in the honesty with which the weak results are reported.

## 6.5 Recommendations

The following recommendations are future work. None of them is presented as a completed feature.

**Data and validation.**

1. Obtain a larger, representative clinical cohort with a documented data dictionary, label definitions and sampling frame.
2. Collaborate with clinicians to select features that are available at the intended point of care and to define the prediction time horizon.
3. Conduct external validation in a separate hospital or population, with a pre-specified analysis plan.
4. Report calibration plots, calibration slope, Brier score and decision-curve analysis alongside discrimination.
5. Audit performance by sex, age group and other relevant subgroups, with adequate sample sizes.
6. Use patient-level splitting and, where dates are available, temporal validation.

**Model development.**

7. Compare additional models, including regularised regression, gradient boosting and calibrated ensembles, under nested cross-validation.
8. Tune hyperparameters within the training folds only, and report the tuning procedure.
9. Investigate class weighting or threshold selection only with an explicit clinical justification.
10. Provide model cards that record intended use, training data, performance, limitations and monitoring requirements.

**Software and security.**

11. Replace browser-local authentication with server-side identity, authorization and audit logging before any real patient use.
12. Store patient data only in an encrypted, access-controlled system with retention and deletion policies.
13. Add rate limiting, monitoring, alerting and error tracking at the platform or gateway layer.
14. Migrate the Vercel configuration to the modern format so that the intended security headers are applied and verified.
15. Add automated browser end-to-end tests for authentication, prediction, assessment, history and export.
16. Conduct a formal WCAG 2.2 audit with keyboard, screen-reader and zoom testing.
17. Commission a penetration test and a threat-model review before public use.

**Clinical and organisational.**

18. Establish clinical governance, a safety case and a clear escalation pathway for positive or concerning results.
19. Evaluate the system in a silent-mode or prospective study before any workflow integration.
20. Conduct usability testing with clinicians and patients, including comprehension of uncertainty and disclaimers.
21. Define how measurement provenance is captured in routine care and how unverified values are handled.
22. Align the system with applicable medical-device, privacy and data-protection regulations.

**Documentation and reproducibility.**

23. Reconcile the README and CLI output with the authoritative training code, including the hyperparameter table and the model-selection description.
24. Add a data dictionary and a provenance record for the workbook.
25. Publish the exact environment, random seeds and artifact checksums alongside the report.
26. Add a formal test log and retain the outputs of the parity, accessibility and API checks for each release.

These recommendations follow from the limitations observed in this project. They are deliberately specific so that a future researcher or developer can act on them. They also make clear that the current system is a starting point for further work, not a finished clinical product.

<!-- PAGEBREAK -->

# REFERENCES

<!-- REFERENCES:START -->
[1] World Health Organization, “Cardiovascular diseases (CVDs),” fact sheet, Jul. 31, 2025. [Online]. Available: https://www.who.int/news-room/fact-sheets/detail/cardiovascular-diseases-(cvds)

[2] A. Rajkomar, J. B. Dean, and I. S. Kohane, “Machine learning in medicine,” N. Engl. J. Med., vol. 380, no. 14, pp. 1347–1358, Apr. 2019, doi: 10.1056/NEJMra1814259.

[3] C. Krittanawong et al., “Machine learning prediction in cardiovascular diseases: a meta-analysis,” Sci. Rep., vol. 10, no. 1, p. 16057, Sep. 2020, doi: 10.1038/s41598-020-72685-1.

[4] S. F. Weng, J. Reps, J. Kai, J. M. Garibaldi, and N. Qureshi, “Can machine-learning improve cardiovascular risk prediction using routine clinical data?,” PLoS ONE, vol. 12, no. 4, p. e0174944, Apr. 2017, doi: 10.1371/journal.pone.0174944.

[5] Z. Obermeyer, B. Powers, C. Vogeli, and S. Mullainathan, “Dissecting racial bias in an algorithm used to manage the health of populations,” Science, vol. 366, no. 6464, pp. 447–453, Oct. 2019, doi: 10.1126/science.aax2342.

[6] G. S. Collins, J. B. Reitsma, D. G. Altman, and K. G. M. Moons, “Transparent reporting of a multivariable prediction model for individual prognosis or diagnosis (TRIPOD): the TRIPOD statement,” Ann. Intern. Med., vol. 162, no. 1, pp. 55–63, Jan. 2015, doi: 10.7326/M14-0697.

[7] E. W. Steyerberg and Y. Vergouwe, “Towards better clinical prediction models: seven steps for development and an ABCD for validation,” Eur. Heart J., vol. 35, no. 29, pp. 1925–1931, Aug. 2014, doi: 10.1093/eurheartj/ehu207.

[8] F. Pedregosa et al., “Scikit-learn: machine learning in Python,” J. Mach. Learn. Res., vol. 12, pp. 2825–2830, 2011.

[9] D. W. Hosmer, S. Lemeshow, and R. X. Sturdivant, Applied Logistic Regression, 3rd ed. Hoboken, NJ, USA: Wiley, 2013, doi: 10.1002/9781118548387.

[10] L. Breiman, “Random forests,” Mach. Learn., vol. 45, no. 1, pp. 5–32, Oct. 2001, doi: 10.1023/A:1010933404324.

[11] C. Cortes and V. Vapnik, “Support-vector networks,” Mach. Learn., vol. 20, no. 3, pp. 273–297, Sep. 1995, doi: 10.1007/BF00994018.

[12] D. Chicco and G. Jurman, “The advantages of the Matthews correlation coefficient (MCC) over F1 score and accuracy in binary classification evaluation,” BMC Genomics, vol. 21, no. 1, p. 6, Jan. 2020, doi: 10.1186/s12864-019-6413-7.

[13] T. Fawcett, “An introduction to ROC analysis,” Pattern Recognit. Lett., vol. 27, no. 8, pp. 861–874, Jun. 2006, doi: 10.1016/j.patrec.2005.10.010.

[14] T. Saito and M. Rehmsmeier, “The precision-recall plot is more informative than the ROC plot when evaluating binary classifiers on imbalanced datasets,” PLoS ONE, vol. 10, no. 3, p. e0118432, Mar. 2015, doi: 10.1371/journal.pone.0118432.

[15] B. Van Calster, D. J. McLernon, M. van Smeden, L. Wynants, and E. W. Steyerberg, “Calibration: the Achilles heel of predictive analytics,” BMC Med., vol. 17, no. 1, p. 230, Dec. 2019, doi: 10.1186/s12916-019-1466-7.

[16] A. J. Vickers and E. B. Elkin, “Decision curve analysis: a novel method for evaluating prediction models,” Med. Decis. Making, vol. 26, no. 6, pp. 565–574, Nov. 2006, doi: 10.1177/0272989X06295361.

[17] T. Hastie, R. Tibshirani, and J. Friedman, The Elements of Statistical Learning: Data Mining, Inference, and Prediction, 2nd ed. New York, NY, USA: Springer, 2009, doi: 10.1007/978-0-387-84858-7.

[18] G. James, D. Witten, T. Hastie, and R. Tibshirani, An Introduction to Statistical Learning: with Applications in R. New York, NY, USA: Springer, 2013, doi: 10.1007/978-1-4614-7138-7.

[19] scikit-learn developers, “scikit-learn: machine learning in Python (version 1.9.1),” 2026. [Online]. Available: https://scikit-learn.org/stable/ (accessed Nov. 28, 2026).

[20] W. McKinney, “Data structures for statistical computing in Python,” in Proc. 9th Python Sci. Conf., 2010, pp. 56–61, doi: 10.25080/Majora-92bf1922-00a.

[21] C. R. Harris et al., “Array programming with NumPy,” Nature, vol. 585, no. 7825, pp. 357–362, Sep. 2020, doi: 10.1038/s41586-020-2649-2.

[22] Streamlit, “Streamlit documentation,” 2026. [Online]. Available: https://docs.streamlit.io/ (accessed Nov. 28, 2026).

[23] W3C, Web Content Accessibility Guidelines (WCAG) 2.2, W3C Recommendation, Oct. 2023. [Online]. Available: https://www.w3.org/TR/WCAG22/

[24] Mozilla, “Window: localStorage property,” MDN Web Docs. [Online]. Available: https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage (accessed Nov. 28, 2026).

[25] National Institute of Standards and Technology, Artificial Intelligence Risk Management Framework (AI RMF 1.0), NIST AI 100-1, Gaithersburg, MD, USA, Jan. 2023, doi: 10.6028/NIST.AI.100-1.

[26] Vercel, “Project configuration,” Vercel Docs. [Online]. Available: https://vercel.com/docs/project-configuration (accessed Nov. 28, 2026).
<!-- REFERENCES:END -->
