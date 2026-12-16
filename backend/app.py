"""AgriVision-X API: serves validated historical analytics and ML inference."""
from pathlib import Path
import os
import joblib
import numpy as np
import pandas as pd
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS

ROOT = Path(__file__).resolve().parent
FRONTEND_DIST = ROOT.parent / "frontend" / "dist"
BUNDLE = joblib.load(ROOT / "model.pkl")
LEVELS = BUNDLE["levels"]
FEATURES = BUNDLE["features"]
MODEL = BUNDLE["model"]
METRICS = BUNDLE.get("metrics", {})
SOURCE_DATA = pd.read_csv(ROOT / "crops.csv")
SOURCE_RECORD_COUNT = int(len(SOURCE_DATA))
DATA = SOURCE_DATA.copy()

CATEGORICAL = ["Crop", "Season", "State"]
for column in CATEGORICAL:
    DATA[column] = DATA[column].fillna("").astype(str).str.strip()
DATA = DATA[(DATA["Crop_Year"] <= 2020) & (DATA["Area"] > 0)].copy()
DATA["Yield"] = pd.to_numeric(DATA["Yield"], errors="coerce")
DATA["Annual_Rainfall"] = pd.to_numeric(DATA["Annual_Rainfall"], errors="coerce")
DATA = DATA.dropna(subset=["Yield", "Annual_Rainfall"])

app = Flask(__name__, static_folder=None)

# Configure CORS for production Vercel frontends
CORS(app, resources={
    r"/api/*": {
        "origins": [
            "https://agrivision-x-frontend.vercel.app",
            "https://agrivision-x-frontend-git-main-shreya-samals-projects.vercel.app"
        ],
        "methods": ["GET", "POST", "OPTIONS"],
        "allow_headers": ["Content-Type"],
        "supports_credentials": True
    }
})


def unit_for(crop: str) -> str:
    if crop == "Coconut":
        return "nuts/ha"
    if crop in ("Cotton(lint)", "Jute", "Mesta"):
        return "bales/ha"
    return "t/ha"


def filtered_data(args):
    frame = DATA
    for key, column in (("crop", "Crop"), ("season", "Season"), ("state", "State")):
        value = args.get(key)
        if value:
            frame = frame[frame[column] == value]
    return frame


def records(frame):
    return frame.replace({np.nan: None}).to_dict(orient="records")


@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "model": "XGBoost regressor", "metrics": METRICS,
                    "data_years": [int(DATA.Crop_Year.min()), int(DATA.Crop_Year.max())],
                    "records": SOURCE_RECORD_COUNT, "training_records": int(len(DATA))})


@app.get("/api/crops")
def crops():
    return jsonify(LEVELS["Crop"])


@app.get("/api/states")
def states():
    frame = filtered_data(request.args)
    return jsonify(sorted(frame.State.unique().tolist()))


@app.get("/api/seasons")
def seasons():
    frame = filtered_data(request.args)
    return jsonify(sorted(frame.Season.unique().tolist()))


@app.get("/api/crop-distribution")
def crop_distribution():
    frame = filtered_data(request.args)
    # Use observed 2016–2020 records only. This is historical distribution,
    # not a claim about current cultivation or modelled future potential.
    frame = frame[frame.Crop_Year.between(2016, 2020)]
    if frame.empty:
        return jsonify([])
    grouped = frame.groupby("State", as_index=False).agg(
        yield_median=("Yield", "median"),
        area_median=("Area", "median"),
        rainfall_mean=("Annual_Rainfall", "mean"),
        observations=("Yield", "size"),
        first_year=("Crop_Year", "min"),
        last_year=("Crop_Year", "max"),
    )
    grouped = grouped.rename(columns={"yield_median": "yield_", "area_median": "area", "rainfall_mean": "rain"})
    return jsonify(records(grouped.round({"yield_": 3, "area": 1, "rain": 1})))


@app.get("/api/historical-data")
def historical_data():
    group_by = request.args.get("by", "year")
    columns = {"year": "Crop_Year", "state": "State", "season": "Season", "crop": "Crop"}
    if group_by not in columns:
        return jsonify({"error": "Unsupported grouping. Use year, state, season or crop."}), 400
    frame = filtered_data(request.args)
    if frame.empty:
        return jsonify([])
    column = columns[group_by]
    grouped = frame.groupby(column, as_index=False).agg(
        yield_=("Yield", "median"),
        rain=("Annual_Rainfall", "mean"),
        observations=("Yield", "size"),
    ).rename(columns={column: "name"})
    if group_by == "year":
        grouped = grouped.sort_values("name")
    else:
        grouped = grouped.sort_values("yield_", ascending=False)
    return jsonify(records(grouped.round({"yield_": 3, "rain": 1})))


@app.post("/api/predict")
def predict():
    payload = request.get_json(silent=True) or {}
    for key, column in (("crop", "Crop"), ("season", "Season"), ("state", "State")):
        if payload.get(key) not in LEVELS[column]:
            return jsonify({"error": f"Choose a supported {key} from the available options."}), 400

    try:
        area = float(payload.get("area"))
        rainfall = float(payload.get("rainfall"))
    except (TypeError, ValueError):
        return jsonify({"error": "Area and annual rainfall must be valid numbers."}), 400
    if not np.isfinite(area) or not np.isfinite(rainfall):
        return jsonify({"error": "Inputs must be finite numbers."}), 400
    if area <= 0 or area > float(DATA.Area.quantile(0.999)):
        return jsonify({"error": f"Area must be greater than 0 and within the observed data range (up to {DATA.Area.quantile(0.999):,.0f} ha)."}), 400
    if rainfall < 0 or rainfall > 12000:
        return jsonify({"error": "Annual rainfall must be between 0 and 12,000 mm."}), 400

    history = filtered_data(payload)
    if history.empty:
        return jsonify({"error": "There is no historical training data for this crop, state and season combination. Choose another combination."}), 422

    # Keep inference schema identical to training. 2020 is the model's
    # reference year because the training data intentionally stops at 2020.
    model_input = pd.DataFrame([{
        "Crop": payload["crop"], "Season": payload["season"], "State": payload["state"],
        "Crop_Year": 2020, "Area": area, "Annual_Rainfall": rainfall,
    }])[FEATURES]
    for column in CATEGORICAL:
        model_input[column] = pd.Categorical(model_input[column], categories=LEVELS[column])

    prediction = max(0.0, float(np.expm1(MODEL.predict(model_input)[0])))
    recent = history[history.Crop_Year.between(2016, 2020)]
    comparison = recent if not recent.empty else history
    historical_median = float(comparison.Yield.median())
    trend = history.groupby("Crop_Year", as_index=False).Yield.median().rename(columns={"Crop_Year": "year", "Yield": "yield_"})

    return jsonify({
        "prediction": round(prediction, 3), "unit": unit_for(payload["crop"]),
        "historical_median": round(historical_median, 3),
        "difference_percent": round(((prediction / historical_median) - 1) * 100, 1) if historical_median > 0 else None,
        "trend": records(trend.round({"yield_": 3})),
        "context": {"crop": payload["crop"], "season": payload["season"], "state": payload["state"],
                    "area_ha": area, "rainfall_mm": rainfall, "reference_year": 2020,
                    "historical_period": [int(history.Crop_Year.min()), int(history.Crop_Year.max())]},
        "model": "XGBoost regressor",
        "note": "Model estimate based on the supplied inputs and historical training data; not agronomic advice.",
    })


@app.get("/")
@app.get("/<path:path>")
def serve_frontend(path="index.html"):
    if not FRONTEND_DIST.exists():
        return jsonify({"message": "Frontend build not found. Run npm run build in frontend."}), 404
    requested = FRONTEND_DIST / path
    if path and requested.is_file():
        return send_from_directory(FRONTEND_DIST, path)
    return send_from_directory(FRONTEND_DIST, "index.html")


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", 5000)), debug=os.getenv("FLASK_DEBUG") == "1")
