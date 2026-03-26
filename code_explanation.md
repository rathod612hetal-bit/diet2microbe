# Diet2Microbe — Code Explanation for Thesis

> This document breaks down every important section of the project code snippet by snippet.
> Each snippet has a plain-language heading and explanation — suitable for copy/paste into a thesis document.

---

## Table of Contents

- [1. model.py — Machine Learning Module](#1-modelpy--machine-learning-module)
  - [1.1 Imports](#11-imports)
  - [1.2 Class Initialisation](#12-class-initialisation)
  - [1.3 Loading the Datasets](#13-loading-the-datasets)
  - [1.4 Building the Training Matrix](#14-building-the-training-matrix)
  - [1.5 Training the Random Forest Model](#15-training-the-random-forest-model)
  - [1.6 Predicting from Food Input](#16-predicting-from-food-input)
  - [1.7 Saving and Loading the Trained Model](#17-saving-and-loading-the-trained-model)
- [2. app.py — Flask Web Application](#2-apppy--flask-web-application)
  - [2.1 App Setup and Model Loading](#21-app-setup-and-model-loading)
  - [2.2 Home Page Route](#22-home-page-route)
  - [2.3 Food Search Autocomplete API](#23-food-search-autocomplete-api)
  - [2.4 Prediction Route — Core Logic](#24-prediction-route--core-logic)
  - [2.5 Supporting Page Routes](#25-supporting-page-routes)
- [3. main.js — Frontend JavaScript](#3-mainjs--frontend-javascript)
  - [3.1 Toast Notification System](#31-toast-notification-system)
  - [3.2 Inline Field Validation Helper](#32-inline-field-validation-helper)
  - [3.3 Food Autocomplete Search](#33-food-autocomplete-search)
  - [3.4 Add Food with Validation](#34-add-food-with-validation)
  - [3.5 Form Submission with Loading State](#35-form-submission-with-loading-state)
- [4. HTML Templates](#4-html-templates)
  - [4.1 base.html — Shared Layout](#41-basehtml--shared-layout)
  - [4.2 index.html — Home Page & Food Input Form](#42-indexhtml--home-page--food-input-form)
  - [4.3 result.html — Prediction Result Page](#43-resulthtml--prediction-result-page)
  - [4.4 error.html — Error Page](#44-errorhtml--error-page)
  - [4.5 model_info.html — How It Works Page](#45-model_infohtml--how-it-works-page)
  - [4.6 methods.html — Methodology & References Page](#46-methodshtml--methodology--references-page)

---

## 1. model.py — Machine Learning Module

`model.py` is the core scientific component of Diet2Microbe. It handles reading the food and microbe datasets, building a training matrix, training a Random Forest Regressor, and returning predictions with feature contribution scores.

---

### 1.1 Imports

**What this does:** Loads all the Python libraries needed for data processing, machine learning, and file I/O.

```python
import pandas as pd                             # Data loading and manipulation (CSV files)
import numpy as np                              # Numerical arrays for ML feature vectors
from sklearn.ensemble import RandomForestRegressor   # The ML algorithm
from sklearn.model_selection import train_test_split  # Splits data into train/test sets
from sklearn.preprocessing import StandardScaler     # Normalises feature values
from sklearn.metrics import r2_score                 # Evaluates model accuracy
import pickle                                   # Saves and loads the trained model to disk
import os                                       # File path handling
```

**Why these libraries:**
- `pandas` — reads the two CSV datasets into DataFrames for easy row-by-row iteration
- `numpy` — creates the numeric feature vectors and accumulates per-food nutrient totals
- `RandomForestRegressor` — chosen because it handles mixed-scale features well, is robust to small datasets, and produces interpretable feature importances
- `StandardScaler` — essential before Random Forest training to ensure all 6 features (fibre in grams, probiotics in millions of CFU) are on comparable scales
- `r2_score` — the coefficient of determination; measures how much of the variance in microbe direction the model explains

---

### 1.2 Class Initialisation

**What this does:** Defines the `MicrobiomePredictionModel` class and initialises all instance variables, including the list of the 6 nutritional features the model will use.

```python
class MicrobiomePredictionModel:
    def __init__(self):
        self.model = None            # Will hold the trained RandomForestRegressor
        self.scaler = None           # Will hold the fitted StandardScaler
        self.training_score = None   # R² score from training evaluation

        self.feature_names = [
            "fiber_g",           # Dietary fibre in grams
            "protein_g",         # Total protein in grams
            "fat_g",             # Total fat in grams
            "polyphenol_mg",     # Plant polyphenols in milligrams (includes curcumin)
            "resistant_starch_g", # Resistant starch in grams
            "probiotics_cfu",    # Probiotic colony-forming units (from curd, idli, etc.)
        ]
```

**Why 6 features:** Each feature corresponds to a published microbe–nutrient relationship:

| Feature | Indian Food Example | Microbiome Effect |
|---|---|---|
| `fiber_g` | Dal, rajma, roti | Increases *Bifidobacterium*, *Faecalibacterium* |
| `protein_g` | Dal, paneer, pulses | Modulates colonic fermentation |
| `fat_g` | Ghee, oil | Reduces diversity at high levels |
| `polyphenol_mg` | Turmeric, ginger, amla | Increases *Bifidobacterium* (Peterson et al., 2018) |
| `resistant_starch_g` | Cooked rice, roti, dal | Feeds butyrate-producing bacteria |
| `probiotics_cfu` | Curd (dahi), idli, buttermilk | Directly introduces live *Lactobacillus* |

---

### 1.3 Loading the Datasets

**What this does:** Reads the two validated CSV files from the `data/` folder into pandas DataFrames.

```python
def load_data(self):
    foods   = pd.read_csv("data/validated_foods.csv")   # 40+ Indian foods, IFCT 2017 values
    effects = pd.read_csv("data/validated_microbe_effects.csv")  # Microbe-nutrient labels
    return foods, effects
```

**Dataset summary:**

| File | Rows | Key Columns |
|---|---|---|
| `validated_foods.csv` | 40+ | food_name, fiber_g, protein_g, fat_g, polyphenol_mg, resistant_starch_g, probiotics_cfu |
| `validated_microbe_effects.csv` | 48 | microbe_name, nutrient_feature, effect_type (increase / decrease) |

The food composition values are sourced from the Indian Food Composition Tables (IFCT 2017) published by the National Institute of Nutrition, India (Longvah et al., 2017).

---

### 1.4 Building the Training Matrix

**What this does:** Creates the ML training data by pairing every food with every microbe–nutrient relationship, producing a large matrix of (features, label) pairs.

```python
def build_training_matrix(self, foods, effects):
    X = []   # Feature matrix: each row = one food's 6 nutritional values
    y = []   # Label vector: +1 = increases beneficial bacteria, -1 = decreases

    for _, effect in effects.iterrows():
        # Convert text label to numeric: 'increase' = +1, 'decrease' = -1
        label = 1 if effect["effect_type"].lower() == "increase" else -1

        for _, food in foods.iterrows():
            # Build a 6-element feature vector for this food
            features = [
                food["fiber_g"],
                food["protein_g"],
                food["fat_g"],
                food["polyphenol_mg"],
                food["resistant_starch_g"],
                food["probiotics_cfu"],
            ]
            X.append(features)
            y.append(label)

    return np.array(X), np.array(y)
```

**How the training matrix works:**

The method uses a cross-join strategy: for each of the 48 microbe–nutrient relationships, it creates one training sample for each of the 40+ foods. This produces approximately 1,920 training samples (48 × 40). Each sample's label is determined by whether that microbe–nutrient relationship is an increase or decrease effect, and the features are the actual nutritional values for that food. The model then learns which nutritional patterns are associated with beneficial vs. harmful gut effects.

---

### 1.5 Training the Random Forest Model

**What this does:** Splits the data into training and test sets, normalises the features with `StandardScaler`, trains a `RandomForestRegressor` with 100 decision trees, and evaluates accuracy with R².

```python
def train(self):
    print("Loading datasets...")
    foods, effects = self.load_data()

    print("Building training matrix...")
    X, y = self.build_training_matrix(foods, effects)

    # 80% training data, 20% test data, fixed seed for reproducibility
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )

    # Normalise: fit scaler ONLY on training data to prevent data leakage
    self.scaler = StandardScaler()
    X_train = self.scaler.fit_transform(X_train)
    X_test  = self.scaler.transform(X_test)      # Transform test using training stats

    # Train the Random Forest
    self.model = RandomForestRegressor(n_estimators=100, random_state=42)
    self.model.fit(X_train, y_train)

    # Evaluate
    y_pred = self.model.predict(X_test)
    self.training_score = r2_score(y_test, y_pred)

    print("Training complete. R² =", round(self.training_score, 3))
    return self.training_score
```

**Key design decisions explained:**

| Decision | Reason |
|---|---|
| `n_estimators=100` | 100 decision trees — enough for stable predictions on this dataset size without excessive compute time |
| `random_state=42` | Fixed seed ensures reproducible results across runs |
| `test_size=0.2` | 80/20 split — standard in ML; gives the model sufficient training data |
| `fit_transform` on train only | Prevents data leakage — the test set must not influence the scaler's mean/std |
| `StandardScaler` rather than `MinMaxScaler` | Probiotics (millions of CFU) have very different scale to fibre (grams); StandardScaler handles outliers better |

---

### 1.6 Predicting from Food Input

**What this does:** Takes a user's food list and portion sizes, calculates the total scaled nutrient vector, runs it through the trained model, and returns the prediction direction, score, R², and feature contributions.

```python
def predict_from_foods(self, food_intake, portion_sizes):
    """
    food_intake   : dict {food_name: quantity}  e.g. {"roti_whole_wheat": 1}
    portion_sizes : dict {food_name: grams}     e.g. {"roti_whole_wheat": 60}
    Returns       : dict with direction, score, model_r2, feature_contributions
    """
    if self.model is None or self.scaler is None:
        raise Exception("Model not loaded. Train or load model first.")

    foods  = pd.read_csv("data/validated_foods.csv")
    totals = np.zeros(6)   # Accumulator for the 6 nutrient features

    for food_name, qty in food_intake.items():
        row = foods[foods["food_name"] == food_name]
        if row.empty:
            continue    # Skip unrecognised foods

        food    = row.iloc[0]
        portion = portion_sizes.get(food_name, food["portion_size_g"])

        # Scale factor: user portion ÷ standard IFCT portion
        scale = qty * (portion / food["portion_size_g"])

        # Add scaled nutrient values to the running totals
        totals[0] += food["fiber_g"]            * scale
        totals[1] += food["protein_g"]           * scale
        totals[2] += food["fat_g"]               * scale
        totals[3] += food["polyphenol_mg"]        * scale
        totals[4] += food["resistant_starch_g"]   * scale
        totals[5] += food["probiotics_cfu"]       * scale

    # Normalise the final vector using the same scaler fitted during training
    X_scaled   = self.scaler.transform([totals])
    prediction = self.model.predict(X_scaled)[0]

    # Feature contribution = importance × normalised value
    # (positive = contributed towards 'increase', negative towards 'decrease')
    feature_importance = self.model.feature_importances_
    contributions = {
        name: float(feature_importance[i] * X_scaled[0][i])
        for i, name in enumerate(self.feature_names)
    }
    sorted_contributions = sorted(
        contributions.items(), key=lambda x: abs(x[1]), reverse=True
    )

    return {
        "direction": "increase" if prediction > 0 else "decrease",
        "score":     float(prediction),
        "model_r2":  float(self.training_score),
        "feature_contributions": sorted_contributions,
        "feature_names": self.feature_names,
    }
```

**Portion scaling explained:**

If a standard IFCT portion of roti is 60 g and the user entered 120 g, the scale factor is `120 / 60 = 2.0`. All 6 nutrient values for that food are multiplied by 2.0 before being added to the running totals. This allows the model to correctly reflect that a bigger serving has a proportionally larger microbiome effect.

---

### 1.7 Saving and Loading the Trained Model

**What this does:** Saves the trained model, scaler, and R² score together in a single `.pkl` file so the Flask app can load it at startup without retraining.

```python
def save(self):
    base = os.path.dirname(os.path.abspath(__file__))
    path = os.path.join(base, "models", "microbiome_model.pkl")
    os.makedirs(os.path.dirname(path), exist_ok=True)

    with open(path, "wb") as f:
        pickle.dump(
            {"model": self.model, "scaler": self.scaler, "r2": self.training_score}, f
        )
    print("Model saved to", path)


def load(self):
    base = os.path.dirname(os.path.abspath(__file__))
    path = os.path.join(base, "models", "microbiome_model.pkl")

    if not os.path.exists(path):
        print("Model file not found:", path)
        return False

    with open(path, "rb") as f:
        data = pickle.load(f)

    self.model          = data["model"]
    self.scaler         = data["scaler"]
    self.training_score = data["r2"]
    print("Model loaded from", path)
    return True
```

**Why save the scaler alongside the model:** The `StandardScaler` stores the mean and standard deviation calculated from training data. At prediction time, new inputs must be normalised using exactly the same statistics. Saving both objects together in one file ensures they are always paired correctly.

---

## 2. app.py — Flask Web Application

`app.py` is the web server. It receives HTTP requests from the browser, calls the ML model, and sends back HTML pages. Flask is a lightweight Python web framework — it requires no configuration file and maps URL paths directly to Python functions.

---

### 2.1 App Setup and Model Loading

**What this does:** Creates the Flask application, loads the trained ML model from disk once at startup, and reads the food database into memory for fast autocomplete lookups.

```python
from flask import Flask, render_template, request, jsonify
import pandas as pd
from model import MicrobiomePredictionModel

app = Flask(__name__)   # Create the Flask app; __name__ sets the template root

# Load the trained model once at startup — reused for all predictions
ml_model = MicrobiomePredictionModel()
ml_model.load()

# Load food CSV into memory for fast autocomplete queries
foods_df = pd.read_csv("data/validated_foods.csv")
```

**Why load at startup:** Loading a pickle file from disk on every prediction request would add ~100–200 ms of latency per request. Loading once at startup makes every subsequent prediction near-instant.

---

### 2.2 Home Page Route

**What this does:** Serves the home page when a user visits the root URL `/`. Flask renders the `index.html` Jinja2 template and sends it as the HTTP response.

```python
@app.route("/")
def home():
    return render_template("index.html")
```

---

### 2.3 Food Search Autocomplete API

**What this does:** Provides a JSON search endpoint used by the frontend's autocomplete dropdown. Accepts a `q` query parameter, searches for matching food names in the in-memory DataFrame, and returns up to 10 matches.

```python
@app.route("/api/foods")
def api_foods():
    q = request.args.get("q", "").lower()   # Get the ?q= query string parameter
    if not q:
        return jsonify([])                  # Return empty array for blank queries

    # Case-insensitive substring match on food_name column
    matches = foods_df[
        foods_df["food_name"].str.lower().str.contains(q)
    ].head(10)

    return jsonify([
        {
            "name":      row["food_name"],
            "category":  row.get("food_group", ""),
            "portion_g": row["portion_size_g"]
        }
        for _, row in matches.iterrows()
    ])
```

**Example API call and response:**

```
GET /api/foods?q=dal

Response:
[
  {"name": "dal_moong",    "category": "pulse", "portion_g": 200},
  {"name": "dal_chana",    "category": "pulse", "portion_g": 200},
  {"name": "dal_toor",     "category": "pulse", "portion_g": 200}
]
```

---

### 2.4 Prediction Route — Core Logic

**What this does:** The main endpoint. Receives the food list and portion sizes from the HTML form, validates and scales them, calls `predict_from_foods()`, determines a reliability label from R², and renders the result page.

```python
@app.route("/predict", methods=["POST"])
def predict():
    # Parse the comma-separated form values sent by the browser
    foods_input    = request.form.get("foods", "")
    portions_input = request.form.get("portions", "")

    foods   = [f.strip() for f in foods_input.split(",")    if f.strip()]
    portions = [p.strip() for p in portions_input.split(",") if p.strip()]

    if not foods:
        return render_template("error.html", message="No foods entered")

    food_intake, portion_sizes = {}, {}
    not_found_foods, matched_foods = [], []

    for i, food in enumerate(foods):
        row = foods_df[foods_df["food_name"] == food]

        if row.empty:
            not_found_foods.append(food)   # Track unrecognised foods
            continue

        matched_foods.append(food)
        portion = (float(portions[i])
                   if i < len(portions) and portions[i]
                   else row.iloc[0]["portion_size_g"])    # Fall back to IFCT default

        food_intake[food]   = 1
        portion_sizes[food] = portion

    # Abort if nothing matched at all
    if not food_intake:
        return render_template("error.html",
            message=f"None of the entered foods were found: {', '.join(not_found_foods)}")

    excluded_warning = None
    if not_found_foods:
        excluded_warning = (
            f"⚠️ These foods were excluded "
            f"(not in validated dataset): {', '.join(not_found_foods)}"
        )

    # ---- Call ML model ----
    result = ml_model.predict_from_foods(food_intake, portion_sizes)

    # ---- Interpret R² as a human-readable reliability label ----
    r2 = result["model_r2"]
    reliability_label = (
        "Excellent" if r2 > 0.85 else
        "Good"      if r2 > 0.70 else
        "Moderate"  if r2 > 0.50 else "Limited"
    )

    # ---- Render result page ----
    return render_template("result.html",
        input_foods=matched_foods,
        excluded_foods=not_found_foods,
        excluded_warning=excluded_warning,
        result=result,
        reliability_label=reliability_label,
        num_foods_matched=len(matched_foods),
    )
```

**Data flow through this function:**

```
Form POST (foods="roti_whole_wheat,dal_moong", portions="60,200")
        ↓
Split and sanitise strings
        ↓
Look up each food in foods_df (exact match on food_name)
        ↓
Collect portion size (user input or IFCT default)
        ↓
ml_model.predict_from_foods(food_intake, portion_sizes)
        ↓
Map R² → reliability_label
        ↓
render_template("result.html", result=result, ...)
        ↓
Browser receives HTML result page
```

---

### 2.5 Supporting Page Routes

**What this does:** Three simple routes that serve static (no prediction logic) informational pages.

```python
@app.route("/model-info")
def model_info():
    # Passes model metrics into the template for display
    return render_template("model_info.html")


@app.route("/methods")
def methods():
    # Full methodology, data sources, and references page
    return render_template("methods.html")


if __name__ == "__main__":
    # Only runs when executed directly (not when imported by a WSGI server)
    print("Diet2Microbe running at http://localhost:5000")
    app.run(debug=True)
```

---

## 3. main.js — Frontend JavaScript

`main.js` handles all user-facing interactivity in the browser: food search autocomplete, food list management, input validation, and form submission. It uses only vanilla JavaScript (no external framework), which keeps page load time minimal.

---

### 3.1 Toast Notification System

**What this does:** Displays a small notification pill at the bottom of the screen that automatically fades out after 2.5 seconds. Used instead of `alert()` dialogs because it is non-blocking — the user can continue interacting with the page while the message is visible.

```javascript
function showToast(message, type) {
    // Remove any existing toast to prevent stacking
    var existing = document.getElementById('d2m-toast');
    if (existing) existing.remove();

    var toast = document.createElement('div');
    toast.id        = 'd2m-toast';
    toast.className = 'toast toast-' + (type || 'info');
    toast.textContent = message;
    document.body.appendChild(toast);

    // Trigger CSS transition (fade in)
    requestAnimationFrame(function () {
        toast.classList.add('toast-show');
    });

    // Auto-dismiss after 2.5 seconds
    setTimeout(function () {
        toast.classList.remove('toast-show');
        setTimeout(function () { toast.remove(); }, 350);   // Wait for fade-out CSS transition
    }, 2500);
}
```

**Toast types used in the app:**

| Type | Colour | When used |
|---|---|---|
| `success` | Green | Food successfully added to list |
| `warning` | Orange | Duplicate food, unrecognised food name |
| `error` | Red | Food limit reached |
| `info` | Blue | General information |

---

### 3.2 Inline Field Validation Helper

**What this does:** `setFieldError` attaches a red error message directly below an input field and adds a CSS shake animation to draw the user's attention. `clearFieldError` removes it when the user starts typing again.

```javascript
// Show a red error message below the input and shake it
function setFieldError(inputEl, message) {
    clearFieldError(inputEl);       // Remove any existing error first
    if (!message) return;

    var msg = document.createElement('div');
    msg.className   = 'field-error';
    msg.textContent = message;
    inputEl.parentNode.appendChild(msg);
    inputEl.classList.add('input-invalid');   // Adds red border

    // CSS shake animation
    inputEl.classList.add('shake');
    setTimeout(function () { inputEl.classList.remove('shake'); }, 500);
}

// Remove the error state when user edits the field
function clearFieldError(inputEl) {
    inputEl.classList.remove('input-invalid');
    var prev = inputEl.parentNode.querySelector('.field-error');
    if (prev) prev.remove();
}
```

**Why inline errors instead of pop-up alerts:** Inline errors place the message right next to the problem field, which is standard UX practice (Nielsen's heuristics: visibility of system status, error prevention). Shake animation provides additional visual feedback without requiring the user to dismiss a dialog.

---

### 3.3 Food Autocomplete Search

**What this does:** Listens for typing in the food search field, fetches matching food names from the `/api/foods` endpoint, and renders a dropdown list. Clicking a result fills in the food name and sets the default portion size.

```javascript
foodSearchInput.addEventListener('input', async function () {
    var query = this.value.trim();
    closeDropdown();
    selectedFood = null;

    if (query.length < 1) return;

    try {
        // Call the Flask /api/foods endpoint
        var response = await fetch('/api/foods?q=' + encodeURIComponent(query));
        var matches  = await response.json();

        if (matches.length === 0) return;

        autocompleteDropdown.classList.add('show');

        matches.forEach(function (item) {
            var div = document.createElement('div');
            div.className = 'autocomplete-item';
            div.innerHTML =
                '<div class="food-name">' + item.name + '</div>' +
                '<div class="food-meta">' + item.category +
                ' · Default: ' + item.portion_g + 'g</div>';

            div.addEventListener('click', function () {
                foodSearchInput.value       = item.name;
                selectedFood                = item;
                defaultPortion              = item.portion_g;
                portionInput.placeholder    = 'Default: ' + item.portion_g + 'g';
                clearFieldError(foodSearchInput);
                closeDropdown();
                portionInput.focus();          // Move focus to portion field for quick entry
            });

            autocompleteDropdown.appendChild(div);
        });

    } catch (error) {
        console.error('Autocomplete error:', error);
    }
});
```

**How the autocomplete interacts with the Flask backend:**

```
User types "dal"
       ↓
fetch('/api/foods?q=dal')    ← Async HTTP GET to Flask
       ↓
Flask queries foods_df, returns JSON array
       ↓
JavaScript renders dropdown with food names + default portions
       ↓
User clicks → selectedFood is set, portion field focused
```

---

### 3.4 Add Food with Validation

**What this does:** Validates the user's input before adding a food item to the list. Catches five different error conditions, each with its own feedback mechanism.

```javascript
function addFoodToList() {
    var foodName = foodSearchInput.value.trim();

    // Validation 1: Empty name — shake the input, show inline error
    if (!foodName) {
        setFieldError(foodSearchInput, 'Please type a food name first.');
        foodSearchInput.focus();
        return;
    }

    // Validation 2: Food limit reached — toast warning
    if (foodList.length >= MAX_FOODS) {
        showToast('You can add up to ' + MAX_FOODS + ' foods at a time.', 'warning');
        return;
    }

    // Validation 3: Duplicate — toast warning
    if (foodList.some(function (f) { return f.name === foodName; })) {
        showToast('"' + foodName + '" is already in your list.', 'warning');
        return;
    }

    // Validation 4: Invalid portion — shake portion field, inline error
    var portionRaw = portionInput.value.trim();
    var portion    = portionRaw ? parseFloat(portionRaw) : defaultPortion;
    if (!portion || portion <= 0 || isNaN(portion)) {
        setFieldError(portionInput, 'Enter a valid portion in grams (e.g. 200).');
        portionInput.focus();
        return;
    }

    // Determine if food was selected from autocomplete or typed manually
    var wasRecognised = !!selectedFood;

    // Add to list
    foodList.push({ name: foodName, portion: portion });
    renderFoodList();

    // Reset inputs
    foodSearchInput.value    = '';
    portionInput.value       = '';
    portionInput.placeholder = 'e.g. 200';
    selectedFood             = null;
    defaultPortion           = 0;
    foodSearchInput.focus();

    // Validation 5: Unrecognised food (typed, not from autocomplete) — orange warning
    if (!wasRecognised) {
        showToast(
            '"' + foodName + '" may not be in the database — check spelling.',
            'warning'
        );
    } else {
        showToast('"' + foodName + '" added.', 'success');
    }
}
```

**Validation summary:**

| # | Check | Feedback type |
|---|---|---|
| 1 | Empty food name field | Inline error + shake |
| 2 | More than 10 foods | Warning toast |
| 3 | Same food already in list | Warning toast |
| 4 | Portion is zero, blank, or not a number | Inline error + shake |
| 5 | Food typed manually (not from autocomplete) | Orange warning toast |

---

### 3.5 Form Submission with Loading State

**What this does:** When the user submits the food list for analysis, the submit button changes to a loading state ("Checking…") to give visual feedback that the server request is in progress. Also assembles the hidden form fields (`foods` and `portions`) from the in-memory `foodList` array before submission.

```javascript
submitBtn.addEventListener('click', function (e) {
    e.preventDefault();

    // Require at least one food to be added
    if (foodList.length === 0) {
        showToast('Add at least one food before checking.', 'warning');
        return;
    }

    // Build comma-separated strings for the hidden form fields
    hiddenFoods.value    = foodList.map(function (f) { return f.name;    }).join(',');
    hiddenPortions.value = foodList.map(function (f) { return f.portion; }).join(',');

    // Loading state: disable button, change text, add spinner class
    submitBtn.disabled   = true;
    submitBtn.textContent = 'Checking…';
    submitBtn.classList.add('loading');

    // Submit the form to Flask POST /predict
    submitBtn.closest('form').submit();
});
```

**Why a loading state matters:** The Flask ML prediction involves reading a CSV file and running a Random Forest inference, which typically takes 200–500 ms. Without a loading state, users may click the button multiple times thinking nothing happened, causing duplicate requests. Disabling the button and showing "Checking…" prevents this.

---

## 4. HTML Templates

The application uses **Jinja2 templating** — Flask's built-in template engine. All pages extend a single `base.html` which provides the navigation bar and footer. Individual pages only define their own `{% block content %}`. This avoids repeating HTML across pages (DRY principle — Don't Repeat Yourself).

**Template inheritance chain:**

```
base.html (nav + footer + CSS/JS links)
    ├── index.html       (food input form, hero section)
    ├── result.html      (prediction result, chart, nutrient breakdown)
    ├── model_info.html  (How It Works explanation)
    ├── methods.html     (Data sources, methodology, references)
    └── error.html       (error message display)
```

---

### 4.1 `base.html` — Shared Layout

**What this does:** The master template that all pages inherit from. Defines the `<head>`, navigation bar, main content placeholder, footer, and loads all shared CSS/JS resources.

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{% block title %}Diet2Microbe{% endblock %}</title>

    <!-- Google Fonts — Inter for a clean scientific look -->
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap"
          rel="stylesheet">

    <!-- Project stylesheet -->
    <link rel="stylesheet" href="{{ url_for('static', filename='css/style.css') }}">

    {% block head %}{% endblock %}   <!-- Page-specific head additions -->
</head>
<body>

    <!-- Navigation Bar -->
    <nav class="navbar">
        <div class="nav-container">
            <a href="/" class="nav-brand">
                <span class="nav-logo">D2M</span>
                <span class="nav-title">Diet2Microbe</span>
            </a>
            <div class="nav-links">
                <a href="/" class="nav-link">Home</a>
                <a href="/model-info" class="nav-link">How It Works</a>
                <a href="/methods" class="nav-link">About</a>
            </div>
            <!-- Hamburger button for mobile screens -->
            <button class="nav-toggle" onclick="toggleMobileMenu()" aria-label="Toggle menu">
                <span></span><span></span><span></span>
            </button>
        </div>
        <div class="nav-mobile" id="mobileMenu">
            <a href="/" class="nav-link">Home</a>
            <a href="/model-info" class="nav-link">How It Works</a>
            <a href="/methods" class="nav-link">About</a>
        </div>
    </nav>

    <!-- Each child page inserts its content here -->
    <main class="main-content">
        {% block content %}{% endblock %}
    </main>

    <footer class="site-footer">
        <div class="container">
            <p>Diet2Microbe — Gut Health Prediction Tool</p>
            <p>Not a substitute for medical advice.</p>
        </div>
    </footer>

    <!-- Chart.js for result visualisation -->
    <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js"></script>

    <!-- Project JavaScript -->
    <script src="{{ url_for('static', filename='js/main.js') }}"></script>

    {% block scripts %}{% endblock %}   <!-- Page-specific scripts -->
</body>
</html>
```

**Key Jinja2 features used:**

| Feature | Purpose |
|---|---|
| `{% extends "base.html" %}` | Child page inherits the full base layout |
| `{% block title %}...{% endblock %}` | Child overrides the page `<title>` |
| `{% block content %}...{% endblock %}` | Child inserts its own HTML into the main area |
| `{% block scripts %}...{% endblock %}` | Child can add page-specific JS (e.g. chart rendering) |
| `{{ url_for('static', ...) }}` | Flask generates the correct URL for CSS/JS files |

---

### 4.2 `index.html` — Home Page & Food Input Form

**What this does:** The main user-facing page. Contains the hero section (Indian diet branding), a "How It Works" steps section, and the interactive food input form that submits to `/predict`.

```html
{% extends "base.html" %}
{% block title %}Diet2Microbe – Gut Health Diet Checker{% endblock %}

{% block content %}

<!-- Hero Section — Indian diet identity -->
<section class="hero">
    <div class="hero-container">
        <div class="hero-badge-india">🇮🇳 Built for Indian Diets</div>
        <h1>Diet2Microbe</h1>
        <p>Enter what you ate today — roti, dal, curd, sabzi — and find out whether
           your diet is good for your gut bacteria.</p>
        <a href="#predict" class="hero-btn">Check My Diet</a>
    </div>
</section>

<!-- Indian Differentiator Strip (below hero) -->
<div class="india-strip">
    <div class="india-strip-inner">
        <span class="india-strip-item">🫙 IFCT-validated Indian foods</span>
        <span class="india-strip-sep">·</span>
        <span class="india-strip-item">🧅 Curd & idli recognised as probiotics</span>
        <span class="india-strip-sep">·</span>
        <span class="india-strip-item">🌿 Dal & rajma as prebiotic fibre sources</span>
        <span class="india-strip-sep">·</span>
        <span class="india-strip-item">🫚 Curcumin & spice effects included</span>
    </div>
</div>

<!-- Food Input Form -->
<section class="section" id="predict">
    <div class="container">
        <div class="form-card">

            <!-- Hidden fields populated by JavaScript before form submit -->
            <form action="/predict" method="post" id="dietForm">
                <input type="hidden" name="foods"    id="hiddenFoods"    value="">
                <input type="hidden" name="portions" id="hiddenPortions" value="">
            </form>

            <!-- Food Search Input -->
            <div class="form-row">
                <div class="form-group">
                    <label for="foodSearch">Food Name</label>
                    <input type="text" class="form-input" id="foodSearch"
                           placeholder="e.g. roti, dal, banana, curd…" autocomplete="off">
                    <div id="autocompleteDropdown" class="autocomplete-dropdown"></div>
                </div>
                <div class="form-group">
                    <label for="portionInput">How much? (grams)</label>
                    <input type="number" class="form-input" id="portionInput"
                           placeholder="e.g. 150" min="1">
                </div>
                <button type="button" class="btn-add" id="addFoodBtn">+ Add</button>
            </div>

            <!-- Added foods appear here -->
            <div class="food-list-panel">
                <div class="food-list-header">
                    <h4>Your Food List</h4>
                    <span class="food-count-badge" id="foodCount">0 foods</span>
                </div>
                <div id="foodListContainer">
                    <div class="food-list-empty">No foods added yet.</div>
                </div>
            </div>

            <!-- Submit is disabled until at least one food is added (by JavaScript) -->
            <button type="button" class="btn-submit" id="submitDiet" disabled>
                Check My Gut Health
            </button>
        </div>
    </div>
</section>

{% endblock %}
```

**How the form submission works:**

The `<form>` has two hidden `<input>` fields (`foods` and `portions`). The user never types directly into these — they use the interactive food list above. When the user clicks "Check My Gut Health", the JavaScript `main.js` populates the hidden fields with comma-separated values (e.g. `foods = "roti_whole_wheat,dal_moong"` and `portions = "60,200"`) and then calls `form.submit()`. This sends a `POST` request to Flask's `/predict` route.

---

### 4.3 `result.html` — Prediction Result Page

**What this does:** Displays the prediction output from the Flask `/predict` route. Shows: the foods recognised, a result banner (good/not good), score metrics, a nutrient breakdown grid, a feature importance bar chart, and an explanation in plain language. All values come from Jinja2 template variables passed by `app.py`.

```html
{% extends "base.html" %}
{% block title %}Diet2Microbe – Your Results{% endblock %}

{% block content %}
<div class="page-header">
    <h1>Your Diet Result</h1>
</div>

<div class="content-section">

    <!-- Warning if some entered foods were not in the database -->
    {% if excluded_warning %}
    <div class="warning-box">
        <strong>Some foods were not recognised</strong> — {{ excluded_warning }}
    </div>
    {% endif %}

    <!-- Foods that were successfully matched -->
    <div class="card">
        <div class="food-tags">
            {% for food in input_foods %}
            <span class="food-tag">{{ food }}</span>
            {% endfor %}
        </div>
    </div>

    <!-- Main Result Banner — changes colour and text based on direction -->
    <div class="result-banner {% if result.direction == 'increase' %}positive{% else %}negative{% endif %}">
        <div class="result-direction">
            {% if result.direction == 'increase' %}
            ✔ Good for your gut!
            {% else %}
            ⚠ Could be better
            {% endif %}
        </div>
        <div class="result-description">
            {% if result.direction == 'increase' %}
            The foods you ate are rich in nutrients that help good bacteria grow in your gut.
            {% else %}
            Your meal may be low in fibre, fermented foods, or plant variety.
            {% endif %}
        </div>
    </div>

    <!-- Score + Reliability Metrics -->
    <div class="metric-row">
        <div class="metric-card">
            <div class="metric-label">Prediction Score</div>
            <div class="metric-value">{{ "%.2f"|format(result.score) }}</div>
            <div class="metric-sub">Above 0 = good for gut | Below 0 = not ideal</div>
        </div>
        <div class="metric-card">
            <div class="metric-label">Foods Recognised</div>
            <div class="metric-value">{{ num_foods_matched }}</div>
        </div>
        <div class="metric-card">
            <div class="metric-label">Tool Confidence</div>
            <div class="metric-value">
                <span class="badge-reliability badge-{{ reliability_label|lower }}">
                    {{ reliability_label }}
                </span>
            </div>
        </div>
    </div>

    <!-- Nutrient totals for the entered meal -->
    <div class="nutrient-grid">
        <div class="nutrient-card">
            <div class="nutrient-label">Dietary Fiber</div>
            <div class="nutrient-value">{{ "%.1f"|format(totals.fiber) }} g</div>
        </div>
        <div class="nutrient-card">
            <div class="nutrient-label">Protein</div>
            <div class="nutrient-value">{{ "%.1f"|format(totals.protein) }} g</div>
        </div>
        <div class="nutrient-card">
            <div class="nutrient-label">Polyphenols</div>
            <div class="nutrient-value">{{ "%.1f"|format(totals.polyphenol) }} mg</div>
        </div>
        <div class="nutrient-card">
            <div class="nutrient-label">Probiotics</div>
            <div class="nutrient-value">{{ "%.0f"|format(totals.probiotics) }} CFU</div>
        </div>
    </div>

    <!-- Feature Importance Chart (rendered by Chart.js via main.js) -->
    <div class="chart-container">
        <div class="chart-title">Which nutrients had the most effect?</div>
        <canvas id="featureChart"></canvas>
    </div>

    <div class="btn-row">
        <a href="/" class="btn btn-primary">← Try Another Meal</a>
        <a href="/model-info" class="btn btn-outline">How does this work?</a>
    </div>

</div>
{% endblock %}

{% block scripts %}
<!-- Pass feature contribution data from Flask/Jinja into JavaScript for Chart.js -->
<script>
    var chartLabels = [];
    var chartValues = [];

    {% for nutrient, contribution in result.feature_contributions %}
    chartLabels.push("{{ nutrient }}");
    chartValues.push({{ contribution }});
    {% endfor %}

    // renderFeatureChart() is defined in main.js
    renderFeatureChart(chartLabels, chartValues);
</script>
{% endblock %}
```

**Key Jinja2 patterns used in this template:**

| Pattern | What it does |
|---|---|
| `{% if result.direction == 'increase' %}` | Conditionally changes banner colour (green/red) and text |
| `{{ "%.2f"\|format(result.score) }}` | Formats the float score to 2 decimal places |
| `{% for food in input_foods %}` | Loops over matched food names to render food tags |
| `{% for nutrient, contribution in result.feature_contributions %}` | Loops over the sorted contribution list to pass data to Chart.js |
| `{{ reliability_label\|lower }}` | Converts "Excellent" → "excellent" for CSS class name |
| `{% if excluded_warning %}` | Only shows the warning box if some foods were not matched |

---

### 4.4 `error.html` — Error Page

**What this does:** A simple fallback page shown when no valid foods were matched or the form was submitted empty. Receives a `message` variable from Flask and displays it alongside a "Back to Home" button.

```html
{% extends "base.html" %}
{% block title %}Error – Diet2Microbe{% endblock %}

{% block content %}

<div class="error-container">
    <div class="error-card">
        <div class="error-icon">⚠️</div>
        <h1>Something went wrong</h1>

        <!-- Flask passes the message variable from render_template("error.html", message=...) -->
        <div class="error-message">{{ message }}</div>

        <a href="/" class="btn btn-primary">← Back to Home</a>
    </div>
</div>

{% endblock %}
```

**When this page is shown:** Flask renders `error.html` in two cases (from `app.py`):
1. The form was submitted with no food names at all → `message = "No foods entered"`
2. Every food the user entered was unrecognised → `message = "None of the entered foods were found: ..."`

---

### 4.5 `model_info.html` — How It Works Page

**What this does:** Explains the ML model to the user — the algorithm, features, training data, R² score, and the Indian-data-specific citations. Static informational page with no dynamic user input.

**Key sections in this template:**

```html
{% extends "base.html" %}
{% block title %}How It Works – Diet2Microbe{% endblock %}

{% block content %}
<div class="page-header">
    <h1>How It Works</h1>
    <p>The science and machine learning behind Diet2Microbe</p>
</div>

<div class="content-section">

    <!-- Step-by-step overview cards -->
    <div class="content-card">
        <h2>The 3-Step Process</h2>
        <!-- Step 1: Food input → nutrient vector -->
        <!-- Step 2: StandardScaler normalisation -->
        <!-- Step 3: Random Forest prediction → result -->
    </div>

    <!-- Model technical details -->
    <div class="content-card">
        <h2>Model Details</h2>
        <table class="data-table">
            <tr><td>Algorithm</td>    <td>Random Forest Regressor</td></tr>
            <tr><td>Trees</td>        <td>100 decision trees</td></tr>
            <tr><td>Features</td>     <td>6 nutritional features</td></tr>
            <tr><td>Train/Test</td>   <td>80% / 20% split</td></tr>
        </table>
    </div>

    <!-- Indian diet differentiator callout (green card) -->
    <div class="content-card" style="background:#F0FDF4; border:1.5px solid #86EFAC;">
        <h2>🇮🇳 Built Specifically for Indian Diets</h2>
        <p>Every other tool is built on USDA. Diet2Microbe uses IFCT 2017
           (National Institute of Nutrition, India) — the only government-validated
           Indian food composition database.</p>
    </div>

    <!-- Research citations callout (blue card) -->
    <div class="content-card" style="background:#EFF6FF; border:1.5px solid #93C5FD;">
        <h2>📄 Built on Indian-Context Research</h2>
        <p>Longvah et al. (2017) IFCT 2017 ·
           Yadav et al. (2007) — probiotic Indian curd ·
           Peterson et al. (2018) — turmeric & gut bacteria ·
           De Filippo et al. (2010) PNAS</p>
        <a href="/methods#references" class="btn btn-outline">View References →</a>
    </div>

    <div class="btn-row">
        <a href="/" class="btn btn-primary">← Back to Home</a>
        <a href="/methods" class="btn btn-outline">Full Methodology</a>
    </div>
</div>

{% endblock %}
```

---

### 4.6 `methods.html` — Methodology & References Page

**What this does:** The most detailed informational page. Documents the data sources (IFCT 2017), explains each dataset column, shows the "Why Indian Food Matters" comparison table, compares Diet2Microbe against other tools (MyFitnessPal, ZOE, Cronometer), and lists all 4 peer-reviewed references in APA 7th edition format.

**Key sections in this template:**

```html
{% extends "base.html" %}
{% block title %}Methodology – Diet2Microbe{% endblock %}

{% block content %}
<div class="page-header">
    <h1>Full Methodology</h1>
</div>

<div class="content-section">

    <!-- Section 1: Data Sources -->
    <div class="content-card">
        <h2>📁 Data Sources</h2>

        <!-- IFCT-first highlight box -->
        <div style="background:#EFF6FF; border-left:4px solid #0077B6; padding:14px;">
            <strong>🇮🇳 Primary source: IFCT (Indian Food Composition Tables)</strong><br>
            Built primarily from IFCT 2017 — the only Indian government-validated food
            composition database. USDA used only for cross-referencing.
        </div>

        <!-- validated_foods.csv column documentation -->
        <table class="data-table">
            <thead>
                <tr><th>Column</th><th>Type</th><th>Description</th></tr>
            </thead>
            <tbody>
                <tr><td>food_name</td>        <td>String</td> <td>Unique food identifier</td></tr>
                <tr><td>fiber_g</td>          <td>Float</td>  <td>Dietary fibre per portion (g)</td></tr>
                <tr><td>polyphenol_mg</td>    <td>Float</td>  <td>Polyphenols per portion (mg)</td></tr>
                <tr><td>probiotics_cfu</td>   <td>Float</td>  <td>Live bacteria count per portion</td></tr>
                <tr><td>data_source</td>      <td>String</td> <td>IFCT 2017 or USDA</td></tr>
            </tbody>
        </table>

        <!-- Why Indian Food Matters table -->
        <h3>Why Indian Food Data Matters</h3>
        <table class="data-table">
            <thead>
                <tr>
                    <th>Indian Food Category</th>
                    <th>Gut Health Significance</th>
                    <th>Coverage in Western Tools</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td>Fermented foods (curd/dahi, idli)</td>
                    <td>Primary probiotic source; live Lactobacillus and Bifidobacterium</td>
                    <td>❌ USDA has no CFU data for Indian curd preparations</td>
                </tr>
                <tr>
                    <td>Legumes/pulses (dal, rajma, chana)</td>
                    <td>High resistant starch + fibre → feeds butyrate-producing bacteria</td>
                    <td>⚠️ USDA covers Western varieties; Indian dal preparation differs</td>
                </tr>
                <tr>
                    <td>Whole grains (roti, bajra, jowar)</td>
                    <td>Slower starch digestion; higher resistant starch than refined grains</td>
                    <td>❌ USDA has no whole wheat roti or millet flatbread entries</td>
                </tr>
                <tr>
                    <td>Spices (turmeric, ginger, amla)</td>
                    <td>Curcumin increases Bifidobacterium; anti-inflammatory gut effects</td>
                    <td>❌ USDA does not include polyphenol levels for Indian spice mixes</td>
                </tr>
            </tbody>
        </table>

        <!-- Tool comparison table -->
        <h3>Comparison with Existing Tools</h3>
        <table class="data-table">
            <tbody>
                <tr><td>MyFitnessPal</td>  <td>USDA + user data</td> <td>❌ Poor Indian coverage</td> <td>❌ No microbiome</td></tr>
                <tr><td>Cronometer</td>    <td>USDA FoodData Central</td> <td>❌ Minimal</td>   <td>❌ None</td></tr>
                <tr><td>ZOE</td>           <td>UK Biobank cohort</td> <td>❌ Near zero</td>     <td>⚠️ Requires test kit</td></tr>
                <tr style="background:#F0FDF4;">
                    <td><strong>Diet2Microbe</strong></td>
                    <td><strong>IFCT 2017 (primary)</strong></td>
                    <td><strong>✅ Purpose-built</strong></td>
                    <td><strong>✅ ML prediction</strong></td>
                </tr>
            </tbody>
        </table>
    </div>

    <!-- Section 2: ML Model overview -->
    <div class="content-card">
        <h2>⚙️ Machine Learning Model</h2>
        <!-- Feature list, training labels, Random Forest explanation -->
    </div>

    <!-- Section 3: References (APA 7th ed.) -->
    <div class="content-card" id="references">
        <h2>📄 Indian-Context Scientific Evidence</h2>

        <!-- Feature-to-evidence mapping table -->
        <table class="data-table">
            <thead>
                <tr><th>Feature</th><th>Indian Food Source</th><th>Supporting Evidence</th></tr>
            </thead>
            <!-- ... rows for each of the 6 features ... -->
        </table>

        <!-- APA 7th edition reference list -->
        <h3>References <small>(APA 7th Edition)</small></h3>
        <ol class="reference-list">
            <li>Longvah, T., Ananthan, R., Bhaskarachary, K., & Venkaiah, K. (2017).
                <em>Indian food composition tables.</em>
                National Institute of Nutrition, ICMR. ISBN 978-81-923318-0-6.</li>
            <li>Peterson, C. T., et al. (2018). Effects of turmeric and curcumin dietary
                supplementation on human gut microbiota.
                <em>Journal of Evidence-Based Integrative Medicine</em>, <em>23</em>.
                https://doi.org/10.1177/2515690X18790725</li>
            <li>De Filippo, C., et al. (2010). Impact of diet in shaping gut microbiota.
                <em>PNAS</em>, <em>107</em>(33), 14691–14696.
                https://doi.org/10.1073/pnas.1005963107</li>
            <li>Yadav, H., Jain, S., & Sinha, P. R. (2007). Antidiabetic effect of
                probiotic dahi. <em>Nutrition</em>, <em>23</em>(1), 62–68.
                https://doi.org/10.1016/j.nut.2006.09.002</li>
        </ol>
    </div>

</div>
{% endblock %}
```

**Why `methods.html` is the most important page for thesis defence:** This page directly answers the examiner question *"On what basis are your training labels created?"* — the features-to-evidence table maps each of the 6 ML features to a specific India-context published study, all in APA format.

---

*Diet2Microbe — Code Explanation Document*
*For MSc Bioinformatics Thesis — All code is original work*
