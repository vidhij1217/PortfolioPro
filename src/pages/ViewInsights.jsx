import React, { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "../supabase/config";
import { useAuth } from "../contexts/AuthContext";
import "./ViewInsights.css";

export default function ViewInsights() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [visibilityOpen, setVisibilityOpen] = useState(false);
  const settingsRef = useRef(null);

  // local UI state
  const [isOwner, setIsOwner] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [liked, setLiked] = useState(false);
  const [processing, setProcessing] = useState(false);

  // Top rated among user's portfolios (if owner)
  const [topRated, setTopRated] = useState(null);

  useEffect(() => {
    // close popover on outside click (same as frontend)
    const onDoc = (e) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target)) {
        setVisibilityOpen(false);
      }
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  useEffect(() => {
    if (!id) return;
    let mounted = true;
    setLoading(true);
    setError(null);

    const fetchProject = async () => {
      try {
        const { data, error: fetchErr } = await supabase
          .from("edited_portfolios")
          .select(
            `
            id,
            user_id,
            views,
            kudos,
            bookmarks,
            downloads,
            is_public,
            slug,
            created_at,
            updated_at,
            data
          `,
          )
          .eq("id", id)
          .single();

        if (fetchErr) throw fetchErr;
        if (!mounted) return;

        setProject(data);
        setIsOwner(Boolean(user && user.id === data.user_id));
        // set local toggles based on data and current user
        setLiked(false); // we don't track per-user likes in this simple example
        setBookmarked(false);

        // attempt to detect if user has bookmarked (if table exists)
        if (user && data) {
          try {
            const { data: bmData, error: bmErr } = await supabase
              .from("user_bookmarks")
              .select("id")
              .eq("user_id", user.id)
              .eq("portfolio_id", id)
              .maybeSingle();
            if (!bmErr && bmData) setBookmarked(true);
          } catch (e) {
            // ignore if table doesn't exist
          }
        }

        // fetch top rated for this owner (if owner)
        if (user && user.id === data.user_id) {
          const { data: top, error: topErr } = await supabase
            .from("edited_portfolios")
            .select("id, user_id, kudos, views, data")
            .eq("user_id", user.id)
            .order("kudos", { ascending: false })
            .limit(1)
            .maybeSingle();

          if (!topErr && top) setTopRated(top);
        }

        if (data.is_public) {
          const shouldIncrement = true;
          if (shouldIncrement) {
            try {
              await supabase
                .from("edited_portfolios")
                .update({ views: (data.views || 0) + 1 })
                .eq("id", id);
              // update local state
              setProject((prev) =>
                prev ? { ...prev, views: (prev.views || 0) + 1 } : prev,
              );
            } catch (incErr) {
              // swallow but log
              console.error("Failed to increment views:", incErr);
            }
          }
        } else {
          // If project is private and viewer is not owner, block view
          if (!user || user.id !== data.user_id) {
            setError(
              "This project is private. Only the owner can view insights.",
            );
          }
        }
      } catch (err) {
        console.error("fetchProject error:", err);
        setError(err.message || "Failed to load project");
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchProject();
    return () => {
      mounted = false;
    };
  }, [id, user]);

  // Toggle visibility (only owner)
  // Confirmation modal state for visibility changes
  const [pendingVisibilityTarget, setPendingVisibilityTarget] = useState(null); // 'Public' | 'Private' | null
  const [showVisibilityConfirm, setShowVisibilityConfirm] = useState(false);

  // Open confirmation modal for target visibility
  const confirmToggleVisibility = (target) => {
    if (!project) return;
    if (!isOwner) {
      alert("Only the owner can change visibility.");
      return;
    }
    setPendingVisibilityTarget(target);
    setShowVisibilityConfirm(true);
  };

  // Apply the pending visibility change (called when user confirms)
  const applyPendingVisibility = async () => {
    if (!project || !pendingVisibilityTarget) return;
    const newVisibility = pendingVisibilityTarget === "Public";
    setProcessing(true);
    try {
      const { error: updErr } = await supabase
        .from("edited_portfolios")
        .update({ is_public: newVisibility })
        .eq("id", project.id);
      if (updErr) throw updErr;
      setProject((p) => ({ ...p, is_public: newVisibility }));
      setVisibilityOpen(false);
      setShowVisibilityConfirm(false);
      setPendingVisibilityTarget(null);
    } catch (err) {
      console.error("applyPendingVisibility error:", err);
      alert("Failed to update visibility: " + (err.message || err));
    } finally {
      setProcessing(false);
    }
  };

  // Toggle bookmark for current user (optimistic)
  const toggleBookmark = async () => {
    if (!user) {
      alert("Please log in to bookmark projects.");
      return;
    }
    if (!project) return;

    const newState = !bookmarked;
    setBookmarked(newState);
    setProject((p) => ({
      ...p,
      bookmarks: (p.bookmarks || 0) + (newState ? 1 : -1),
    }));

    try {
      if (newState) {
        // insert into user_bookmarks if table exists
        await supabase
          .from("user_bookmarks")
          .insert({ user_id: user.id, portfolio_id: project.id });
      } else {
        await supabase
          .from("user_bookmarks")
          .delete()
          .eq("user_id", user.id)
          .eq("portfolio_id", project.id);
      }
      // also update aggregate count on portfolio row
      await supabase
        .from("edited_portfolios")
        .update({ bookmarks: project.bookmarks })
        .eq("id", project.id);
    } catch (err) {
      console.error("toggleBookmark error:", err);
      // rollback optimistic
      setBookmarked(!newState);
      setProject((p) => ({
        ...p,
        bookmarks: (p.bookmarks || 0) + (newState ? -1 : 1),
      }));
      alert("Failed to update bookmark: " + (err.message || err));
    }
  };

  // Toggle like (kudos) - optimistic and tries to update portfolio kudos count
  const toggleLike = async () => {
    if (!user) {
      alert("Please log in to like projects.");
      return;
    }
    if (!project) return;
    const newState = !liked;
    setLiked(newState);
    setProject((p) => ({ ...p, kudos: (p.kudos || 0) + (newState ? 1 : -1) }));

    try {
      // Update aggregate kudos on portfolio
      await supabase
        .from("edited_portfolios")
        .update({ kudos: project.kudos })
        .eq("id", project.id);
      // Optionally record per-user likes in a 'portfolio_likes' table (not implemented if table missing)
      if (newState) {
        await supabase
          .from("portfolio_likes")
          .insert({ user_id: user.id, portfolio_id: project.id })
          .maybeSingle();
      } else {
        await supabase
          .from("portfolio_likes")
          .delete()
          .eq("user_id", user.id)
          .eq("portfolio_id", project.id);
      }
    } catch (err) {
      console.error("toggleLike error:", err);
      // rollback
      setLiked(!newState);
      setProject((p) => ({
        ...p,
        kudos: (p.kudos || 0) + (newState ? -1 : 1),
      }));
      // It's non-critical so we notify but don't block
      // alert("Failed to update like: " + (err.message || err));
    }
  };

  // Handle project deletion
  const handleDeleteProject = async () => {
    if (!isOwner || !project) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this project? This action cannot be undone.",
    );
    if (!confirmed) return;

    setProcessing(true);
    try {
      const { error: delErr } = await supabase
        .from("edited_portfolios")
        .delete()
        .eq("id", project.id);

      if (delErr) throw delErr;

      // Navigate to dashboard after successful deletion
      navigate("/dashboard", { replace: true });
    } catch (err) {
      console.error("Delete project error:", err);
      alert("Failed to delete project: " + (err.message || err));
    } finally {
      setProcessing(false);
    }
  };

  // Handle download action (increments downloads and optionally triggers a file fetch)
  const handleDownload = async () => {
    if (!project) return;
    // optimistic update
    setProject((p) => ({ ...p, downloads: (p.downloads || 0) + 1 }));
    try {
      await supabase
        .from("edited_portfolios")
        .update({ downloads: project.downloads })
        .eq("id", project.id);
    } catch (err) {
      console.error("download update failed:", err);
      setProject((p) => ({ ...p, downloads: (p.downloads || 0) - 1 }));
    }

    // If there's a download URL inside data, try to open it
    const downloadUrl = project?.data?.downloadUrl;
    if (downloadUrl) {
      // open in new tab (this will be blocked by some browsers if not a direct user gesture; but we're in a click handler so it's fine)
      window.open(downloadUrl, "_blank");
    } else {
      // fallback: maybe project has exported url in data.preview or slug route
      const fallback = project?.slug ? `/p/${project.slug}/download` : null;
      if (fallback) window.open(fallback, "_blank");
    }
  };

  if (loading) {
    return (
      <main className="insights-wrap animate-fade-in" aria-busy="true">
        <div className="insights-top">
          <h1 className="insights-title">Loading insights…</h1>
        </div>
        <section className="stats-row">
          <div className="stat-card">...</div>
        </section>
      </main>
    );
  }

  if (error) {
    return (
      <main
        className="insights-wrap animate-fade-in"
        aria-labelledby="insights-heading"
      >
        <div className="insights-top">
          <h1 id="insights-heading" className="insights-title">
            Your Insights
          </h1>
        </div>
        <div className="empty-state error">
          <p>{error}</p>
          <button className="btn" onClick={() => navigate(-1)}>
            Go back
          </button>
        </div>
      </main>
    );
  }

  if (!project) {
    return (
      <main
        className="insights-wrap animate-fade-in"
        aria-labelledby="insights-heading"
      >
        <div className="insights-top">
          <h1 id="insights-heading" className="insights-title">
            Your Insights
          </h1>
        </div>
        <div className="empty-state">
          <p>Project not found.</p>
          <button className="btn" onClick={() => navigate(-1)}>
            Go back
          </button>
        </div>
      </main>
    );
  }

  // If project is private and viewer is not owner -> deny
  if (!project.is_public && !isOwner) {
    return (
      <main
        className="insights-wrap animate-fade-in"
        aria-labelledby="insights-heading"
      >
        <div className="insights-top">
          <h1 id="insights-heading" className="insights-title">
            Your Insights
          </h1>
        </div>
        <div className="empty-state">
          <h3>This portfolio is private</h3>
          <p>Only the owner can see insights for this portfolio.</p>
          <button className="btn" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
      </main>
    );
  }

  return (
    <main
      className="insights-wrap animate-fade-in"
      aria-labelledby="insights-heading"
    >
      <div className="insights-top">
        <h1 id="insights-heading" className="insights-title">
          Your Insights
        </h1>

        <div className="settings-area" ref={settingsRef}>
          <button
            className={`settings-btn ${visibilityOpen ? "rotate" : ""}`}
            onClick={() => setVisibilityOpen((s) => !s)}
            aria-expanded={visibilityOpen}
            aria-haspopup="menu"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
              <path d="M19.14,12.94a7.14,7.14,0,0,0,0-1.88l2.11-1.65a.5.5,0,0,0,.11-.64l-2-3.46a.5.5,0,0,0-.61-.22l-2.49,1a7.11,7.11,0,0,0-1.62-.94L14.22,2.5A.5.5,0,0,0,13.73,2H10.27a.5.5,0,0,0-.49.5L9.24,5.15a7.11,7.11,0,0,0-1.62.94l-2.49-1a.5.5,0,0,0-.61.22l-2,3.46a.5.5,0,0,0,.11.64L4.76,11.06a7.14,7.14,0,0,0,0,1.88L2.63,14.59a.5.5,0,0,0-.11.64l2,3.46a.5.5,0,0,0,.61.22l2.49-1a7.11,7.11,0,0,0,1.62.94L9.78,21.5a.5.5,0,0,0,.49.5h3.46a.5.5,0,0,0,.49-.5l.53-2.65a7.11,7.11,0,0,0,1.62-.94l2.49,1a.5.5,0,0,0,.61-.22l2-3.46a.5.5,0,0,0-.11-.64Zm-7.14,2.56A3.5,3.5,0,1,1,15.5,12,3.5,3.5,0,0,1,12,15.5Z" />
            </svg>
          </button>

          {visibilityOpen && (
            <div
              id="visibility-popover"
              className="settings-popover"
              role="menu"
              aria-label="Visibility"
            >
              <button
                className={`pop-item ${project.is_public ? "active" : ""}`}
                onClick={() => confirmToggleVisibility("Public")}
                role="menuitem"
                disabled={!isOwner || processing}
              >
                <span className="pop-icon" aria-hidden>
                  <svg width="18" height="18" viewBox="0 0 24 24">
                    <path
                      d="M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16z"
                      fill="currentColor"
                      opacity="0.14"
                    />
                    <path
                      d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"
                      fill="currentColor"
                    />
                  </svg>
                </span>
                Public
              </button>

              <button
                className={`pop-item ${!project.is_public ? "active" : ""}`}
                onClick={() => confirmToggleVisibility("Private")}
                role="menuitem"
                disabled={!isOwner || processing}
              >
                <span className="pop-icon" aria-hidden>
                  <svg width="18" height="18" viewBox="0 0 24 24">
                    <path
                      d="M12 2L4 6v6c0 5 4 9 8 9s8-4 8-9V6l-8-4z"
                      fill="currentColor"
                      opacity="0.12"
                    />
                    <path
                      d="M12 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"
                      fill="currentColor"
                    />
                  </svg>
                </span>
                Private
              </button>
            </div>
          )}
        </div>
      </div>

      <section className="stats-row" aria-label="Key metrics">
        <div className="stat-card stat-views">
          <div className="stat-left">
            <div className="stat-title">Total Views</div>
            <div className="stat-value">
              {(project.views || 0).toLocaleString()}
            </div>
          </div>
          <div className="stat-icon" aria-hidden>
            <svg width="36" height="36" viewBox="0 0 24 24">
              <path
                d="M12 5c-7 0-11 7-11 7s4 7 11 7 11-7 11-7-4-7-11-7zm0 11a4 4 0 1 1 .001-8.001A4 4 0 0 1 12 16z"
                fill="currentColor"
              />
            </svg>
          </div>
        </div>

        <div className="stat-card stat-kudos">
          <div className="stat-left">
            <div className="stat-title">Kudos</div>
            <div className="stat-value">{project.kudos ?? 0}</div>
          </div>
          <div className="stat-icon" aria-hidden>
            <svg width="28" height="28" viewBox="0 0 24 24">
              <path
                d="M12 21s-7-4-9-7c-2-3 1-7 5-7 3 0 4 2 4 2s1-2 4-2c4 0 7 4 5 7-2 3-9 7-9 7z"
                fill="currentColor"
              />
            </svg>
          </div>
        </div>

        <div className="stat-card stat-bookmarks">
          <div className="stat-left">
            <div className="stat-title">Total Bookmarks</div>
            <div className="stat-value">{project.bookmarks ?? 0}</div>
          </div>
          <div className="stat-icon" aria-hidden>
            <svg width="28" height="28" viewBox="0 0 24 24">
              <path
                d="M6 2h9a1 1 0 0 1 1 1v18l-6-4-6 4V3a1 1 0 0 1 1-1z"
                fill="currentColor"
              />
            </svg>
          </div>
        </div>

        <div className="stat-card stat-downloads">
          <div className="stat-left">
            <div className="stat-title">Total Downloads</div>
            <div className="stat-value">{project.downloads ?? 0}</div>
          </div>
          <div className="stat-icon" aria-hidden>
            <svg width="28" height="28" viewBox="0 0 24 24">
              <path
                d="M12 3v10m0 0 4-4m-4 4-4-4"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
              <path d="M5 21h14v-2H5v2z" fill="currentColor" opacity="0.12" />
            </svg>
          </div>
        </div>
      </section>

      {/* Visibility confirmation modal (local to this page) */}
      {showVisibilityConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm visibility change"
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 4000,
          }}
        >
          <div
            style={{
              width: 420,
              maxWidth: "92%",
              background: "var(--bg-primary)",
              padding: 20,
              borderRadius: 8,
              boxShadow: "0 8px 24px rgba(0,0,0,0.2)",
            }}
          >
            <h3 style={{ marginTop: 0 }}>Confirm Visibility</h3>
            <p style={{ color: "var(--text-secondary)", marginBottom: 20 }}>
              {`Would you like to make your project ${
                pendingVisibilityTarget === "Public" ? "Public" : "Private"
              }?`}
            </p>

            <div
              style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}
            >
              <button
                onClick={() => {
                  setShowVisibilityConfirm(false);
                  setPendingVisibilityTarget(null);
                }}
                style={{
                  background: "white",
                  color: "var(--text-primary)",
                  border: "1px solid var(--border-color)",
                  padding: "8px 14px",
                  borderRadius: 6,
                }}
              >
                Cancel
              </button>

              <button
                onClick={applyPendingVisibility}
                disabled={processing}
                style={{
                  background: "#dc3545",
                  color: "white",
                  border: "1px solid #b52a3a",
                  padding: "8px 14px",
                  borderRadius: 6,
                }}
              >
                {`Set ${
                  pendingVisibilityTarget === "Public" ? "Public" : "Private"
                }`}
              </button>
            </div>
          </div>
        </div>
      )}

      <section className="top-rated" aria-labelledby="top-rated-heading">
        <h2 id="top-rated-heading" className="section-heading">
          Your Top Rated Portfolio
        </h2>

        {topRated ? (
          <article className="top-card">
            <div className="top-left">
              <div className="top-media" aria-hidden>
                {/* you may render a thumbnail if topRated.data?.thumbnail exists */}
                {topRated.data?.thumbnail ? (
                  <img
                    src={topRated.data.thumbnail}
                    alt={topRated.data.title || "Top project"}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      borderRadius: 8,
                    }}
                  />
                ) : null}
              </div>
            </div>

            <div className="top-right">
              <h3 className="top-title">
                {topRated?.data?.name || "Untitled"}
              </h3>
              <div className="top-sub">Top project • Top rated</div>
              <p className="top-desc">
                {topRated?.data?.description || "No description"}
              </p>

              <div className="top-meta">
                <div className="meta-item">
                  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
                    <path
                      d="M12 21s-7.5-4.5-9.5-6.5C-0.5 10.5 3 5 7.5 5c2.3 0 3.7 1.5 4.5 2.4C12.8 6.5 14.2 5 16.5 5 21 5 24.5 10.5 21.5 14.5 19.5 16.5 12 21 12 21z"
                      fill="currentColor"
                    />
                  </svg>
                  <span>{topRated.kudos ?? 0} Kudos</span>
                </div>

                <div className="meta-item">
                  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
                    <path
                      d="M12 5c-7 0-11 7-11 7s4 7 11 7 11-7 11-7-4-7-11-7zm0 11a4 4 0 1 1 .001-8.001A4 4 0 0 1 12 16z"
                      fill="currentColor"
                    />
                  </svg>
                  <span>{topRated.views ?? 0} Views</span>
                </div>

                <button
                  className="btn-insights"
                  onClick={() => navigate(`/insights/${topRated.id}`)}
                >
                  View full insights
                </button>
              </div>
            </div>
          </article>
        ) : (
          <div className="empty-state">
            <p>
              No top-rated project yet — create more projects to get insights.
            </p>
          </div>
        )}
      </section>

      {/* Extra action row for current project */}
      <section style={{ marginTop: 20 }}>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          {isOwner && (
            <div style={{ display: "flex", gap: 12 }}>
              <button
                className="btn"
                onClick={() => {
                  if (window.confirm("Open editor for this project?"))
                    navigate(`/editor/${project.id}`);
                }}
                style={{
                  marginTop: "1rem",
                  backgroundColor: "rgb(16 15 15 / 87%)",
                  borderColor: "#292525ff",
                  color: "white",
                }}
              >
                Edit Project
              </button>

              <button
                className="btn"
                onClick={handleDeleteProject}
                disabled={processing}
                style={{
                  marginTop: "1rem",
                  backgroundColor: "rgb(175 45 58 / 95%)",
                  borderColor: "#dc3545",
                  color: "white",
                }}
              >
                Delete Project
              </button>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
