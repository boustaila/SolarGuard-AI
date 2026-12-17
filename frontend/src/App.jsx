
import { useState } from "react";

import Prediction from "./pages/Prediction";
import SolarSites from "./pages/SolarSites";
import PredictionHistory from "./pages/PredictionHistory";
import ModelInsights from "./pages/ModelInsights";
import SiteDetails from "./pages/SiteDetails";

import { motion } from "framer-motion";

import {
  LayoutDashboard,
  BrainCircuit,
  ChartNoAxesCombined,
  History,
  MapPin,
  Settings,
  Search,
  Bell,
  ChevronDown,
  ArrowUpRight,
  ArrowRight,
  Database,
  Activity,
  Zap,
  ShieldCheck,
  Menu,
  Info,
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

import "./index.css";

// Choose "A" or "B"
const HERO_VARIANT = "A";

// Navigation
const navigation = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "AI Prediction", icon: BrainCircuit },
  { label: "Model Insights", icon: ChartNoAxesCombined },
  { label: "Prediction History", icon: History },
  { label: "Solar Sites", icon: MapPin },
];

// Dataset distribution
const classData = [
  { name: "Healthy", value: 54531 },
  { name: "Weather", value: 4967 },
  { name: "Outage", value: 3875 },
  { name: "Snow", value: 1923 },
  { name: "Snow shedding", value: 964 },
  { name: "Cloud intermittent", value: 709 },
  { name: "Clipping", value: 394 },
  { name: "Curtailment", value: 305 },
  { name: "Thermal", value: 114 },
];

// --------------------------------------------------
// BRAND LOGO
// --------------------------------------------------

function BrandLogo() {
  return (
    <div className="brand">
      <div className="brand-icon">
        <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <path
            d="M24 4L40 10V22C40 32 33 40 24 44C15 40 8 32 8 22V10L24 4Z"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          <circle
            cx="25"
            cy="18"
            r="5"
            stroke="#C6F45B"
            strokeWidth="2"
          />

          <path
            d="M13 29H20L24 23L28 32L32 26H36"
            stroke="#C6F45B"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <div className="brand-copy">
        <div className="brand-name">SOLARGUARD</div>

        <div className="brand-ai">
          <span>AI</span>
          <i />
          SOLAR INTELLIGENCE
        </div>
      </div>
    </div>
  );
}

// --------------------------------------------------
// SIDEBAR
// --------------------------------------------------

function Sidebar({
  activePage,
  setActivePage,
  mobileOpen,
  setMobileOpen,
}) {
  return (
    <>
      {mobileOpen && (
        <button
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-top">
          <BrandLogo />

          <div className="nav-label">WORKSPACE</div>

          <nav className="nav-list">
            {navigation.map((item) => {
              const Icon = item.icon;
              const active = activePage === item.label;

              return (
                <button
                  key={item.label}
                  className={`nav-item ${active ? "active" : ""}`}
                  onClick={() => {
                    setActivePage(item.label);
                    setMobileOpen(false);
                  }}
                >
                  <Icon size={17} strokeWidth={1.8} />

                  <span>{item.label}</span>

                  {active && <span className="active-dot" />}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="sidebar-bottom">
          <div className="sidebar-status">
            <div className="status-icon">
              <ShieldCheck size={17} />
            </div>

            <div>
              <strong>Model status</strong>
              <span>
                <i /> Artifacts loaded
              </span>
            </div>
          </div>

          <button className="nav-item settings-item">
            <Settings size={17} />
            <span>Settings</span>
          </button>

          <div className="profile">
            <div className="avatar">SG</div>

            <div className="profile-copy">
              <strong>SolarGuard Admin</strong>
              <small>Workspace account</small>
            </div>

            <ChevronDown size={15} />
          </div>
        </div>
      </aside>
    </>
  );
}

// --------------------------------------------------
// TOPBAR
// --------------------------------------------------

function Topbar({ activePage, setMobileOpen }) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          className="mobile-menu"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation"
        >
          <Menu size={19} />
        </button>

        <div>
          <div className="breadcrumb">
            SOLARGUARD / WORKSPACE
          </div>

          <div className="welcome-text">
            {activePage}
          </div>
        </div>
      </div>

      <div className="topbar-actions">
        <div className="search-box">
          <Search size={15} />
          <span>Search workspace</span>
          <kbd>⌘ K</kbd>
        </div>

        <button
          className="notification-button"
          aria-label="Notifications"
        >
          <Bell size={17} />
          <span />
        </button>

        <div className="top-avatar">SG</div>
      </div>
    </header>
  );
}

// --------------------------------------------------
// OVERVIEW HERO
// --------------------------------------------------

function HeroStats() {
  const stats = [
    {
      value: "67,782",
      label: "OBSERVATIONS",
      note: "Processed dataset",
    },
    {
      value: "09",
      label: "ANOMALY CLASSES",
      note: "Classification labels",
    },
    {
      value: "32",
      label: "SOLAR SITES",
      note: "Dataset locations",
    },
  ];

  return (
    <div className="hero-stats-panel">
      <div className="hero-panel-heading">
        <span>DATASET OVERVIEW</span>
        <Database size={15} />
      </div>

      {stats.map((stat, index) => (
        <div className="hero-stat-row" key={stat.label}>
          <div className="hero-stat-number">{stat.value}</div>

          <div className="hero-stat-copy">
            <strong>{stat.label}</strong>
            <span>{stat.note}</span>
          </div>

          {index === 0 && (
            <div className="hero-stat-mark" />
          )}
        </div>
      ))}

      <div className="hero-panel-footer">
        <span className="status-dot" />
        Dataset ready for analysis
      </div>
    </div>
  );
}

function HeroAnalytics() {
  const bars = [
    34, 48, 42, 68, 54, 76,
    62, 88, 72, 96, 80, 100,
  ];
   
  return (
    <div className="hero-analytics-panel">
      <div className="analytics-panel-top">
        <div>
          <span className="panel-eyebrow">MODEL INPUT</span>
          <strong>Solar performance data</strong>
        </div>

        <div className="analytics-icon">
          <Activity size={17} />
        </div>
      </div>

      <div className="analytics-chart">
        {bars.map((height, index) => (
          <div className="analytics-bar-track" key={index}>
            <div
              className={`analytics-bar ${
                index === 9 ? "highlight" : ""
              }`}
              style={{ height: `${height}%` }}
            />
          </div>
        ))}
      </div>

      <div className="analytics-axis">
        <span>DAY 01</span>
        <span>DAY 06</span>
        <span>DAY 12</span>
      </div>

      <div className="analytics-panel-footer">
        <span><i /> Feature-based analysis</span>
        <span>23 features</span>
      </div>
    </div>
  );
}

function HeroCard({ onExplore }) {
  return (
    <motion.section
      className={`hero hero-variant-${HERO_VARIANT.toLowerCase()}`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
    >
      <div className="hero-content">
        <div className="hero-tag">
          <span className="hero-tag-dot" />
          PLATEFORME D’INTELLIGENCE SOLAIRE
        </div>

        <h1>
          Voyez au-delà de la surface.
          <span> Comprenez votre énergie.</span>
        </h1>

        <p>
          Une approche intelligente pour classifier les anomalies
          des systèmes photovoltaïques et mieux orienter les décisions
          de maintenance.
        </p>

        <div className="hero-actions">
          <button
            className="hero-button"
            onClick={onExplore}
          >
            Explore AI Prediction
            <ArrowRight size={16} />
          </button>

          <span className="hero-supporting-text">
            <ShieldCheck size={14} />
            Explainable machine learning
          </span>
        </div>
      </div>

      <div className="hero-visual">
        {HERO_VARIANT === "A" ? (
          <HeroStats />
        ) : (
          <HeroAnalytics />
        )}
      </div>
    </motion.section>
  );
}

// --------------------------------------------------
// METRIC CARD
// --------------------------------------------------

function MetricCard({
  icon: Icon,
  label,
  value,
  detail,
  tone,
}) {
  return (
    <motion.div
      className="metric-card"
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2 }}
    >
      <div className="metric-top">
        <div className={`metric-icon ${tone}`}>
          <Icon size={18} />
        </div>

        <ArrowUpRight
          className="metric-arrow"
          size={16}
        />
      </div>

      <div className="metric-label">{label}</div>
      <div className="metric-value">{value}</div>
      <div className="metric-detail">{detail}</div>
    </motion.div>
  );
}

// --------------------------------------------------
// DATASET CHART
// --------------------------------------------------

function DatasetChart() {
  return (
    <div className="content-card dataset-card">
      <div className="card-heading">
        <div>
          <h3>Dataset distribution</h3>
          <p>Observations by classification label</p>
        </div>

        <span className="small-badge">9 CLASSES</span>
      </div>

      <div className="chart-wrap">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={classData}
            layout="vertical"
            margin={{
              top: 5,
              right: 20,
              left: 8,
              bottom: 5,
            }}
          >
            <CartesianGrid
              stroke="#EDF0E8"
              horizontal={false}
              strokeDasharray="3 3"
            />

            <XAxis
              type="number"
              tick={{ fill: "#899587", fontSize: 10 }}
              axisLine={false}
              tickLine={false}
            />

            <YAxis
              type="category"
              dataKey="name"
              width={112}
              tick={{ fill: "#687666", fontSize: 10 }}
              axisLine={false}
              tickLine={false}
            />

            <Tooltip
              cursor={{ fill: "#F4F7EF" }}
              contentStyle={{
                border: "1px solid #E8EDE4",
                borderRadius: 9,
                fontSize: 11,
              }}
            />

            <Bar
              dataKey="value"
              fill="#A8D83D"
              radius={[0, 5, 5, 0]}
              barSize={13}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

// --------------------------------------------------
// MODEL EVALUATION
// --------------------------------------------------

function ModelEvaluation() {
  return (
    <div className="content-card evaluation-card">
      <div className="card-heading">
        <div>
          <h3>Model evaluation</h3>
          <p>Experimental cross-validation result</p>
        </div>

        <div className="model-icon">
          <BrainCircuit size={18} />
        </div>
      </div>

      <div className="evaluation-score">
        <div className="score-number">
          93.45<span>%</span>
        </div>

        <div className="score-label">Macro F1-score</div>
      </div>

      <div className="evaluation-progress">
        <div />
      </div>

      <div className="evaluation-note">
        <Info size={14} />

        <span>
          GroupKFold result across solar sites. This is an experimental
          cross-validation score, not an independent final test result.
        </span>
      </div>

      <div className="model-footer">
        <span>XGBoost Classifier</span>
        <span className="model-version">Current model</span>
      </div>
    </div>
  );
}

// --------------------------------------------------
// OVERVIEW PAGE
// --------------------------------------------------

function Overview({ setActivePage }) {
  return (
    <>
      <HeroCard
        onExplore={() => setActivePage("AI Prediction")}
      />

      <div className="section-heading">
        <div>
          <h2>Project overview</h2>
          <p>
            Key information about the SolarGuard AI dataset and model.
          </p>
        </div>

        <span className="date-label">PROJECT DATA</span>
      </div>

      <div className="metrics-grid">
        <MetricCard
          icon={Database}
          label="DATA OBSERVATIONS"
          value="67,782"
          detail="Final model dataset"
          tone="lime"
        />

        <MetricCard
          icon={MapPin}
          label="SOLAR SITES"
          value="32"
          detail="PVDAQ locations"
          tone="sage"
        />

        <MetricCard
          icon={Activity}
          label="ANOMALY CLASSES"
          value="09"
          detail="Target classifications"
          tone="gold"
        />

        <MetricCard
          icon={Zap}
          label="MODEL FEATURES"
          value="23"
          detail="Selected input variables"
          tone="blue"
        />
      </div>

      <div className="content-grid">
        <DatasetChart />
        <ModelEvaluation />
      </div>

      <footer className="footer">
        <span>© 2026 SOLARGUARD AI</span>
        <span>
          Solar PV anomaly classification · Decision support
        </span>
      </footer>
    </>
  );
}

// --------------------------------------------------
// MAIN APPLICATION
// --------------------------------------------------

export default function App() {
  const [activePage, setActivePage] = useState("Overview");
  const [mobileOpen, setMobileOpen] = useState(false);

  // Selected solar site
  const [selectedSite, setSelectedSite] = useState(null);

  const navigateTo = (page) => {
    setActivePage(page);

    // Reset site details when leaving Solar Sites
    if (page !== "Solar Sites") {
      setSelectedSite(null);
    }
  };

  const renderPage = () => {
    switch (activePage) {
      case "Overview":
        return (
          <Overview setActivePage={navigateTo} />
        );

      case "AI Prediction":
        return <Prediction />;

      case "Model Insights":
        return <ModelInsights />;

      case "Prediction History":
        return <PredictionHistory />;

      case "Solar Sites":
        if (selectedSite !== null) {
          return (
            <SiteDetails
              siteId={selectedSite}
              onBack={() => setSelectedSite(null)}
            />
          );
        }

        return (
          <SolarSites
            onSelectSite={(siteId) => setSelectedSite(String(siteId))}
          />
        );

      default:
        return (
          <Overview setActivePage={navigateTo} />
        );
    }
  };

  return (
    <div className="app-shell">

      <Sidebar
        activePage={activePage}
        setActivePage={navigateTo}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      <main className="main-area">

        <Topbar
          activePage={
            selectedSite !== null && activePage === "Solar Sites"
              ? `Solar Site ${selectedSite}`
              : activePage
          }
          setMobileOpen={setMobileOpen}
        />

        <div className="page-content">
          {renderPage()}
        </div>

      </main>
    </div>
  );
}

