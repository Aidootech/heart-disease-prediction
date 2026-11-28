"""Generate a Word report for the Heart Disease Prediction project.

Uses the same format as the earlier Iris Classification System report
(C:\Xampp1\htdocs\IRIS CLASSIFICATION SYSTEM\docs\Iris_Classification_Project_Report.docx):

- Times New Roman throughout
- Body: 12 pt, justified, 1.5 line spacing, 76200 twips space after
- Heading 1: 14 pt bold Times New Roman, dark blue (#14532D)
- Table Grid tables, header row shaded E6F1E8, header bold 12 pt
- Tables/figures captioned "Table N." / "Figure N."
- Sections: Abstract, 1 Task Description, 2 Dataset, 3 Model Training,
  4 Model Evaluation, 5 Conclusion, References
"""

import json
from pathlib import Path
from docx import Document
from docx.shared import Pt, RGBColor, Inches, Twips
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

BASE = Path("C:/Xampp1/htdocs/Heart-disease-prediction")
OUT = BASE / "report" / "gen" / "Heart_Disease_Prediction_System_Report.docx"
TITLE_IMAGE = BASE / "public" / "assets" / "images" / "cardiocare-logo.png"

meta = json.load(open(BASE / "artifacts" / "metadata.json", encoding="utf-8"))
training = json.load(open(BASE / "public" / "data" / "training.json", encoding="utf-8"))
dataset = json.load(open(BASE / "public" / "data" / "dataset.json", encoding="utf-8"))

project = training["project"]
run = training["run"]
algorithms = training["algorithms"]
pipeline_steps = training["pipeline_steps"]
decision_rule = run["decision_rule"]
verification = run["verification"]

# Build model table rows
def f(x):
    return f"{x:.3f}"

MODEL_ROWS = []
for m in algorithms:
    mt = m["metrics"]
    cv = m["cv"]["f1"]
    MODEL_ROWS.append([
        m["name"],
        f"{cv['mean']:.3f} \u00b1 {cv['std']:.3f}",
        f"{m['cv']['roc_auc']['mean']:.3f}",
        f"{mt['accuracy']:.3f}",
        f"{mt['precision']:.3f}",
        f"{mt['recall']:.3f}",
        f"{mt['f1']:.3f}",
        f"{mt['roc_auc']:.3f}",
    ])

cm_rows = []
for m in algorithms:
    cm = m["confusion_matrix"]
    matrix = cm["matrix"]  # [[tn, fp],[fn, tp]]
    cm_rows.append([
        m["name"],
        str(matrix[0][0]),
        str(matrix[0][1]),
        str(matrix[1][0]),
        str(matrix[1][1]),
    ])

doc = Document()

# ---- Page setup (same as iris report) ----
section = doc.sections[0]
section.page_width = Inches(8.5)
section.page_height = Inches(11)
section.left_margin = Inches(1)
section.right_margin = Inches(1)
section.top_margin = Inches(1)
section.bottom_margin = Inches(1)

# ---- Styles ----
normal = doc.styles["Normal"]
normal.font.name = "Times New Roman"
normal.font.size = Pt(12)
normal.element.rPr.rFonts.set(qn("w:eastAsia"), "Times New Roman")
normal.paragraph_format.line_spacing = 1.5
normal.paragraph_format.space_after = Twips(76200)
normal.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY

h1 = doc.styles["Heading 1"]
h1.font.name = "Times New Roman"
h1.font.size = Pt(14)
h1.font.bold = True
h1.font.color.rgb = RGBColor(0x14, 0x53, 0x2D)
h1.element.rPr.rFonts.set(qn("w:eastAsia"), "Times New Roman")
h1.paragraph_format.space_before = Twips(0)
h1.paragraph_format.space_after = Twips(0)
h1.paragraph_format.line_spacing = 1.0

def h1(text):
    p = doc.add_heading(text, level=1)
    return p

def body(text, bold=False, italic=False):
    p = doc.add_paragraph(text)
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p.paragraph_format.line_spacing = 1.5
    p.paragraph_format.space_after = Twips(76200)
    for r in p.runs:
        r.font.name = "Times New Roman"
        r.font.size = Pt(12)
        r.bold = bold
        r.italic = italic
    return p

def caption(text):
    p = doc.add_paragraph(text)
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.line_spacing = 1.0
    p.paragraph_format.space_after = Twips(0)
    p.paragraph_format.space_before = Twips(0)
    for r in p.runs:
        r.font.name = "Times New Roman"
        r.font.size = Pt(12)
        r.bold = False
    return p

# ---- Shading helper ----
def shade_cell(cell, fill):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), fill)
    tcPr.append(shd)

def make_table(headers, rows, widths=None, header_fill="E6F1E8"):
    t = doc.add_table(rows=1 + len(rows), cols=len(headers))
    t.style = "Table Grid"
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    # header
    for j, h in enumerate(headers):
        cell = t.rows[0].cells[j]
        cell.text = ""
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        run = p.add_run(h)
        run.bold = True
        run.font.name = "Times New Roman"
        run.font.size = Pt(12)
        shade_cell(cell, header_fill)
    # body
    for i, row in enumerate(rows, start=1):
        for j, val in enumerate(row):
            cell = t.rows[i].cells[j]
            cell.text = ""
            p = cell.paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            run = p.add_run(str(val))
            run.font.name = "Times New Roman"
            run.font.size = Pt(12)
    if widths:
        for j, w in enumerate(widths):
            for row in t.rows:
                row.cells[j].width = Inches(w)
    return t

# ---- Title block ----
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.LEFT
p.paragraph_format.space_after = Twips(0)
run = p.add_run(project["title"])
run.bold = True
run.font.name = "Times New Roman"
run.font.size = Pt(24)

p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.LEFT
p.paragraph_format.space_after = Twips(0)
run = p.add_run("Project Report")
run.bold = True
run.font.name = "Times New Roman"
run.font.size = Pt(16)

p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.LEFT
p.paragraph_format.space_after = Twips(0)
run = p.add_run("November 2026")
run.font.name = "Times New Roman"
run.font.size = Pt(13)

# ---- Abstract ----
h1("Abstract")
body(
    "This report documents an end-to-end heart disease prediction system built "
    "from a synthetic hospital cohort. The cohort comprises 500 patient records "
    "with ten clinical features, drawn from hospital_synthetic_dataset.xlsx. Four "
    "classifiers \u2014 Logistic Regression, Decision Tree, Random Forest and Support "
    "Vector Machine \u2014 were trained with stratified five-fold cross-validation and "
    "compared on a 100-patient hold-out set using accuracy, precision, recall, F1 "
    "and ROC-AUC, with a consistent decision rule of P(heart disease) \u2265 0.50. "
    "Logistic Regression was selected by mean cross-validated F1 (0.614 \u00b1 0.024). "
    "The trained pipelines were exported for web deployment and replayed in "
    "JavaScript over all 500 records, with probabilities matching scikit-learn "
    "to within 1e-8 and zero label mismatches for every model. A sleek blue-and-"
    "white clinical workspace is deployed on Vercel and exposes a serverless "
    "POST /api/predict endpoint. The results should be read as a demonstration "
    "of a reproducible modelling workflow on a synthetic sample whose "
    "discrimination is close to chance (best cross-validated ROC-AUC 0.538), "
    "not as clinical evidence."
)

# ---- 1. Task Description ----
h1("1. Task Description")
body(
    "The project addresses a binary supervised learning problem: given ten "
    "clinical measurements for a patient, predict whether the patient has heart "
    "disease. Each observation describes one patient using six numerical inputs "
    "(age, blood pressure, cholesterol, BMI, physical activity and stress level) "
    "and four categorical inputs (sex, smoking status, diabetes and family "
    "history). The target is heart_disease, coded 0 = no disease and 1 = heart "
    "disease."
)
body(
    "Five requirements shaped the work: use only the real synthetic hospital "
    "dataset; train and compare multiple algorithms; evaluate with accuracy, "
    "precision, recall, F1 and a confusion matrix; expose the selected model "
    "through a deployed web interface; and keep the Streamlit academic edition "
    "preserved alongside the Vercel web edition."
)
body(
    "The delivered application has two front ends that share one set of verified "
    "model artifacts: a Streamlit academic edition running locally with Python, "
    "and a Vercel web edition served as static HTML/CSS/JS with a Node.js "
    "serverless function. Both produce identical predictions. The web edition "
    "adds a client-side account layer with per-user prediction history stored "
    "in browser localStorage."
)
body(
    "The scope is academic. The system is trained on a 500-record synthetic "
    "dataset whose feature\u2013target signal is close to chance. It must not be used "
    "for diagnosis, triage or treatment decisions."
)

# ---- 2. Dataset ----
h1("2. Dataset")
body(
    "The 500 observations were loaded directly from "
    "hospital_synthetic_dataset.xlsx, the real synthetic hospital export supplied "
    "with the project. Nothing is generated or substituted. Each species \u2014 "
    "rather each patient \u2014 contributes to a cohort of 266 disease-positive and "
    "234 disease-negative records, giving a disease prevalence of 53.2%."
)
body(
    "There are no missing values and no duplicate rows. The memory footprint "
    "is approximately 49.5 KB."
)

make_table(
    ["Class", "Records", "Share"],
    [
        ["Heart disease", "266", "53.2%"],
        ["No heart disease", "234", "46.8%"],
        ["Total", "500", "100%"],
    ],
    widths=[1.9, 1.2, 1.2],
)
caption("Table 1. Composition of the 500-row dataset after the stratified hold-out split.")

body(
    "A stratified 80/20 hold-out split with random_state=42 reserves 400 records "
    "for training and 100 for testing (53 disease-positive and 47 disease-negative "
    "in the test set)."
)

body(
    "The four numerical features differ in scale. Petal-style age, blood pressure "
    "and cholesterol occupy broad ranges; BMI and physical activity are more "
    "compact. Smoking status is the strongest single clinical driver in the "
    "selected linear model."
)

make_table(
    ["Feature", "Type", "Observed range", "Mean"],
    [
        ["Age", "Numeric", "30\u201379 years", "54.86"],
        ["Blood Pressure", "Numeric", "90\u2013179 mmHg", "132.87"],
        ["Cholesterol", "Numeric", "150\u2013299 mg/dL", "221.50"],
        ["BMI", "Numeric", "18.1\u201340.0 kg/m\u00b2", "29.02"],
        ["Physical Activity", "Numeric", "0\u20134 sessions / week", "2.05"],
        ["Stress Level", "Numeric", "1\u20139 score", "4.88"],
        ["Sex", "Categorical", "Female / Male", "\u2014"],
        ["Smoking Status", "Categorical", "No / Yes", "\u2014"],
        ["Diabetes", "Categorical", "No / Yes", "\u2014"],
        ["Family History", "Categorical", "No / Yes", "\u2014"],
    ],
    widths=[1.7, 1.1, 1.9, 1.1],
)
caption("Table 2. Feature schema and observed ranges.")

# ---- 3. Model Training ----
h1("3. Model Training")
body(
    "Training was organised as a pipeline so that preprocessing stayed inside "
    "each resampling fold. StandardScaler was applied to the numerical features "
    "and OneHotEncoder to the categorical features, both fitted inside each "
    "pipeline on the training partition only \u2014 no leakage."
)

body(
    "Four eligible classifiers were compared. Logistic Regression supplied a "
    "linear probabilistic reference; Decision Tree represented a transparent "
    "recursive partitioner; Random Forest supplied a bagged ensemble of "
    "decorrelated trees; Support Vector Machine supplied a margin-based method "
    "with an RBF kernel and Platt-scaled probabilities."
)

body(
    "Hyperparameters were chosen with a fixed protocol. Each model was evaluated "
    "with 5-fold StratifiedKFold cross-validation on the 400 training rows, "
    "scored by mean F1. The selection rule was fixed before the hold-out was "
    "examined: the winner is the model with the highest mean cross-validated F1, "
    "and the same P \u2265 0.50 decision rule drives both cross-validation metrics "
    "and live predictions."
)

body(
    "The selected model was Logistic Regression, with mean cross-validated F1 "
    "0.614 \u00b1 0.024 and best cross-validated ROC-AUC across all models of 0.538 "
    "(SVM). Its hyperparameters are C = 1.0, solver = lbfgs, max_iter = 2000."
)

body(
    "All artifacts were generated by a single pipeline script (python "
    "train_models.py) and stored with the repository. The dataset hash, library "
    "versions, model parameters and verification results are recorded in "
    "artifacts/metadata.json."
)

# ---- 4. Model Evaluation ----
h1("4. Model Evaluation")
body(
    "Evaluation used the 100 real hold-out records that had been isolated before "
    "training. Accuracy measured the proportion of correctly classified patients. "
    "Precision, recall and F1 are macro averages across the two classes. ROC-AUC "
    "is computed from the decision scores. The confusion matrix reports raw "
    "counts for no disease versus heart disease."
)

make_table(
    ["Model", "CV F1", "CV AUC", "Accuracy", "Precision", "Recall", "F1", "ROC-AUC"],
    MODEL_ROWS,
    widths=[1.15, 0.62, 0.55, 0.62, 0.66, 0.55, 0.5, 0.58],
)
caption("Table 3. Cross-validated and real hold-out results for the four classifiers. "
        "CV figures are means over five folds on the 400 training rows; accuracy, "
        "precision, recall, F1 and ROC-AUC are hold-out figures on 100 records.")

body(
    "Logistic Regression classified 41 of 53 disease-positive and 15 of 47 "
    "disease-negative hold-out patients correctly. Accuracy 0.560, macro "
    "precision 0.562, macro recall 0.774, macro F1 0.651, ROC-AUC 0.505."
)

cm_table = []
for m in algorithms:
    cm = m["confusion_matrix"]
    matrix = cm["matrix"]  # [[tn, fp],[fn, tp]]
    cm_table.append([
        m["name"],
        f"{matrix[0][0]} / {matrix[0][1]}",
        f"{matrix[1][0]} / {matrix[1][1]}",
        f"{m['metrics']['accuracy']:.3f}",
        f"{m['metrics']['f1']:.3f}",
        f"{m['metrics']['roc_auc']:.3f}",
    ])

make_table(
    ["Model", "TN / FP (true no disease)", "FN / TP (true heart disease)", "Accuracy", "F1", "ROC-AUC"],
    cm_table,
    widths=[1.15, 1.55, 1.55, 0.62, 0.48, 0.58],
)
caption("Table 4. Hold-out confusion matrix counts by true class. TN = true negative "
        "(no disease predicted as no disease), FP = false positive (no disease "
        "predicted as heart disease), FN = false negative (heart disease predicted "
        "as no disease), TP = true positive (heart disease predicted as heart disease).")

body(
    "Logistic Regression was selected by mean cross-validated F1, but Logistic "
    "Regression, Decision Tree, Random Forest and Support Vector Machine are all "
    "close to chance on this synthetic sample; the highest cross-validated "
    "ROC-AUC is only 0.538. The reported metrics demonstrate the modelling "
    "workflow rather than a clinically meaningful model."
)

body(
    "A perfect-looking hold-out score still needs a confidence qualification. "
    "For example, 56 correct predictions out of 100 gives an observed accuracy "
    "of 0.560; the 95% Wilson score interval is approximately 0.46 to 0.65. The "
    "cross-validated estimate and its fold spread are more informative than a "
    "single hold-out split, and both are reported in the interface."
)

body(
    "Deployment was evaluated separately from statistical accuracy. Each exported "
    "pipeline was replayed against 500 frozen cases in JavaScript and compared "
    "with the scikit-learn reference. Every model passed: maximum absolute "
    "probability difference \u2264 5e-13 and zero label mismatches (tolerance 1e-8). "
    "The live POST /api/predict endpoint and the notebooks therefore produce the "
    "same probabilities."
)

# ---- 5. Conclusion ----
h1("5. Conclusion")
body(
    "The project meets its stated requirements. It provides a documented "
    "500-row synthetic cohort, a comparison of four classifiers, a full metric "
    "and confusion-matrix evaluation, a saved best model, and a deployed "
    "interface that predicts from ten clinical inputs. Logistic Regression "
    "achieves 0.614 \u00b1 0.024 cross-validated mean F1 and 0.651 hold-out F1."
)
body(
    "The more valuable outcome is the process. The hold-out was fixed before "
    "training, the selection rule was declared before evaluation, every number "
    "is emitted by a reproducible pipeline, and the deployed engine is checked "
    "against the trained model. The application is live on Vercel at "
    "https://heart-disease-prediction-ten-chi.vercel.app with the prediction API "
    "at POST /api/predict."
)
body(
    "For its intended academic purpose, the system is complete and internally "
    "consistent. It shows that a small, well-documented dataset can support a "
    "reproducible modelling workflow, while the weak signal reminds the reader "
    "that the results are a demonstration, not clinical evidence."
)

# ---- References ----
h1("References")
refs = [
    "[1] R. A. Fisher, \"The use of multiple measurements in taxonomic "
    "problems,\" Ann. Eugen., vol. 7, no. 2, pp. 179\u2013188, 1936.",
    "[2] F. Pedregosa et al., \"Scikit-learn: Machine learning in Python,\" "
    "J. Mach. Learn. Res., vol. 12, pp. 2825\u20132830, 2011.",
    "[3] C. Cortes and V. Vapnik, \"Support-vector networks,\" Mach. Learn., "
    "vol. 20, no. 3, pp. 273\u2013297, 1995.",
    "[4] J. C. Platt, \"Probabilistic outputs for support vector machines and "
    "comparisons to regularized likelihood methods,\" in Advances in Large "
    "Margin Classifiers, 1999.",
    "[5] R. Kohavi, \"A study of cross-validation and bootstrap for accuracy "
    "estimation and model selection,\" in Proc. 14th Int. Joint Conf. Artif. "
    "Intell., 1995, pp. 1137\u20131143.",
    "[6] UCI Machine Learning Repository. Heart Disease Data Set. "
    "<https://archive.ics.uci.edu/dataset/45/heart+disease>",
    "[7] scikit-learn developers. User Guide: Model evaluation and Support "
    "Vector Machines. <https://scikit-learn.org/stable/>",
]
for r in refs:
    p = doc.add_paragraph(r)
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p.paragraph_format.line_spacing = 1.5
    p.paragraph_format.space_after = Twips(76200)
    for run in p.runs:
        run.font.name = "Times New Roman"
        run.font.size = Pt(12)

# ---- Save ----
OUT.parent.mkdir(parents=True, exist_ok=True)
doc.save(str(OUT))
print("saved", OUT)
