"""Generate evidence-based figures for the CardioCare academic report."""

from __future__ import annotations

import json
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from matplotlib.patches import FancyBboxPatch

ROOT = Path(__file__).resolve().parents[2]
FIG = ROOT / "docs" / "figures"
FIG.mkdir(parents=True, exist_ok=True)

meta = json.load(open(ROOT / "artifacts" / "metadata.json", encoding="utf-8"))
df = pd.read_excel(ROOT / "hospital_synthetic_dataset.xlsx", engine="openpyxl")

plt.rcParams.update(
    {
        "font.family": "DejaVu Sans",
        "font.size": 9,
        "axes.titlesize": 10,
        "axes.labelsize": 9,
        "legend.fontsize": 7.5,
        "figure.dpi": 180,
    }
)

NAVY = "#123047"
TEAL = "#0E7C86"
CORAL = "#E4572E"
SLATE = "#64748B"
LIGHT = "#F4F7F9"
GRID = "#DDE7EC"


def box(ax, x, y, w, h, title, lines, color=NAVY, fill="#FFFFFF"):
    patch = FancyBboxPatch(
        (x, y), w, h,
        boxstyle="round,pad=0.35,rounding_size=1.2",
        linewidth=1.2, edgecolor=color, facecolor=fill,
    )
    ax.add_patch(patch)
    ax.text(x + w / 2, y + h - 2.6, title, ha="center", va="top",
            fontsize=8.6, fontweight="bold", color=color)
    if lines:
        ax.text(x + w / 2, y + h - 7.0, "\n".join(lines), ha="center", va="top",
                fontsize=7.0, color="#334155", linespacing=1.35)


def arrow(ax, x1, y1, x2, y2):
    ax.annotate("", xy=(x2, y2), xytext=(x1, y1),
                arrowprops=dict(arrowstyle="-|>", color=SLATE, lw=1.1,
                                shrinkA=2, shrinkB=2))


# ---------------------------------------------------------------------------
# Figure 1: system architecture
# ---------------------------------------------------------------------------
fig, ax = plt.subplots(figsize=(10.2, 6.4))
ax.set_xlim(0, 100)
ax.set_ylim(0, 64)
ax.axis("off")

box(ax, 2, 47, 27, 13, "Dataset and training (offline)",
    ["hospital_synthetic_dataset.xlsx", "500 records · 10 features", "stratified 80/20 split"], TEAL)
box(ax, 35, 47, 27, 13, "Reproducible ML pipeline",
    ["scaler + one-hot + classifier", "5-fold stratified CV · 4 classifiers", "select by mean CV F1"], TEAL)
box(ax, 68, 47, 29, 13, "Persisted artifacts",
    ["artifacts/*.joblib · metadata.json", "edge_models.json · parity_reference.json", "api/model_data.json"], TEAL)
arrow(ax, 29.4, 53.5, 34.4, 53.5)
arrow(ax, 62.4, 53.5, 67.4, 53.5)

box(ax, 2, 27, 29, 13, "Web edition (Vercel-ready)",
    ["HTML + CSS + vanilla JavaScript", "Dashboard · Predict · Models", "Dataset · History · Profile"], NAVY)
box(ax, 37, 27, 27, 13, "Serverless API",
    ["POST /api/predict", "api/predict.js validation", "api/_engine.js arithmetic replay"], NAVY)
arrow(ax, 31.4, 33.5, 36.4, 33.5)
arrow(ax, 82, 47.0, 82, 40.5)

box(ax, 2, 6, 29, 13, "Browser-local storage",
    ["cc_accounts_v2", "cc_session_v2 / sessionStorage", "cc_history_v2:<email>"], NAVY)
box(ax, 37, 6, 27, 13, "Streamlit edition (local)",
    ["app.py + views/*.py", "Dashboard · Dataset · Training", "Evaluation · Prediction · About"], CORAL)
box(ax, 70, 6, 27, 13, "Joblib pipelines",
    ["loaded from artifacts/models/*.joblib", "same preprocessing inside pipeline", "same 0.50 decision threshold"], CORAL)
arrow(ax, 16.5, 27.0, 16.5, 19.5)
arrow(ax, 82, 47.0, 82, 19.5)
arrow(ax, 69.4, 12.5, 64.4, 12.5)

ax.text(50, 62, "CardioCare: actual system architecture", ha="center",
        fontsize=12, fontweight="bold", color=NAVY)
ax.text(50, 1.0, "The web API is stateless: it reads model_data.json and returns predictions. "
        "The Streamlit edition loads the saved joblib pipelines directly. "
        "No server-side patient store is implemented.",
        ha="center", fontsize=7.0, color=SLATE)
fig.tight_layout()
fig.savefig(FIG / "system_architecture.png", bbox_inches="tight", facecolor="white")
plt.close(fig)


# ---------------------------------------------------------------------------
# Figure 2: machine-learning workflow
# ---------------------------------------------------------------------------
fig, ax = plt.subplots(figsize=(10.2, 2.8))
ax.set_xlim(0, 100)
ax.set_ylim(0, 24)
ax.axis("off")
steps = [
    ("1", "Load dataset", "500 × 11 Excel workbook"),
    ("2", "Inspect and clean", "types, missing values, duplicates"),
    ("3", "Split", "stratified 80/20 · seed 42"),
    ("4", "Fit pipelines", "scale / one-hot inside each fold"),
    ("5", "Cross-validate", "5-fold stratified · 4 models"),
    ("6", "Select + test", "mean CV F1 · held-out test"),
    ("7", "Persist/export", "joblib, metadata, JSON replay"),
]
w = 12.0
gap = 2.0
for i, (num, title, sub) in enumerate(steps):
    x = 2 + i * (w + gap)
    color = TEAL if i < 6 else CORAL
    box(ax, x, 6, w, 13, title, [num, sub], color=color)
    if i < len(steps) - 1:
        arrow(ax, x + w + 0.3, 12.5, x + w + gap - 0.3, 12.5)
ax.text(50, 22, "Machine-learning development workflow", ha="center",
        fontsize=12, fontweight="bold", color=NAVY)
fig.tight_layout()
fig.savefig(FIG / "ml_workflow.png", bbox_inches="tight", facecolor="white")
plt.close(fig)


# ---------------------------------------------------------------------------
# Figure 3: prediction workflow
# ---------------------------------------------------------------------------
fig, ax = plt.subplots(figsize=(10.2, 3.4))
ax.set_xlim(0, 100)
ax.set_ylim(0, 30)
ax.axis("off")
items = [
    ("User input", "direct form / guided\nassessment"),
    ("Validation", "required fields,\nbounds, categories"),
    ("Feature payload", "ten model features\n(no height/weight)"),
    ("POST /api/predict", "stateless Node\nfunction"),
    ("Inference replay", "model_data.json\n+ _engine.js"),
    ("Response", "score, classification,\nband, basis-aware drivers"),
    ("Interface", "result, warnings,\nhistory, guidance"),
]
w, gap = 12.2, 1.8
for i, (title, sub) in enumerate(items):
    x = 1.5 + i * (w + gap)
    color = NAVY if i not in (3, 4) else TEAL
    box(ax, x, 6, w, 17, title, sub.split("\n"), color=color)
    if i < len(items) - 1:
        arrow(ax, x + w + 0.2, 14.5, x + w + gap - 0.2, 14.5)
ax.text(50, 27, "Prediction workflow in the web edition", ha="center",
        fontsize=12, fontweight="bold", color=NAVY)
fig.tight_layout()
fig.savefig(FIG / "prediction_workflow.png", bbox_inches="tight", facecolor="white")
plt.close(fig)


# ---------------------------------------------------------------------------
# Figure 4: class distribution
# ---------------------------------------------------------------------------
counts = df["heart_disease"].value_counts().sort_index()
fig, ax = plt.subplots(figsize=(4.6, 3.0))
bars = ax.bar(["No heart disease (0)", "Heart disease (1)"],
              [counts.get(0, 0), counts.get(1, 0)], color=[TEAL, CORAL], width=0.58)
for bar, value in zip(bars, [counts.get(0, 0), counts.get(1, 0)]):
    ax.text(bar.get_x() + bar.get_width() / 2, value + 6, str(value),
            ha="center", va="bottom", fontsize=9, fontweight="bold", color=NAVY)
ax.set_ylim(0, 300)
ax.set_ylabel("Patients")
ax.set_title("Class distribution (n = 500)")
ax.grid(axis="y", color=GRID)
ax.set_axisbelow(True)
for spine in ["top", "right"]:
    ax.spines[spine].set_visible(False)
fig.tight_layout()
fig.savefig(FIG / "class_distribution.png", bbox_inches="tight", facecolor="white")
plt.close(fig)


# ---------------------------------------------------------------------------
# Figure 5: metric comparison
# ---------------------------------------------------------------------------
models = list(meta["models"].keys())
labels = [meta["models"][k]["acronym"] for k in models]
metrics = [
    ("Accuracy", "accuracy"),
    ("Precision", "precision"),
    ("Recall", "recall"),
    ("F1 (positive)", "f1"),
]
x = np.arange(len(models))
width = 0.19
fig, ax = plt.subplots(figsize=(7.2, 3.4))
colors = ["#0E7C86", "#E4572E", "#2F6B8F", "#8A5CF6"]
for i, (lab, key) in enumerate(metrics):
    vals = [meta["models"][k]["metrics"][key] for k in models]
    bars = ax.bar(x + (i - 1.5) * width, vals, width, label=lab, color=colors[i])
    for b, v in zip(bars, vals):
        ax.text(b.get_x() + b.get_width() / 2, v + 0.018, f"{v:.2f}",
                ha="center", fontsize=6.4, color=NAVY, rotation=90)
ax.set_ylim(0, 1.15)
ax.set_xticks(x)
ax.set_xticklabels(labels)
ax.set_ylabel("Held-out test score")
ax.set_title("Held-out classification metrics by model")
ax.legend(ncol=4, loc="upper center", bbox_to_anchor=(0.5, -0.18), frameon=False)
ax.grid(axis="y", color=GRID)
ax.set_axisbelow(True)
for spine in ["top", "right"]:
    ax.spines[spine].set_visible(False)
fig.tight_layout()
fig.savefig(FIG / "model_metrics.png", bbox_inches="tight", facecolor="white")
plt.close(fig)


# ---------------------------------------------------------------------------
# Figure 6: ROC curves
# ---------------------------------------------------------------------------
fig, ax = plt.subplots(figsize=(4.9, 4.3))
colours = {"logistic_regression": TEAL, "decision_tree": CORAL,
           "random_forest": "#2F6B8F", "svm": "#8A5CF6"}
for key in models:
    m = meta["models"][key]
    pts = m["roc_curve"]
    ax.plot([p["fpr"] for p in pts], [p["tpr"] for p in pts],
            label=f"{m['acronym']} (AUC {m['metrics']['roc_auc']:.3f})",
            color=colours[key], linewidth=1.6)
ax.plot([0, 1], [0, 1], "--", color=SLATE, linewidth=0.9, label="Chance")
ax.set_xlim(0, 1)
ax.set_ylim(0, 1)
ax.set_xlabel("False positive rate")
ax.set_ylabel("True positive rate")
ax.set_title("Held-out ROC curves")
ax.legend(loc="lower right", fontsize=7)
ax.grid(color=GRID)
ax.set_axisbelow(True)
fig.tight_layout()
fig.savefig(FIG / "roc_curves.png", bbox_inches="tight", facecolor="white")
plt.close(fig)


# ---------------------------------------------------------------------------
# Figure 7: confusion matrices
# ---------------------------------------------------------------------------
fig, axes = plt.subplots(2, 2, figsize=(7.2, 6.0))
for ax, key in zip(axes.ravel(), models):
    m = meta["models"][key]
    matrix = np.array(m["confusion_matrix"]["matrix"])
    ax.imshow(matrix, cmap="Blues")
    for i in range(2):
        for j in range(2):
            ax.text(j, i, str(matrix[i, j]), ha="center", va="center",
                    fontsize=14, fontweight="bold",
                    color="white" if matrix[i, j] > matrix.max() / 2 else NAVY)
    ax.set_xticks([0, 1], ["Pred. 0", "Pred. 1"])
    ax.set_yticks([0, 1], ["Actual 0", "Actual 1"])
    ax.set_title(f"{m['name']}\nAUC {m['metrics']['roc_auc']:.3f} · "
                 f"spec. {matrix[0,0] / max(matrix[0].sum(), 1):.3f}")
    ax.set_xlabel("Model classification")
    ax.set_ylabel("Actual class")
fig.suptitle("Held-out confusion matrices (threshold 0.50)", fontsize=11,
             fontweight="bold", color=NAVY)
fig.tight_layout()
fig.savefig(FIG / "confusion_matrices.png", bbox_inches="tight", facecolor="white")
plt.close(fig)

print("Generated", len(list(FIG.glob("*.png"))), "figures in", FIG)
