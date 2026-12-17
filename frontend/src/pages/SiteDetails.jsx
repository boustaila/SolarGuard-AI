
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Activity,
  Database,
  CalendarDays,
  Zap,
  Gauge,
  BarChart3,
  RefreshCw,
  AlertCircle,
  Sun,
  TrendingUp,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

import "./SiteDetails.css";

const API_URL = "http://127.0.0.1:8000";

function formatNumber(value, digits = 2) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return "—";
  }

  return Number(value).toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function StatCard({ title, value, subtitle, icon: Icon }) {
  return (
    <div className="details-stat-card">
      <div className="details-stat-top">
        <span>{title}</span>
        <div className="details-stat-icon">
          <Icon size={19} />
        </div>
      </div>

      <div className="details-stat-value">{value}</div>
      <div className="details-stat-subtitle">{subtitle}</div>
    </div>
  );
}

export default function SiteDetails({
  siteId,
  onBack,
}) {
  const [site, setSite] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchSiteDetails = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_URL}/sites/${encodeURIComponent(siteId)}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to load site details."
        );
      }

      setSite(data);
    } catch (err) {
      setError(err.message || "Backend connection failed.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (siteId !== undefined && siteId !== null) {
      fetchSiteDetails();
    }
  }, [siteId]);

  const distribution = useMemo(() => {
    if (!site?.class_distribution) return [];

    return Object.entries(site.class_distribution)
      .map(([name, count]) => ({
        name: name.replaceAll("_", " "),
        count: Number(count),
      }))
      .sort((a, b) => b.count - a.count);
  }, [site]);

  const totalLabels = distribution.reduce(
    (sum, item) => sum + item.count,
    0
  );

  if (loading) {
    return (
      <div className="site-details-state">
        <RefreshCw className="loading-icon" size={30} />
        <h3>Loading site details...</h3>
        <p>Retrieving historical solar performance data.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="site-details-state error-state">
        <AlertCircle size={34} />
        <h3>Unable to load site</h3>
        <p>{error}</p>

        <button onClick={fetchSiteDetails}>
          <RefreshCw size={16} />
          Retry
        </button>

        {onBack && (
          <button className="secondary-button" onClick={onBack}>
            <ArrowLeft size={16} />
            Back to Solar Sites
          </button>
        )}
      </div>
    );
  }

  if (!site) return null;

  return (
    <div className="site-details-page">

      {/* HEADER */}
      <div className="site-details-header">
        <div>
          <button
            className="back-button"
            onClick={onBack}
          >
            <ArrowLeft size={17} />
            Back to Solar Sites
          </button>

          <div className="site-details-title-row">
            <div className="site-details-main-icon">
              <Sun size={25} />
            </div>

            <div>
              <div className="site-details-eyebrow">
                SOLAR SITE ANALYTICS
              </div>

              <h1>Site {site.site}</h1>

              <p>
                Historical performance and operational overview
              </p>
            </div>
          </div>
        </div>

        <button
          className="refresh-button"
          onClick={fetchSiteDetails}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* SITE INFORMATION */}
      <div className="site-information-card">
        <div className="site-info-item">
          <Database size={18} />
          <div>
            <span>Observations</span>
            <strong>
              {Number(site.observations).toLocaleString("en-US")}
            </strong>
          </div>
        </div>

        <div className="site-info-item">
          <CalendarDays size={18} />
          <div>
            <span>First observation</span>
            <strong>{site.first_date}</strong>
          </div>
        </div>

        <div className="site-info-item">
          <CalendarDays size={18} />
          <div>
            <span>Last observation</span>
            <strong>{site.last_date}</strong>
          </div>
        </div>
      </div>

      {/* KPI SECTION */}
      <div className="details-section-heading">
        <div>
          <h2>Performance Overview</h2>
          <p>Historical average performance indicators</p>
        </div>
      </div>

      <div className="details-stats-grid">
        <StatCard
          title="Average PI"
          value={formatNumber(site.metrics.avg_pi, 4)}
          subtitle="Performance indicator"
          icon={Gauge}
        />

        <StatCard
          title="Average Coverage"
          value={
            site.metrics.avg_coverage == null
              ? "—"
              : `${formatNumber(site.metrics.avg_coverage * 100, 1)}%`
          }
          subtitle="Data coverage"
          icon={Activity}
        />

        <StatCard
          title="Actual Energy"
          value={`${formatNumber(site.metrics.avg_actual_kwh, 1)} kWh`}
          subtitle="Average per observation"
          icon={Zap}
        />

        <StatCard
          title="Expected Energy"
          value={`${formatNumber(site.metrics.avg_expected_kwh, 1)} kWh`}
          subtitle="Average per observation"
          icon={TrendingUp}
        />
      </div>

      {/* DISTRIBUTION */}
      <div className="details-section-heading distribution-heading">
        <div>
          <h2>Historical Class Distribution</h2>
          <p>
            Recorded dataset labels for this site
          </p>
        </div>

        <div className="distribution-total">
          {totalLabels.toLocaleString("en-US")} labels
        </div>
      </div>

      <div className="distribution-card">
        {distribution.length > 0 ? (
          <>
            <div className="distribution-chart">
              <ResponsiveContainer width="100%" height={320}>
                <BarChart
                  data={distribution}
                  layout="vertical"
                  margin={{
                    top: 5,
                    right: 25,
                    left: 15,
                    bottom: 5,
                  }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    horizontal={false}
                    stroke="#e8eddf"
                  />

                  <XAxis
                    type="number"
                    tickLine={false}
                    axisLine={false}
                  />

                  <YAxis
                    type="category"
                    dataKey="name"
                    width={125}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 12 }}
                  />

                  <Tooltip
                    cursor={{ fill: "#f3f6ed" }}
                    formatter={(value) => [
                      Number(value).toLocaleString("en-US"),
                      "Observations",
                    ]}
                  />

                  <Bar
                    dataKey="count"
                    fill="#9BCB42"
                    radius={[0, 6, 6, 0]}
                    barSize={21}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="distribution-list">
              {distribution.map((item) => {
                const percentage =
                  totalLabels > 0
                    ? (item.count / totalLabels) * 100
                    : 0;

                return (
                  <div
                    className="distribution-row"
                    key={item.name}
                  >
                    <div className="distribution-row-top">
                      <span className="distribution-name">
                        {item.name}
                      </span>

                      <strong>
                        {item.count.toLocaleString("en-US")}
                      </strong>
                    </div>

                    <div className="distribution-progress">
                      <div
                        className="distribution-progress-fill"
                        style={{
                          width: `${percentage}%`,
                        }}
                      />
                    </div>

                    <span className="distribution-percentage">
                      {formatNumber(percentage, 1)}%
                    </span>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <p>No historical class labels available.</p>
        )}
      </div>

      {/* DATA NOTE */}
      <div className="site-details-note">
        <BarChart3 size={19} />

        <div>
          <strong>About this analysis</strong>
          <p>
            These statistics are calculated from historical observations.
            Class distribution represents the labels recorded in the
            dataset, not new AI predictions or confirmed physical faults.
          </p>
        </div>
      </div>

    </div>
  );
}
