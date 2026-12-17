
import {
  Activity,
  Target,
  Layers3,
  AlertTriangle,
  TrendingUp,
  Info
} from "lucide-react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from "recharts";

import "./ModelInsights.css";

const metrics = [
  { label: "Accuracy", value: "99.02%", icon: Target },
  { label: "Macro F1", value: "93.45%", icon: Activity },
  { label: "Macro Precision", value: "93.70%", icon: TrendingUp },
  { label: "Macro Recall", value: "93.24%", icon: Layers3 }
];

const classes = [
  { name: "clipping", precision: 93.85, recall: 89.09, f1: 91.41 },
  { name: "cloud_intermittent", precision: 97.23, recall: 99.01, f1: 98.11 },
  { name: "curtailment", precision: 73.36, recall: 69.51, f1: 71.38 },
  { name: "healthy", precision: 99.86, recall: 99.90, f1: 99.88 },
  { name: "outage", precision: 94.14, recall: 95.30, f1: 94.72 },
  { name: "snow", precision: 99.22, recall: 99.74, f1: 99.48 },
  { name: "snow_shedding", precision: 90.84, recall: 94.61, f1: 92.68 },
  { name: "thermal", precision: 97.35, recall: 96.49, f1: 96.92 },
  { name: "weather", precision: 97.45, recall: 95.51, f1: 96.47 }
];

const confusionMatrix = [
  [351, 0, 0, 43, 0, 0, 0, 0, 0],
  [0, 702, 1, 1, 0, 0, 0, 0, 5],
  [0, 1, 212, 6, 85, 0, 1, 0, 0],
  [22, 1, 1, 54479, 22, 0, 0, 2, 4],
  [1, 4, 74, 23, 3693, 6, 1, 1, 72],
  [0, 0, 0, 0, 2, 1918, 2, 0, 1],
  [0, 3, 1, 0, 0, 7, 912, 0, 41],
  [0, 0, 0, 0, 2, 0, 1, 110, 1],
  [0, 11, 0, 4, 119, 2, 87, 0, 4744]
];

const classNames = [
  "clipping",
  "cloud_inter.",
  "curtailment",
  "healthy",
  "outage",
  "snow",
  "snow_shedding",
  "thermal",
  "weather"
];

const features = [
  { feature: "plateau_run_h", importance: 0.147 },
  { feature: "tmax_c", importance: 0.127 },
  { feature: "peak_frac", importance: 0.123 },
  { feature: "dead_run_h", importance: 0.109 },
  { feature: "chop", importance: 0.077 },
  { feature: "csr", importance: 0.071 },
  { feature: "pi", importance: 0.068 },
  { feature: "pi_rel", importance: 0.059 },
  { feature: "unit_count", importance: 0.041 },
  { feature: "temp_corr", importance: 0.034 },
  { feature: "snow_7d", importance: 0.033 },
  { feature: "snow_3d", importance: 0.029 },
  { feature: "snow_30d", importance: 0.023 },
  { feature: "expected_peak_frac", importance: 0.023 },
  { feature: "morning_ratio", importance: 0.008 },
  { feature: "midday_ratio", importance: 0.008 },
  { feature: "rain_mm", importance: 0.004 },
  { feature: "model_csr", importance: 0.004 },
  { feature: "doy_sin", importance: 0.002 },
  { feature: "coverage", importance: 0.002 },
  { feature: "doy_cos", importance: 0.002 },
  { feature: "unit_dist", importance: 0.002 },
  { feature: "pi_slope_14d", importance: 0.002 }
];

const errorPairs = [
  { pair: "weather → outage", count: 119 },
  { pair: "weather → snow_shedding", count: 87 },
  { pair: "curtailment → outage", count: 85 },
  { pair: "outage → curtailment", count: 74 },
  { pair: "clipping → healthy", count: 43 },
  { pair: "snow_shedding → weather", count: 41 }
];

function MetricCard({ item }) {
  const Icon = item.icon;

  return (
    <div className="mi-metric-card">
      <div className="mi-metric-top">
        <span>{item.label}</span>
        <Icon size={19} />
      </div>
      <h2>{item.value}</h2>
      <span className="mi-metric-caption">
        GroupKFold evaluation
      </span>
    </div>
  );
}

function SectionHeader({ title, description }) {
  return (
    <div className="mi-section-header">
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
    </div>
  );
}

function ConfusionMatrix() {
  const maxValue = Math.max(...confusionMatrix.flat());

  return (
    <div className="mi-matrix-scroll">
      <table className="mi-matrix">
        <thead>
          <tr>
            <th>Actual ↓ / Predicted →</th>
            {classNames.map(name => (
              <th key={name}>{name}</th>
            ))}
          </tr>
        </thead>

        <tbody>
          {confusionMatrix.map((row, rowIndex) => (
            <tr key={classNames[rowIndex]}>
              <th>{classNames[rowIndex]}</th>

              {row.map((value, colIndex) => {
                const isDiagonal = rowIndex === colIndex;
                const intensity = value / maxValue;

                return (
                  <td
                    key={colIndex}
                    className={isDiagonal ? "mi-diagonal" : ""}
                    style={{
                      background: isDiagonal
                        ? `rgba(198, 244, 91, ${0.12 + intensity * 0.65})`
                        : value > 0
                        ? `rgba(225, 153, 68, ${0.08 + intensity * 0.75})`
                        : "transparent"
                    }}
                    title={`${classNames[rowIndex]} → ${classNames[colIndex]}: ${value}`}
                  >
                    {value.toLocaleString()}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function ModelInsights() {
  return (
    <div className="model-insights">

      {/* PAGE HEADER */}
      <div className="mi-page-header">
        <div>
          <div className="mi-eyebrow">
            <span className="mi-status-dot" />
            MODEL EVALUATION
          </div>

          <h1>Model Insights</h1>

          <p>
            Understand how the XGBoost model classifies solar PV
            performance anomalies.
          </p>
        </div>

        <div className="mi-model-badge">
          <Activity size={17} />
          XGBoost Classifier
        </div>
      </div>

      {/* METRICS */}
      <div className="mi-metrics-grid">
        {metrics.map(item => (
          <MetricCard key={item.label} item={item} />
        ))}
      </div>

      {/* EVALUATION DETAILS */}
      <div className="mi-evaluation-strip">
        <div>
          <span>Evaluation Method</span>
          <strong>5-Fold GroupKFold</strong>
        </div>

        <div>
          <span>Out-of-Fold Predictions</span>
          <strong>67,782</strong>
        </div>

        <div>
          <span>Solar Sites</span>
          <strong>32</strong>
        </div>

        <div>
          <span>Site Overlap</span>
          <strong className="mi-zero">0</strong>
        </div>
      </div>

      {/* CONFUSION MATRIX */}
      <section className="mi-section">
        <SectionHeader
          title="Confusion Matrix"
          description="Actual classes compared with XGBoost predicted classes."
        />

        <div className="mi-panel">
          <div className="mi-legend">
            <span><i className="mi-correct" /> Correct predictions</span>
            <span><i className="mi-error" /> Misclassifications</span>
          </div>

          <ConfusionMatrix />
        </div>
      </section>

      {/* CLASS PERFORMANCE */}
      <section className="mi-section">
        <SectionHeader
          title="Classification Performance"
          description="Precision, recall and F1-score across all nine classes."
        />

        <div className="mi-panel">
          <div className="mi-chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={classes} margin={{ top: 10, right: 10, left: 0, bottom: 55 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e8eddf" />

                <XAxis
                  dataKey="name"
                  angle={-30}
                  textAnchor="end"
                  interval={0}
                  tick={{ fontSize: 11, fill: "#667365" }}
                  axisLine={false}
                  tickLine={false}
                />

                <YAxis
                  domain={[0, 100]}
                  tickFormatter={value => `${value}%`}
                  tick={{ fontSize: 11, fill: "#667365" }}
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip formatter={value => `${value.toFixed(2)}%`} />
                <Legend />

                <Bar dataKey="precision" name="Precision" fill="#9BBE53" radius={[4, 4, 0, 0]} />
                <Bar dataKey="recall" name="Recall" fill="#172B20" radius={[4, 4, 0, 0]} />
                <Bar dataKey="f1" name="F1-score" fill="#C6F45B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* FEATURE IMPORTANCE */}
      <section className="mi-section">
        <SectionHeader
          title="Feature Importance"
          description="Relative importance of the 23 input features in the final XGBoost model."
        />

        <div className="mi-panel">
          <div className="mi-chart-container mi-feature-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={features}
                layout="vertical"
                margin={{ top: 5, right: 25, left: 25, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e8eddf" />

                <XAxis
                  type="number"
                  domain={[0, 0.16]}
                  tick={{ fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />

                <YAxis
                  type="category"
                  dataKey="feature"
                  width={125}
                  tick={{ fontSize: 11, fill: "#526052" }}
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip formatter={value => value.toFixed(4)} />

                <Bar
                  dataKey="importance"
                  name="Importance"
                  fill="#9BBE53"
                  radius={[0, 5, 5, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* ERROR ANALYSIS */}
      <section className="mi-section">
        <SectionHeader
          title="Error Analysis"
          description="Most frequent class confusions in out-of-fold predictions."
        />

        <div className="mi-panel">
          <div className="mi-error-list">
            {errorPairs.map((item, index) => (
              <div className="mi-error-row" key={item.pair}>
                <div className="mi-error-rank">{index + 1}</div>
                <div className="mi-error-name">{item.pair}</div>
                <div className="mi-error-count">{item.count}</div>
              </div>
            ))}
          </div>

          <div className="mi-insight-note">
            <AlertTriangle size={19} />
            <div>
              <strong>Curtailment needs attention</strong>
              <p>
                Curtailment achieved an F1-score of 71.38%.
                The model frequently confuses it with outage,
                suggesting that these two classes need further analysis.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* METHODOLOGY */}
      <div className="mi-methodology">
        <Info size={19} />
        <p>
          Evaluation uses 5-Fold GroupKFold across 32 solar sites.
          Each site's observations are kept entirely within either
          the training or validation partition of a fold. Metrics
          represent out-of-fold performance, not an independent
          external test set. Feature importance is based on the
          final trained XGBoost model.
        </p>
      </div>

    </div>
  );
}
