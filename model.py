"""
Diet2Microbe – Scientifically Validated Microbiome Prediction Model

Predicts whether gut microbes tend to increase or decrease
based on real food nutrient composition and literature-based
microbe–nutrient relationships.
"""

import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import r2_score
import pickle
import os


class MicrobiomePredictionModel:
    def __init__(self):
        self.model = None
        self.scaler = None
        self.training_score = None

        self.feature_names = [
            "fiber_g",
            "protein_g",
            "fat_g",
            "polyphenol_mg",
            "resistant_starch_g",
            "probiotics_cfu",
        ]

    # -------------------------------
    # Data loading
    # -------------------------------
    def load_data(self):
        foods = pd.read_csv("data/validated_foods.csv")
        effects = pd.read_csv("data/validated_microbe_effects.csv")
        return foods, effects

    # -------------------------------
    # Build ML training matrix
    # -------------------------------
    def build_training_matrix(self, foods, effects):
        X = []
        y = []

        for _, effect in effects.iterrows():
            label = 1 if effect["effect_type"].lower() == "increase" else -1

            for _, food in foods.iterrows():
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

    # -------------------------------
    # Train ML model
    # -------------------------------
    def train(self):
        print("Loading datasets...")
        foods, effects = self.load_data()

        print("Building training matrix...")
        X, y = self.build_training_matrix(foods, effects)

        print("Splitting into train and test sets...")
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42
        )

        self.scaler = StandardScaler()
        X_train = self.scaler.fit_transform(X_train)
        X_test = self.scaler.transform(X_test)

        self.model = RandomForestRegressor(n_estimators=100, random_state=42)
        self.model.fit(X_train, y_train)

        y_pred = self.model.predict(X_test)
        self.training_score = r2_score(y_test, y_pred)

        print("Training complete. R² =", round(self.training_score, 3))
        return self.training_score

    # -------------------------------
    # Prediction from foods
    # -------------------------------
    def predict_from_foods(self, food_intake, portion_sizes):
        if self.model is None or self.scaler is None:
            raise Exception("Model not loaded. Train or load model first.")

        foods = pd.read_csv("data/validated_foods.csv")
        totals = np.zeros(6)

        for food_name, qty in food_intake.items():
            row = foods[foods["food_name"] == food_name]
            if row.empty:
                continue

            food = row.iloc[0]
            portion = portion_sizes.get(food_name, food["portion_size_g"])
            scale = qty * (portion / food["portion_size_g"])

            totals[0] += food["fiber_g"] * scale
            totals[1] += food["protein_g"] * scale
            totals[2] += food["fat_g"] * scale
            totals[3] += food["polyphenol_mg"] * scale
            totals[4] += food["resistant_starch_g"] * scale
            totals[5] += food["probiotics_cfu"] * scale

        X_scaled = self.scaler.transform([totals])
        prediction = self.model.predict(X_scaled)[0]
        
        # Get feature importance from Random Forest
        feature_importance = self.model.feature_importances_
        feature_names = self.feature_names
        
        # Create contribution scores by multiplying importance by normalized feature values
        X_normalized = X_scaled[0]
        contributions = {}
        for i, name in enumerate(feature_names):
            # Contribution = importance * normalized_value (sign indicates direction)
            contribution = feature_importance[i] * X_normalized[i]
            contributions[name] = float(contribution)
        
        # Sort by absolute contribution
        sorted_contributions = sorted(contributions.items(), 
                                    key=lambda x: abs(x[1]), 
                                    reverse=True)

        direction = "increase" if prediction > 0 else "decrease"

        return {
            "direction": direction,
            "score": float(prediction),
            "model_r2": float(self.training_score),
            "feature_contributions": sorted_contributions,
            "feature_names": feature_names,
        }

    def save(self):
        base = os.path.dirname(os.path.abspath(__file__))
        path = os.path.join(base, "models", "microbiome_model.pkl")
        os.makedirs(os.path.dirname(path), exist_ok=True)

        with open(path, "wb") as f:
            pickle.dump(
                {
                    "model": self.model,
                    "scaler": self.scaler,
                    "r2": self.training_score,
                },
                f,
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

        self.model = data["model"]
        self.scaler = data["scaler"]
        self.training_score = data["r2"]

        print("Model loaded from", path)
        return True


# -------------------------------
# Run training when executed
# -------------------------------
if __name__ == "__main__":
    model = MicrobiomePredictionModel()
    r2 = model.train()
    model.save()

    print("\nTest prediction:")

    test_foods = {
        "banana": 1,
        "yogurt_plain": 1,
        "oats": 1,
    }

    test_portions = {
        "banana": 118,
        "yogurt_plain": 245,
        "oats": 40,
    }

    result = model.predict_from_foods(test_foods, test_portions)
    print(result)
