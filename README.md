# SolarGuard AI

A web app that classifies the daily behaviour of solar sites into 9 categories (healthy, outage, curtailment, snow, thermal...) using an XGBoost model, with a React interface and a FastAPI backend.

Morocco is investing heavily in solar energy, and the bigger the plants get, the harder they are to monitor by hand. This project explores how machine learning can read the data a site already produces and flag what is going wrong.

> ![Prediction](docs/prediction.png)

>![Model insights](docs/insights.png)

>![Solar sites](docs/sites.png)

## What it does

- Predicts the state of a solar site from 23 features (manual input or a sample from the dataset)
- Returns the predicted class, a confidence score and the probabilities for all 9 classes
- Keeps a history of predictions that can be filtered, opened and deleted
- Lists the solar sites of the dataset with a detail page for each one
- Shows model performance and feature insights

## Results

The model is evaluated with 5-fold GroupKFold cross-validation, grouped by solar site, so the model is always tested on sites it has never seen during training.

| Metric (out-of-fold) | Result |
|---|---:|
| **Macro F1-score** | **93.45%** |
| Macro precision | 93.70% |
| Macro recall | 93.24% |
| Accuracy | 99.02% |

Accuracy is high mostly because 54,531 of the 67,782 observations belong to the `healthy` class. Macro F1 gives every class the same weight, so it is the number to look at.

The hardest class is `curtailment` (precision 73.36%, recall 69.51%, F1 71.38%), which the model partly confuses with `outage`.

## Data

- Dataset: `hoodsy/sn-triage-dataset` (`triage-days.parquet`)
- 91,046 observations, 38 columns, 32 sites
- 67,782 observations kept for classification, 9 classes: `clipping`, `cloud_intermittent`, `curtailment`, `healthy`, `outage`, `snow`, `snow_shedding`, `thermal`, `weather`
- 23 final features

The dataset does not come from Moroccan plants. It is a public dataset used to build and test the approach.

Dataset credit: [hoodsy/sn-triage-dataset](https://huggingface.co/datasets/hoodsy/sn-triage-dataset) by hoodsy, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The file `backend/data/triage-days.parquet` is included in this repository as provided by the author.

## How the model was built

- **Data leakage:** columns that give away the answer (`flagged`, `rule_label`, `final_label`, `final_label_2`, `verdict`, `provenance`, `evidence`) were removed before training.
- **Validation:** a random train/test split gave very optimistic results because observations from the same site ended up on both sides. I switched to GroupKFold by site to measure how the model behaves on new sites.
- **Class imbalance:** balanced sample weights, with an extra weight of 1.5 for `curtailment`.
- **Model:** several models were compared and XGBoost gave the best results. I then reduced the number of features (24 to 23, `pi_drop_share` removed) and tuned the XGBoost hyperparameters, which brought the Macro F1 to 93.45%.

## Architecture

```
React + Vite (localhost:5173)
        |  POST /predict (JSON)
        v
FastAPI (127.0.0.1:8000)
        |  loads xgb_model.pkl, label_encoder.pkl, feature_names.pkl
        v
XGBoost predict() / predict_proba()
        |
        v
JSON response -> React   (+ prediction saved in SQLite)
```

The backend accepts `null` values (converted to `NaN`) and uses `feature_names.pkl` to send the features to the model in the exact order used during training.

## Project structure

```text
SolarGuard_AI/
├── backend/
│   ├── data/
│   │   └── triage-days.parquet
│   ├── models/
│   │   ├── xgb_model.pkl
│   │   ├── label_encoder.pkl
│   │   └── feature_names.pkl
│   ├── main.py              # FastAPI app, prediction logic, routes, SQLite
│   ├── requirements.txt
│   └── solarguard.db        # generated at runtime
├── frontend/
│   ├── src/
│   │   ├── pages/           # Prediction, SolarSites, SiteDetails,
│   │   │                    # PredictionHistory, ModelInsights
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
└── README.md
```

## Tech stack

- **Frontend:** React, Vite, Recharts, Framer Motion, lucide-react
- **Backend:** Python 3.11, FastAPI 0.116.1, Uvicorn 0.35.0, Pandas 2.3.1, NumPy 2.1.3, PyArrow 21.0.0
- **Machine learning:** XGBoost 3.0.3, scikit-learn 1.6.1
- **Database:** SQLite

## Run it locally

You need Python 3.11, Node.js 22, npm 10 and Git.

**Backend**

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate          # Windows
# source .venv/bin/activate     # macOS / Linux
pip install -r requirements.txt
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

API: http://127.0.0.1:8000 (interactive docs at `/docs`)

**Frontend** (in a second terminal)

```bash
cd frontend
npm install
npm run dev
```

App: http://localhost:5173

The backend must be running for predictions and the API-based pages to work.

## API

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Backend status |
| GET | `/features` | Feature information |
| POST | `/predict` | Run a prediction |
| GET | `/info` | Model information |
| GET | `/history` | Prediction history |
| GET | `/history/{id}` | One prediction |
| DELETE | `/history/{id}` | Delete a prediction |
| GET | `/sites` | List of solar sites |
| GET | `/sites/{id}` | Details of one site |

## Limitations

- Results come from cross-validation on the 32 sites of one dataset. There is no validation on an independent external dataset yet.
- The labels come from the dataset (some rule-based, some reviewed by people). The model learns to predict these labels, which is not the same as confirming a real physical fault.
- `curtailment` is still the weakest class.
- The saved model was trained with scikit-learn 1.6.1. Keep that version, otherwise loading may raise compatibility warnings.
- The backend reads the Parquet file on each request to get site information, with no caching.
- No authentication and no production deployment setup.

## Author

Ahmed Boustaila
