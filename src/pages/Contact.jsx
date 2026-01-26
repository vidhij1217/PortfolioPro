import React, { useState } from "react";
import { motion } from "framer-motion";
import "./Contact.css";

const Contact = () => {
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    // hook your API here. For now: demo alert & reset
    console.log("Contact form submitted:", form);
    alert("Thanks! Your message has been received (demo).");
    setForm({ name: "", email: "", subject: "", message: "" });
  };

  const developers = [
    {
      name: "Vidhi Jain",
      role: "Frontend & UX",
      linkedin: "https://www.linkedin.com/in/vidhi-jain-06203a250",
      insta: "https://www.instagram.com/vidhi.j_17?igsh=bGxveHc1OGMweG5h",
      mail: "mailto:vidhij1217@gmail.com",
    },
    {
      name: "Anukriti Singh",
      role: "Frontend & UI",
      linkedin: "https://www.linkedin.com/in/anukritisingh2511",
      insta: "https://www.instagram.com/_.anukritisingh?igsh=MnB6NXB6MnUwM2Np",
      mail: "mailto:anukritis2004@gmail.com",
    },
    {
      name: "Tanya Gupta",
      role: "Backend & AI",
      linkedin: "https://www.linkedin.com/in/its-tanya-gupta",
      insta: null,
      mail: "mailto:its.tanyas.id@gmail.com",
    },
    {
      name: "Parikshit Ranka",
      role: "Backend & AI",
      linkedin: "https://www.linkedin.com/in/parikshit-ranka-04304124b/",
      insta:
        "https://www.instagram.com/parikshit_ranka?igsh=MTlvdWhhMXQ2dHhjZA==",
      mail: "mailto:parikshit.ranka2908@gmail.com",
    },
  ];

  return (
    <div className="contact-page">
      <div className="contact-container">
        <motion.div
          className="contact-heading"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          <h1 className="contact-title">Contact Us</h1>
          <p className="contact-subtitle">
            Have questions or want to collaborate? Send a message and we'll
            respond as soon as we can.
          </p>
        </motion.div>

        <div className="contact-grid">
          {/* Get in touch form (left) */}
          <motion.div
            className="card form-card"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.05 }}
          >
            <h2 className="card-title">Get in touch</h2>

            <form
              onSubmit={handleSubmit}
              className="contact-form"
              autoComplete="off"
            >
              <div className="row">
                <input
                  id="name"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  className="input"
                  placeholder="Your name"
                  required
                />
                <input
                  id="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  className="input"
                  placeholder="Your email"
                  type="email"
                  required
                />
                <input
                  id="subject"
                  name="subject"
                  value={form.subject}
                  onChange={handleChange}
                  className="input"
                  placeholder="Subject"
                />
                <textarea
                  id="message"
                  name="message"
                  value={form.message}
                  onChange={handleChange}
                  className="textarea"
                  placeholder="Write your message..."
                  rows="6"
                  required
                />
              </div>

              <div className="form-actions">
                <button type="submit" className="btn primary">
                  Send Message
                </button>
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() =>
                    setForm({ name: "", email: "", subject: "", message: "" })
                  }
                >
                  Reset
                </button>
              </div>
            </form>
          </motion.div>

          {/* Contact information (right) */}
          <motion.div
            className="card info-card"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1 }}
          >
            <h2 className="card-title">Contact information</h2>

            <p className="info-sub">
              Reach the developers team directly via the links below.
            </p>

            <div className="dev-list">
              {developers.map((dev) => (
                <div key={dev.name} className="dev-item">
                  <div className="dev-meta">
                    <div className="dev-avatar" aria-hidden>
                      {dev.name
                        .split(" ")
                        .map((n) => n[0])
                        .slice(0, 2)
                        .join("")}
                    </div>
                    <div>
                      <div className="dev-name">{dev.name}</div>
                      <div className="dev-role">{dev.role}</div>
                    </div>
                  </div>

                  <div
                    className={`dev-icons ${dev.name === "Tanya Gupta" ? "align-left" : ""}`}
                  >
                    <a
                      href={dev.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${dev.name} LinkedIn`}
                      className="icon-link"
                    >
                      <i className="bi bi-linkedin"></i>
                    </a>

                    <a
                      href={dev.mail}
                      aria-label={`${dev.name} Email`}
                      className="icon-link"
                    >
                      <i className="bi bi-envelope-fill"></i>
                    </a>

                    {dev.insta ? (
                      <a
                        href={dev.insta}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${dev.name} Instagram`}
                        className="icon-link"
                      >
                        <i className="bi bi-instagram"></i>
                      </a>
                    ) : (
                      <div className="icon-blank"></div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* <div className="support">
              <h3 className="support-title">Need help integrating?</h3>
              <p className="support-text">
                If you need help using PortfolioPro tools (resume builder, ATS
                checker or portfolio exports), drop a message and we'll assist.
              </p>
              <a href="#contact" className="btn small">
                Reach Support
              </a>
            </div> */}
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default Contact;
