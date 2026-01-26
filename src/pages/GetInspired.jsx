// // src/pages/GetInspired.jsx
// import React, { useEffect, useState, useMemo } from "react";
// import { motion } from "framer-motion";
// import { Link } from "react-router-dom";
// import { supabase } from "../supabase/config";
// import { loadTemplateFromRemote } from "../utils/templateLoader";
// import "./GetInspired.css";

// export default function GetInspired() {
//   const [portfolios, setPortfolios] = useState([]);
//   const [templatesCache, setTemplatesCache] = useState({}); // { templateId: { previewUrl, config } }
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState(null);

//   // Adjust this if you want to filter only published portfolios
//   const PUBLIC_FILTER = true; // set to false to fetch all

//   useEffect(() => {
//     let mounted = true;
//     async function fetchPortfolios() {
//       setLoading(true);
//       setError(null);

//       try {
//         // Basic fetch: adjust .select(...) according to your DB FK setup
//         // We fetch the core columns and limit to 48 most recent portfolios
//         const { data, error: fetchErr } = await supabase
//           .from("user_portfolios")
//           .select("id, user_id, slug, template_id, data, created_at")
//           .order("created_at", { ascending: false })
//           .limit(48);

//         if (fetchErr) throw fetchErr;
//         if (!mounted) return;

//         // Optionally filter on a public flag in the client if required:
//         const list = Array.isArray(data) ? data : [];

//         // If you have an is_public column, uncomment this:
//         // const list = data.filter(p => p.is_public);

//         setPortfolios(list);

//         // load templates for all unique template_ids (cache them)
//         const uniqueTplIds = Array.from(
//           new Set(list.map((p) => p.template_id).filter(Boolean))
//         );

//         // avoid re-loading ones already in cache
//         const toLoad = uniqueTplIds.filter((id) => !templatesCache[id]);

//         if (toLoad.length) {
//           const loaded = {};
//           await Promise.all(
//             toLoad.map(async (tplId) => {
//               try {
//                 // Load template record from Supabase
//                 const { data: tplRow, error: tplErr } = await supabase
//                   .from("portfolio_templates")
//                   .select("*")
//                   .eq("id", tplId)
//                   .single();

//                 if (tplErr || !tplRow) {
//                   throw new Error("Template record not found");
//                 }

//                 // Load template component
//                 const tpl = await loadTemplateFromRemote(tplRow);
//                 if (tpl) {
//                   loaded[tplId] = {
//                     previewUrl:
//                       tpl.previewUrl ||
//                       tplRow.preview_url ||
//                       `/templates/${tplId}/preview.webp`,
//                     config: tpl.config || {},
//                     name: tpl.config?.name || tplRow.name || tplId,
//                     category:
//                       tpl.config?.category || tplRow.category || "Unknown",
//                   };
//                 } else {
//                   // fallback preview
//                   loaded[tplId] = {
//                     previewUrl:
//                       tplRow.preview_url || `/templates/${tplId}/preview.webp`,
//                     config: null,
//                     name: tplRow.name || tplId,
//                     category: tplRow.category || "Unknown",
//                   };
//                 }
//               } catch (e) {
//                 console.warn("Failed to load template", tplId, e);
//                 // Try to get at least the template record for preview
//                 try {
//                   const { data: tplRow } = await supabase
//                     .from("portfolio_templates")
//                     .select("name, category, preview_url")
//                     .eq("id", tplId)
//                     .single();

//                   loaded[tplId] = {
//                     previewUrl:
//                       tplRow?.preview_url || `/templates/${tplId}/preview.webp`,
//                     config: null,
//                     name: tplRow?.name || tplId,
//                     category: tplRow?.category || "Unknown",
//                   };
//                 } catch {
//                   loaded[tplId] = {
//                     previewUrl: `/templates/${tplId}/preview.webp`,
//                     config: null,
//                     name: tplId,
//                     category: "Unknown",
//                   };
//                 }
//               }
//             })
//           );

//           if (mounted) {
//             setTemplatesCache((prev) => ({ ...prev, ...loaded }));
//           }
//         }
//       } catch (err) {
//         console.error("GetInspired: failed to fetch portfolios", err);
//         if (mounted) setError("Failed to load portfolios.");
//       } finally {
//         if (mounted) setLoading(false);
//       }
//     }

//     fetchPortfolios();
//     return () => {
//       mounted = false;
//     };
//   }, []); // run once

//   // Helper: determine preview image for a portfolio
//   const previewFor = (p) => {
//     const tpl = templatesCache[p.template_id];
//     if (tpl?.previewUrl) return tpl.previewUrl;
//     // fallback to hero background
//     const heroBg = p?.data?.hero?.background_image;
//     if (heroBg) return heroBg;
//     // fallback to first project image
//     const projectImg =
//       Array.isArray(p?.data?.projects) && p.data.projects[0]?.image;
//     if (projectImg) return projectImg;
//     // last resort placeholder
//     return "/templates/placeholder-preview.png";
//   };

//   // Rendering helpers
//   if (loading) {
//     return (
//       <div className="get-inspired-page">
//         <div className="container py-5 text-center">
//           <h2>Loading portfolios…</h2>
//         </div>
//       </div>
//     );
//   }

//   if (error) {
//     return (
//       <div className="get-inspired-page">
//         <div className="container py-5 text-center">
//           <h2>{error}</h2>
//           <p style={{ color: "#666" }}>Try refreshing the page.</p>
//         </div>
//       </div>
//     );
//   }

//   if (!portfolios.length) {
//     return (
//       <div className="get-inspired-page">
//         <div className="container py-5 text-center">
//           <h2>No public portfolios yet</h2>
//           <p className="text-muted">
//             Once users publish, they will appear here.
//           </p>
//         </div>
//       </div>
//     );
//   }

//   return (
//     <div className="get-inspired-page">
//       <div className="container py-5">
//         <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
//           <div>
//             <h1 className="getinspired-title">Get Inspired</h1>
//             <p className="getinspired-subtitle mb-0">
//               Browse public portfolios from talented creators.
//             </p>
//           </div>
//         </div>

//         <div className="row g-4">
//           {portfolios.map((p, i) => {
//             const preview = previewFor(p);
//             const tpl = templatesCache[p.template_id] || {};
//             const title =
//               p?.data?.hero?.title || `Portfolio — ${p.slug || p.id}`;
//             const madeBy = p?.data?.meta?.author_name || p.user_id || "Creator";

//             return (
//               <motion.div
//                 key={p.id}
//                 className="col-lg-4 col-md-6"
//                 initial={{ opacity: 0, y: 30 }}
//                 animate={{ opacity: 1, y: 0 }}
//                 transition={{ delay: i * 0.06 }}
//               >
//                 <div className="portfolio-card h-100">
//                   <div className="portfolio-header d-flex justify-content-between align-items-center">
//                     <h5 className="portfolio-name">{title}</h5>
//                     <div className="portfolio-actions">
//                       <span className="me-3 text-accent">
//                         <i className="bi bi-folder-fill me-1"></i>
//                         {tpl.category || "—"}
//                       </span>
//                     </div>
//                   </div>

//                   <div style={{ margin: "12px 0" }}>
//                     <Link to={`/p/${p.slug || p.id}`}>
//                       <img
//                         src={preview}
//                         alt={title}
//                         style={{
//                           width: "100%",
//                           height: 180,
//                           objectFit: "cover",
//                           borderRadius: 12,
//                         }}
//                       />
//                     </Link>
//                   </div>

//                   <p className="portfolio-description my-3">
//                     {p?.data?.about?.heading
//                       ? p?.data?.about?.heading
//                       : p?.data?.about?.content?.slice?.(0, 140) || ""}
//                   </p>

//                   <div className="portfolio-footer d-flex justify-content-between align-items-center">
//                     <span className="portfolio-madeby">
//                       Made by <strong>{madeBy}</strong>
//                     </span>
//                     <span className="portfolio-date">
//                       {new Date(p.created_at).toLocaleDateString()}
//                     </span>
//                   </div>
//                 </div>
//               </motion.div>
//             );
//           })}
//         </div>
//       </div>
//     </div>
//   );
// }

// Updated GetInspired.jsx
// Merged frontend layout/UX from GetInspired_frontend.jsx with backend data-fetching from GetInspired.jsx
// Sources: :contentReference[oaicite:0]{index=0} :contentReference[oaicite:1]{index=1}

// Updated GetInspired.jsx — fixes: preview image, made-by resolution, like handler robustness
import React, { useEffect, useState, useMemo, useRef } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { supabase } from "../supabase/config";
import { loadTemplate } from "../utils/templateLoader";
import "bootstrap-icons/font/bootstrap-icons.css";
import "./GetInspired.css";

const userId = "00000000-0000-0000-0000-000000000001";

const trimText = (text, max = 180) => {
  if (typeof text !== "string") return "";
  const clean = text.replace(/<[^>]*>/g, "").trim();
  return clean.length > max ? clean.slice(0, max) + "…" : clean;
};

const shortId = (id) => String(id || "").slice(0, 8);

export default function GetInspired() {
  const [portfolios, setPortfolios] = useState([]); // raw DB rows
  const [templatesCache, setTemplatesCache] = useState({}); // { templateId: { previewUrl, config, name, category } }
  const [profilesMap, setProfilesMap] = useState({}); // user_id => profile object
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // UI state
  const [liked, setLiked] = useState({}); // map portfolioId -> bool (persisted in localStorage)
  const [bookmarked, setBookmarked] = useState({}); // map portfolioId -> bool (frontend only)
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOption, setSortOption] = useState("None");
  const [filterDomain, setFilterDomain] = useState("All");

  const [openComments, setOpenComments] = useState(null);
  const [commentsMap, setCommentsMap] = useState({});
  const [commentInput, setCommentInput] = useState({});
  const [commentLoading, setCommentLoading] = useState({});
  const [commentBoxVisible, setCommentBoxVisible] = useState({});
  const [toastVisible, setToastVisible] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function fetchPortfolios() {
      setLoading(true);
      setError(null);

      try {
        // Load liked portfolios from localStorage
        const { data, error } = await supabase
          .from("user_portfolios")
          .select("id, user_id, slug, template_id, data, created_at, kudos")
          .order("created_at", { ascending: false })
          .limit(48);

        if (error) {
          console.error("Supabase fetch error (first attempt):", error);
          // fallback attempt
          const { data: fbData, error: fbErr } = await supabase
            .from("user_portfolios")
            .select("id, user_id, data, created_at")
            .limit(48);

          if (fbErr) {
            console.error("Supabase fallback fetch error:", fbErr);
            throw fbErr;
          }
          if (!mounted) return;
          setPortfolios(Array.isArray(fbData) ? fbData : []);
          // continue to fetch profiles & templates below
        } else {
          if (!mounted) return;
          setPortfolios(Array.isArray(data) ? data : []);
        }

        const portfolioIds = data.map((r) => r.id);
        fetchUserLikes(portfolioIds);

        // collect unique user ids and template ids to load additional info
        // use the current portfolios state (we just set it)
        const rows = Array.isArray(data) ? data : [];
        const uniqueUserIds = Array.from(
          new Set(rows.map((r) => r.user_id).filter(Boolean)),
        );
        const uniqueTplIds = Array.from(
          new Set(rows.map((r) => r.template_id).filter(Boolean)),
        );

        // fetch profiles for these users (if not already cached)
        const toLoadProfiles = uniqueUserIds.filter((id) => !profilesMap[id]);
        if (toLoadProfiles.length) {
          try {
            const { data: profiles, error: profilesErr } = await supabase
              .from("profiles")
              .select("id, full_name, display_name, username, avatar_url")
              .in("id", toLoadProfiles);

            if (!profilesErr && Array.isArray(profiles)) {
              const map = {};
              profiles.forEach((p) => {
                map[p.id] = p;
              });
              if (mounted) setProfilesMap((prev) => ({ ...prev, ...map }));
            } else {
              // if no profiles table, that's okay — we will show fallback user id
              console.warn(
                "No profiles table or error fetching profiles",
                profilesErr,
              );
            }
          } catch (ppErr) {
            console.warn("Profiles fetch failed:", ppErr);
          }
        }

        // load templates for unique template_ids (cache them)
        const toLoadTpls = uniqueTplIds.filter((id) => !templatesCache[id]);
        if (toLoadTpls.length) {
          const loaded = {};
          await Promise.all(
            toLoadTpls.map(async (tplId) => {
              try {
                const { data: tplRow, error: tplErr } = await supabase
                  .from("portfolio_templates")
                  .select("id, name, category, preview_url, source_url")
                  .eq("id", tplId)
                  .single();

                if (tplErr || !tplRow) {
                  throw tplErr || new Error("Template record not found");
                }

                // attempt to load remote template assets if helper exists
                let tpl = null;
                try {
                  tpl = await loadTemplate(tplRow);
                } catch (e) {
                  // ignore
                  tpl = null;
                }

                loaded[tplId] = {
                  previewUrl:
                    tpl?.previewUrl ||
                    tplRow.preview_url ||
                    tplRow.source_url ||
                    `/templates/${tplId}/preview.webp`,
                  config: tpl?.config || null,
                  name: tplRow.name || tplId,
                  category: tplRow.category || "Unknown",
                };
              } catch (e) {
                console.warn("Failed to load template", tplId, e);
                loaded[tplId] = {
                  previewUrl: `/templates/${tplId}/preview.webp`,
                  config: null,
                  name: tplId,
                  category: "Unknown",
                };
              }
            }),
          );

          if (mounted) setTemplatesCache((prev) => ({ ...prev, ...loaded }));
        }
      } catch (err) {
        console.error("GetInspired fetch failed:", err);
        if (mounted)
          setError("Failed to load portfolios. Check console for DB error.");
      } finally {
        if (mounted) setLoading(false);
      }
    }

    fetchPortfolios();

    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // run once

  // Helper: determine preview image for a portfolio (robust fallbacks)
  const previewFor = (p) => {
    if (!p) return "/templates/placeholder-preview.png";

    // 1) template preview
    const tpl = templatesCache[p.template_id];
    if (tpl?.previewUrl) return tpl.previewUrl;

    // 2) data.preview_url or data.thumbnail
    const dataPreview = p?.data?.preview_url || p?.data?.thumbnail;
    if (dataPreview) return dataPreview;

    // 3) hero background or hero image
    const heroBg = p?.data?.hero?.background_image || p?.data?.hero?.image;
    if (heroBg) return heroBg;

    // 4) projects first image
    const projectImg =
      Array.isArray(p?.data?.projects) &&
      p.data.projects.length &&
      p.data.projects[0].image;
    if (projectImg) return projectImg;

    // 5) fallback placeholder
    return "/templates/placeholder-preview.png";
  };

  // Helper: Get Inspired cover image (template-based, using slug)
  const coverImageFor = (p) => {
    if (!p?.slug) return null;

    const path = `${p.slug}/Home.png`;

    const { data } = supabase.storage
      .from("get-inspired-covers")
      .getPublicUrl(path);

    return data?.publicUrl || null;
  };

  // Helper: get a friendly 'Made by' text using profilesMap
  const madeByFor = (p) => {
    // 1️⃣ hero.name — highest priority
    const heroName = p?.data?.hero?.name;
    if (heroName) return heroName;

    // 2️⃣ profiles table
    const profile = profilesMap[p.user_id];
    if (profile) {
      return (
        profile.display_name ||
        profile.full_name ||
        profile.username ||
        shortId(p.user_id)
      );
    }

    // 3️⃣ final fallback
    return shortId(p.user_id);
  };

  // Fetch which portfolios the current user has liked (Phase 4)
  const fetchUserLikes = async (portfolioIds) => {
    if (!portfolioIds?.length) return;

    const { data, error } = await supabase
      .from("portfolio_likes")
      .select("portfolio_id")
      .eq("user_id", userId)
      .in("portfolio_id", portfolioIds);

    if (!error && Array.isArray(data)) {
      const map = {};
      data.forEach((l) => {
        map[l.portfolio_id] = true;
      });
      setLiked(map);
    }
  };

  // Like handler: robust functional updates, stop propagation, debounce per-item
  const handleLike = async (e, portfolioId) => {
    if (e?.stopPropagation) e.stopPropagation();

    const isLiked = !!liked[portfolioId];
    const portfolio = portfolios.find((p) => p.id === portfolioId);
    const currentKudos = Number(portfolio?.kudos ?? 0);

    // 1️⃣ Optimistic UI
    setLiked((p) => ({ ...p, [portfolioId]: !isLiked }));
    setPortfolios((p) =>
      p.map((it) =>
        it.id === portfolioId
          ? { ...it, kudos: currentKudos + (isLiked ? -1 : 1) }
          : it,
      ),
    );

    if (!isLiked) {
      // LIKE
      const { error: likeErr } = await supabase.from("portfolio_likes").insert({
        portfolio_id: portfolioId,
        user_id: userId,
      });

      if (likeErr) {
        console.error("Like insert failed:", likeErr);
        return;
      }

      await supabase
        .from("user_portfolios")
        .update({ kudos: currentKudos + 1 })
        .eq("id", portfolioId);
    } else {
      // UNLIKE
      const { error: delErr } = await supabase
        .from("portfolio_likes")
        .delete()
        .eq("portfolio_id", portfolioId)
        .eq("user_id", userId);

      if (delErr) {
        console.error("Like delete failed:", delErr);
        return;
      }

      await supabase
        .from("user_portfolios")
        .update({ kudos: Math.max(0, currentKudos - 1) })
        .eq("id", portfolioId);
    }
  };

  const fetchComments = async (portfolioId) => {
    if (commentsMap[portfolioId]) return;

    setCommentLoading((p) => ({ ...p, [portfolioId]: true }));

    const { data, error } = await supabase
      .from("portfolio_comments")
      .select("id, author_name, content, created_at")
      .eq("portfolio_id", portfolioId)
      .order("created_at", { ascending: true });

    if (!error) {
      setCommentsMap((p) => ({
        ...p,
        [portfolioId]: data || [],
      }));
    }

    setCommentLoading((p) => ({ ...p, [portfolioId]: false }));
  };

  const submitComment = async (portfolioId) => {
    const text = (commentInput[portfolioId] || "").trim();
    if (!text) return;

    setCommentLoading((p) => ({ ...p, [portfolioId]: true }));

    const payload = {
      portfolio_id: portfolioId,
      author_name: "Anonymous", // Phase 3
      content: text,
    };

    const { data, error } = await supabase
      .from("portfolio_comments")
      .insert(payload)
      .select()
      .single();

    if (!error && data) {
      setCommentsMap((p) => ({
        ...p,
        [portfolioId]: [...(p[portfolioId] || []), data],
      }));

      setCommentInput((p) => ({ ...p, [portfolioId]: "" }));
      // hide the entire comment section after successful post
      setOpenComments(null);
      setCommentBoxVisible((p) => ({ ...p, [portfolioId]: false }));
      // show toast notification
      setToastVisible(true);
      setTimeout(() => setToastVisible(false), 3000);
    }

    setCommentLoading((p) => ({ ...p, [portfolioId]: false }));
  };

  const handleBookmark = (e, id) => {
    if (e && typeof e.stopPropagation === "function") e.stopPropagation();
    setBookmarked((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleDownload = (e, id) => {
    if (e && typeof e.stopPropagation === "function") e.stopPropagation();
    const p = portfolios.find((x) => x.id === id);
    const url = p?.data?.downloadUrl || p?.data?.preview_url || previewFor(p);
    if (url) window.open(url, "_blank");
    setPortfolios((prev) =>
      prev.map((it) =>
        it.id === id ? { ...it, downloads: Number(it.downloads || 0) + 1 } : it,
      ),
    );
  };

  // derive lightweight items for UI
  const deriveItem = (p) => {
    // 🔹 TITLE (STRICT)
    const title = p?.data?.hero?.title || "Untitled Portfolio";

    // 🔹 ABOUT
    const aboutHeading = p?.data?.about?.heading || "About Me";
    const aboutContent = trimText(p?.data?.about?.content, 180);

    // 🔹 META
    const kudos = Number(p?.kudos ?? 0);
    const madeBy = madeByFor(p);
    const date = p?.created_at
      ? new Date(p.created_at).toLocaleDateString()
      : "";

    const preview = coverImageFor(p) || previewFor(p);

    return {
      id: p.id,
      title,
      aboutHeading,
      aboutContent,
      kudos,
      madeBy,
      date,
      preview,
      raw: p,
    };
  };

  const computedList = useMemo(() => {
    const items = portfolios.map(deriveItem);

    const filteredByDomain = items.filter((it) =>
      filterDomain === "All" ? true : it.domain === filterDomain,
    );
    const searched = filteredByDomain.filter((it) =>
      it.title.toLowerCase().includes(searchQuery.toLowerCase()),
    );

    const sorted =
      sortOption === "None"
        ? searched
        : searched.sort((a, b) => {
            if (sortOption === "Most Popular") return b.kudos - a.kudos;
            if (sortOption === "Least Popular") return a.kudos - b.kudos;
            return b.kudos - a.kudos;
          });

    return sorted;
  }, [
    portfolios,
    templatesCache,
    profilesMap,
    searchQuery,
    sortOption,
    filterDomain,
  ]);

  if (loading) {
    return (
      <div className="get-inspired-page">
        <div className="container py-5 text-center">
          <h2>Loading portfolios…</h2>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="get-inspired-page">
        <div className="container py-5 text-center">
          <h2>{error}</h2>
          <p style={{ color: "#666" }}>Try refreshing the page.</p>
        </div>
      </div>
    );
  }

  if (!portfolios.length) {
    return (
      <div className="get-inspired-page">
        <div className="container py-5 text-center">
          <h2>No public portfolios yet</h2>
          <p className="text-muted">
            Once users publish, they will appear here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="get-inspired-page">
      {/* Toast notification */}
      {toastVisible && (
        <div className="toast-notification">
          <i className="bi bi-check-circle-fill"></i>
          <span>Comment posted successfully</span>
        </div>
      )}

      <div className="container pt-4">
        <h1 className="page-title">Get Inspired</h1>
      </div>

      <div className="container py-4">
        <div className="top-controls d-flex align-items-center justify-content-between mb-4">
          <div className="search-wrapper">
            <input
              type="text"
              className="search-input"
              placeholder="Search portfolios, authors, templates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="d-flex align-items-center gap-3">
            <select
              className="form-select control-btn"
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value)}
            >
              <option>None</option>
              <option>Most Popular</option>
              <option>Least Popular</option>
            </select>

            <select
              className="form-select control-btn"
              value={filterDomain}
              onChange={(e) => setFilterDomain(e.target.value)}
            >
              <option>All</option>
              <option>Tech</option>
              <option>Design</option>
              <option>Business</option>
              <option>Sound</option>
              <option>Photography</option>
            </select>
          </div>
        </div>

        <div className="row g-4">
          {computedList.map((item, index) => (
            <motion.div
              key={item.id}
              className="col-lg-6 col-md-6"
              initial={false}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="portfolio-card h-100">
                <div className="portfolio-header d-flex justify-content-between align-items-center">
                  <h5 className="portfolio-name">{item.title}</h5>

                  <div className="portfolio-actions">
                    <span
                      className="me-3 text-accent icon-click"
                      onClick={(e) => handleLike(e, item.id)}
                      role="button"
                      tabIndex={0}
                      aria-label={`Like ${item.title}`}
                    >
                      <i
                        className={
                          liked[item.id] ? "bi bi-heart-fill" : "bi bi-heart"
                        }
                      ></i>
                      <span className="ms-1">{item.kudos}</span>
                    </span>

                    <span
                      className="me-3 icon-click"
                      onClick={() => {
                        setOpenComments((prev) => {
                          const next = prev === item.id ? null : item.id;
                          if (next) {
                            fetchComments(item.id);
                            setCommentBoxVisible((p) => ({
                              ...p,
                              [item.id]: true,
                            }));
                          } else {
                            setCommentBoxVisible((p) => ({
                              ...p,
                              [item.id]: false,
                            }));
                          }
                          return next;
                        });
                      }}
                      role="button"
                      aria-label="Comments"
                    >
                      <i className="bi bi-chat"></i>
                    </span>

                    <span
                      className={
                        bookmarked[item.id]
                          ? "me-3 icon-click text-accent"
                          : "me-3 icon-click"
                      }
                      onClick={(e) => handleBookmark(e, item.id)}
                      role="button"
                      tabIndex={0}
                      aria-label={`Bookmark ${item.title}`}
                    >
                      <i
                        className={
                          bookmarked[item.id]
                            ? "bi bi-bookmark-fill"
                            : "bi bi-bookmark"
                        }
                      ></i>
                    </span>

                    <span
                      className="icon-click"
                      onClick={(e) => handleDownload(e, item.id)}
                      role="button"
                      tabIndex={0}
                      aria-label={`Download ${item.title}`}
                    >
                      <i className="bi bi-download"></i>
                    </span>
                  </div>
                </div>

                <div style={{ margin: "12px 0" }}>
                  <Link to={`/p/${item.id}`}>
                    <img
                      src={item.preview}
                      alt={item.title}
                      style={{
                        width: "100%",
                        height: 180,
                        objectFit: "cover",
                        borderRadius: 12,
                      }}
                    />
                  </Link>
                </div>

                {item.aboutContent && (
                  <div className="portfolio-description my-3">
                    <strong>{item.aboutHeading}</strong>
                    <p className="about">{item.aboutContent}</p>
                  </div>
                )}

                {openComments === item.id && (
                  <div className="comment-section comment-line">
                    <div className="comments-list">
                      {(commentsMap[item.id] || []).map((c) => (
                        <div key={c.id} className="comment-item">
                          <strong>{c.author_name}</strong>
                          <p>{c.content}</p>
                        </div>
                      ))}

                      {!commentsMap[item.id]?.length && (
                        <p className="text-muted">No comments yet.</p>
                      )}
                    </div>

                    {commentBoxVisible[item.id] !== false && (
                      <div className="comment-input mt-2">
                        <textarea
                          rows={2}
                          placeholder="Write a comment…"
                          value={commentInput[item.id] || ""}
                          onChange={(e) =>
                            setCommentInput((p) => ({
                              ...p,
                              [item.id]: e.target.value,
                            }))
                          }
                        />

                        <button
                          className="btn btn-sm btn-primary mt-1"
                          disabled={commentLoading[item.id]}
                          onClick={() => submitComment(item.id)}
                        >
                          Post
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <div className="portfolio-footer d-flex justify-content-between align-items-center">
                  <span className="portfolio-madeby">
                    Made by <strong>{item.madeBy}</strong>
                  </span>
                  <span className="portfolio-date">{item.date}</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
