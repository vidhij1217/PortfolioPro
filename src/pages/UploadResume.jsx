import React, { useState } from "react";
import { motion } from "framer-motion";
import { useAuth } from "../contexts/AuthContext";
import "bootstrap-icons/font/bootstrap-icons.css";
import "./UploadResume.css";

/**
 * UploadResume.jsx - FIXED VERSION
 * Now uses /api/ai-ats-check (3-tier AI system)
 * Handles both old and new error formats
 */

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
const buildApiUrl = (path) => `${API_BASE_URL}${path}`;

export default function UploadResume() {
  const { user } = useAuth();
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [analysis, setAnalysis] = useState(null);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;
    if (
      selectedFile.type === "application/pdf" ||
      selectedFile.type.includes("word") ||
      selectedFile.type === "text/plain"
    ) {
      setFile(selectedFile);
      setErrorMsg("");
    } else {
      setErrorMsg("Please upload only PDF, DOC/DOCX or plain text files.");
    }
  };

  const handleUpload = async (e) => {
    e && e.preventDefault();
    if (!file) {
      setErrorMsg("Please select a file.");
      return;
    }

    setUploading(true);
    setStatusMsg("");
    setErrorMsg("");
    setAnalysis(null);

    try {
      const formData = new FormData();
      formData.append("resume", file);
      // If your form lets user enter jobDescription, append it here; otherwise empty string is fine
      formData.append("jobDescription", document.getElementById("job-desc-input")?.value || "");

      // Use the NEW AI endpoint (3-tier system)
      const res = await fetch(buildApiUrl("/api/ai-ats-check"), {
        method: "POST",
        body: formData,
        credentials: "include"
      });

      const responseText = await res.text();
      let json;
      
      try {
        json = JSON.parse(responseText);
      } catch (parseError) {
        console.error("Failed to parse response:", responseText);
        throw new Error("Server returned invalid response");
      }

      if (!res.ok) {
        // Handle different error formats
        if (json.error) {
          throw new Error(json.error + (json.message ? `: ${json.message}` : ''));
        } else if (json.success === false) {
          throw new Error(json.message || json.error || "Upload failed");
        } else {
          throw new Error(`Upload failed (${res.status}): ${responseText.substring(0, 100)}`);
        }
      }

      if (!json || !json.success) {
        throw new Error(json && json.error ? json.error : "Upload/analysis failed");
      }

      // Convert new response format to expected format
      let analysisData = null;
      if (json.result) {
        analysisData = {
          score: json.result.score,
          breakdown: json.result.breakdown,
          keywordsMatched: json.result.highlights || json.result.strengths || [],
          missingKeywords: json.result.missing_keywords || [],
          recommendations: json.result.suggestions || [],
          summary: json.result.ai_insights || '',
          modelUsed: json.analysis_source || json.result.metadata?.usedTier || 'unknown',
          strengths: json.result.strengths || [],
          weaknesses: json.result.weaknesses || []
        };
      }

      setStatusMsg(`Resume analyzed using ${json.analysis_source || 'AI'} system. Score: ${json.result?.score || 'N/A'}/100`);
      setAnalysis(analysisData);
      setFile(null);
    } catch (err) {
      console.error("Upload error:", err);
      
      // User-friendly error messages
      let errorMessage = err.message;
      
      if (err.message.includes("Could not extract sufficient text")) {
        errorMessage = "Could not extract text from the file. This usually happens with: 1) Scanned PDFs (images), 2) Corrupted files, 3) Files with custom fonts. Try converting to DOCX or TXT format.";
      } else if (err.message.includes("Text extraction failed")) {
        errorMessage = "Text extraction failed. Try a different file format.";
      } else if (err.message.includes("timeout") || err.message.includes("Timeout")) {
        errorMessage = "Analysis timed out. The server might be busy. Try again in a moment.";
      } else if (err.message.includes("JSON")) {
        errorMessage = "Server response error. Please try again.";
      }
      
      setErrorMsg(errorMessage);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="upload-resume-page">
      <div className="container py-5">
        <motion.div
          className="upload-resume-card mx-auto"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="upload-header">
            <i className="bi bi-file-earmark-arrow-up"></i>
            <h2>Upload Resume</h2>
            <p>Upload your resume (PDF, DOCX or TXT) for AI-powered ATS analysis.</p>
            <small className="text-muted">Using 3-tier AI system: Cloud → Local → Rules-based</small>
          </div>

          <form onSubmit={handleUpload} className="upload-form">
            <div className="mb-2">
              <input
                type="text"
                id="job-desc-input"
                placeholder="(Optional) Job description or title — improves matching"
                className="form-control"
                disabled={uploading}
              />
            </div>

            <div className="upload-area">
              <input
                type="file"
                id="resume-upload"
                accept=".pdf,.doc,.docx,.txt"
                onChange={handleFileChange}
                className="file-input"
                disabled={uploading}
              />
              <label htmlFor="resume-upload" className="upload-label">
                <i className="bi bi-cloud-upload"></i>
                <span>{file ? file.name : "Choose file or drag here"}</span>
                <small>Supported: PDF, DOC, DOCX, TXT</small>
              </label>
            </div>

            {errorMsg && (
              <div className="alert alert-danger mt-2">
                <i className="bi bi-exclamation-triangle me-2"></i>
                {errorMsg}
              </div>
            )}

            {statusMsg && (
              <div className="alert alert-success mt-2">
                <i className="bi bi-check-circle me-2"></i>
                {statusMsg}
              </div>
            )}

            <button
              type="submit"
              className="btn-upload-primary"
              disabled={!file || uploading}
            >
              {uploading ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm me-2"
                    role="status"
                  ></span>
                  Analyzing...
                </>
              ) : (
                <>
                  <i className="bi bi-upload me-2"></i>
                  Upload & Analyze
                </>
              )}
            </button>
          </form>

          {/* Analysis display */}
          {analysis && (
            <div className="mt-4 analysis-card card p-3">
              <h5>
                <i className="bi bi-robot me-2"></i>
                ATS Analysis
                {analysis.modelUsed && (
                  <small className="text-muted ms-2">({analysis.modelUsed} tier)</small>
                )}
              </h5>
              
              <div className="mb-3">
                <strong>Overall Score:</strong>
                <div className="score-display">
                  <span className="score-number">{analysis.score || "N/A"}</span>
                  <span className="score-max">/100</span>
                </div>
              </div>

              {analysis.breakdown && (
                <div className="mb-3">
                  <strong>Breakdown:</strong>
                  <div className="breakdown-grid">
                    {Object.entries(analysis.breakdown).map(([key, value]) => (
                      <div key={key} className="breakdown-item">
                        <span className="breakdown-label">{key.replace(/_/g, ' ')}:</span>
                        <span className="breakdown-value">{value}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {analysis.strengths && analysis.strengths.length > 0 && (
                <div className="mb-3">
                  <strong className="text-success">
                    <i className="bi bi-check-circle me-1"></i>
                    Strengths:
                  </strong>
                  <ul className="strengths-list">
                    {analysis.strengths.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {analysis.weaknesses && analysis.weaknesses.length > 0 && (
                <div className="mb-3">
                  <strong className="text-warning">
                    <i className="bi bi-exclamation-triangle me-1"></i>
                    Areas to Improve:
                  </strong>
                  <ul className="weaknesses-list">
                    {analysis.weaknesses.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {analysis.missingKeywords && analysis.missingKeywords.length > 0 && (
                <div className="mb-3">
                  <strong>Missing Keywords:</strong>
                  <div className="missing-keywords">
                    {analysis.missingKeywords.map((kw, i) => (
                      <span key={i} className="keyword-badge">{kw}</span>
                    ))}
                  </div>
                </div>
              )}

              {analysis.recommendations && analysis.recommendations.length > 0 && (
                <div className="mb-3">
                  <strong>
                    <i className="bi bi-lightbulb me-1"></i>
                    Recommendations:
                  </strong>
                  <ol className="recommendations-list">
                    {analysis.recommendations.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ol>
                </div>
              )}

              {analysis.summary && (
                <div className="mt-3 pt-3 border-top">
                  <strong>AI Insights:</strong>
                  <div className="ai-insights">{analysis.summary}</div>
                </div>
              )}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
