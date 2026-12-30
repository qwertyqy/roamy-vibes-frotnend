import React, { useEffect, useRef, useState } from "react";
import { uploadImage } from "../../services/package.service";
import { DEFAULT_FALLBACK_IMAGE, resolveImageUrl } from "../../utils/helper";
import styles from "./ImageUpload.module.css";

const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const MAX_SIZE_MB = 5;

/**
 * Reusable Dynamic Image Upload Component for Destination, Region, and Package management.
 * Supports:
 * - Direct file upload with preview
 * - Format validation (JPG, JPEG, PNG, WEBP)
 * - Size validation (<= 5 MB)
 * - Image replacement
 * - Manual URL entry fallback
 * - Fallback on broken image load
 */
export default function ImageUpload({
  value = "",
  onChange,
  label = "Image",
  folder = "packages",
  fallback = DEFAULT_FALLBACK_IMAGE,
  helpText = "Recommended: 1200x800px. JPG, PNG or WEBP under 5 MB.",
  disabled = false,
}) {
  const fileInputRef = useRef(null);
  const urlInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [urlMode, setUrlMode] = useState(false);
  const [modeAnnouncement, setModeAnnouncement] = useState("");
  const [imgFailed, setImgFailed] = useState(false);

  const isValidHttpOrUploadUrl = (raw) => {
    const trimmed = (raw || "").trim();
    if (!trimmed) return true;
    if (trimmed.startsWith("/uploads/")) return true;
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
      return false;
    }
  };

  useEffect(() => {
    setImgFailed(false);
    if (urlMode && value && !isValidHttpOrUploadUrl(value)) {
      setError("Please enter a valid http:// or https:// image URL.");
    } else {
      setError("");
    }
  }, [value, urlMode]);

  const displayUrl = resolveImageUrl(value);

  const handleFile = async (file) => {
    if (!file) return;
    setError("");

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError(`Unsupported file type: ${file.type || "unknown"}. Allowed: JPG, PNG, WEBP.`);
      return;
    }

    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      setError(`File size (${(file.size / (1024 * 1024)).toFixed(1)} MB) exceeds ${MAX_SIZE_MB} MB limit.`);
      return;
    }

    setUploading(true);
    setImgFailed(false);
    try {
      const res = await uploadImage(file, folder);
      const uploadedUrl = res?.secure_url || res?.url;
      if (uploadedUrl) {
        onChange(uploadedUrl);
      }
    } catch (err) {
      const msg = err.response?.data?.detail || err.message || "Upload failed. Please try again.";
      setError(msg);
    } finally {
      setUploading(false);
    }
  };

  const onFileInputChange = (e) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFile(file);
  };

  const triggerFilePicker = () => {
    if (fileInputRef.current) fileInputRef.current.click();
  };

  const handleRemove = (e) => {
    e.stopPropagation();
    onChange("");
    setError("");
    setImgFailed(false);
  };

  const handleToggleMode = () => {
    const nextUrlMode = !urlMode;
    setUrlMode(nextUrlMode);
    setModeAnnouncement(
      nextUrlMode ? "Switched to image URL input mode." : "Switched to file upload mode."
    );
    if (nextUrlMode) {
      window.setTimeout(() => urlInputRef.current?.focus(), 0);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.labelRow}>
        <label className={styles.label}>{label}</label>
        <button
          type="button"
          className={styles.modeToggle}
          onClick={handleToggleMode}
          aria-pressed={urlMode}
          aria-label={urlMode ? "Upload file instead" : "Enter image URL instead"}
          disabled={disabled || uploading}
        >
          {urlMode ? "Upload file instead" : "Enter image URL instead"}
        </button>
      </div>

      <span className="sr-only" aria-live="polite" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>
        {modeAnnouncement}
      </span>

      {error && <div className={styles.errorBanner} role="alert">{error}</div>}

      {imgFailed && value && (
        <div className={styles.errorBanner} role="alert">
          Original image could not be loaded — showing fallback preview. Upload a replacement image or update the URL.
        </div>
      )}

      <input
        type="file"
        ref={fileInputRef}
        className={styles.hiddenInput}
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        onChange={onFileInputChange}
        disabled={disabled || uploading}
      />

      {urlMode && (
        <div className={styles.urlInputRow}>
          <input
            ref={urlInputRef}
            type="url"
            className={styles.urlInput}
            placeholder="https://example.com/image.jpg"
            aria-label={`${label} URL`}
            value={value}
            onChange={(e) => {
              const nextVal = e.target.value;
              onChange(nextVal);
              setImgFailed(false);
              if (nextVal && !isValidHttpOrUploadUrl(nextVal)) {
                setError("Please enter a valid http:// or https:// image URL.");
              } else {
                setError("");
              }
            }}
            disabled={disabled}
          />
        </div>
      )}

      {value ? (
        <div className={styles.previewWrapper}>
          <img
            src={imgFailed || (urlMode && !isValidHttpOrUploadUrl(value)) ? fallback : displayUrl || fallback}
            alt={label}
            className={styles.previewImage}
            onError={() => {
              if (!imgFailed) setImgFailed(true);
            }}
          />
          {uploading && (
            <div className={styles.uploadingOverlay}>
              <div className={styles.spinner} />
              <span>Uploading image...</span>
            </div>
          )}
          <div className={styles.previewOverlay}>
            <button
              type="button"
              className={styles.overlayBtn}
              onClick={triggerFilePicker}
              disabled={disabled || uploading}
            >
              🔄 Replace Image
            </button>
            <button
              type="button"
              className={`${styles.overlayBtn} ${styles.overlayBtnDanger}`}
              onClick={handleRemove}
              disabled={disabled || uploading}
            >
              ✕ Remove
            </button>
          </div>
        </div>
      ) : !urlMode ? (
        <div
          className={`${styles.dropzone} ${dragActive ? styles.dropzoneActive : ""}`}
          onClick={triggerFilePicker}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          role="button"
          tabIndex={0}
        >
          {uploading ? (
            <div className={styles.spinner} />
          ) : (
            <svg
              className={styles.dropIcon}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <polyline points="21 15 16 10 5 21" />
            </svg>
          )}
          <p className={styles.dropTitle}>
            {uploading ? "Uploading image..." : "Click or drag & drop to upload"}
          </p>
          <p className={styles.dropHint}>{helpText}</p>
        </div>
      ) : null}
    </div>
  );
}
