import React from "react";

export default function Input({ label, error, as = "input", children, className = "", ...rest }) {
  const Tag = as;
  return (
    <div className={`field ${className}`}>
      {label && (
        <label>
          {label}
          {rest.required ? " *" : ""}
        </label>
      )}
      <Tag {...rest}>{children}</Tag>
      {error && <span className="error">{error}</span>}
    </div>
  );
}
