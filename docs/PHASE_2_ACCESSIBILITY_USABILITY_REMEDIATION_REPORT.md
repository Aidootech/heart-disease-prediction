# Phase 2 — Accessibility and Usability Remediation Report

**Project:** CardioCare Heart Disease Prediction System  
**Phase:** 2 — Accessibility and usability remediation  
**Date:** 28 November 2026  
**Scope:** Existing web edition, guided assessment, forms, modal, navigation, tabs, contrast, responsive behaviour, loading feedback and the Streamlit edition  
**Mode:** Targeted remediation only. No redesign, no ML/dataset changes, no new services or dependencies.

> Phase 2 improves accessibility and usability but does not claim WCAG 2.2 AA certification. Automated DOM checks and keyboard testing were performed; a real screen-reader audit, Firefox/Safari testing and a full axe/Lighthouse scan remain outstanding.

---

## A. Executive summary

Phase 2 addressed the in-scope accessibility findings while preserving CardioCare's architecture, visual identity, prediction engine and Phase 1 security behaviour.

Key outcomes:

1. **Stress questionnaire is keyboard-operable.** The radios are now visually hidden but focusable, grouped in fieldsets with legends, marked required, and protected by a visible focus ring. Tab, Shift+Tab, ArrowRight, ArrowLeft and Space work; responses persist across Previous/Next.
2. **Forms are semantically structured.** Direct prediction, guided assessment, source selectors and the review acknowledgement use native labels, fieldsets/legends, required attributes, `aria-describedby`, `aria-invalid`, alert messages and focus-on-error. Numeric units and BMI's manual-vs-calculated distinction are explicit.
3. **Modal accessibility is complete for the existing dialog.** It has a name and description, initial focus, `inert` background, Tab/Shift+Tab containment, Escape close, backdrop close and focus restoration to the opener.
4. **Navigation and tabs are semantic.** Dataset tabs expose `tablist`/`tab`/`tabpanel`, `aria-selected`, `aria-controls`, roving `tabindex` and Arrow/Home/End keys. The mobile drawer has `aria-controls`, expanded state, labels, inert closed state, focus entry/return and Escape close. Notifications have focus entry/return, Escape close and expanded state.
5. **Focus visibility and contrast improved.** Form focus now has a 2px outline plus border/ring; stress and source groups have focus-within rings. Key text and control-boundary tokens now meet WCAG AA targets: muted text 4.76:1, amber 5.02:1, green 5.02:1, control borders 3.47:1, primary button text 5.17:1.
6. **Responsive behaviour verified at six viewports.** 320×568, 360×800, 390×844, 768×1024, 1366×768 and 1920×1080 show no horizontal overflow; the assessment modal fits; stress controls are 38px high; slide-dot targets are 24×24.
7. **Loading and feedback improved.** A visible boot status replaces the blank start-up period; direct prediction and assessment show busy states; auth and prediction forms expose `aria-busy`; toasts switch to alert semantics for errors.
8. **Streamlit received targeted corrections.** Model-select help, explicit unit/BMI caption, a chart description and darker muted text were added without feature-parity or framework changes.
9. **Accessibility regressions are guarded.** A dependency-free `npm run test:a11y` suite protects the stress, form, modal, tab, navigation, skip-link, boot and contrast contracts.

No critical functional regression was found. Phase 1 security controls remain intact.

---

## B. Audit findings register

| Audit ID | Finding | Action taken | Status | Evidence |
|---|---|---|---|---|
| AUD-03 | Stress questionnaire radios used `display:none`, making answers keyboard-inaccessible | Replaced with visually hidden but focusable native radios; added fieldsets/legends, required state, focus-within ring, status help | **Resolved** | Computed input: `display:block`, `position:absolute`, `clip` hidden, `tabIndex 0`, `required:true`; ArrowRight selected value 2; Space selected; Shift+Tab returned to previous group; Tab path Start over → Previous → Next; review showed stress 3/10; values retained 2/2/2 after Previous/Next |
| AUD-17 (form semantics) | Missing fieldsets/legends, weak error association, no required indication | Added native labels, fieldsets/legends, required attributes, visual required marks, `aria-describedby`, `aria-invalid`, `role="alert"` errors and focus-on-error | **Resolved** | Direct form: 6 numeric required, 4 categorical fieldsets with legends, all numeric described; assessment source legends and value-input descriptions present; error focus moved to `f-age`; auth focus moved to `authEmail`; typing clears the field error |
| AUD-17 (tabs) | Dataset tabs had no tab semantics or keyboard model | Added `tablist`/`tab`/`tabpanel`, `aria-selected`, `aria-controls`, roving `tabindex`, Arrow/Home/End support, live panel label | **Resolved** | Initial panel labelled by `datasetTab-overview`; ArrowRight moved selection to `datasetTab-numeric`, `tabindex 0`, focus retained, panel label updated |
| AUD-17 (modal focus) | No focus restoration or explicit containment; background not inert | Added opener capture, `appShell.inert`, Tab/Shift+Tab trap, Escape close and opener focus restoration | **Resolved** | `appInert:true` while open; active element inside; Tab from last footer button wrapped to Close; Shift+Tab from Close wrapped into dialog; Escape closed and returned focus to the Guided assessment button; `appInert:false` |
| AUD-17 (focus indicators) | Field focus removed the outline and relied on a faint shadow; stress controls had no focus ring | Added 2px focus outlines, field border/ring, stress/source focus-within rings, tab focus ring; retained browser focus-visible | **Resolved** | Field focus outline `2px`; stress label outline solid 2px; segmented control span outline appears via keyboard focus; tab focus rule present |
| AUD-17 (target size) | Slide dots were 7×7px; several controls were undersized | Increased slide-dot hit area to 24×24 while preserving the small visual dot; stress buttons 38px high; navigation/buttons remain ≥40px | **Resolved (24px target)** | Slide dots measured 24×24; stress buttons 64×38 at 320px; menu/buttons ≥40px |
| AUD-17 (contrast) | Slate-400, amber, green, placeholder/hint and Streamlit muted text failed AA | Adjusted text tokens to `#64748b`, amber `#b45309`, green `#15803d`; added `--control-line:#7d8b9c` for inputs/groups; darkened Streamlit muted/footer/side-note text | **Partially resolved** | Muted 4.76:1; amber 5.02:1 (4.84 on amber-50); green 5.02:1 (4.79 on green-50); control border 3.47:1; primary white-on-blue 5.17:1; decorative card/dividers remain subtle |
| AUD-18 | Blank initial page while published data loaded | Added fixed boot status with logo spinner and live status; hide only after auth/app is ready; retain auth error if loading fails | **Resolved** | During delayed `models.json`: boot visible with “Loading CardioCare”; auth hidden. After load: boot hidden, auth visible. Direct prediction busy state: `aria-busy:true`, submit disabled, then false/result |
| AUD-04 | No committed accessibility tests or CI | Added dependency-free `tests/accessibility.test.cjs` and `npm run test:a11y`; documented it in README | **Partially resolved** | 8 static contract tests pass; no CI workflow or full axe/Playwright suite committed |
| AUD-27 (Streamlit) | Framework-level accessibility not deeply audited; some muted text low contrast | Added model-select help, unit/BMI caption, metric-chart caption, darker muted/footer/side-note text | **Partially resolved** | Python compiles; Streamlit HTTP 200; no replacement of Streamlit or feature-parity work |
| Phase 1 AUD-01/02/10/11/12/13/22/25 | Security/privacy controls could regress during UI changes | Re-ran Phase 1 browser suite after Phase 2 changes | **Preserved** | Account/assessment cleanup, invalid sessions, PBKDF2/legacy migration, storage errors, API statuses and privacy notices still pass |
| Existing non-a11y findings | PDF, calibration, explainability, model-page selector, performance, docs-wide corrections | Not addressed in Phase 2 by instruction | **Deferred** | Out of scope |

---

## C. Files modified

| File | Purpose of Phase 2 change |
|---|---|
| `public/index.html` | Skip link, boot status, auth label/description/error roles, main `tabindex`, modal description, navigation/notification ARIA controls, required marks |
| `public/assets/app.js` | Stress fieldsets/legends and required radios; form fieldsets/legends/required/ARIA errors; error clearing; modal focus/inert/trap/restore; dataset tab semantics and keyboard support; drawer/notification focus and Escape; slideshow semantics; boot hide; busy/live feedback; chart colour corrections; auth subtitle warning |
| `public/assets/styles.css` | Contrast tokens, control borders, focus outlines, sr-only, skip link, boot screen, fieldset resets, error prefix, stress radio hiding/focus, source focus, tab focus, 24px slide dots, 380px responsive adjustments |
| `views/common.py` | Darkened Streamlit muted text, footer and side-note colours |
| `views/prediction.py` | Model-select help; explicit units/BMI/manual-calculation caption |
| `views/evaluation.py` | Accessible description for the metric comparison chart |
| `package.json` | Added `test:a11y` script (no dependency added) |
| `tests/accessibility.test.cjs` | New dependency-free accessibility contract tests |
| `README.md` | Added `npm run test:a11y` instructions; Phase 1 security text retained |
| `docs/PHASE_2_ACCESSIBILITY_USABILITY_REMEDIATION_REPORT.md` | This report (created) |

**Not modified in Phase 2:** `api/predict.js`, `api/_engine.js`, `vercel.json`, `scripts/dev_server.cjs`, `heart_ml/*`, `app.py`, `artifacts/*`, `hospital_synthetic_dataset.xlsx`, model files, requirements. These remain as left by Phase 1.

---

## D. Stress questionnaire improvements

### Implementation

- Native `<input type="radio">` controls remain in the accessibility tree and keyboard order.
- Inputs use a clipped visually-hidden pattern, not `display:none` or `visibility:hidden`.
- Each question is a `<fieldset class="stress-q">` with a `<legend class="stress-q-title">`.
- Every option is a native label/radio pair; all options are keyboard reachable.
- `required` is present on the radios.
- The selected label receives a high-contrast blue selected state; focus-within adds a navy outline plus white halo for visibility on both white and blue.
- A live `role="status"` help line announces the derived stress score.
- The source note explicitly states all three questions are required.

### Tests

| Test | Actual result | Status |
|---|---|---|
| Reach stress stage and inspect radios | 5 options, `display:block`, visibility visible, absolute + clipped, `tabIndex 0`, required | PASS |
| Focus first radio | Focus ring on its label: solid 2px outline | PASS |
| ArrowRight | Selection moved from value 1 to 2 | PASS |
| Space | Selected label gained `.selected` styling | PASS |
| Tab to next question | Focus moved to next question’s first radio | PASS |
| Shift+Tab | Focus returned to prior group’s selected radio | PASS |
| Tab through footer | Start over → Previous → Next | PASS |
| Activate Next with Enter | Review stage opened | PASS |
| Review stress value | “Stress level 3 / 10 · Questionnaire derived” | PASS |
| Previous then Next | Values retained 2 / 2 / 2 | PASS |
| Screen-reader naming snapshot | Group name = question text; radios named Never/Rarely/Sometimes/Often/Always | PASS |
| 320×568 layout | No horizontal overflow; modal fits; stress buttons 64×38 | PASS |

---

## E. Form accessibility improvements

### Direct prediction form

- Every numeric field has a native `<label for>`, visible unit, `required`, hint ID/error ID and `aria-describedby`.
- BMI hint explicitly says manual entry and explains the guided assessment calculates BMI.
- Categorical groups are `<fieldset class="field">` with `<legend>`; the first radio is required; the group has `aria-describedby` and `aria-invalid` state.
- Errors use `role="alert"`, a visible “Error:” prefix, red border plus text (not colour alone).
- Invalid submission moves focus to the first invalid control.
- Typing a valid value clears `aria-invalid`, the error text and the invalid class immediately.

### Guided assessment

- Numeric fields have required attributes, unit labels, hint/error IDs and descriptions.
- Sex, diabetes, family history, smoking and measurement sources are fieldsets/legends.
- Blood pressure/cholesterol source selectors expose the question as a legend; the first radio is required; the value input has a unit label, `required`, source note and error description.
- Height/weight fields communicate centimetres/feet/inches/kilograms; BMI is labelled “Calculated BMI” with a live status region.
- Stage errors are `role="alert"`, receive focus, set `aria-invalid`, and append the error to the existing hint/error description rather than replacing it. Edits remove only the stage-error token and keep the original descriptions.
- The review table has a screen-reader caption; the acknowledgement checkbox is required and described by the warning.

### Authentication and profile

- Auth inputs have labels, `aria-describedby` error IDs and required attributes; the name field toggles required/required-mark in signup mode.
- Auth errors use `role="alert"`; invalid submission focuses the first invalid input; typing clears the field error.
- Profile name has a required mark, error ID and `aria-invalid`; errors focus the field.

### Test evidence

- Direct form: 6 numeric inputs required/described/labelled; 4 categorical fieldsets with legends; radio required in each group; BMI hint present.
- Invalid age: `aria-invalid:true`, described by hint+error, error role alert, focus `f-age`; typing 62 cleared it.
- Invalid categorical: fieldset `aria-invalid:true`, error “Choose an option.”, focus moved to the first radio.
- Source selectors: BP/cholesterol legend names, required radio, value label “Blood pressure reading \* mmHg” and note+error descriptions.
- Height/weight: labels “Height \* cm” / “Weight \* kg”, required, hint/error descriptions.
- Auth invalid email: `aria-invalid:true`, error text, focus `authEmail`, auth alert region.

---

## F. Modal and navigation improvements

### Modal

- `role="dialog"`, `aria-modal="true"`, `aria-labelledby="assessmentTitle"`, `aria-describedby="assessmentSubtitle"`.
- Opener is captured; background app shell becomes `inert`; first field receives focus.
- Tab from the last control wraps to the first; Shift+Tab from the first wraps to the last. Background content cannot receive focus.
- Escape and backdrop close the dialog; focus returns to the Guided assessment opener.
- Closing through session cleanup removes `inert` without stealing focus from the auth screen.
- Loader is a focused `role="status"` live region; modal body exposes `aria-busy`.
- Stage changes move focus to the new stage’s first field (or the review/footer action).

### Navigation and tabs

- Dataset: `role="tablist"` with four `role="tab"` buttons, `aria-selected`, `aria-controls="datasetPanel"`, roving `tabindex`, and a `role="tabpanel"` labelled by the active tab. ArrowLeft/ArrowRight/Home/End move and select tabs; focus follows.
- Sidebar: `aria-label`, active link `aria-current="page"`, menu `aria-controls="sidebar"`, `aria-expanded`, label switches Open/Close navigation. On mobile the closed sidebar is `inert` and `aria-hidden`; opening focuses the first link; Escape closes and returns focus to the menu button.
- Notifications: `aria-controls`, expanded state, label switches Open/Close notifications; opening focuses Close; Escape closes and returns focus to the button.
- Slideshow dots are buttons with `aria-pressed` and descriptive “Show slide N of 3: title” names; they are 24×24 targets. Carousel arrows already had names.
- A skip link is present only inside the signed-in app and targets the focusable main view.

---

## G. Contrast and responsive improvements

### Contrast corrections

| Token/element | New value | Measured ratio |
|---|---|---|
| Muted/secondary text (`--slate-400`, hints, units, footer) | `#64748b` | **4.76:1** on white |
| Amber text | `#b45309` | **5.02:1** on white; **4.84:1** on amber-50 |
| Green text/button | `#15803d` | **5.02:1** on white; **4.79:1** on green-50 |
| Form/control border (`--control-line`) | `#7d8b9c` | **3.47:1** on white |
| Primary button text | white on `#2563eb` | **5.17:1** |
| Auth notice | `#7c4a09` on `#fffbeb` | **7.13:1** |
| Streamlit muted/footer/side-note | `#56707B` / `#7FA2AC` | Pass on their surfaces |

Placeholder text is now `--slate-500` with full opacity. Errors use text plus icon/“Error:” prefix, not colour alone. Selected stress/source/segmented states have borders, background and text changes.

**Remaining contrast note:** decorative card borders, dividers and the lightest divider lines remain intentionally subtle and may not meet 3:1. They are not the sole indicator of an interactive control; form controls and focus states use the stronger control-line/blue focus treatment.

### Responsive verification

| Viewport | Horizontal overflow | Modal fits | Notes |
|---|---:|---:|---|
| 320 × 568 | 0 | Yes | Stress buttons 64×38; review body scrollable; result no overflow |
| 360 × 800 | 0 | Yes | Stress/modal usable |
| 390 × 844 | 0 | Yes | Stress/modal usable |
| 768 × 1024 | 0 | Yes | Tablet layout |
| 1366 × 768 | 0 | Yes | Desktop |
| 1920 × 1080 | 0 | Yes | Wide desktop |

At 320px the full auth privacy notice sits below the first viewport, so the visible auth subtitle now carries the key warning: “Sign in to the CardioCare academic prototype. Do not enter real patient-identifiable information.” The detailed notice remains on the page.

No redesign was performed; changes are token, focus, fieldset, modal and small-screen adjustments.

---

## H. Streamlit improvements

Targeted, non-parity changes:

- Added `help` text to the classification-algorithm selector.
- Added a visible caption clarifying systolic blood pressure, total serum cholesterol, kg/m² BMI, manual BMI entry and the ten required fields.
- Added a caption describing the five metric comparison panels and that higher is better.
- Darkened Streamlit muted text (`MUTED`, `--cc-muted`, footer and side-note colours) for contrast.

The Streamlit page structure, forms, charts, tables, navigation and training features were not replaced. Python compilation passes and `streamlit run app.py` returned HTTP 200. A full Streamlit screen-reader audit was not performed; framework-rendered chart/table accessibility remains dependent on Streamlit.

---

## I. Automated and manual test results

### Commands

```text
node --check public/assets/app.js
npm run verify
npm run test:a11y
python -m py_compile (21 Python files)
python -m pip check
streamlit run app.py  -> HTTP 200
```

### Accessibility contract suite

`npm run test:a11y` → **8 tests, 8 passed, 0 failed**:

- stress radios remain focusable and required;
- form fieldsets/legends/error associations;
- modal dialog semantics, containment and restoration;
- dataset tab semantics and keyboard model;
- navigation/drawer/notification state;
- skip link, boot status and focusable main;
- contrast tokens and control boundaries;
- slideshow button semantics and 24px targets.

### Browser/manual keyboard tests

| Test | Result | Status |
|---|---|---|
| Stress Tab/Shift+Tab/Arrow/Space | All worked; focus ring visible | PASS |
| Stress validation/retention | Review 3/10; 2/2/2 retained | PASS |
| Direct/assessment labels, required, units | All present | PASS |
| Error focus/association/clearing | Correct field focused; `aria-invalid`/error clears on edit | PASS |
| Modal initial focus / inert / trap / Escape / restore | All passed; Shift+Tab and Tab wrapped correctly | PASS |
| Dataset tab Arrow/Home/End semantics | Arrow tested; focus/label updated | PASS |
| Drawer open/close/Escape/inert/focus | All passed | PASS |
| Notifications open/close/Escape/focus | All passed | PASS |
| Boot loader visible during delayed load | Visible then hidden | PASS |
| Prediction busy state | `aria-busy:true`, submit disabled, restored | PASS |
| Mobile review/result at 320 | No overflow; modal fits; result works | PASS |
| Existing regression, height/BMI, modal a11y, feet, audit-extra | All passed, no page errors | PASS |
| Phase 1 security browser suite | All checks still passed | PASS |
| Python compile/parity/Streamlit | All passed | PASS |

### Tests not run / limitations

- `modal-flow-test.js`, `fixes-test.js`, `modal-mobile-test.js` and screenshot scripts write into project `screenshots/`; they were skipped to avoid modifying project files. Their behaviours were covered by the independent browser tests.
- No axe-core/Lighthouse run: no such dependency is installed and Phase 2 avoided adding unnecessary packages. Automated checks are DOM/contract based.
- No real NVDA/JAWS/VoiceOver session.
- Firefox and Safari were not tested.
- Production Vercel deployment was not tested.

---

## J. Remaining limitations

1. **No real screen-reader audit.** Names, roles, states and live regions were inspected through DOM/Playwright and a Chrome accessibility snapshot, but actual NVDA/JAWS/VoiceOver behaviour is not verified.
2. **No automated axe/Lighthouse scan.** The dependency-free suite protects key contracts but cannot detect every ARIA or contrast issue.
3. **Decorative borders remain subtle.** Interactive control boundaries and focus rings were strengthened; card/dividers remain low-contrast decoration.
4. **Streamlit accessibility is framework-limited.** Captions/help/contrast were improved, but charts/tables and widget internals are controlled by Streamlit.
5. **Off-canvas drawer and notification popover are not modal focus traps.** They move focus in/out, support Escape and make the closed drawer inert; Tab can still reach the topbar while open. This is acceptable for non-modal navigation but not a full modal trap.
6. **320px auth notice is below the first viewport.** The auth subtitle carries the critical “do not enter real patient-identifiable information” warning; the detailed notice is reachable by scrolling.
7. **`#view` is an existing polite live region.** Route/result updates may be verbose for some screen readers. It was retained rather than replacing the existing announcement model.
8. **No CI.** `npm run test:a11y` is committed, but no GitHub Actions/CI workflow was added.
9. **No Firefox/Safari or production verification.** `inert`, CSS `clip` and focus-visible behaviour were verified in Chrome only.

---

## K. Architecture preservation confirmation

| Requirement | Confirmation |
|---|---|
| Existing architecture preserved | **Yes.** Static HTML/CSS/JS + Node API + Streamlit. No new framework, backend, database, auth provider or hosting. |
| Machine-learning implementation preserved | **Yes.** `heart_ml/*`, `api/_engine.js`, model artifacts and threshold unchanged. Parity pass: max difference ≤ 5.033e-13, 0 label mismatches. |
| Dataset preserved | **Yes.** `hospital_synthetic_dataset.xlsx` unchanged. |
| Existing design identity preserved | **Yes.** Logo, palette, typography, navigation, layouts, cards and dashboards retained. Changes are targeted accessibility tokens, fieldsets, focus, modal and small-screen rules. |
| Existing features preserved | **Yes.** Dashboard, dataset, model evaluation, direct prediction, guided assessment, stress questionnaire, verification, results, history, profile, health guidance, CSV/JSON export, navigation and mobile drawer pass regression tests. |
| Phase 1 security improvements remain intact | **Yes.** Account/assessment cleanup, invalid-session handling, PBKDF2/legacy migration, generic auth errors, API status handling, CORS, storage warnings and privacy notices still pass. |
| No new dependencies | **Yes.** `package.json` gained only the `test:a11y` script; no package was installed. |
| No secrets or external services introduced | **Yes.** |
| No Phase 3 work started | **Yes.** No ML, calibration, reporting/PDF, performance, database or hosting work was begun. |

---

*End of Phase 2 report. Phase 3 was not started.*
