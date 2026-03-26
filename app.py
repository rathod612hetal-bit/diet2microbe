from flask import Flask, render_template, request, jsonify
import pandas as pd
from model import MicrobiomePredictionModel

app = Flask(__name__)

# Load ML model
ml_model = MicrobiomePredictionModel()
ml_model.load()

# Load food data for autocomplete
foods_df = pd.read_csv("data/validated_foods.csv")


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/api/foods")
def api_foods():
    q = request.args.get("q", "").lower()
    if not q:
        return jsonify([])

    matches = foods_df[foods_df["food_name"].str.lower().str.contains(q)].head(10)

    return jsonify([
        {
            "name": row["food_name"],
            "category": row.get("food_group", ""),
            "portion_g": row["portion_size_g"]
        }
        for _, row in matches.iterrows()
    ])


@app.route("/predict", methods=["POST"])
def predict():
    foods_input = request.form.get("foods", "")
    portions_input = request.form.get("portions", "")

    foods = [f.strip() for f in foods_input.split(",") if f.strip()]
    portions = [p.strip() for p in portions_input.split(",") if p.strip()]

    if not foods:
        return render_template("error.html", message="No foods entered")

    totals = {
        "fiber": 0,
        "protein": 0,
        "fat": 0,
        "polyphenol": 0,
        "resistant_starch": 0,
        "probiotics": 0
    }

    food_intake = {}
    portion_sizes = {}
    not_found_foods = []
    matched_foods = []

    for i, food in enumerate(foods):
        row = foods_df[foods_df["food_name"] == food]
        if row.empty:
            not_found_foods.append(food)
            continue

        matched_foods.append(food)
        row = row.iloc[0]
        portion = float(portions[i]) if i < len(portions) and portions[i] else row["portion_size_g"]

        scale = portion / row["portion_size_g"]

        totals["fiber"] += row["fiber_g"] * scale
        totals["protein"] += row["protein_g"] * scale
        totals["fat"] += row["fat_g"] * scale
        totals["polyphenol"] += row["polyphenol_mg"] * scale
        totals["resistant_starch"] += row["resistant_starch_g"] * scale
        totals["probiotics"] += row["probiotics_cfu"] * scale

        food_intake[food] = 1
        portion_sizes[food] = portion
    
    # Check if no valid foods were found
    if not food_intake:
        error_msg = f"None of the entered foods were found in our database: {', '.join(not_found_foods)}. Please use autocomplete to select valid foods."
        return render_template("error.html", message=error_msg)
    
    # If some foods were not found but at least one was, show warning on result page
    excluded_warning = None
    if not_found_foods:
        excluded_warning = f"⚠️ These foods are not in the validated dataset and were excluded: {', '.join(not_found_foods)}"

    result = ml_model.predict_from_foods(food_intake, portion_sizes)
    
    # Get reliability label based on R²
    r2 = result["model_r2"]
    if r2 > 0.85:
        reliability_label = "Excellent"
    elif r2 > 0.70:
        reliability_label = "Good"
    elif r2 > 0.50:
        reliability_label = "Moderate"
    else:
        reliability_label = "Limited"

    return render_template(
        "result.html",
        input_foods=matched_foods,
        excluded_foods=not_found_foods,
        excluded_warning=excluded_warning,
        totals=totals,
        result=result,
        reliability_label=reliability_label,
        num_foods_matched=len(matched_foods)
    )


@app.route("/model-info")
def model_info():
    return render_template("model_info.html")


@app.route("/methods")
def methods():
    return render_template("methods.html")


if __name__ == "__main__":
    print("Diet2Microbe running at http://localhost:5000")
    app.run(debug=True)
