import React, { useEffect, useState, useMemo } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import { supabase } from "../supabase/config";
import AIStatusBadge from "../components/AIStatusBadge";
import "./Dashboard.css"; // Reuse dashboard styling

export default function MyPublicPortfolios() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();

  const [portfolios, setPortfolios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState("Latest");
  const [error, setError] = useState(null);

  // Fetch only public portfolios for the current user
  useEffect(() => {
    if (!user?.id) {
      setPortfolios([]);
      setLoading(false);
      return;
    }

    let mounted = true;
    const fetchPublicPortfolios = async () => {
      setLoading(true);
      setError(null);
      try {
        const { data, error: fetchErr } = await supabase
          .from("user_portfolios")
          .select("*")
          .eq("user_id", user.id)
          .eq("is_public", true)
          .order("created_at", { ascending: false });

        if (fetchErr) throw fetchErr;
        if (!mounted) return;

        // Transform portfolios to match project structure
        const transformedData = (data || []).map((portfolio) => ({
          id: portfolio.id,
          title: portfolio.data?.name || portfolio.data?.title || "Untitled Portfolio",
          description: portfolio.data?.description || portfolio.data?.bio || "",
          thumbnail: portfolio.data?.thumbnail || portfolio.data?.image || null,
          kudos: portfolio.kudos || 0,
          views: portfolio.views || 0,
          bookmarks: portfolio.bookmarks || 0,
          created_at: portfolio.created_at,
          updated_at: portfolio.updated_at,
          slug: portfolio.slug,
          template_id: portfolio.template_id,
          is_public: portfolio.is_public,
        }));

        setPortfolios(transformedData);
      } catch (err) {
        console.error("fetchPublicPortfolios error:", err);
        setError(err.message || "Failed to load public portfolios");
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchPublicPortfolios();

    // Subscribe to realtime updates
    const channel = supabase
      .channel(`public-portfolios-user-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "user_portfolios",
          filter: `user_id=eq.${user.id}`,
        },
        () => fetchPublicPortfolios()
      )
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, [user]);

  // Sort portfolios based on sortBy value
  const visiblePortfolios = useMemo(() => {
    if (!portfolios) return [];
    const arr = [...portfolios];

    switch (sortBy) {
      case "Most Viewed":
        return arr.sort((a, b) => (b.views || 0) - (a.views || 0));
      case "Most Liked":
        return arr.sort((a, b) => (b.kudos || 0) - (a.kudos || 0));
      case "A-Z":
        return arr.sort((a, b) => ("" + (a.title || "")).localeCompare(b.title || ""));
      case "Latest":
      default:
        return arr;
    }
  }, [portfolios, sortBy]);

  const shortDesc = (d) => {
    if (!d) return "";
    return d.length > 110 ? d.slice(0, 107) + "..." : d;
  };

  const openProject = (projectId) => {
    navigate(`/insights/${projectId}`);
  };

  return (
    <div className={`dashboard-wrap animate-fade-in page-container theme-${theme}`}>
      <div className="dashboard-header">
        <div className="dashboard-header-main">
          <h1 className="page-title">My Public Portfolios</h1>
          <AIStatusBadge showDetails={false} />
        </div>

        <div className="controls">
          <div className="control-item">
            <label className="sr-only" htmlFor="sortSelect">
              Sort
            </label>
            <select
              id="sortSelect"
              className="select-control"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option>Latest</option>
              <option>Most Viewed</option>
              <option>Most Liked</option>
              <option>A-Z</option>
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <section className="projects-grid" aria-live="polite">
          {Array.from({ length: 6 }).map((_, i) => (
            <article
              key={i}
              className="project-card card-small skeleton-card"
              aria-hidden="true"
            >
              <div className="card-body">
                <div className="card-media-placeholder skeleton-block" />
                <div className="skeleton-line short" />
                <div className="skeleton-line long" />
              </div>
            </article>
          ))}
        </section>
      ) : error ? (
        <div className="empty-state error">
          <p>Error: {error}</p>
          <button className="btn" onClick={() => window.location.reload()}>
            Retry
          </button>
        </div>
      ) : visiblePortfolios.length === 0 ? (
        <div className="empty-state">
          <h3>No public portfolios yet</h3>
          <p>
            Make your portfolios public in the Insights section to display them here.
          </p>
          <button className="btn btn-primary" onClick={() => navigate("/dashboard")}>
            Go to Dashboard
          </button>
        </div>
      ) : (
        <section className="projects-grid" aria-live="polite">
          {visiblePortfolios.map((portfolio, index) => (
            <motion.article
              layout
              key={portfolio.id}
              className={`project-card stagger-item ${
                portfolio.size === "large" ? "card-large" : "card-small"
              }`}
              aria-labelledby={`title-${portfolio.id}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.5,
                delay: index * 0.05,
                ease: [0.4, 0, 0.2, 1],
              }}
              whileHover={{ y: -8, scale: 1.02 }}
            >
              <div className="card-body">
                <h3 id={`title-${portfolio.id}`} className="project-title">
                  {portfolio.title}
                </h3>

                <div className="card-media-placeholder" aria-hidden="true">
                  {portfolio.thumbnail ? (
                    <img src={portfolio.thumbnail} alt={portfolio.title} />
                  ) : null}
                </div>

                <p className="project-desc">{shortDesc(portfolio.description)}</p>

                <div className="card-meta">
                  <div className="card-stats">
                    <span className="views-count">👁‍🗨 {portfolio.views ?? 0}</span>
                  </div>

                  <div className="card-actions">
                    <button
                      className="like-btn"
                      aria-label={`View kudos for ${portfolio.title}`}
                      disabled
                    >
                      <svg
                        className="heart-icon"
                        viewBox="0 0 24 24"
                        width="18"
                        height="18"
                        aria-hidden="true"
                      >
                        <path
                          d="M12 21s-7.5-4.5-9.5-6.5C-0.5 10.5 3 5 7.5 5c2.3 0 3.7 1.5 4.5 2.4C12.8 6.5 14.2 5 16.5 5 21 5 24.5 10.5 21.5 14.5 19.5 16.5 12 21 12 21z"
                          fill="currentColor"
                        />
                      </svg>
                      <span className="likes-count">{portfolio.kudos ?? 0}</span>
                    </button>

                    <button
                      className="link-insights"
                      onClick={() => openProject(portfolio.id)}
                      aria-label={`View insights for ${portfolio.title}`}
                      type="button"
                    >
                      View Insights
                    </button>
                  </div>
                </div>
              </div>
            </motion.article>
          ))}
        </section>
      )}
    </div>
  );
}
