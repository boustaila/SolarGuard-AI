
import { useState } from "react";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Database,
  Loader2,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  Zap,
} from "lucide-react";

import "./Prediction.css";

// ======================================================
// 1. API CONFIGURATION
// ======================================================

const API_URL = "http://127.0.0.1:8000";

// ======================================================
// 2. FEATURE CONFIGURATION
// Keep the exact feature names used during model training.
// ======================================================

const FEATURE_GROUPS = [
  {
    title: "Performance Indicators",
    description: "Solar PV performance and production indicators.",
    icon: Activity,
    features: [
      { name: "pi_rel", label: "Relative Performance Index", step: "any" },
      { name: "csr", label: "Clear Sky Ratio", step: "any" },
      { name: "model_csr", label: "Model Clear Sky Ratio", step: "any" },
      { name: "chop", label: "Production Variability", step: "any" },
      { name: "plateau_run_h", label: "Plateau Duration (hours)", step: "any" },
      { name: "peak_frac", label: "Peak Fraction", step: "any" },
      { name: "expected_peak_frac", label: "Expected Peak Fraction", step: "any" },
      { name: "dead_run_h", label: "Dead Run Duration (hours)", step: "any" },
      { name: "morning_ratio", label: "Morning Ratio", step: "any" },
      { name: "midday_ratio", label: "Midday Ratio", step: "any" },
      { name: "pi", label: "Performance Index", step: "any" },
      { name: "pi_slope_14d", label: "14-Day PI Slope", step: "any" },
    ],
  },
  {
    title: "Environmental Conditions",
    description: "Temperature, snow and weather measurements.",
    icon: Sun,
    features: [
      { name: "tmax_c", label: "Maximum Temperature (°C)", step: "any" },
      { name: "temp_corr", label: "Temperature Correlation", step: "any" },
      { name: "snow_3d", label: "Snow Accumulation (3 days)", step: "any" },
      { name: "snow_7d", label: "Snow Accumulation (7 days)", step: "any" },
      { name: "snow_30d", label: "Snow Accumulation (30 days)", step: "any" },
      { name: "rain_mm", label: "Rainfall (mm)", step: "any" },
    ],
  },
  {
    title: "Site & Temporal Indicators",
    description: "Site information, coverage and seasonal indicators.",
    icon: Database,
    features: [
      { name: "unit_count", label: "Unit Count", step: "1" },
      { name: "unit_dist", label: "Unit Distribution", step: "any" },
      { name: "doy_sin", label: "Day of Year (sin)", step: "any" },
      { name: "doy_cos", label: "Day of Year (cos)", step: "any" },
      { name: "coverage", label: "Data Coverage", step: "any" },
    ],
  },
];

// ======================================================
// 3. VALIDATED REAL DATASET SAMPLE
// This is the same X_test row previously validated.
// ======================================================

const DATASET_SAMPLE = {
  pi_rel: null,
  csr: 1.0295873615941475,
  model_csr: 1.2848948360641923,
  chop: 0.0242031694020703,
  plateau_run_h: 1.75,
  peak_frac: 0.933817594834544,
  expected_peak_frac: 1.2036921321065372,
  dead_run_h: 0.0,
  morning_ratio: 0.8418854831049514,
  midday_ratio: 0.7785448634378233,
  tmax_c: 36.04444444444445,
  temp_corr: -0.6203613635464171,
  snow_3d: null,
  snow_7d: null,
  snow_30d: null,
  pi_slope_14d: null,
  unit_count: null,
  unit_dist: null,
  doy_sin: -0.8343701235229537,
  doy_cos: -0.5512045872199277,
  pi: 0.7871335916698529,
  coverage: 0.9270833333333334,
  rain_mm: null,
};

const EXPECTED_SAMPLE_LABEL = "healthy";

const ALL_FEATURES = FEATURE_GROUPS.flatMap(
  (group) => group.features
);

// ======================================================
// 4. INITIAL FORM VALUES
// ======================================================

const INITIAL_VALUES = Object.fromEntries(
  ALL_FEATURES.map((feature) => [feature.name, ""])
);

// ======================================================
// 5. FORMAT HELPERS
// ======================================================

function formatLabel(value) {
  return value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getStatusClass(label) {
  return label === "healthy" ? "healthy" : "anomaly";
}

// ======================================================
// 6. MAIN COMPONENT
// ======================================================

export default function Prediction() {
  const [values, setValues] = useState(INITIAL_VALUES);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sampleLoaded, setSampleLoaded] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState(
    FEATURE_GROUPS.map((group) => group.title)
  );

  // ----------------------------------------------------
  // Update one input field
  // ----------------------------------------------------

  function handleChange(name, value) {
    setValues((previous) => ({
      ...previous,
      [name]: value,
    }));

    setResult(null);
    setError("");
    setSampleLoaded(false);
  }

  // ----------------------------------------------------
  // Load the validated dataset sample
  // ----------------------------------------------------

  function loadDatasetSample() {
    const sampleValues = Object.fromEntries(
      ALL_FEATURES.map((feature) => {
        const value = DATASET_SAMPLE[feature.name];

        return [
          feature.name,
          value === null ? "" : String(value),
        ];
      })
    );

    setValues(sampleValues);
    setResult(null);
    setError("");
    setSampleLoaded(true);
  }

  // ----------------------------------------------------
  // Reset form
  // ----------------------------------------------------

  function resetForm() {
    setValues(INITIAL_VALUES);
    setResult(null);
    setError("");
    setSampleLoaded(false);
  }

  // ----------------------------------------------------
  // Expand / collapse feature groups
  // ----------------------------------------------------

  function toggleGroup(title) {
    setExpandedGroups((previous) =>
      previous.includes(title)
        ? previous.filter((item) => item !== title)
        : [...previous, title]
    );
  }

  // ----------------------------------------------------
  // Submit prediction to FastAPI
  // ----------------------------------------------------

  async function handlePrediction(event) {
    event.preventDefault();

    setLoading(true);
    setError("");
    setResult(null);

    try {
      // Build payload with exactly 23 features.
      // Empty inputs become null.
      const payload = {};

      for (const feature of ALL_FEATURES) {
        const rawValue = values[feature.name];

        if (rawValue === "") {
          payload[feature.name] = null;
          continue;
        }

        const numericValue = Number(rawValue);

        if (!Number.isFinite(numericValue)) {
          throw new Error(
            `Invalid value for ${feature.name}.`
          );
        }

        payload[feature.name] = numericValue;
      }

      // Send request to FastAPI
      const response = await fetch(`${API_URL}/predict`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Prediction request failed."
        );
      }

      if (!data.success) {
        throw new Error("The API did not return a successful prediction.");
      }

      setResult(data);

    } catch (err) {
      if (err instanceof TypeError) {
        setError(
          "Cannot connect to the API. Make sure FastAPI is running at http://127.0.0.1:8000."
        );
      } else {
        setError(err.message || "An unexpected error occurred.");
      }
    } finally {
      setLoading(false);
    }
  }

  // ====================================================
  // 7. RENDER
  // ====================================================

  return (
    <div className="prediction-page">

      {/* PAGE HEADER */}

      <div className="prediction-header">
        <div>
          <div className="prediction-eyebrow">
            <Sparkles size={15} />
            SOLAR INTELLIGENCE
          </div>

          <h1>AI Prediction</h1>

          <p>
            Analyze solar PV performance and identify
            potential anomalies using machine learning.
          </p>
        </div>

        <div className="prediction-model-badge">
          <span className="model-status-dot" />
          XGBoost Model
        </div>
      </div>

      {/* QUICK ACTIONS */}

      <div className="prediction-actions">

        <button
          type="button"
          className="sample-button"
          onClick={loadDatasetSample}
          disabled={loading}
        >
          <Database size={17} />
          Load Dataset Sample
        </button>

        <button
          type="button"
          className="reset-button"
          onClick={resetForm}
          disabled={loading}
        >
          <RotateCcw size={16} />
          Reset Form
        </button>

      </div>

      {sampleLoaded && (
        <div className="sample-notice">
          <CheckCircle2 size={17} />

          <div>
            <strong>Validated dataset sample loaded.</strong>
            <span>
              Original label: healthy. This is a reference
              sample, not a label supplied to the model.
            </span>
          </div>
        </div>
      )}

      {/* MAIN CONTENT */}

      <div className="prediction-layout">

        {/* INPUT FORM */}

        <form
          className="prediction-form"
          onSubmit={handlePrediction}
        >

          <div className="section-heading">
            <div>
              <h2>Input Parameters</h2>
              <p>
                Enter the 23 model features. Leave unavailable
                measurements empty.
              </p>
            </div>

            <span className="feature-count">
              23 FEATURES
            </span>
          </div>

          {FEATURE_GROUPS.map((group) => {
            const GroupIcon = group.icon;

            const isExpanded = expandedGroups.includes(
              group.title
            );

            return (
              <section
                className="feature-group"
                key={group.title}
              >

                <button
                  type="button"
                  className="feature-group-header"
                  onClick={() => toggleGroup(group.title)}
                  aria-expanded={isExpanded}
                >
                  <div className="feature-group-title">
                    <div className="feature-group-icon">
                      <GroupIcon size={19} />
                    </div>

                    <div>
                      <h3>{group.title}</h3>
                      <p>{group.description}</p>
                    </div>
                  </div>

                  {isExpanded ? (
                    <ChevronUp size={19} />
                  ) : (
                    <ChevronDown size={19} />
                  )}
                </button>

                {isExpanded && (
                  <div className="feature-grid">

                    {group.features.map((feature) => (
                      <div
                        className="feature-field"
                        key={feature.name}
                      >

                        <label htmlFor={feature.name}>
                          {feature.label}
                        </label>

                        <input
                          id={feature.name}
                          type="number"
                          step={feature.step}
                          value={values[feature.name]}
                          onChange={(event) =>
                            handleChange(
                              feature.name,
                              event.target.value
                            )
                          }
                          placeholder="Enter value or leave empty"
                        />

                        <span className="feature-code">
                          {feature.name}
                        </span>

                      </div>
                    ))}

                  </div>
                )}

              </section>
            );
          })}

          {/* FORM FOOTER */}

          <div className="form-footer">

            <div className="missing-info">
              <AlertCircle size={16} />
              Empty fields are sent as null.
            </div>

            <button
              type="submit"
              className="predict-submit"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="spin" size={18} />
                  Analyzing...
                </>
              ) : (
                <>
                  <Zap size={18} />
                  Run AI Prediction
                </>
              )}
            </button>

          </div>

        </form>

        {/* RESULTS PANEL */}

        <aside className="prediction-result-panel">

          <div className="result-panel-heading">
            <div className="result-icon">
              <Activity size={20} />
            </div>

            <div>
              <h2>Prediction Results</h2>
              <p>Machine learning analysis</p>
            </div>
          </div>

          {!result && !loading && !error && (
            <div className="empty-result">

              <div className="empty-result-icon">
                <Search size={30} />
              </div>

              <h3>Ready to Analyze</h3>

              <p>
                Submit your solar PV parameters to receive
                an anomaly classification.
              </p>

              <div className="result-placeholder-stats">
                <div>
                  <strong>9</strong>
                  <span>Classes</span>
                </div>

                <div>
                  <strong>23</strong>
                  <span>Features</span>
                </div>

              </div>

            </div>
          )}

          {loading && (
            <div className="loading-result">
              <Loader2 className="spin" size={35} />
              <h3>Analyzing Performance</h3>
              <p>
                The XGBoost model is processing your input.
              </p>
            </div>
          )}

          {error && (
            <div className="error-result">
              <AlertCircle size={28} />
              <h3>Prediction Failed</h3>
              <p>{error}</p>
            </div>
          )}

          {result && (
            <div className="result-content">

              <div className="result-success-label">
                <CheckCircle2 size={15} />
                PREDICTION COMPLETED
              </div>

              <div
                className={`prediction-label ${getStatusClass(
                  result.predicted_label
                )}`}
              >
                <span>Predicted Classification</span>

                <h3>
                  {formatLabel(result.predicted_label)}
                </h3>
              </div>

              <div className="confidence-section">

                <div className="confidence-header">
                  <span>Model Confidence</span>

                  <strong>
                    {Number(result.confidence).toFixed(2)}%
                  </strong>
                </div>

                <div className="confidence-track">
                  <div
                    className="confidence-fill"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(0, Number(result.confidence))
                      )}%`,
                    }}
                  />
                </div>

              </div>

              <div className="result-metrics">

                <div>
                  <span>Features used</span>
                  <strong>{result.features_used}</strong>
                </div>

                <div>
                  <span>Missing values</span>
                  <strong>{result.missing_values}</strong>
                </div>

              </div>

              <div className="probability-section">

                <h4>Class Probabilities</h4>

                {Object.entries(result.class_probabilities)
                  .sort((a, b) => b[1] - a[1])
                  .map(([className, probability]) => (

                    <div
                      className="probability-row"
                      key={className}
                    >

                      <div className="probability-label">
                        <span>{formatLabel(className)}</span>
                        <strong>
                          {Number(probability).toFixed(2)}%
                        </strong>
                      </div>

                      <div className="probability-track">
                        <div
                          className="probability-fill"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.max(0, Number(probability))
                            )}%`,
                          }}
                        />
                      </div>

                    </div>

                  ))}

              </div>

              <div className="result-disclaimer">
                <AlertCircle size={16} />

                <p>{result.note}</p>
              </div>

            </div>
          )}

        </aside>

      </div>

      {/* FOOTER */}

      <div className="prediction-footer">
        <span>
          <Activity size={14} />
          Powered by XGBoost
        </span>

        <span>
          SolarGuard AI · Anomaly Classification
        </span>
      </div>

    </div>
  );
}
