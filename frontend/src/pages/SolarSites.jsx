
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  MapPin,
  PanelsTopLeft,
  Activity,
  Database,
  Sun,
  RefreshCw,
  CalendarDays,
  ChevronRight,
} from "lucide-react";

import "./SolarSites.css";

const API_URL = "http://127.0.0.1:8000";

export default function SolarSites({ onSelectSite }) {
  const [sites, setSites] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch historical solar sites
  const fetchSites = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/sites`);

      if (!response.ok) {
        throw new Error("Unable to retrieve solar sites.");
      }

      const data = await response.json();
      setSites(data.sites || []);

    } catch (err) {
      setError(err.message || "Backend connection failed.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSites();
  }, []);

  // Search sites by ID
  const filteredSites = useMemo(() => {
    return sites.filter((site) =>
      String(site.site).toLowerCase().includes(search.toLowerCase())
    );
  }, [sites, search]);

  // Total historical observations
  const totalObservations = sites.reduce(
    (sum, site) => sum + Number(site.observations || 0),
    0
  );

  // Open selected site details
  const handleSiteClick = (siteId) => {
    if (typeof onSelectSite === "function") {
      onSelectSite(String(siteId));
    } else {
      console.error("onSelectSite callback is missing.");
    }
  };

  return (
    <main className="sites-page">

      {/* PAGE HEADER */}
      <div className="sites-header">
        <div>
          <div className="sites-eyebrow">
            <Sun size={15} />
            SOLAR INTELLIGENCE
          </div>

          <h1>Solar Sites</h1>

          <p>
            Explore and manage historical solar installation data.
          </p>
        </div>

        <button
          className="sites-primary-btn"
          onClick={fetchSites}
          disabled={loading}
        >
          <RefreshCw
            size={16}
            className={loading ? "refresh-spinning" : ""}
          />
          Refresh Data
        </button>
      </div>

      {/* STATISTICS */}
      <section className="sites-stats">

        <div className="sites-stat-card">
          <div className="sites-stat-icon">
            <MapPin size={19} />
          </div>

          <span>Total Solar Sites</span>
          <strong>{sites.length}</strong>
          <small>Historical installations</small>
        </div>

        <div className="sites-stat-card">
          <div className="sites-stat-icon">
            <Database size={19} />
          </div>

          <span>Total Observations</span>
          <strong>{totalObservations.toLocaleString()}</strong>
          <small>Historical daily records</small>
        </div>

        <div className="sites-stat-card">
          <div className="sites-stat-icon">
            <Activity size={19} />
          </div>

          <span>Model Classes</span>
          <strong>09</strong>
          <small>Classification categories</small>
        </div>

      </section>

      {/* SITES TABLE */}
      <section className="sites-content">

        <div className="sites-section-heading">
          <div>
            <h2>Historical Sites</h2>
            <p>
              Solar installations available in the dataset.
            </p>
          </div>

          <span className="sites-count">
            {filteredSites.length} sites
          </span>
        </div>

        {/* SEARCH */}
        <div className="sites-toolbar">
          <div className="sites-search">
            <Search size={17} />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by site ID..."
            />
          </div>
        </div>

        {/* LOADING */}
        {loading ? (

          <div className="sites-empty">
            <RefreshCw size={25} />
            <h3>Loading solar sites...</h3>
            <p>
              Retrieving historical data from the backend.
            </p>
          </div>

        ) : error ? (

          <div className="sites-empty">
            <h3>Unable to load sites</h3>
            <p>{error}</p>

            <button
              className="sites-primary-btn"
              onClick={fetchSites}
            >
              Try Again
            </button>
          </div>

        ) : filteredSites.length === 0 ? (

          <div className="sites-empty">
            <PanelsTopLeft size={25} />
            <h3>No sites found</h3>
            <p>Try another site ID.</p>
          </div>

        ) : (

          <div className="sites-table-wrapper">
            <table className="sites-table">

              <thead>
                <tr>
                  <th>Site ID</th>
                  <th>Observations</th>
                  <th>First Recorded Date</th>
                  <th>Last Recorded Date</th>
                  <th></th>
                </tr>
              </thead>

              <tbody>
                {filteredSites.map((site) => (

                  <tr
                    key={site.site}
                    onClick={() => handleSiteClick(site.site)}
                    className="clickable-site-row"
                    title={`View details for Site ${site.site}`}
                  >

                    <td>
                      <div className="site-name">
                        <div className="site-avatar">
                          <Sun size={17} />
                        </div>

                        <strong>Site {site.site}</strong>
                      </div>
                    </td>

                    <td>
                      <span className="site-observations">
                        {Number(site.observations).toLocaleString()}
                      </span>
                    </td>

                    <td>
                      <span className="site-date">
                        <CalendarDays size={14} />
                        {site.first_date}
                      </span>
                    </td>

                    <td>
                      <span className="site-date">
                        <CalendarDays size={14} />
                        {site.last_date}
                      </span>
                    </td>

                    <td>
                      <ChevronRight
                        size={17}
                        className="site-row-arrow"
                      />
                    </td>

                  </tr>

                ))}
              </tbody>

            </table>
          </div>

        )}

      </section>

    </main>
  );
}
