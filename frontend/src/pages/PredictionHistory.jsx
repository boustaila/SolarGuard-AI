
import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Clock3,
  Database,
  Eye,
  Filter,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";

import "./PredictionHistory.css";

const API_URL = "http://127.0.0.1:8000";
const PAGE_SIZE = 10;

// ============================================================
// 1. HELPER FUNCTIONS
// ============================================================

function formatLabel(value = "") {
  return value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function getClassStyle(label) {
  return label === "healthy" ? "ph-healthy" : "ph-anomaly";
}

// ============================================================
// 2. STATISTICS CARD
// ============================================================

function StatCard({ icon: Icon, label, value, detail }) {
  return (
    <div className="ph-stat-card">
      <div className="ph-stat-top">
        <span>{label}</span>
        <Icon size={19} />
      </div>

      <strong>{value}</strong>
      <small>{detail}</small>
    </div>
  );
}

// ============================================================
// 3. PREDICTION DETAILS MODAL
// ============================================================

function PredictionDetails({ prediction, onClose }) {
  if (!prediction) return null;

  return (
    <div className="ph-modal-backdrop" onClick={onClose}>
      <section
        className="ph-details-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ph-details-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="ph-modal-header">
          <div>
            <span className="ph-modal-eyebrow">
              PREDICTION DETAILS · #{prediction.id}
            </span>

            <h2 id="ph-details-title">Prediction overview</h2>
          </div>

          <button
            type="button"
            className="ph-icon-button"
            onClick={onClose}
            aria-label="Close details"
          >
            <X size={19} />
          </button>
        </div>

        <div className="ph-detail-summary">
          <div>
            <span>Predicted classification</span>

            <strong className={getClassStyle(prediction.predicted_label)}>
              {formatLabel(prediction.predicted_label)}
            </strong>
          </div>

          <div>
            <span>Confidence</span>
            <strong>{Number(prediction.confidence).toFixed(2)}%</strong>
          </div>

          <div>
            <span>Date</span>
            <strong>{formatDate(prediction.created_at)}</strong>
          </div>
        </div>

        <div className="ph-detail-section">
          <h3>Class probabilities</h3>

          <div className="ph-probability-list">
            {Object.entries(prediction.class_probabilities || {})
              .sort((a, b) => b[1] - a[1])
              .map(([name, probability]) => (
                <div className="ph-probability-row" key={name}>
                  <div className="ph-probability-heading">
                    <span>{formatLabel(name)}</span>
                    <strong>{Number(probability).toFixed(2)}%</strong>
                  </div>

                  <div className="ph-progress-track">
                    <div
                      className="ph-progress-fill"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(0, Number(probability) || 0)
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
          </div>
        </div>

        <div className="ph-detail-section">
          <div className="ph-feature-heading">
            <h3>Input features</h3>
            <span>{prediction.features_used} features</span>
          </div>

          <div className="ph-feature-table-wrap">
            <table className="ph-feature-table">
              <thead>
                <tr>
                  <th>Feature</th>
                  <th>Input value</th>
                </tr>
              </thead>

              <tbody>
                {Object.entries(prediction.input_features || {}).map(
                  ([name, value]) => (
                    <tr key={name}>
                      <td>{name}</td>

                      <td>
                        {value === null
                          ? "Missing (null)"
                          : typeof value === "number"
                            ? Number(value.toFixed(5)).toString()
                            : String(value)}
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="ph-detail-footer">
          <span>{prediction.missing_values} missing values</span>
          <span>Prediction ID: #{prediction.id}</span>
        </div>
      </section>
    </div>
  );
}

// ============================================================
// 4. MAIN PREDICTION HISTORY PAGE
// ============================================================

export default function PredictionHistory() {
  // ----------------------------------------------------------
  // STATE MANAGEMENT
  // ----------------------------------------------------------

  const [predictions, setPredictions] = useState([]);
  const [total, setTotal] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [selectedClass, setSelectedClass] = useState("all");

  const [currentPage, setCurrentPage] = useState(1);

  const [selectedPrediction, setSelectedPrediction] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // ----------------------------------------------------------
  // 5. FETCH HISTORY FROM BACKEND
  // ----------------------------------------------------------

  async function fetchHistory(
    page = currentPage,
    classFilter = selectedClass
  ) {
    setLoading(true);
    setError("");

    try {
      const offset = (page - 1) * PAGE_SIZE;

      const params = new URLSearchParams({
        limit: String(PAGE_SIZE),
        offset: String(offset),
      });

      if (classFilter !== "all") {
        params.set("anomaly_class", classFilter);
      }

      const response = await fetch(
        `${API_URL}/history?${params.toString()}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Could not retrieve prediction history."
        );
      }

      setPredictions(data.predictions || []);
      setTotal(data.total || 0);
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "Cannot connect to the API. Make sure FastAPI is running."
          : err.message
      );
    } finally {
      setLoading(false);
    }
  }

  // ----------------------------------------------------------
  // 6. AUTOMATIC FETCH WHEN PAGE OR FILTER CHANGES
  // ----------------------------------------------------------

  useEffect(() => {
    fetchHistory(currentPage, selectedClass);
  }, [currentPage, selectedClass]);

  // ----------------------------------------------------------
  // 7. SEARCH CURRENT PAGE
  // ----------------------------------------------------------

  const filteredPredictions = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return predictions;

    return predictions.filter((item) => {
      const label = item.predicted_label.toLowerCase();
      const id = String(item.id);
      const date = formatDate(item.created_at).toLowerCase();

      return (
        label.includes(query) ||
        id.includes(query) ||
        date.includes(query)
      );
    });
  }, [predictions, search]);

  // ----------------------------------------------------------
  // 8. SERVER-SIDE PAGINATION
  // ----------------------------------------------------------

  const totalPages = Math.max(
    1,
    Math.ceil(total / PAGE_SIZE)
  );

  const safePage = Math.min(currentPage, totalPages);

  // ----------------------------------------------------------
  // 9. PAGE STATISTICS
  // ----------------------------------------------------------

  const healthyCount = predictions.filter(
    (item) => item.predicted_label === "healthy"
  ).length;

  const anomalyCount = predictions.length - healthyCount;

  const averageConfidence = predictions.length
    ? predictions.reduce(
        (sum, item) => sum + Number(item.confidence || 0),
        0
      ) / predictions.length
    : 0;

  // ----------------------------------------------------------
  // 10. DELETE PREDICTION
  // ----------------------------------------------------------

  async function handleDelete(prediction) {
    const confirmed = window.confirm(
      `Delete prediction #${prediction.id}? This action cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(prediction.id);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/history/${prediction.id}`,
        { method: "DELETE" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Could not delete prediction."
        );
      }

      setTotal((previous) => Math.max(0, previous - 1));

      if (selectedPrediction?.id === prediction.id) {
        setSelectedPrediction(null);
      }

      // If this was the only record on the page,
      // move to the previous page when possible.

      if (predictions.length === 1 && currentPage > 1) {
        setCurrentPage((previous) => previous - 1);
      } else {
        await fetchHistory(currentPage, selectedClass);
      }
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "Cannot connect to the API."
          : err.message
      );
    } finally {
      setDeletingId(null);
    }
  }

  // ----------------------------------------------------------
  // 11. PAGE NAVIGATION
  // ----------------------------------------------------------

  function handleNextPage() {
    if (currentPage < totalPages) {
      setCurrentPage((previous) => previous + 1);
    }
  }

  function handlePreviousPage() {
    if (currentPage > 1) {
      setCurrentPage((previous) => previous - 1);
    }
  }

  // ----------------------------------------------------------
  // 12. RENDER UI
  // ----------------------------------------------------------

  return (
    <div className="prediction-history">

      {/* PAGE HEADER */}

      <header className="ph-page-header">
        <div>
          <div className="ph-eyebrow">
            <Clock3 size={14} />
            PREDICTION MANAGEMENT
          </div>

          <h1>Prediction History</h1>

          <p>
            Review and manage previously recorded SolarGuard AI predictions.
          </p>
        </div>

        <button
          type="button"
          className="ph-refresh-button"
          onClick={() => fetchHistory(currentPage, selectedClass)}
          disabled={loading}
        >
          <RefreshCw
            size={16}
            className={loading ? "ph-spin" : ""}
          />
          Refresh
        </button>
      </header>

      {/* ERROR MESSAGE */}

      {error && (
        <div className="ph-error-banner">
          <AlertCircle size={18} />

          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* STATISTICS */}

      <section className="ph-stats-grid">

        <StatCard
          icon={Database}
          label="TOTAL PREDICTIONS"
          value={total}
          detail="Records matching current filter"
        />

        <StatCard
          icon={CheckCircle2}
          label="HEALTHY CLASSIFICATIONS"
          value={healthyCount}
          detail="Among current page records"
        />

        <StatCard
          icon={Activity}
          label="ANOMALY CLASSIFICATIONS"
          value={anomalyCount}
          detail="Among current page records"
        />

        <StatCard
          icon={Eye}
          label="AVERAGE CONFIDENCE"
          value={`${averageConfidence.toFixed(2)}%`}
          detail="Among current page records"
        />

      </section>

      {/* HISTORY TABLE */}

      <section className="ph-table-card">

        <div className="ph-table-heading">
          <div>
            <h2>Recorded predictions</h2>

            <p>
              {filteredPredictions.length} records shown on this page
            </p>
          </div>

          <div className="ph-record-count">
            {total} TOTAL
          </div>
        </div>

        {/* SEARCH AND FILTER */}

        <div className="ph-toolbar">

          <div className="ph-search">
            <Search size={16} />

            <input
              type="search"
              placeholder="Search this page by ID, class or date..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="ph-filter">
            <Filter size={15} />

            <select
              value={selectedClass}
              onChange={(event) => {
                setSelectedClass(event.target.value);
                setCurrentPage(1);
                setSearch("");
              }}
              aria-label="Filter by predicted class"
            >
              <option value="all">All classes</option>
              <option value="healthy">Healthy</option>
              <option value="clipping">Clipping</option>
              <option value="cloud_intermittent">
                Cloud intermittent
              </option>
              <option value="curtailment">Curtailment</option>
              <option value="outage">Outage</option>
              <option value="snow">Snow</option>
              <option value="snow_shedding">Snow shedding</option>
              <option value="thermal">Thermal</option>
              <option value="weather">Weather</option>
            </select>
          </div>

        </div>

        {/* LOADING STATE */}

        {loading ? (

          <div className="ph-state">
            <Loader2 size={30} className="ph-spin" />

            <strong>Loading prediction history...</strong>

            <span>Retrieving records from the database.</span>
          </div>

        ) : visibleEmpty() ? (

          <div className="ph-state">
            <Database size={32} />

            <strong>No predictions found</strong>

            <span>
              {total === 0
                ? "Run an AI prediction to create your first history record."
                : "Try changing your search."}
            </span>
          </div>

        ) : (

          <>
            {/* PREDICTIONS TABLE */}

            <div className="ph-table-scroll">

              <table className="ph-history-table">

                <thead>
                  <tr>
                    <th>Prediction ID</th>
                    <th>Classification</th>
                    <th>Confidence</th>
                    <th>Features</th>
                    <th>Missing</th>
                    <th>Date & Time</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredPredictions.map((item) => (

                    <tr key={item.id}>

                      <td className="ph-id">
                        #{item.id}
                      </td>

                      <td>
                        <span
                          className={`ph-class-badge ${getClassStyle(
                            item.predicted_label
                          )}`}
                        >
                          <i />
                          {formatLabel(item.predicted_label)}
                        </span>
                      </td>

                      <td className="ph-confidence">
                        {Number(item.confidence).toFixed(2)}%
                      </td>

                      <td>{item.features_used}</td>

                      <td>{item.missing_values}</td>

                      <td className="ph-date">
                        {formatDate(item.created_at)}
                      </td>

                      <td>
                        <div className="ph-row-actions">

                          <button
                            type="button"
                            className="ph-action-view"
                            onClick={() => setSelectedPrediction(item)}
                            title="View details"
                            aria-label={`View prediction ${item.id}`}
                          >
                            <Eye size={16} />
                          </button>

                          <button
                            type="button"
                            className="ph-action-delete"
                            onClick={() => handleDelete(item)}
                            disabled={deletingId === item.id}
                            title="Delete prediction"
                            aria-label={`Delete prediction ${item.id}`}
                          >
                            {deletingId === item.id ? (
                              <Loader2
                                size={16}
                                className="ph-spin"
                              />
                            ) : (
                              <Trash2 size={16} />
                            )}
                          </button>

                        </div>
                      </td>

                    </tr>

                  ))}
                </tbody>

              </table>

            </div>

            {/* PAGINATION */}

            <div className="ph-pagination">

              <span>
                Page {safePage} of {totalPages}
                {" · "}
                {total} total records
              </span>

              <div>

                <button
                  type="button"
                  disabled={safePage <= 1 || loading}
                  onClick={handlePreviousPage}
                >
                  Previous
                </button>

                <button
                  type="button"
                  disabled={safePage >= totalPages || loading}
                  onClick={handleNextPage}
                >
                  Next
                </button>

              </div>

            </div>
          </>

        )}

      </section>

      {/* FOOTER */}

      <footer className="ph-footer">
        <span>© 2026 SOLARGUARD AI</span>
        <span>Prediction records · SQLite database</span>
      </footer>

      {/* DETAILS MODAL */}

      {selectedPrediction && (
        <PredictionDetails
          prediction={selectedPrediction}
          onClose={() => setSelectedPrediction(null)}
        />
      )}

    </div>
  );

  // Check both the API result and the local search result.
  function visibleEmpty() {
    return filteredPredictions.length === 0;
  }
}
