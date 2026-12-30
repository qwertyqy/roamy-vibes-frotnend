import React from "react";

export default function Card({ children, className = "", hoverable = false, ...rest }) {
  return (
    <div
      className={`card ${hoverable ? "hoverable" : ""} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
