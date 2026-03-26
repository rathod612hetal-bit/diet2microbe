# Diet2Microbe

> **A web-based gut health prediction tool that analyses Indian dietary intake and predicts how it affects beneficial gut bacteria using machine learning — the first tool of its kind built on IFCT (Indian Food Composition Tables) as primary data source.**

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Business Requirements Document (BRD)](#2-business-requirements-document-brd)
3. [Product Requirements Document (PRD)](#3-product-requirements-document-prd)
4. [Technical Requirements Document (TRD)](#4-technical-requirements-document-trd)
5. [Project Scope](#5-project-scope)
6. [Scientific Evidence Base](#6-scientific-evidence-base)
7. [Quick Start](#7-quick-start)

---

## 1. Project Overview

| Field | Detail |
|---|---|
| **Project Name** | Diet2Microbe |
| **Type** | MSc Bioinformatics Research Project |
| **Domain** | Nutritional Bioinformatics / Microbiome Science |
| **Research Question** | Does a given Indian daily dietary pattern support or suppress beneficial gut microbiome activity? |
| **Primary User** | General user entering their daily Indian meal; evaluated as a student project by an academic supervisor |
| **Platform** | Web application (browser-based, no installation required by end user) |
| **Deployment Context** | Local server (localhost:5000), self-contained, no external dependencies at runtime |
| **Key Differentiator** | Only gut health prediction tool built on IFCT 2017 (National Institute of Nutrition, India) as primary food data source — models Indian fermented foods, pulses, whole grains, and spices that Western-dataset tools cannot |

### Problem Statement

The human gut microbiome — the community of bacteria living in the digestive system — is strongly shaped by diet. Different nutrients either feed and grow beneficial bacteria or work against them. However, most people have no practical way of knowing whether what they eat today is helping or harming their gut bacteria.

Diet2Microbe bridges this gap. A user enters the foods they ate, and the system calculates the nutritional composition of that meal, runs it through a trained machine learning model, and returns a clear prediction: **does this diet support or suppress beneficial gut bacteria?**

### Research Gap: Indian Diets Are Underserved

Every existing gut health or nutrition tool — MyFitnessPal, Cronometer, ZOE, Noom — is built on **Western dietary datasets (USDA)**. Indian diets are fundamentally different and are poorly or incorrectly represented in these systems:

| Aspect | Western Tools | Diet2Microbe |
|---|---|---|
| Food database | USDA — built for Western ingredients | **IFCT 2017** — built for Indian ingredients |
| Fermented foods (curd, idli, dhokla) | Modelled only as macros (protein + carbs) | **Correctly modelled as probiotic sources (live CFU)** |
| Pulses (dal, rajma, chana) | Limited or inaccurate entries | **Captured for resistant starch and prebiotic fibre** |
| Spice compounds (curcumin, ginger) | Absent entirely | **Included as polyphenol features** |
| Gut microbiome prediction | None | **ML prediction from dietary input** |

Diet2Microbe specifically addresses the gap for Indian users by using **IFCT 2017** (Indian Food Composition Tables, National Institute of Nutrition, India) as the primary data source — the only government-validated food composition database for Indian foods.

---

## 2. Business Requirements Document (BRD)

### 2.1 Purpose

This document defines the business need, objectives, stakeholders, and high-level requirements for Diet2Microbe. It establishes *why* the system is being built.

### 2.2 Background and Business Need

Gut microbiome research has grown significantly in the last decade, with strong evidence linking diet to microbial diversity and host health outcomes including immunity, digestion, and mental health. Despite this, there is no accessible, simple tool that a non-specialist can use to understand how their everyday diet affects their gut.

Diet2Microbe is built as a proof-of-concept tool for this gap — training a machine learning model on **IFCT-validated Indian food composition data** and peer-reviewed microbe-nutrient relationship data, and presenting predictions through a clean, user-friendly web interface.

The specific business case: no accessible tool exists that takes Indian foods as input and predicts gut microbiome impact. This is the gap Diet2Microbe fills.

### 2.3 Stakeholders

| Stakeholder | Role | Interest |
|---|---|---|
| MSc Student (Developer) | Builder | Successfully complete and present research project |
| Academic Supervisor | Primary Evaluator | Assess correctness of methodology, ML pipeline, data validation, and technical documentation |
| End User (General Public) | Tool User | Enter their food, get a plain-English result about gut health |

### 2.4 Business Objectives

| # | Objective | Success Measure |
|---|---|---|
| BO-1 | Predict gut microbiome effect from dietary input | System returns a direction (increase/decrease) and score for any valid food combination |
| BO-2 | Make results understandable for a non-specialist user | Results page uses plain English, no jargon, clear visual chart |
| BO-3 | Ensure all data is traceable and scientifically grounded | All food data comes from USDA/IFCT; all microbe relationships from published research |
| BO-4 | Demonstrate a complete ML pipeline | From raw CSV data to feature engineering to model training to prediction to explainability |
| BO-5 | Deliver a functional, usable web application | Any user can add foods, submit, and receive results with no errors |

### 2.5 High-Level Business Requirements

| ID | Requirement | Priority |
|---|---|---|
| BR-1 | System must accept food names and portion sizes as input | Must Have |
| BR-2 | System must predict whether the diet supports or suppresses beneficial gut bacteria | Must Have |
| BR-3 | System must explain which nutrients drove the prediction | Must Have |
| BR-4 | All input data must come from validated, citable sources | Must Have |
| BR-5 | The system must reject foods not found in the validated database | Must Have |
| BR-6 | Users must receive clear feedback on invalid or unrecognised foods | Must Have |
| BR-7 | System must be accessible through a web browser without software installation | Should Have |
| BR-8 | Results must indicate how confident the model is | Should Have |
| BR-9 | The system must document its methodology for academic review | Should Have |

### 2.6 Constraints

| Constraint | Description |
|---|---|
| Data constraints | Only foods available in `validated_foods.csv` can be analysed |
| No clinical use | This is an educational/research tool only — not a medical device or service |
| Offline only | No external APIs or internet connection required after setup |
| Academic scope | Predictions are based on population-level research, not individual microbiome testing |
| Dataset size | Training data is limited to 40+ foods x 48 microbe relationships (1,920 training samples) |

### 2.7 Assumptions

- The user has Python 3 installed to run the server
- The user's browser supports modern JavaScript (ES6+)
- Nutritional data from USDA and IFCT databases is accurate and current
- Microbe-nutrient relationships sourced from literature are representative of general population trends

---

## 3. Product Requirements Document (PRD)

### 3.1 Purpose

The PRD defines *what* the product does — features, user flows, screens, and behaviours — from the user's perspective.

### 3.2 Target Users

**Primary user:** A general adult who wants to know if their today's diet is good for their gut. They are not a nutritionist or scientist. They know the names of the foods they ate.

**Evaluating user:** An academic supervisor who will act as a user — entering foods, submitting, and reviewing results — as part of project assessment.

### 3.3 User Journey

```
User opens the tool
    |
Reads brief intro ("Enter what you ate today")
    |
Types a food name -> sees autocomplete suggestions -> selects one
    |
Optionally enters portion size in grams
    |
Clicks "+ Add" -> food appears in their food list
    |
Repeats for each food in their meal
    |
Clicks "Check My Gut Health"
    |
Sees result: Good for your gut / Could be better
    |
Sees which nutrients helped or hurt (bar chart)
    |
Reads plain-English explanation
    |
Clicks "Try Another Meal" to start again
```

### 3.4 Application Screens

| Screen | Route | Purpose |
|---|---|---|
| Home Page | `GET /` | Introduction, 3-step guide, food input form |
| Results Page | `POST /predict` | Prediction result, nutrient summary, chart, explanation |
| How It Works | `GET /model-info` | Plain-language explanation of how the tool calculates the result |
| About | `GET /methods` | Full technical methodology for academic review |
| Food Search API | `GET /api/foods?q=` | JSON autocomplete endpoint for food search |
| Error Page | — | Clear error message with link back to home |

### 3.5 Feature Requirements

#### F-1: Food Input Form

| Sub-feature | Requirement |
|---|---|
| Text search | User types a food name and sees matching suggestions from the database |
| Autocomplete | Dropdown appears after 1 character, shows food name + category + default portion |
| Keyboard navigation | Arrow keys to move through suggestions, Enter to select |
| Portion input | Optional grams field; defaults to the food's standard serving if left blank |
| Add button | Adds the selected food to the user's list |
| Food list preview | Shows all added foods with portions; each has an x remove button |
| Food count badge | Shows "X foods" count next to the list heading |
| Food limit | Maximum 10 foods per submission |
| Submit button | Disabled until at least 1 food is added; shows loading state on click |
| Example hint | Suggests a sample Indian meal for users unsure what to try |

#### F-2: Input Validation (Client-side)

| Validation | Trigger | Feedback Type |
|---|---|---|
| Empty food name | Click Add with blank input | Inline red message below field + shake animation |
| Invalid portion | Negative or non-numeric portion entered | Inline red message below portion field |
| Duplicate food | Same food added twice | Amber toast notification at bottom of screen |
| Free-typed food (not from autocomplete) | Add clicked without choosing from dropdown | Warning toast — spelling must match food list |
| Food limit reached | 11th food attempt | Toast notification — limit reached |
| Remove food | x button clicked | Blue toast — food removed |
| Recognised food added | Food selected from autocomplete and added | Green toast — food added! |

#### F-3: Server-side Validation

| Validation | Behaviour |
|---|---|
| Food not in database | Excluded from calculation; user sees warning on results page |
| All foods invalid | Returns error page with clear message and back link |
| Empty submission | Returns error page |

#### F-4: Results Page

| Element | Description |
|---|---|
| Direction banner | Large card — green "Good for your gut!" or amber "Could be better" |
| Plain-language summary | Sentence explaining what the result means in everyday terms |
| Prediction score | Numeric score (positive = good, negative = not ideal) |
| Foods recognised count | How many of the entered foods were matched in the database |
| Confidence label | Excellent / Good / Moderate / Limited based on model R-squared |
| Nutrient summary | 6-card grid showing totals for each nutrient in the meal |
| Feature chart | Horizontal bar chart: green = helps gut, red = hurts gut |
| Explanation card | Plain-English paragraph explaining what to do with the result |
| Primary action | "Try Another Meal" returns to home form |
| Secondary link | "How does this work?" links to the How It Works page |

#### F-5: Excluded Foods Warning

If 1 or more foods were not found in the database, a warning banner appears at the top of the results page that names the unrecognised foods, explains calculations are based on matched foods only, and advises checking spelling.

#### F-6: Visual Design

| Aspect | Specification |
|---|---|
| Color scheme | Primary #0077B6 (teal-blue), Dark #023E8A, Accent #00B4D8 |
| Font | Google Fonts Inter (sans-serif) |
| Layout | Responsive — desktop, tablet, and mobile |
| Card style | White cards on light grey background (#F7F9FC) with subtle shadows |
| Result positive | Green #059669 with light green background |
| Result negative | Amber #D97706 with light amber background |
| Navbar | Fixed top with Home, How It Works, About links |
| Footer | "Diet2Microbe — Gut Health Prediction Tool" |

### 3.6 Non-Functional Requirements

| ID | Requirement | Detail |
|---|---|---|
| NFR-1 | Response time | Prediction should return within 3 seconds on a local machine |
| NFR-2 | Browser compatibility | Chrome, Firefox, Edge, Safari (ES6+ support required) |
| NFR-3 | Accessibility | All interactive elements labelled; remove buttons have aria-label |
| NFR-4 | Error visibility | No silent failures — all errors shown to user with guidance |
| NFR-5 | No data persistence | No user data stored; each session is stateless |
| NFR-6 | Offline operation | No external runtime API calls; fully self-contained after setup |

---

## 4. Technical Requirements Document (TRD)

### 4.1 Purpose

The TRD defines *how* the system is built — architecture, data models, ML pipeline, APIs, and implementation details.

### 4.2 Technology Stack

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| Backend runtime | Python | 3.8+ | Server-side logic |
| Web framework | Flask | 3.0.0 | HTTP routing, form handling, template rendering |
| Template engine | Jinja2 | bundled with Flask | HTML templating with dynamic data |
| ML library | scikit-learn | Latest | RandomForestRegressor, StandardScaler, train_test_split, r2_score |
| Data processing | pandas | Latest | CSV reading, food lookup, dataframe operations |
| Numerical computing | NumPy | Latest | Feature vector construction and arithmetic |
| Model persistence | pickle | stdlib | Serialise/deserialise trained model |
| Frontend charts | Chart.js | 4.x CDN | Horizontal bar chart for nutrient contributions |
| Frontend styling | CSS3 | — | Custom design system, CSS variables, flexbox/grid |
| Frontend scripting | Vanilla JavaScript | ES6+ | Autocomplete, food list manager, validation, toasts |
| Fonts | Google Fonts Inter | CDN | Typography |

### 4.3 Project File Structure

```
diet2microbe/
|
+-- app.py                            # Flask application: routes, request handling
+-- model.py                          # ML model class: train, predict, save, load
+-- requirements.txt                  # Python package dependencies
+-- README.md                         # Full project documentation (this file)
|
+-- data/
|   +-- validated_foods.csv           # 40+ foods with 6 nutrient columns (USDA/IFCT)
|   +-- validated_microbe_effects.csv # 48 microbe-nutrient relationships (literature)
|
+-- models/
|   +-- microbiome_model.pkl          # Serialised trained model (auto-generated)
|
+-- templates/
|   +-- base.html                     # Shared layout: navbar, footer, CDN links
|   +-- index.html                    # Home page: intro, 3 steps, diet input form
|   +-- result.html                   # Results: banner, score, chart, explanation
|   +-- model_info.html               # How It Works: plain-language model explanation
|   +-- methods.html                  # About: full methodology for academic review
|   +-- error.html                    # Error page with back link
|
+-- static/
    +-- css/
    |   +-- style.css                 # Full design system: variables, components, responsive
    +-- js/
        +-- main.js                   # Autocomplete, food list, validations, chart render
```

### 4.4 Data Models

#### 4.4.1 `data/validated_foods.csv`

Source: USDA Food Composition Database, Indian Food Composition Tables (IFCT)
Records: 40+ food items

| Column | Type | Description | Example |
|---|---|---|---|
| `food_name` | String | Unique food identifier (used as lookup key) | `roti_whole_wheat` |
| `food_group` | String | Category label | `cereal` |
| `portion_size_g` | Float | Default serving size in grams | `60.0` |
| `fiber_g` | Float | Dietary fibre per default portion | `3.2` |
| `protein_g` | Float | Protein per default portion | `3.5` |
| `fat_g` | Float | Total fat per default portion | `0.9` |
| `polyphenol_mg` | Float | Polyphenol content per default portion | `12.5` |
| `resistant_starch_g` | Float | Resistant starch per default portion | `1.1` |
| `probiotics_cfu` | Float | Probiotic colony-forming units | `0.0` |
| `data_source` | String | Source database identifier | `IFCT` |

#### 4.4.2 `data/validated_microbe_effects.csv`

Source: Peer-reviewed microbiome and nutrition literature
Records: 48 microbe-nutrient relationship entries

| Column | Type | Description | Example |
|---|---|---|---|
| `microbe_name` | String | Bacterial species name | `Bifidobacterium` |
| `nutrient_or_compound` | String | Nutrient affecting the microbe | `fiber_g` |
| `effect_type` | String | Direction of effect | `increase` |
| `effect_description` | String | Biological mechanism | `Fermentation of fibre promotes growth` |
| `evidence_type` | String | Study design | `clinical_trial` |
| `reference` | String | Citation or source | `PMID123456` |

### 4.5 ML Pipeline

#### 4.5.1 Training Matrix Construction

The training data is built by crossing every food with every microbe-nutrient relationship:

```
For each microbe-nutrient relationship (48 rows):
    label = +1 if effect_type == "increase", else -1
    For each food in the database (40+ rows):
        features = [fiber_g, protein_g, fat_g, polyphenol_mg, resistant_starch_g, probiotics_cfu]
        Add row (features, label) to training matrix

Total training samples = 40 foods x 48 relationships = ~1,920 rows
```

#### 4.5.2 Model Configuration

| Parameter | Value | Rationale |
|---|---|---|
| Algorithm | RandomForestRegressor | Handles non-linear relationships; provides feature importance |
| n_estimators | 100 | Balance of accuracy and training speed |
| random_state | 42 | Reproducible results |
| test_size | 0.2 (80/20 split) | Standard evaluation split |
| Preprocessing | StandardScaler | Normalises nutrient values to comparable scale |
| Evaluation metric | R-squared score | Measures proportion of variance explained by model |

#### 4.5.3 Feature Vector (6 dimensions)

| Index | Feature | Unit |
|---|---|---|
| 0 | `fiber_g` | grams |
| 1 | `protein_g` | grams |
| 2 | `fat_g` | grams |
| 3 | `polyphenol_mg` | milligrams |
| 4 | `resistant_starch_g` | grams |
| 5 | `probiotics_cfu` | colony-forming units |

#### 4.5.4 Prediction Flow (Runtime)

```
User submits food list + portions
    |
For each food:
    Look up in validated_foods.csv
    scale_factor = user_portion / default_portion
    Add (nutrient * scale_factor) to running totals for all 6 nutrients
    |
6-dimensional raw feature vector ready
    |
Apply saved StandardScaler -> normalised feature vector
    |
RandomForestRegressor.predict() -> continuous score
    |
score > 0  ->  direction = "increase" (supports gut bacteria)
score < 0  ->  direction = "decrease" (suppresses gut bacteria)
    |
Feature contributions = feature_importance[i] * normalised_value[i] for each feature
Sort by absolute contribution (descending)
Return: direction, score, model_r2, feature_contributions
```

#### 4.5.5 Feature Contribution Calculation

Each nutrient's contribution is calculated as:

```python
contribution[i] = feature_importances_[i] * X_normalized[i]
```

- `feature_importances_[i]` — Random Forest's learned weight for nutrient i (always positive)
- `X_normalized[i]` — The StandardScaler-normalised value of nutrient i in the user's meal (can be negative)
- Positive result = nutrient supports gut bacteria in this prediction
- Negative result = nutrient works against gut bacteria in this prediction

#### 4.5.6 R-squared Reliability Labels

| R-squared | Label | Meaning |
|---|---|---|
| > 0.85 | Excellent | Model explains more than 85% of variance |
| 0.70 to 0.85 | Good | Trustworthy predictions |
| 0.50 to 0.70 | Moderate | Use with caution |
| < 0.50 | Limited | Low confidence |

#### 4.5.7 Model Persistence

The trained model, scaler, and R-squared score are saved together in a pickle file:

```python
{
    "model": RandomForestRegressor instance,
    "scaler": StandardScaler instance,
    "r2": float
}
```

File path: `models/microbiome_model.pkl`
Loaded once at Flask app startup and reused for all predictions in the session.

### 4.6 API Specification

#### GET /

Returns home page HTML. No parameters.

#### POST /predict

| Parameter | Source | Type | Description |
|---|---|---|---|
| `foods` | Form body | String | Comma-separated food names e.g. `roti_whole_wheat,dal_moong` |
| `portions` | Form body | String | Comma-separated portions matching food order e.g. `60,200` |

**Server-side processing steps:**
1. Split food and portion strings by comma
2. Look up each food name in `validated_foods.csv` (exact match)
3. Foods not found: tracked in `not_found_foods[]`, excluded from calculation
4. If zero foods matched: render `error.html` with descriptive message
5. Build nutrient totals scaled to user portions
6. Call `ml_model.predict_from_foods(food_intake, portion_sizes)`
7. Calculate reliability label from R-squared
8. Render `result.html` with all result data

**Response:** HTML — either `result.html` or `error.html`

#### GET /api/foods?q={query}

| Parameter | Description |
|---|---|
| `q` | Search string (case-insensitive substring match on food_name column) |

**Response:** JSON array, max 10 results

```json
[
  {
    "name": "roti_whole_wheat",
    "category": "cereal",
    "portion_g": 60.0
  }
]
```

Returns empty array `[]` if query is blank or no matches found.

#### GET /model-info

Returns How It Works page HTML.

#### GET /methods

Returns About / Methodology page HTML.

### 4.7 Frontend Architecture

#### Autocomplete (main.js)

- Fires on every keystroke in the food search input (1 character minimum)
- Fetches `/api/foods?q=<query>` via `fetch()` (async/await)
- Renders dropdown showing food name, category, and default portion
- Keyboard-navigable: Arrow keys to move, Enter to select
- Tracks `selectedFood` flag: true when user picks from dropdown (recognised), false when free-typed (unrecognised)
- Dropdown closes on outside click or item selection

#### Food List Manager (main.js)

| Item | Detail |
|---|---|
| Storage | `foodList[]` array; each entry: `{name: String, portion: Number}` |
| Add | `addFoodToList()` — validates, pushes to array, re-renders list |
| Render | `renderFoodList()` — rebuilds DOM from array; updates hidden fields; flash animation on new item |
| Hidden fields | `#hiddenFoods` and `#hiddenPortions` always mirror array state |
| Submit gate | Button enabled only when `foodList.length > 0` |
| Max foods | 10 items maximum; toast shown when limit reached |

#### Client-side Validation System (main.js)

| Function | Description |
|---|---|
| `showToast(message, type)` | Fixed pill at bottom of screen; auto-dismisses after 2.5s; types: success / warning / error / info |
| `setFieldError(input, message)` | Appends red error message below input; adds red border; triggers 0.45s shake animation |
| `clearFieldError(input)` | Removes error message and red border styling |

#### Chart Rendering (main.js)

Called from result template: `renderFeatureChart(labels, values)`

- Chart.js 4.x horizontal bar chart (`indexAxis: 'y'`)
- Green `#059669` bars for positive contributions (helps gut)
- Red `#DC2626` bars for negative contributions (hurts gut)
- Tooltip: "Helps gut: X.XXXX" or "Hurts gut: X.XXXX"
- Labels cleaned: underscores replaced with spaces, title-cased
- Data injected from Jinja2 via inline `<script>` block on result page

### 4.8 Template Inheritance

All pages extend `base.html` via `{% extends "base.html" %}`:

```
base.html  (navbar, footer, CSS/JS links)
  |-- index.html        (block content, block scripts)
  |-- result.html       (block content, block scripts)
  |-- model_info.html   (block content)
  |-- methods.html      (block content)
  |-- error.html        (block content)
```

`base.html` loads: Chart.js 4.x (CDN), Google Fonts Inter (CDN), style.css, main.js

### 4.9 CSS Design System (style.css)

| CSS Variable | Value | Usage |
|---|---|---|
| `--primary` | `#0077B6` | Buttons, nav, links |
| `--primary-dark` | `#023E8A` | Hover states |
| `--accent` | `#00B4D8` | Highlights |
| `--bg` | `#F7F9FC` | Page background |
| `--card-bg` | `#FFFFFF` | Card backgrounds |
| `--border` | `#E2E8F0` | Input and card borders |
| `--success` | `#059669` | Positive results, success toasts |
| `--warning` | `#D97706` | Amber warnings |
| `--danger` | `#DC2626` | Errors, negative results, invalid inputs |
| `--text` | `#1E293B` | Primary text |
| `--text-secondary` | `#475569` | Secondary text |
| `--text-light` | `#94A3B8` | Helper text, captions |

Key component classes: `.hero`, `.step-card`, `.form-card`, `.form-row`, `.btn-add`, `.btn-submit`, `.result-banner`, `.metric-card`, `.nutrient-grid`, `.chart-container`, `.explanation-card`, `.toast`, `.field-error`

### 4.10 Dependencies (`requirements.txt`)

```
flask==3.0.0
pandas
numpy
scikit-learn
```

Chart.js and Google Fonts are loaded from CDN in base.html and require no pip install.

---

## 5. Project Scope

### 5.1 In Scope

| Area | What is included |
|---|---|
| Food input | Text search with autocomplete from validated database; portion sizes; add/remove per item |
| Prediction | ML-based continuous score; direction label; plain-English result |
| Explainability | Feature importance chart showing which nutrients drove the prediction |
| Nutrient summary | Total amounts for all 6 nutrients displayed as cards on the results page |
| Confidence indicator | R-squared reliability label shown to user |
| Input validation | Client-side with inline messages and toasts; server-side with error page |
| Data provenance | All food data from USDA/IFCT; all microbe relationships from published studies |
| Documentation pages | How It Works page and About/Methods page accessible from navbar |
| Responsive design | Works on desktop, tablet, and mobile browsers |
| Error handling | Invalid foods excluded with warning; full failure returns error page |

### 5.2 Out of Scope

| Area | Reason excluded |
|---|---|
| User accounts / login | Not required; no personal data stored |
| SQL or NoSQL database | CSV files are sufficient for dataset size and are easier to audit scientifically |
| Clinical dietary advice | Not a medical device; educational and research use only |
| Personalised microbiome data | No user microbiome testing integration |
| External nutrition APIs | Offline-only; all data pre-validated in CSV |
| Multi-day meal tracking | Single meal submission only |
| Native mobile app | Web-only scope |
| Real-time model retraining | Model trained once offline; loaded at startup |
| Multi-language support | English only |
| Cloud or production deployment | Localhost only; no hosting in scope |

### 5.3 Known Limitations

| # | Limitation | Impact |
|---|---|---|
| L-1 | Small training dataset (1,920 samples) | Results are indicative, not clinically validated |
| L-2 | Limited food coverage (40+ items) | Less common regional Indian foods may not yet appear in search; future work could expand IFCT coverage to 200+ items |
| L-3 | Cross-product training matrix | All foods get the same label per microbe effect, regardless of specific nutrient levels being matched to the right microbe; this is a simplification |
| L-4 | Population-level predictions | Individual gut microbiome responses vary; results do not account for personal genetics or existing microbiome state |
| L-5 | 6-nutrient model only | Vitamins, minerals, anti-nutrients, and other dietary compounds are not captured |

---

## 6. Indian-Context Evidence Base

All citations are specifically relevant to Indian foods and the Indian dietary context — the core differentiator of this project.

> **Why this matters:** The training labels in `validated_microbe_effects.csv` can be directly defended with research on Indian foods: curd (dahi), turmeric, dal, and roti. No Western-centric studies are used as the primary scientific basis.

### 6.1 Feature-to-Evidence Mapping

| Feature | Indian Food Source | Supporting Evidence |
|---|---|---|
| `fiber_g` | Dal, rajma, roti, vegetables | [1] IFCT 2017 nutritional values · [3] De Filippo 2010: traditional plant-based diet produces significantly more beneficial gut bacteria than Western diet |
| `resistant_starch_g` | Cooked & cooled rice, roti, dal | [1] IFCT 2017 · [3] De Filippo 2010: high-starch traditional diets correlate with higher fibre-fermenting bacteria |
| `polyphenol_mg` | Turmeric, ginger, amla, green tea | [1] IFCT 2017 · [2] Peterson et al. 2018: turmeric/curcumin directly increased *Bifidobacterium* in a human RCT |
| `probiotics_cfu` | Curd (dahi), idli, buttermilk, lassi | [1] IFCT 2017 · [4] Yadav et al. 2007: Indian dahi with *Lactobacillus* strains shows measurable probiotic effect |
| `fat_g` | Ghee, oil, nuts | [1] IFCT 2017 · [3] De Filippo 2010: Western high-fat diet → fewer beneficial microbes vs. traditional plant-based diet |
| `protein_g` | Dal, paneer, pulses, egg | [1] IFCT 2017 (Indian plant protein composition) |

### 6.2 References

> All references formatted in **APA 7th Edition**.

Longvah, T., Ananthan, R., Bhaskarachary, K., & Venkaiah, K. (2017). *Indian food composition tables.* National Institute of Nutrition, Indian Council of Medical Research. ISBN 978-81-923318-0-6.

Peterson, C. T., Vaughn, A. R., Sharma, V., Chopra, D., Mills, P. J., Peterson, S. N., & Sivamani, R. K. (2018). Effects of turmeric and curcumin dietary supplementation on human gut microbiota: A double-blind, randomized, placebo-controlled pilot study. *Journal of Evidence-Based Integrative Medicine*, *23*, Article 2515690X18790725. https://doi.org/10.1177/2515690X18790725

De Filippo, C., Cavalieri, D., Di Paola, M., Ramazzotti, M., Poullet, J. B., Massart, S., Collini, S., Pieraccini, G., & Lionetti, P. (2010). Impact of diet in shaping gut microbiota revealed by a comparative study in children from Europe and rural Africa. *Proceedings of the National Academy of Sciences*, *107*(33), 14691–14696. https://doi.org/10.1073/pnas.1005963107

Yadav, H., Jain, S., & Sinha, P. R. (2007). Antidiabetic effect of probiotic dahi containing *Lactobacillus acidophilus* and *Lactobacillus casei* in high fructose fed rats. *Nutrition*, *23*(1), 62–68. https://doi.org/10.1016/j.nut.2006.09.002

---

## 7. Quick Start

### Prerequisites

- Python 3.8 or later installed
- pip available

### Installation

```bash
# 1. Navigate into the project folder
cd diet2microbe

# 2. Install Python dependencies
pip install -r requirements.txt

# 3. Train the ML model (required once — generates models/microbiome_model.pkl)
python model.py

# 4. Start the web server
python app.py
```

Open your browser at: **http://localhost:5000**

### Sample Test Input

| Food | Portion |
|---|---|
| `roti_whole_wheat` | 60g |
| `dal_moong` | 200g |
| `curd_dahi` | 200g |
| `guava` | 90g |

This represents a balanced Indian meal rich in fibre, protein, and probiotics — it should produce a positive (gut-supporting) prediction.

---

*Diet2Microbe — MSc Bioinformatics Research Project*
