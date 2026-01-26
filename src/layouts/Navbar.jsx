import React, { useState } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { TbLogout } from "react-icons/tb";
import { useTheme } from "../contexts/ThemeContext";
import { useAuth } from "../contexts/AuthContext";
import Sidebar from "../components/Sidebar";
import "bootstrap-icons/font/bootstrap-icons.css";
import "./Navbar.css";

const Navbar = () => {
  const { theme, toggleTheme } = useTheme();
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const toggleSidebar = () => setSidebarOpen(!sidebarOpen);

  const handleLogout = async () => {
    const result = await logout();
    if (result.success) navigate("/login");
  };

  const isActive = (path) => location.pathname === path;

  const linkVariants = {
    rest: { opacity: 1, scale: 1 },
    hover: { opacity: 0.8, scale: 1.05, transition: { duration: 0.2 } },
  };

  // We disable the Framer Motion initial animation entirely so the
  // navbar doesn't slide in on route changes / remounts (some routing
  // setups remount the layout on navigation). Setting
  // initial={false} below prevents the entrance animation from running.

  return (
    <>
      <motion.nav
        className={`navbar navbar-expand-lg custom-navbar sticky-top ${
          location.pathname === "/" ? "home-navbar" : "peach-navbar"
        }`}
        initial={false}
        animate={{ opacity: 1 }}
        transition={{ type: "spring", stiffness: 100 }}
      >
        <div className="container-fluid px-4 navbar-container-desktop d-none d-lg-flex justify-content-between align-items-center">
          {/* Desktop Layout - Original */}
          {/* Sidebar Toggle - only show on non-home pages */}
          {location.pathname !== "/" && !sidebarOpen && (
            <button
              className="sidebar-toggle-btn"
              onClick={toggleSidebar}
              aria-label="Open sidebar"
            >
              {/* hamburger: three horizontal lines */}
              <span className="hamburger" aria-hidden="true">
                <span className="h-bar" />
                <span className="h-bar" />
                <span className="h-bar" />
              </span>
            </button>
          )}

          {/* Brand */}
          <Link to="/" className="navbar-brand fw-bold">
            <motion.span
              whileHover={{ scale: 1.1 }}
              transition={{ type: "spring", stiffness: 300 }}
            >
              PortfolioPro
            </motion.span>
          </Link>

          {/* Center links */}
          <div className="navbar-links mx-auto d-flex align-items-center gap-3">
            {[
              { path: "/", label: "Home" },
              { path: "/dashboard", label: "Dashboard" },
              { path: "/get-inspired", label: "Get Inspired" },
              { path: "/upload-resume", label: "Smart Resume" },
              { path: "/contact", label: "Contact Us" },
            ].map((link) => (
              <motion.div
                key={link.path}
                initial="rest"
                whileHover="hover"
                variants={linkVariants}
              >
                <NavLink
                  to={link.path}
                  className={({ isActive }) =>
                    `nav-link custom-nav-link-color ${isActive ? "active" : ""}`
                  }
                >
                  {link.label}
                </NavLink>
              </motion.div>
            ))}
          </div>

          {/* Right controls */}
          <div className="d-flex align-items-center gap-3">
            {/* Theme toggle */}
            <motion.button
              className="btn theme-toggle-btn"
              onClick={toggleTheme}
              whileHover={{ rotate: 15, scale: 1.1 }}
              transition={{ duration: 0.2 }}
            >
              {theme === "light" ? (
                <i className="bi bi-moon-stars-fill"></i>
              ) : (
                <i className="bi bi-sun-fill"></i>
              )}
            </motion.button>

            {/* Auth Buttons */}
            {isAuthenticated ? (
              <div className="d-flex align-items-center gap-2">
                <span className="user-greeting d-none d-sm-inline">
                  Hi,{" "}
                  {user?.user_metadata?.display_name ||
                    user?.email?.split("@")[0]}
                </span>
                <motion.button
                  onClick={handleLogout}
                  className="btn custom-login-btn fw-bold"
                  whileHover={{ scale: 1.05 }}
                >
                  Logout
                </motion.button>
              </div>
            ) : (
              <>
                <Link to="/login" className="btn custom-login-btn fw-bold">
                  Login
                </Link>
                <Link to="/signup" className="btn custom-cta-btn fw-bold">
                  Create Portfolio
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Mobile/Tablet Layout */}
        <div className="container-fluid px-3 px-md-4 navbar-container-mobile d-lg-none">
          {/* Left Section: Sidebar Toggle (mobile/tablet) + Theme Toggle (mobile/tablet) */}
          <div className="navbar-left-section d-flex align-items-center gap-2">
            {/* Sidebar Toggle - only show on non-home pages and on mobile/tablet */}
            {location.pathname !== "/" && !sidebarOpen && (
              <button
                className="sidebar-toggle-btn d-lg-none"
                onClick={toggleSidebar}
                aria-label="Open sidebar"
              >
                {/* hamburger: three horizontal lines */}
                <span className="hamburger" aria-hidden="true">
                  <span className="h-bar" />
                  <span className="h-bar" />
                  <span className="h-bar" />
                </span>
              </button>
            )}

            {/* Theme toggle - visible on mobile/tablet only */}
            <motion.button
              className="btn theme-toggle-btn d-lg-none"
              onClick={toggleTheme}
              whileHover={{ rotate: 15, scale: 1.1 }}
              transition={{ duration: 0.2 }}
              title={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
            >
              {theme === "light" ? (
                <i className="bi bi-moon-stars-fill"></i>
              ) : (
                <i className="bi bi-sun-fill"></i>
              )}
            </motion.button>
          </div>

          {/* Center Section: Brand Logo */}
          <Link to="/" className="navbar-brand fw-bold flex-grow-1 text-center">
            <motion.span
              whileHover={{ scale: 1.1 }}
              transition={{ type: "spring", stiffness: 300 }}
            >
              PortfolioPro
            </motion.span>
          </Link>

          {/* Right Section: Auth Controls */}
          <div className="navbar-right-section d-flex align-items-center gap-2 gap-md-3">
            {/* Auth Buttons */}
            {isAuthenticated ? (
              <div className="d-flex align-items-center gap-2">
                {/* Logout Button - Text on tablet, Icon on mobile */}
                <motion.button
                  onClick={handleLogout}
                  className="btn custom-login-btn logout-btn fw-bold d-none d-sm-inline-flex"
                  whileHover={{ scale: 1.05 }}
                  title="Logout"
                >
                  Logout
                </motion.button>
                <motion.button
                  onClick={handleLogout}
                  className="btn logout-btn-icon d-sm-none"
                  whileHover={{ scale: 1.1 }}
                  title="Logout"
                >
                  <TbLogout size={20} />
                </motion.button>
              </div>
            ) : (
              <>
                <Link to="/login" className="btn custom-login-btn fw-bold d-none d-sm-inline-block">
                  Login
                </Link>
                <Link to="/signup" className="btn custom-cta-btn fw-bold">
                  Create Portfolio
                </Link>
              </>
            )}
          </div>
        </div>
      </motion.nav>

      {/* Sidebar component - only mount on non-home pages */}
      {location.pathname !== "/" && (
        <Sidebar isOpen={sidebarOpen} toggleSidebar={toggleSidebar} />
      )}
    </>
  );
};

export default Navbar;
