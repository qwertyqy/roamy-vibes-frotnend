import { useEffect, useState } from "react";
import { API_BASE_URL } from "../../config/api";
import { errorMessage } from "../../services/api";
import {
  getAdminAIReceptionistConfig,
  listAdminAIReceptionistEvents,
  testAdminAIReceptionistConnection,
  updateAdminAIReceptionistConfig,
} from "../../services/aiReceptionistAdmin.service";
import Loader from "../../components/common/Loader";
import styles from "./AdminCommon.module.css";
import localStyles from "./AIReceptionistIntegrationSettings.module.css";

const AUTH_TYPE_OPTIONS = [
  { value: "unconfigured", label: "Not Configured (Awaiting Docs)" },
  { value: "bearer", label: "Bearer Token" },
  { value: "api_key_header", label: "API Key Header" },
  { value: "basic", label: "Basic Auth" },
  { value: "custom", label: "Custom Header Scheme" },
];

const VOICE_PROTOCOL_OPTIONS = [
  { value: "unconfigured", label: "Not Configured (Awaiting Docs)" },
  { value: "webrtc", label: "WebRTC" },
  { value: "websocket", label: "WebSocket Audio Stream" },
  { value: "sip", label: "SIP / Telephony" },
];

export default function AIReceptionistIntegrationSettings() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [config, setConfig] = useState(null);
  const [events, setEvents] = useState([]);
  const [alert, setAlert] = useState({ text: "", type: "" });
  const [testResult, setTestResult] = useState(null);

  const [form, setForm] = useState({
    enabled: false,
    api_base_url: "",
    auth_type: "unconfigured",
    voice_protocol: "unconfigured",
    api_credentials: "",
    webhook_secret: "",
    clear_api_credentials: false,
    clear_webhook_secret: false,
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [cfg, evs] = await Promise.all([
        getAdminAIReceptionistConfig(),
        listAdminAIReceptionistEvents(),
      ]);
      setConfig(cfg);
      setEvents(Array.isArray(evs) ? evs : []);
      setForm({
        enabled: Boolean(cfg.enabled),
        api_base_url: cfg.api_base_url || "",
        auth_type: cfg.auth_type || "unconfigured",
        voice_protocol: cfg.voice_protocol || "unconfigured",
        api_credentials: "",
        webhook_secret: "",
        clear_api_credentials: false,
        clear_webhook_secret: false,
      });
    } catch (err) {
      setAlert({ text: errorMessage(err), type: "error" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) {
    return <Loader text="Loading AI Receptionist Integration Settings..." />;
  }

  const originBase = String(API_BASE_URL || "").replace(/\/api\/v1\/?$/, "");
  const fullWebhookUrl = `${originBase}${config?.webhook_callback_path || "/api/v1/ai-receptionist/webhook/callzen"}`;

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setAlert({ text: "", type: "" });
    try {
      const updated = await updateAdminAIReceptionistConfig({
        enabled: form.enabled,
        api_base_url: form.api_base_url.trim() || null,
        auth_type: form.auth_type,
        voice_protocol: form.voice_protocol,
        api_credentials: form.api_credentials.trim() || null,
        webhook_secret: form.webhook_secret.trim() || null,
        clear_api_credentials: form.clear_api_credentials,
        clear_webhook_secret: form.clear_webhook_secret,
      });
      setConfig(updated);
      setForm((prev) => ({
        ...prev,
        api_credentials: "",
        webhook_secret: "",
        clear_api_credentials: false,
        clear_webhook_secret: false,
      }));
      setAlert({
        text: "Integration settings saved securely (credentials are masked and encrypted at rest).",
        type: "success",
      });
    } catch (err) {
      setAlert({ text: errorMessage(err), type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const handleTestConnection = async () => {
    if (testing) return;
    setTesting(true);
    setAlert({ text: "", type: "" });
    try {
      const res = await testAdminAIReceptionistConnection();
      setTestResult(res);
      await loadData();
    } catch (err) {
      setAlert({ text: errorMessage(err), type: "error" });
    } finally {
      setTesting(false);
    }
  };

  const handleCopyWebhook = async () => {
    try {
      await navigator.clipboard.writeText(fullWebhookUrl);
      setAlert({ text: "Webhook callback URL copied to clipboard.", type: "success" });
    } catch {
      setAlert({ text: `Webhook URL: ${fullWebhookUrl}`, type: "success" });
    }
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.header}>
        <div className={styles.titleArea}>
          <h1>AI Receptionist · Integration Settings</h1>
          <p className={styles.subtitle}>
            Configure external Callzenza AI Receptionist API credentials, webhook signature secret, and inspect readiness.
          </p>
        </div>
        <button
          type="button"
          className={styles.btnPrimary}
          disabled={testing}
          onClick={handleTestConnection}
        >
          {testing ? "Checking Readiness..." : "Test Connection"}
        </button>
      </div>

      {alert.text && (
        <div
          className={`${styles.alert} ${
            alert.type === "error" ? styles.alertError : styles.alertSuccess
          }`}
          role="alert"
        >
          <span>{alert.text}</span>
          <button
            type="button"
            className={styles.alertClose}
            onClick={() => setAlert({ text: "", type: "" })}
            aria-label="Dismiss"
          >
            ✕
          </button>
        </div>
      )}

      <div className={styles.statsGrid}>
        <div className={`${styles.statCard} ${localStyles.statCardCol}`}>
          <span className={styles.statLabel}>Provider</span>
          <strong className={`${styles.statValue} ${localStyles.statValCompact}`}>
            Callzenza AI Receptionist (Phase 0 Bridge)
          </strong>
        </div>
        <div className={`${styles.statCard} ${localStyles.statCardCol}`}>
          <span className={styles.statLabel}>Integration Enabled</span>
          <strong className={`${styles.statValue} ${localStyles.statValCompact}`}>
            {config?.enabled ? "Enabled" : "Disabled"}
          </strong>
        </div>
        <div className={`${styles.statCard} ${localStyles.statCardCol}`}>
          <span className={styles.statLabel}>Connection Status</span>
          <strong className={`${styles.statValue} ${localStyles.statValCompact}`}>
            {config?.connection_status || "NOT_CONFIGURED"}
          </strong>
        </div>
        <div className={`${styles.statCard} ${localStyles.statCardCol}`}>
          <span className={styles.statLabel}>Last Successful Connection</span>
          <strong className={`${styles.statValue} ${localStyles.statValCompact}`}>
            {config?.last_successful_connection_at
              ? new Date(config.last_successful_connection_at).toLocaleString()
              : "Never connected"}
          </strong>
        </div>
      </div>

      {(config?.last_error || testResult) && (
        <div className={localStyles.sectionCard}>
          <h2 className={localStyles.sectionTitle}>Connection Readiness Diagnostic</h2>
          <p className={localStyles.diagMessage}>
            {testResult?.message || config?.last_error}
          </p>
          {testResult?.missing_materials?.length > 0 && (
            <ul className={localStyles.diagList}>
              {testResult.missing_materials.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className={localStyles.sectionCard}>
        <h2 className={localStyles.sectionTitle}>Provider API &amp; Webhook Configuration</h2>
        <form onSubmit={handleSave} className={localStyles.formGrid}>
          <label className={localStyles.toggleRow}>
            <input
              type="checkbox"
              checked={form.enabled}
              onChange={(e) => setForm((p) => ({ ...p, enabled: e.target.checked }))}
            />
            <span>Enable Callzenza AI Receptionist External Integration</span>
          </label>

          <div className={localStyles.fieldGroup}>
            <label htmlFor="rv-callzen-url" className={localStyles.fieldLabel}>
              <span>API Base URL</span>
            </label>
            <input
              id="rv-callzen-url"
              type="url"
              className={localStyles.fullInput}
              placeholder="https://api.provider.example (enter when Callzenza AI Receptionist docs are received)"
              value={form.api_base_url}
              onChange={(e) => setForm((p) => ({ ...p, api_base_url: e.target.value }))}
            />
          </div>

          <div className={localStyles.twoColRow}>
            <div className={localStyles.fieldGroup}>
              <label htmlFor="rv-callzen-auth" className={localStyles.fieldLabel}>
                <span>API Authentication Type</span>
              </label>
              <select
                id="rv-callzen-auth"
                className={localStyles.fullSelect}
                value={form.auth_type}
                onChange={(e) => setForm((p) => ({ ...p, auth_type: e.target.value }))}
              >
                {AUTH_TYPE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            <div className={localStyles.fieldGroup}>
              <label htmlFor="rv-callzen-voice" className={localStyles.fieldLabel}>
                <span>Voice Protocol</span>
              </label>
              <select
                id="rv-callzen-voice"
                className={localStyles.fullSelect}
                value={form.voice_protocol}
                onChange={(e) => setForm((p) => ({ ...p, voice_protocol: e.target.value }))}
              >
                {VOICE_PROTOCOL_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className={localStyles.twoColRow}>
            <div className={localStyles.fieldGroup}>
              <label htmlFor="rv-callzen-creds" className={localStyles.fieldLabel}>
                <span>API Credentials</span>
                <span className={localStyles.fieldHint}>
                  {config?.has_api_credentials ? `Stored: ${config.api_credentials_masked}` : "Not stored"}
                </span>
              </label>
              <input
                id="rv-callzen-creds"
                type="password"
                autoComplete="new-password"
                className={localStyles.fullInput}
                placeholder={
                  config?.has_api_credentials
                    ? "Leave blank to keep stored encrypted credential"
                    : "Enter API key / token when provided"
                }
                value={form.api_credentials}
                onChange={(e) => setForm((p) => ({ ...p, api_credentials: e.target.value }))}
              />
              {config?.has_api_credentials && (
                <label className={localStyles.clearToggle}>
                  <input
                    type="checkbox"
                    checked={form.clear_api_credentials}
                    onChange={(e) => setForm((p) => ({ ...p, clear_api_credentials: e.target.checked }))}
                  />
                  <span>Clear stored API credentials</span>
                </label>
              )}
            </div>

            <div className={localStyles.fieldGroup}>
              <label htmlFor="rv-webhook-secret" className={localStyles.fieldLabel}>
                <span>Webhook Signing Secret</span>
                <span className={localStyles.fieldHint}>
                  {config?.has_webhook_secret ? `Stored: ${config.webhook_secret_masked}` : "Not stored"}
                </span>
              </label>
              <input
                id="rv-webhook-secret"
                type="password"
                autoComplete="new-password"
                className={localStyles.fullInput}
                placeholder={
                  config?.has_webhook_secret
                    ? "Leave blank to keep stored encrypted webhook secret"
                    : "Enter Callzenza AI Receptionist webhook signing secret when provided"
                }
                value={form.webhook_secret}
                onChange={(e) => setForm((p) => ({ ...p, webhook_secret: e.target.value }))}
              />
              {config?.has_webhook_secret && (
                <label className={localStyles.clearToggle}>
                  <input
                    type="checkbox"
                    checked={form.clear_webhook_secret}
                    onChange={(e) => setForm((p) => ({ ...p, clear_webhook_secret: e.target.checked }))}
                  />
                  <span>Clear stored webhook secret</span>
                </label>
              )}
            </div>
          </div>

          <div className={localStyles.fieldGroup}>
            <label htmlFor="rv-webhook-url" className={localStyles.fieldLabel}>
              <span>Webhook Callback URL (Read-only)</span>
            </label>
            <div className={localStyles.webhookRow}>
              <input
                id="rv-webhook-url"
                type="text"
                readOnly
                className={`${localStyles.fullInput} ${localStyles.webhookInput}`}
                value={fullWebhookUrl}
              />
              <button type="button" className={localStyles.copyBtn} onClick={handleCopyWebhook}>
                Copy URL
              </button>
            </div>
          </div>

          <div className={localStyles.formActions}>
            <button type="submit" className={styles.btnPrimary} disabled={saving}>
              {saving ? "Saving..." : "Save Configuration"}
            </button>
          </div>
        </form>
      </div>

      <div className={localStyles.sectionCard}>
        <h2 className={localStyles.sectionTitle}>
          Required Callzenza AI Receptionist Materials Pending Before Go-Live
        </h2>
        <ul className={localStyles.checklist}>
          {(config?.required_documentation || []).map((doc) => (
            <li key={doc}>{doc}</li>
          ))}
        </ul>
      </div>

      <div className={localStyles.sectionCard}>
        <h2 className={localStyles.sectionTitle}>Webhook Event Monitoring Log</h2>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Received At</th>
                <th>Event Type</th>
                <th>Verified</th>
                <th>Status</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {events.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center" }}>
                    No webhook deliveries recorded yet.
                  </td>
                </tr>
              ) : (
                events.map((ev) => (
                  <tr key={ev.id}>
                    <td>{new Date(ev.received_at).toLocaleString()}</td>
                    <td>{ev.event_type}</td>
                    <td>{ev.signature_verified ? "Yes" : "No"}</td>
                    <td>{ev.processing_status}</td>
                    <td className={localStyles.detailCell}>{ev.error_message || "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
