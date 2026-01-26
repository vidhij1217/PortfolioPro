// import React, { useEffect, useState, useMemo } from "react";
// import { motion } from "framer-motion";
// import { useNavigate } from "react-router-dom";
// import { useAuth } from "../contexts/AuthContext";
// import { useTheme } from "../contexts/ThemeContext";
// import { supabase } from "../supabase/config";
// import AIStatusBadge from "../components/AIStatusBadge";
// import "./Dashboard.css"; // put file next to this component

// export default function Dashboard() {
//   const { user } = useAuth(); // from your AuthContext. :contentReference[oaicite:4]{index=4}
//   const { theme } = useTheme(); // uses your ThemeContext. :contentReference[oaicite:5]{index=5}
//   const navigate = useNavigate();

//   const [projects, setProjects] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [filter, setFilter] = useState("latest"); // latest, most_liked, most_viewed, a_z, all
//   const [error, setError] = useState(null);
//   const [deletingId, setDeletingId] = useState(null);

//   // fetch projects for current user
//   useEffect(() => {
//     if (!user?.id) {
//       setProjects([]);
//       setLoading(false);
//       return;
//     }

//     let mounted = true;
//     const fetchProjects = async () => {
//       setLoading(true);
//       setError(null);
//       try {
//         const { data, error } = await supabase
//           .from("user_portfolios")
//           .select("*")
//           .eq("user_id", user.id)
//           .order("created_at", { ascending: false });

//         if (error) throw error;
//         if (!mounted) return;
//         // Transform portfolios to match project structure
//         const transformedData = (data || []).map(portfolio => ({
//           id: portfolio.id,
//           title: portfolio.data?.name || portfolio.data?.title || "Untitled Portfolio",
//           description: portfolio.data?.description || portfolio.data?.bio || "",
//           thumbnail: portfolio.data?.thumbnail || portfolio.data?.image || null,
//           kudos: portfolio.data?.kudos || 0,
//           views: portfolio.data?.views || 0,
//           created_at: portfolio.created_at,
//           updated_at: portfolio.updated_at,
//           slug: portfolio.slug,
//           template_id: portfolio.template_id
//         }));
//         setProjects(transformedData);
//       } catch (err) {
//         console.error("fetchProjects error:", err);
//         setError(err.message || "Failed to load portfolios");
//       } finally {
//         if (mounted) setLoading(false);
//       }
//     };

//     fetchProjects();

//     // optional: subscribe to realtime updates for this user's portfolios
//     const channel = supabase
//       .channel(`portfolios-user-${user.id}`)
//       .on(
//         "postgres_changes",
//         { event: "*", schema: "public", table: "user_portfolios", filter: `user_id=eq.${user.id}` },
//         () => fetchProjects()
//       )
//       .subscribe();

//     return () => {
//       mounted = false;
//       supabase.removeChannel(channel);
//     };
//   }, [user]);

//   // derived sorted/filtered list
//   const visibleProjects = useMemo(() => {
//     if (!projects) return [];
//     const arr = [...projects];

//     switch (filter) {
//       case "most_liked":
//         return arr.sort((a, b) => (b.kudos || 0) - (a.kudos || 0));
//       case "most_viewed":
//         return arr.sort((a, b) => (b.views || 0) - (a.views || 0));
//       case "a_z":
//         return arr.sort((a, b) => ("" + (a.title || "")).localeCompare(b.title || ""));
//       case "all":
//         return arr; // Show all without sorting
//       case "latest":
//       default:
//         return arr.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
//     }
//   }, [projects, filter]);

//   // short description
//   const shortDesc = (d) => {
//     if (!d) return "";
//     return d.length > 110 ? d.slice(0, 107) + "..." : d;
//   };

//   const handleCreate = () => navigate("/templates");

//   const openProject = (projectId) => {
//     navigate(`/editor/${projectId}`);
//   };

//   const goToAI = () => navigate("/ask-ai");

//   const handleDelete = async (e, projectId) => {
//     e.stopPropagation();

//     if (!window.confirm("Are you sure you want to delete this portfolio? This action cannot be undone.")) {
//       return;
//     }

//     setDeletingId(projectId);
//     try {
//       // Verify user owns this portfolio
//       const { data: authData } = await supabase.auth.getUser();
//       if (!authData?.user) {
//         throw new Error("Not authenticated");
//       }

//       // Verify ownership before delete
//       const { data: portfolio, error: checkErr } = await supabase
//         .from("user_portfolios")
//         .select("user_id")
//         .eq("id", projectId)
//         .single();

//       if (checkErr || !portfolio) {
//         throw new Error("Portfolio not found");
//       }

//       if (portfolio.user_id !== authData.user.id) {
//         throw new Error("Unauthorized: You don't own this portfolio");
//       }

//       // Delete portfolio
//       const { error: deleteErr } = await supabase
//         .from("user_portfolios")
//         .delete()
//         .eq("id", projectId);

//       if (deleteErr) throw deleteErr;

//       // Remove from local state
//       setProjects((prev) => prev.filter((p) => p.id !== projectId));
//     } catch (err) {
//       console.error("Delete error:", err);
//       alert("Failed to delete portfolio: " + err.message);
//     } finally {
//       setDeletingId(null);
//     }
//   };

//   return (
//     <div className={`dashboard-page page-container theme-${theme}`}>
//       <motion.div
//         className="dashboard-top"
//         initial={{ opacity: 0, y: -20 }}
//         animate={{ opacity: 1, y: 0 }}
//         transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
//       >
//         <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
//         <motion.h2
//           className="dashboard-heading"
//           initial={{ opacity: 0, x: -20 }}
//           animate={{ opacity: 1, x: 0 }}
//           transition={{ duration: 0.6, delay: 0.1 }}
//         >
//           Your Projects
//         </motion.h2>
//           <AIStatusBadge showDetails={false} />
//         </div>

//         <motion.div
//           className="dashboard-top-controls"
//           initial={{ opacity: 0, x: 20 }}
//           animate={{ opacity: 1, x: 0 }}
//           transition={{ duration: 0.6, delay: 0.2 }}
//         >
//           <div className="filter-buttons">
//             <button
//               className={`filter-btn ${filter === "latest" ? "active" : ""}`}
//               onClick={() => setFilter("latest")}
//             >
//               Latest
//             </button>
//             <button
//               className={`filter-btn ${filter === "all" ? "active" : ""}`}
//               onClick={() => setFilter("all")}
//             >
//               All
//             </button>
//           </div>
//         </motion.div>
//       </motion.div>

//       {/* Loading / Error */}
//       {loading ? (
//         <div className="projects-grid">
//           {Array.from({ length: 6 }).map((_, i) => (
//             <div key={i} className="project-card skeleton">
//               <div className="thumb-skel" />
//               <div className="text-skel short" />
//               <div className="text-skel long" />
//             </div>
//           ))}
//         </div>
//       ) : error ? (
//         <div className="empty-state error">
//           <p>Error: {error}</p>
//           <button className="btn" onClick={() => window.location.reload()}>Retry</button>
//         </div>
//       ) : visibleProjects.length === 0 ? (
//         <motion.div
//           className="empty-state"
//           initial={{ opacity: 0, scale: 0.9 }}
//           animate={{ opacity: 1, scale: 1 }}
//           transition={{ duration: 0.5 }}
//         >
//           <motion.h3
//             initial={{ opacity: 0, y: 10 }}
//             animate={{ opacity: 1, y: 0 }}
//             transition={{ delay: 0.1 }}
//           >
//             No portfolios yet
//           </motion.h3>
//           <motion.p
//             initial={{ opacity: 0, y: 10 }}
//             animate={{ opacity: 1, y: 0 }}
//             transition={{ delay: 0.2 }}
//           >
//             Create your first portfolio to get started. Choose a template and customize it to showcase your work.
//           </motion.p>
//           <motion.button
//             className="btn btn-primary"
//             onClick={() => navigate("/templates")}
//             initial={{ opacity: 0, y: 10 }}
//             animate={{ opacity: 1, y: 0 }}
//             transition={{ delay: 0.3 }}
//             whileHover={{ scale: 1.05 }}
//             whileTap={{ scale: 0.95 }}
//           >
//             Browse Templates
//           </motion.button>
//         </motion.div>
//       ) : (
//         <motion.div
//           className="projects-grid"
//           initial={{ opacity: 0 }}
//           animate={{ opacity: 1 }}
//           transition={{ duration: 0.5 }}
//         >
//           {/* Create card first */}
//           <motion.div
//             className="project-card create-card"
//             initial={{ opacity: 0, scale: 0.9, rotate: -5 }}
//             animate={{ opacity: 1, scale: 1, rotate: 0 }}
//             transition={{ duration: 0.5, delay: 0.1 }}
//             whileHover={{ scale: 1.05, rotate: 2 }}
//             whileTap={{ scale: 0.98 }}
//             onClick={handleCreate}
//             role="button"
//             tabIndex={0}
//           >
//             <div className="create-inner">
//               <div className="plus">+</div>
//               <div>Create New Portfolio</div>
//             </div>
//           </motion.div>

//           {visibleProjects.map((p, index) => (
//             <motion.div
//               layout
//               key={p.id}
//               className="project-card"
//               initial={{ opacity: 0, y: 20 }}
//               animate={{ opacity: 1, y: 0 }}
//               transition={{
//                 duration: 0.5,
//                 delay: 0.1 + (index * 0.05),
//                 ease: [0.4, 0, 0.2, 1]
//               }}
//               whileHover={{ y: -8, scale: 1.02 }}
//               onClick={() => navigate(`/editor/${p.id}`)}
//             >
//               <div className="thumb">
//                 {p.thumbnail ? (
//                   <img src={p.thumbnail} alt={p.title} />
//                 ) : (
//                   <div className="thumb-fallback">
//                     <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
//                       <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
//                       <line x1="9" y1="3" x2="9" y2="21"/>
//                     </svg>
//                   </div>
//                 )}
//               </div>

//               <div className="card-body">
//                 <div className="card-header-row">
//                 <h4 className="project-title">{p.title || "Untitled"}</h4>
//                   <button
//                     className="delete-btn"
//                     onClick={(e) => handleDelete(e, p.id)}
//                     disabled={deletingId === p.id}
//                     title="Delete portfolio"
//                   >
//                     {deletingId === p.id ? (
//                       <motion.span
//                         animate={{ rotate: 360 }}
//                         transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
//                       >
//                         ⏳
//                       </motion.span>
//                     ) : (
//                       "🗑️"
//                     )}
//                   </button>
//                 </div>
//                 <p className="project-desc">{shortDesc(p.description)}</p>

//                 <div className="card-footer">
//                   <div className="kudos">
//                     <span className="heart">❤️</span>
//                     <span className="count">{p.kudos ?? 0}</span>
//                   </div>
//                   <button
//                     className="link-btn"
//                     onClick={(e) => {
//                       e.stopPropagation();
//                       openProject(p.id);
//                     }}
//                   >
//                     View →
//                   </button>
//                 </div>
//               </div>
//             </motion.div>
//           ))}
//         </motion.div>
//       )}

//       {/* Floating AI Help */}
//       <button className="ai-fab" onClick={goToAI} aria-label="Ask AI">
//         💬
//       </button>
//     </div>
//   );
// }

import React, { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import { supabase } from "../supabase/config";
import AIStatusBadge from "../components/AIStatusBadge";
import "./Dashboard.css";
const SUPABASE_URL = "https://bxlvmwnuqghcyoddnlsf.supabase.co";

export default function Dashboard() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState("Latest");
  const [filterBy, setFilterBy] = useState("All");
  const [error, setError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // fetch projects for current user (backend logic preserved)
  useEffect(() => {
    if (!user?.id) {
      setProjects([]);
      setLoading(false);
      return;
    }

    let mounted = true;

    const fetchProjects = async () => {
      setLoading(true);
      setError(null);

      try {
        // 1️⃣ Fetch user portfolios
        const { data: portfolios, error } = await supabase
          .from("edited_portfolios")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });

        if (error) throw error;

        // 2️⃣ Fetch templates
        const { data: templates, error: tplError } = await supabase
          .from("portfolio_templates")
          .select("id, preview_url");

        if (tplError) throw tplError;

        // 3️⃣ Build templateId → preview_url map
        const templatePreviewMap = {};
        (templates || []).forEach((tpl) => {
          templatePreviewMap[tpl.id] = tpl.preview_url;
        });

        // 🔍 OPTIONAL DEBUG (keep for now)
        console.log("Template preview map:", templatePreviewMap);

        // 4️⃣ Transform portfolios
        const transformedData = (portfolios || []).map((portfolio) => ({
          id: portfolio.id,

          // ✅ FIXED: project metadata comes from column
          title: portfolio.title || "Untitled Portfolio",

          description: portfolio.data?.description || portfolio.data?.bio || "",

          thumbnail:
            portfolio.data?.thumbnail ||
            portfolio.data?.image ||
            templatePreviewMap[portfolio.template_id] ||
            null,

          // ✅ FIXED: analytics from columns
          kudos: portfolio.kudos ?? 0,
          likes: portfolio.kudos ?? 0,
          views: portfolio.views ?? 0,

          category: portfolio.data?.category || "Tech",

          created_at: portfolio.created_at,
          updated_at: portfolio.updated_at,

          slug: portfolio.slug,
          template_id: portfolio.template_id,

          liked: false,
        }));

        // 🔍 OPTIONAL DEBUG (VERY IMPORTANT)
        console.log(
          "Resolved thumbnails:",
          transformedData.map((p) => ({
            id: p.id,
            template_id: p.template_id,
            thumbnail: p.thumbnail,
          })),
        );

        setProjects(transformedData);
      } catch (err) {
        console.error("fetchProjects error:", err);
        setError(err.message || "Failed to load portfolios");
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchProjects();

    const channel = supabase
      .channel(`portfolios-user-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "edited_portfolios",
          filter: `user_id=eq.${user.id}`,
        },
        () => fetchProjects(),
      )
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, [user]);

  // local like toggle (purely UI, no backend change)
  const toggleLike = (id) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              liked: !p.liked,
              likes: p.liked ? (p.likes || 0) - 1 : (p.likes || 0) + 1,
            }
          : p,
      ),
    );
  };

  // short description helper
  const shortDesc = (d) => {
    if (!d) return "";
    return d.length > 110 ? d.slice(0, 107) + "..." : d;
  };

  const handleCreate = () => navigate("/templates");
  const openProject = (projectId) => navigate(`/editor/${projectId}`);
  const goToAI = () => navigate("/ask-ai");

  const handleDelete = async (e, projectId) => {
    e.stopPropagation();

    if (
      !window.confirm(
        "Are you sure you want to delete this portfolio? This action cannot be undone.",
      )
    ) {
      return;
    }

    setDeletingId(projectId);
    try {
      const { data: authData } = await supabase.auth.getUser();
      if (!authData?.user) {
        throw new Error("Not authenticated");
      }

      const { data: portfolio, error: checkErr } = await supabase
        .from("edited_portfolios")
        .select("user_id")
        .eq("id", projectId)
        .single();

      if (checkErr || !portfolio) {
        throw new Error("Portfolio not found");
      }

      if (portfolio.user_id !== authData.user.id) {
        throw new Error("Unauthorized: You don't own this portfolio");
      }

      const { error: deleteErr } = await supabase
        .from("edited_portfolios")
        .delete()
        .eq("id", projectId);

      if (deleteErr) throw deleteErr;

      setProjects((prev) => prev.filter((p) => p.id !== projectId));
    } catch (err) {
      console.error("Delete error:", err);
      alert("Failed to delete portfolio: " + err.message);
    } finally {
      setDeletingId(null);
    }
  };

  // Derived sorted & filtered list (frontend UX, using backend data)
  const visibleProjects = useMemo(() => {
    let list = [...projects];

    // Filter by category if present
    if (filterBy !== "All") {
      list = list.filter((p) => p.category === filterBy);
    }

    // Sort
    switch (sortBy) {
      case "Most Viewed":
        list.sort((a, b) => (b.views || 0) - (a.views || 0));
        break;
      case "Most Liked":
        list.sort((a, b) => (b.likes || 0) - (a.likes || 0));
        break;
      case "A-Z":
        list.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
        break;
      default: // "Latest" – by created_at desc
        list.sort(
          (a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0),
        );
        break;
    }

    return list;
  }, [projects, sortBy, filterBy]);

  return (
    <div
      className={`dashboard-wrap animate-fade-in page-container theme-${theme}`}
    >
      <div className="dashboard-header">
        <div className="dashboard-header-main">
          <h1 className="page-title">Your Projects</h1>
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

          <div className="control-item">
            <label className="sr-only" htmlFor="filterSelect">
              Filter
            </label>
            <select
              id="filterSelect"
              className="select-control"
              value={filterBy}
              onChange={(e) => setFilterBy(e.target.value)}
            >
              <option value="All">All</option>
              <option value="Tech">Tech</option>
              <option value="Design">Design</option>
              <option value="Business">Business</option>
              <option value="Photography">Photography</option>
              <option value="Sound">Sound</option>
            </select>
          </div>
        </div>
      </div>

      {/* Loading / Error / Empty / Grid states with frontend layout */}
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
      ) : visibleProjects.length === 0 ? (
        <div className="empty-state">
          <h3>No portfolios yet</h3>
          <p>
            Create your first portfolio to get started. Choose a template and
            customize it to showcase your work.
          </p>
          <button className="btn btn-primary" onClick={handleCreate}>
            Browse Templates
          </button>
        </div>
      ) : (
        <section className="projects-grid" aria-live="polite">
          {visibleProjects.map((p) => (
            <article
              key={p.id}
              className={`project-card stagger-item ${
                p.size === "large" ? "card-large" : "card-small"
              }`}
              aria-labelledby={`title-${p.id}`}
            >
              <div className="card-body">
                <h3 id={`title-${p.id}`} className="project-title">
                  {p.title}
                </h3>

                <div className="card-media-placeholder" aria-hidden="true">
                  {p.thumbnail ? <img src={p.thumbnail} alt={p.title} /> : null}
                </div>

                <p className="project-desc">{shortDesc(p.description)}</p>

                <div className="card-meta">
                  <div className="card-stats">
                    <span className="views-count">👁‍🗨 {p.views ?? 0}</span>
                  </div>

                  <div className="card-actions">
                    <button
                      className={`like-btn ${p.liked ? "liked" : ""}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleLike(p.id);
                      }}
                      aria-pressed={p.liked ? "true" : "false"}
                      aria-label={`Like ${p.title}`}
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
                      <span className="likes-count">{p.likes ?? 0}</span>
                    </button>

                    <button
                      className="link-insights"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        navigate(`/insights/${p.id}`);
                      }}
                      aria-label={`Open insights for ${p.title}`}
                      type="button"
                    >
                      View Insights
                    </button>

                    {/* Optional: small delete icon - kept as before */}
                    {/* <button
                      className="btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(e, p.id);
                      }}
                      type="button"
                    >
                      Delete
                    </button> */}
                  </div>
                </div>
              </div>
            </article>
          ))}

          {/* Dotted Add Card */}
          <article
            className="project-card add-card"
            onClick={handleCreate}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") handleCreate();
            }}
            aria-label="Add new project"
          >
            <div className="add-inner">
              <div className="plus">+</div>
              <div className="add-text">Create Project</div>
            </div>
          </article>
        </section>
      )}

      {/* Floating Ask AI button (frontend style, backend route) */}
      <button className="chatbot-btn" onClick={goToAI} aria-label="Open Ask AI">
        <span className="chat-icon">💬</span>
      </button>
    </div>
  );
}
