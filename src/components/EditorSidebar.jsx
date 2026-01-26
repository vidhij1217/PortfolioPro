// src/components/EditorSidebar.jsx
import React from "react";
import "./EditorSidebar.css";

export default function EditorSidebar({ config, data, onChange }) {
  return (
    <div className="editor-sidebar">
      {/* ===== PORTFOLIO META ===== */}
      <div className="editor-section">
        <h3>Portfolio Settings</h3>

        <div className="editor-field">
          <label>Portfolio Title</label>
          <input
            type="text"
            placeholder="My Portfolio"
            value={data.__title || ""}
            onChange={(e) => onChange("__title", e.target.value)}
          />
        </div>
      </div>

      {/* ===== TEMPLATE FIELDS ===== */}
      {renderFields(config, data, "", onChange)}
    </div>
  );
}

function renderFields(fieldsConfig, data = {}, basePath, onChange) {
  return Object.entries(fieldsConfig).map(([key, field]) => {
    const fieldPath = basePath ? `${basePath}.${key}` : key;
    const value = data?.[key];

    // OBJECT
    if (field.type === "object") {
      return (
        <div key={fieldPath} className="editor-section">
          <h3>{field.label}</h3>
          {renderFields(field.fields, value || {}, fieldPath, onChange)}
        </div>
      );
    }

    // REPEATER
    if (field.type === "repeater") {
      const items = Array.isArray(value) ? value : [];

      return (
        <div key={fieldPath} className="editor-section">
          <div className="editor-section-header">
            <h3>{field.label}</h3>
            <button
              type="button"
              onClick={() => {
                const newItem = {};
                Object.entries(field.fields).forEach(([k, f]) => {
                  newItem[k] = f.default ?? "";
                });
                onChange(fieldPath, [...items, newItem]);
              }}
            >
              Add
            </button>
          </div>

          {items.map((item, index) => {
            const itemPath = `${fieldPath}.${index}`;

            return (
              <div key={itemPath} className="editor-repeater-item">
                <div className="editor-repeater-header">
                  <strong>
                    {field.itemLabel || "Item"} {index + 1}
                  </strong>
                  <button
                    type="button"
                    onClick={() => {
                      const updated = items.filter((_, i) => i !== index);
                      onChange(fieldPath, updated);
                    }}
                  >
                    Remove
                  </button>
                </div>

                {renderFields(field.fields, item, itemPath, onChange)}
              </div>
            );
          })}
        </div>
      );
    }

    // TEXT / TEXTAREA
    return (
      <div key={fieldPath} className="editor-field">
        <label>{field.label}</label>

        {field.type === "textarea" ? (
          <textarea
            value={value ?? ""}
            onChange={(e) => onChange(fieldPath, e.target.value)}
          />
        ) : (
          <input
            type="text"
            value={value ?? ""}
            onChange={(e) => onChange(fieldPath, e.target.value)}
          />
        )}
      </div>
    );
  });
}
