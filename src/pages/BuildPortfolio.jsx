// src/pages/BuildPortfolio.jsx
import React from "react";
import { motion } from "framer-motion";
import "./BuildPortfolio.css";

export default function BuildPortfolio() {
  return (
    <div className="bp-wrapper">
      <div className="container py-5">
        <motion.div
          className="bp-content"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          {/* Coming Soon Icon */}
          <motion.div
            className="bp-icon"
            animate={{ y: [0, -10, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <i className="bi bi-hourglass-split"></i>
          </motion.div>

          {/* Heading */}
          <motion.h1
            className="bp-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.1, duration: 0.5 }}
          >
            Coming Soon
          </motion.h1>

          {/* Description */}
          <motion.p
            className="bp-description"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.5 }}
          >
            We're working on an even better portfolio building experience. Stay
            tuned for updates!
          </motion.p>

          {/* Subtitle */}
          <motion.p
            className="bp-subtitle"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.5 }}
          >
            In the meantime, check out our{" "}
            <a href="/templates" className="bp-link">
              templates
            </a>{" "}
            to get started.
          </motion.p>
        </motion.div>
      </div>
    </div>
  );
}
