# AgriVision-X

AgriVision-X is a React + Flask agricultural intelligence application for exploring historical crop-yield patterns and generating crop-yield estimates with the project's saved XGBoost regressor.

## Project structure

```text
AgriVision-X/
├── frontend/
│   ├── public/
│   │   ├── hero.jpg          # Generated agricultural hero photograph
│   │   └── india.geojson     # State boundaries used by the interactive map
│   └── src/
│       ├── main.jsx          # React pages, prediction form, charts and map
│       └── app.css           # Responsive visual system
└── backend/
    ├── app.py               # Flask API and model inference
    ├── train.py             # Model training script
    ├── model.pkl             # Saved model bundle
    ├── crops.csv             # Historical agricultural dataset
    └── requirements.txt
```

## Run locally

### 1. Backend

Use Python 3.10 or 3.11 in a virtual environment (the saved XGBoost model should be used with a compatible XGBoost version).

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate
pip install -r requirements.txt
python app.py
```

The API runs at `http://localhost:5000`.

If you need to retrain the model using the current dataset:

```bash
cd backend
python train.py
```

Training overwrites `model.pkl`. Keep the model and its training feature schema together.

### 2. Frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Vite proxies `/api` requests to the Flask server at `http://localhost:5000`.

For the production build:

```bash
cd frontend
npm run build
```

Then start Flask from `backend`. Flask serves the generated `frontend/dist` application when that folder exists.

## API

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | API/model status, dataset counts and training metadata |
| GET | `/api/crops` | Crops supported by the trained model |
| GET | `/api/states?crop=Rice&season=Kharif` | States with matching historical records |
| GET | `/api/seasons?crop=Rice` | Seasons available for a crop |
| GET | `/api/crop-distribution?crop=Rice&season=Kharif` | State-level historical median yield, area and rainfall (2016–2020) |
| GET | `/api/historical-data?by=year&crop=Rice` | Historical yield and rainfall grouped by year/state/season/crop |
| POST | `/api/predict` | Run model inference |

Example prediction request:

```json
{
  "crop": "Rice",
  "season": "Kharif",
  "state": "Maharashtra",
  "area": 1200,
  "rainfall": 1200
}
```

## Data and model notes

- The source CSV contains 26,214 rows and observations labelled 1997–2024.
- The current model training/inference dataset is restricted to records through 2020. The original project notes that 2021–2024 rows appear trend-generated, so those rows are not used for training, historical map colours or charts.
- The saved model uses these features: `Crop`, `Season`, `State`, `Crop_Year`, `Area`, and `Annual_Rainfall`. The inference year is fixed to 2020 to match the current model design. The UI intentionally does not add unsupported inputs such as soil type or temperature.
- The model target is `Yield`, trained in log space and transformed back with `expm1` at inference.
- The map shows historical state-level crop observations for 2016–2020. Its colours are relative thirds within the currently selected crop/season, not universal agronomic thresholds. Grey indicates no matching record.
- Crop presence and yield potential are different concepts. A state is coloured only when matching historical data exists; no crop suitability claim is inferred from geography alone.
- Yield units vary by crop in the source data. The API labels coconut as nuts/ha, cotton/jute/mesta as bales/ha, and other crops as t/ha. Verify the original dataset's unit definitions before external or operational use.
- Predictions are model estimates, not guaranteed outcomes or agronomic advice. The model's validation metrics are returned by `/api/health`; do not interpret them as a calibrated confidence score.
- The India GeoJSON is an older state-boundary file. Review its boundary vintage and state-name mapping before publication.

## UI features

- Responsive agricultural landing page with a generated farmland hero image.
- Crop-specific colour-coded selection and season selectors.
- Interactive state-level India map with yield-pattern and cultivated-area modes.
- State details based on observed historical records.
- Prediction result with historical median comparison and trend chart.
- Climate and historical analytics pages.
- About/methodology page describing the model's actual input schema.

## Important deployment note

The Flask app expects `model.pkl`, `crops.csv` and `frontend/dist` at the paths shown in this repository. Deploy the backend with the matching Python dependencies and build the frontend before serving the combined application.
