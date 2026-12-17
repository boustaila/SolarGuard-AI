
from pathlib import Path
import math
import json
import sqlite3
import joblib
import pandas as pd

from datetime import datetime, timezone
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict


# ============================================================
# 1. PATHS AND MODEL LOADING
# ============================================================

BASE_DIR = Path(__file__).resolve().parent
MODEL_DIR = BASE_DIR / "models"

MODEL_PATH = MODEL_DIR / "xgb_model.pkl"
ENCODER_PATH = MODEL_DIR / "label_encoder.pkl"
FEATURES_PATH = MODEL_DIR / "feature_names.pkl"

DATABASE_PATH = BASE_DIR / "solarguard.db"


try:
    model = joblib.load(MODEL_PATH)
    label_encoder = joblib.load(ENCODER_PATH)
    feature_names = joblib.load(FEATURES_PATH)

    if len(feature_names) != model.n_features_in_:
        raise ValueError("Feature count does not match the model.")

    if len(feature_names) != len(set(feature_names)):
        raise ValueError("Duplicate feature names detected.")

    if not hasattr(model, "predict_proba"):
        raise ValueError("Model does not support predict_proba.")

    if len(label_encoder.classes_) != len(model.classes_):
        raise ValueError("Model classes and encoder classes do not match.")

    print("=" * 55)
    print("SOLARGUARD AI - MODEL LOADED SUCCESSFULLY")
    print("=" * 55)
    print(f"Model: {type(model).__name__}")
    print(f"Features: {len(feature_names)}")
    print(f"Classes: {len(label_encoder.classes_)}")
    print("=" * 55)

except Exception as error:
    raise RuntimeError(
        f"Failed to load model artifacts: {error}"
    ) from error


# ============================================================
# 2. DATABASE CONFIGURATION
# ============================================================

def get_db_connection():
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def initialize_database():

    with get_db_connection() as connection:

        connection.execute("""
            CREATE TABLE IF NOT EXISTS predictions (

                id INTEGER PRIMARY KEY AUTOINCREMENT,

                predicted_label TEXT NOT NULL,

                confidence REAL NOT NULL,

                class_probabilities TEXT NOT NULL,

                input_features TEXT NOT NULL,

                features_used INTEGER NOT NULL,

                missing_values INTEGER NOT NULL,

                created_at TEXT NOT NULL

            )
        """)

        connection.commit()


def save_prediction(
    predicted_label,
    confidence,
    class_probabilities,
    input_features,
    features_used,
    missing_values
):

    created_at = datetime.now(timezone.utc).isoformat()

    with get_db_connection() as connection:

        cursor = connection.execute("""
            INSERT INTO predictions (
                predicted_label,
                confidence,
                class_probabilities,
                input_features,
                features_used,
                missing_values,
                created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (
            predicted_label,
            confidence,
            json.dumps(class_probabilities),
            json.dumps(input_features),
            features_used,
            missing_values,
            created_at
        ))

        connection.commit()

        return cursor.lastrowid


def format_prediction(row):

    return {
        "id": row["id"],
        "predicted_label": row["predicted_label"],
        "confidence": row["confidence"],
        "class_probabilities": json.loads(
            row["class_probabilities"]
        ),
        "input_features": json.loads(
            row["input_features"]
        ),
        "features_used": row["features_used"],
        "missing_values": row["missing_values"],
        "created_at": row["created_at"]
    }


# ============================================================
# 3. FASTAPI APPLICATION
# ============================================================

app = FastAPI(
    title="SolarGuard AI API",
    description=(
        "Machine Learning API for Solar PV "
        "Performance Anomaly Classification."
    ),
    version="1.1.0"
)


@app.on_event("startup")
def startup_event():
    initialize_database()
    print("SolarGuard AI database initialized.")


# ============================================================
# 4. CORS CONFIGURATION
# ============================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================================
# 5. INPUT SCHEMA
# ============================================================

class PredictionInput(BaseModel):

    model_config = ConfigDict(extra="forbid")

    pi_rel: float | None
    csr: float | None
    model_csr: float | None
    chop: float | None
    plateau_run_h: float | None
    peak_frac: float | None
    expected_peak_frac: float | None
    dead_run_h: float | None
    morning_ratio: float | None
    midday_ratio: float | None
    tmax_c: float | None
    temp_corr: float | None
    snow_3d: float | None
    snow_7d: float | None
    snow_30d: float | None
    pi_slope_14d: float | None
    unit_count: float | None
    unit_dist: float | None
    doy_sin: float | None
    doy_cos: float | None
    pi: float | None
    coverage: float | None
    rain_mm: float | None


# ============================================================
# 6. ROOT ENDPOINT
# ============================================================

@app.get("/")
def root():

    return {
        "message": "Welcome to SolarGuard AI API",
        "status": "running",
        "documentation": "/docs"
    }


# ============================================================
# 7. HEALTH CHECK
# ============================================================

@app.get("/health")
def health_check():

    return {
        "status": "healthy",
        "service": "SolarGuard AI",
        "model_loaded": True,
        "model_type": type(model).__name__,
        "features_count": len(feature_names),
        "classes_count": len(label_encoder.classes_)
    }


# ============================================================
# 8. MODEL FEATURES AND CLASSES
# ============================================================

@app.get("/features")
def get_features():

    return {
        "features_count": len(feature_names),
        "features": feature_names,
        "classes": label_encoder.classes_.tolist()
    }


# ============================================================
# 9. PREDICTION ENDPOINT
# ============================================================

@app.post("/predict")
def predict_anomaly(data: PredictionInput):

    try:

        # STEP 1: Extract input data
        input_data = data.model_dump()

        # STEP 2: Validate numeric values
        for feature, value in input_data.items():

            if value is not None and not math.isfinite(value):

                raise HTTPException(
                    status_code=422,
                    detail=f"Invalid numeric value: {feature}"
                )

        # STEP 3: Count missing values
        missing_count = sum(
            value is None
            for value in input_data.values()
        )

        # STEP 4: Preserve feature order
        ordered_data = {
            feature: (
                float("nan")
                if input_data[feature] is None
                else float(input_data[feature])
            )
            for feature in feature_names
        }

        # STEP 5: Create DataFrame
        input_df = pd.DataFrame(
            [ordered_data],
            columns=feature_names
        )

        # STEP 6: Predict class
        prediction = model.predict(input_df)[0]

        predicted_label = label_encoder.inverse_transform(
            [int(prediction)]
        )[0]

        # STEP 7: Calculate probabilities
        probabilities = model.predict_proba(input_df)[0]

        class_probabilities = {}

        for class_id, probability in zip(
            model.classes_,
            probabilities
        ):

            class_name = label_encoder.inverse_transform(
                [int(class_id)]
            )[0]

            class_probabilities[str(class_name)] = round(
                float(probability) * 100,
                2
            )

        # STEP 8: Sort probabilities
        class_probabilities = dict(
            sorted(
                class_probabilities.items(),
                key=lambda item: item[1],
                reverse=True
            )
        )

        # STEP 9: Get confidence
        confidence = class_probabilities[
            str(predicted_label)
        ]

        # STEP 10: Save prediction in SQLite
        prediction_id = save_prediction(
            predicted_label=str(predicted_label),
            confidence=confidence,
            class_probabilities=class_probabilities,
            input_features=input_data,
            features_used=len(feature_names),
            missing_values=missing_count
        )

        # STEP 11: Return response
        return {
            "success": True,
            "prediction_id": prediction_id,
            "predicted_label": str(predicted_label),
            "confidence": confidence,
            "class_probabilities": class_probabilities,
            "features_used": len(feature_names),
            "missing_values": missing_count,
            "note": (
                "This result is a machine learning classification, "
                "not a confirmed physical diagnosis."
            )
        }

    except HTTPException:
        raise

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=f"Prediction failed: {str(error)}"
        )


# ============================================================
# 10. GET PREDICTION HISTORY
# ============================================================

@app.get("/history")
def get_prediction_history(
    anomaly_class: str | None = None,
    limit: int = Query(default=50, ge=1, le=500),
    offset: int = Query(default=0, ge=0)
):

    try:

        with get_db_connection() as connection:

            if anomaly_class:

                rows = connection.execute("""
                    SELECT *
                    FROM predictions
                    WHERE predicted_label = ?
                    ORDER BY id DESC
                    LIMIT ? OFFSET ?
                """, (anomaly_class, limit, offset)).fetchall()

                total = connection.execute("""
                    SELECT COUNT(*)
                    FROM predictions
                    WHERE predicted_label = ?
                """, (anomaly_class,)).fetchone()[0]

            else:

                rows = connection.execute("""
                    SELECT *
                    FROM predictions
                    ORDER BY id DESC
                    LIMIT ? OFFSET ?
                """, (limit, offset)).fetchall()

                total = connection.execute("""
                    SELECT COUNT(*)
                    FROM predictions
                """).fetchone()[0]

        return {
            "success": True,
            "total": total,
            "limit": limit,
            "offset": offset,
            "predictions": [
                format_prediction(row)
                for row in rows
            ]
        }

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=f"Failed to retrieve history: {str(error)}"
        )


# ============================================================
# 11. GET ONE PREDICTION
# ============================================================

@app.get("/history/{prediction_id}")
def get_prediction(prediction_id: int):

    with get_db_connection() as connection:

        row = connection.execute("""
            SELECT *
            FROM predictions
            WHERE id = ?
        """, (prediction_id,)).fetchone()

    if row is None:

        raise HTTPException(
            status_code=404,
            detail="Prediction not found."
        )

    return {
        "success": True,
        "prediction": format_prediction(row)
    }


# ============================================================
# 12. DELETE ONE PREDICTION
# ============================================================

@app.delete("/history/{prediction_id}")
def delete_prediction(prediction_id: int):

    with get_db_connection() as connection:

        cursor = connection.execute("""
            DELETE FROM predictions
            WHERE id = ?
        """, (prediction_id,))

        connection.commit()

    if cursor.rowcount == 0:

        raise HTTPException(
            status_code=404,
            detail="Prediction not found."
        )

    return {
        "success": True,
        "message": "Prediction deleted successfully.",
        "prediction_id": prediction_id
    }


# ============================================================
# 13. APPLICATION INFORMATION
# ============================================================

@app.get("/info")
def application_info():

    return {
        "application": "SolarGuard AI",
        "version": "1.1.0",
        "model": type(model).__name__,
        "features": len(feature_names),
        "classes": label_encoder.classes_.tolist(),
        "prediction_endpoint": "/predict",
        "history_endpoint": "/history",
        "documentation": "/docs"
    }
 
from pathlib import Path
import pandas as pd

DATASET_PATH = Path(__file__).resolve().parent / "data" / "triage-days.parquet"

@app.get("/sites")
def get_sites():
    if not DATASET_PATH.exists():
        raise HTTPException(
            status_code=404,
            detail="Historical dataset file not found."
        )

    df = pd.read_parquet(DATASET_PATH)

    if "site" not in df.columns:
        raise HTTPException(
            status_code=500,
            detail="Site column is missing from dataset."
        )

    sites = (
        df.groupby("site")
        .agg(
            observations=("site", "size"),
            first_date=("date", "min"),
            last_date=("date", "max")
        )
        .reset_index()
        .sort_values("site")
    )

    return {
        "total_sites": len(sites),
        "sites": sites.to_dict(orient="records")
    }

@app.get("/sites/{site_id}")
def get_site_details(site_id: str):
    if not DATASET_PATH.exists():
        raise HTTPException(
            status_code=404,
            detail="Historical dataset not found."
        )

    df = pd.read_parquet(DATASET_PATH)

    site_df = df[df["site"].astype(str) == site_id].copy()

    if site_df.empty:
        raise HTTPException(
            status_code=404,
            detail=f"Site {site_id} not found."
        )

    label_counts = {}

    if "final_label" in site_df.columns:
        label_counts = (
            site_df["final_label"]
            .dropna()
            .astype(str)
            .value_counts()
            .to_dict()
        )

    def safe_mean(column):
        if column not in site_df.columns:
            return None

        value = pd.to_numeric(
            site_df[column], errors="coerce"
        ).mean()

        return round(float(value), 4) if pd.notna(value) else None

    return {
        "site": site_id,
        "observations": int(len(site_df)),
        "first_date": str(site_df["date"].min()),
        "last_date": str(site_df["date"].max()),
        "class_distribution": label_counts,
        "metrics": {
            "avg_pi": safe_mean("pi"),
            "avg_coverage": safe_mean("coverage"),
            "avg_actual_kwh": safe_mean("actual_kwh"),
            "avg_expected_kwh": safe_mean("expected_kwh")
        }
    }
   
