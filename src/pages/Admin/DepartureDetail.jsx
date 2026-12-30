import React, { useState, useEffect, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { groupToursAdminService } from "../../services/groupToursAdmin.service";
import { formatINR, formatDate } from "../../utils/formatter";
import styles from "./DepartureDetail.module.css";

export default function DepartureDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("passengers"); // passengers, waitlist, activity

  // Modals
  const [manualBookingOpen, setManualBookingOpen] = useState(false);
  const [blockSeatsOpen, setBlockSeatsOpen] = useState(false);
  const [capacityOpen, setCapacityOpen] = useState(false);
  const [moveTravellerBooking, setMoveTravellerBooking] = useState(null);
  const [allDepartures, setAllDepartures] = useState([]);

  // Form states
  const [manualForm, setManualForm] = useState({
    name: "",
    phone: "",
    email: "",
    seats: 1,
    room_type: "twin",
    amount_paid: 0,
    payment_mode: "CASH",
    notes: "",
  });

  const [blockForm, setBlockForm] = useState({
    seats: 1,
    reason: "",
  });

  const [newCapacity, setNewCapacity] = useState(30);
  const [targetDepartureId, setTargetDepartureId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [actionMessage, setActionMessage] = useState(null);

  const loadData = useCallback(() => {
    setLoading(true);
    groupToursAdminService
      .getAdminDepartureDetail(id)
      .then((res) => {
        setData(res);
        setNewCapacity(res.departure.capacity);
      })
      .catch((err) => {
        setError(err?.response?.data?.error?.message || err?.message || "Failed to load departure details");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Load other departures when move traveller modal opens
  const openMoveTraveller = (booking) => {
    setMoveTravellerBooking(booking);
    groupToursAdminService.getAdminDepartures({ package_id: data?.departure?.package_id })
      .then((res) => {
        // filter out current departure
        setAllDepartures(res.filter((d) => String(d.id) !== String(id)));
      })
      .catch(() => setAllDepartures([]));
  };

  const handleManualBookingSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setActionMessage(null);
    try {
      await groupToursAdminService.addManualBooking(id, {
        ...manualForm,
        amount_paid: Math.round(Number(manualForm.amount_paid) * 100), // convert to paise
      });
      setManualBookingOpen(false);
      setManualForm({
        name: "",
        phone: "",
        email: "",
        seats: 1,
        room_type: "twin",
        amount_paid: 0,
        payment_mode: "CASH",
        notes: "",
      });
      loadData();
    } catch (err) {
      setActionMessage({ type: "error", text: err?.response?.data?.error?.message || "Failed to add manual booking" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleBlockSeatsSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setActionMessage(null);
    try {
      await groupToursAdminService.blockSeats(id, Number(blockForm.seats), blockForm.reason);
      setBlockSeatsOpen(false);
      setBlockForm({ seats: 1, reason: "" });
      loadData();
    } catch (err) {
      setActionMessage({ type: "error", text: err?.response?.data?.error?.message || "Failed to block seats" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnblock = async () => {
    if (!window.confirm("Are you sure you want to unblock all blocked seats?")) return;
    try {
      await groupToursAdminService.unblockSeats(id);
      loadData();
    } catch (err) {
      alert(err?.response?.data?.error?.message || "Failed to unblock seats");
    }
  };

  const handleCapacitySubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setActionMessage(null);
    try {
      await groupToursAdminService.changeCapacity(id, Number(newCapacity));
      setCapacityOpen(false);
      loadData();
    } catch (err) {
      setActionMessage({ type: "error", text: err?.response?.data?.error?.message || "Failed to update capacity" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReleaseHold = async (holdId) => {
    if (!window.confirm("Release this hold and return seats to the available pool?")) return;
    try {
      await groupToursAdminService.releaseHold(id, holdId);
      loadData();
    } catch (err) {
      alert(err?.response?.data?.error?.message || "Failed to release hold");
    }
  };

  const handleMoveTravellerSubmit = async (e) => {
    e.preventDefault();
    if (!targetDepartureId) return;
    setSubmitting(true);
    setActionMessage(null);
    try {
      await groupToursAdminService.moveTraveller(moveTravellerBooking.booking_id, Number(targetDepartureId));
      setMoveTravellerBooking(null);
      setTargetDepartureId("");
      loadData();
    } catch (err) {
      setActionMessage({ type: "error", text: err?.response?.data?.error?.message || "Failed to move traveller" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleNotifyWaitlistNext = async () => {
    try {
      const res = await groupToursAdminService.notifyWaitlistNext(id);
      alert(res.message);
      loadData();
    } catch (err) {
      alert(err?.response?.data?.error?.message || "Failed to notify waitlist");
    }
  };

  const handleOfferSeat = async (wlId) => {
    const hours = prompt("Enter priority hold duration in hours:", "24");
    if (!hours) return;
    try {
      await groupToursAdminService.offerSeatToWaitlist(id, wlId, Number(hours));
      loadData();
    } catch (err) {
      alert(err?.response?.data?.error?.message || "Failed to offer seat");
    }
  };

  const handleRemoveWaitlist = async (wlId) => {
    if (!window.confirm("Remove this entry from the waitlist?")) return;
    try {
      await groupToursAdminService.removeWaitlistEntry(id, wlId);
      loadData();
    } catch (err) {
      alert(err?.response?.data?.error?.message || "Failed to remove waitlist entry");
    }
  };

  if (loading) {
    return <div style={{ padding: 32, textAlign: "center", color: "var(--muted)" }}>Loading departure details...</div>;
  }

  if (error || !data) {
    return (
      <div style={{ padding: 32, textAlign: "center" }}>
        <p style={{ color: "#ef4444", marginBottom: 16 }}>{error || "Departure not found"}</p>
        <Link to="/admin/departures" className="btn primary sm">Back to Departures</Link>
      </div>
    );
  }

  const {
    departure: dep,
    passengers = [],
    holds = [],
    waitlists = [],
    audit_logs = [],
  } = data;
  const capacity = dep.capacity || 30;
  const booked = dep.booked || 0;
  const held = dep.active_holds || 0;
  const blocked = dep.blocked_seats || 0;
  const available = dep.available_seats || 0;

  // Stacked bar percentages
  const bookedPct = Math.min(100, (booked / capacity) * 100);
  const heldPct = Math.min(100, (held / capacity) * 100);
  const blockedPct = Math.min(100, (blocked / capacity) * 100);
  const availablePct = Math.max(0, 100 - bookedPct - heldPct - blockedPct);

  return (
    <div style={{ padding: "0 8px 48px" }}>
      {/* HEADER */}
      <div className={styles.departureDetailHeader}>
        <div className={styles.titleArea}>
          <Link to="/admin/departures" className={styles.backLink}>
            &larr; Back to Departures List
          </Link>
          <h1>{data.package_title}</h1>
          <p className={styles.titleSub}>
            {formatDate(dep.start_date)} - {formatDate(dep.end_date)} • Departs from <strong>{dep.departure_city}</strong> • Status: <span style={{ fontWeight: 700, color: "var(--primary)" }}>{dep.status}</span>
          </p>
        </div>

        {/* EXPORT ACTION BUTTONS */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <a
            href={groupToursAdminService.getPassengerCsvUrl(id)}
            download
            className="btn ghost sm"
            style={{ border: "1px solid var(--border)", textDecoration: "none" }}
          >
            📥 Passengers (CSV)
          </a>
          <a
            href={groupToursAdminService.getPassengerPdfUrl(id)}
            download
            className="btn ghost sm"
            style={{ border: "1px solid var(--border)", textDecoration: "none" }}
          >
            📄 Passengers (PDF)
          </a>
          <a
            href={groupToursAdminService.getRoomingCsvUrl(id)}
            download
            className="btn ghost sm"
            style={{ border: "1px solid var(--border)", textDecoration: "none" }}
          >
            📥 Rooming (CSV)
          </a>
          <a
            href={groupToursAdminService.getRoomingPdfUrl(id)}
            download
            className="btn ghost sm"
            style={{ border: "1px solid var(--border)", textDecoration: "none" }}
          >
            📄 Rooming (PDF)
          </a>
        </div>
      </div>

      {actionMessage && (
        <div
          style={{
            padding: "10px 14px",
            borderRadius: 8,
            marginBottom: 16,
            background: actionMessage.type === "error" ? "#fef2f2" : "#f0fdf4",
            color: actionMessage.type === "error" ? "#dc2626" : "#16a34a",
            fontWeight: 600,
          }}
        >
          {actionMessage.text}
        </div>
      )}

      {/* SEATS STACKED BAR PANEL */}
      <div className={styles.seatsPanel}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0, fontSize: "1.1rem" }}>Seats Availability & Allocation</h3>
          <span style={{ fontSize: "0.85rem", color: "var(--muted)" }}>
            Total Capacity: <strong>{capacity} seats</strong>
          </span>
        </div>

        {/* Stacked Bar */}
        <div className={styles.stackedBarContainer}>
          <div className={styles.stackedBar}>
            <div className={styles.barBooked} style={{ width: `${bookedPct}%` }} title={`Booked: ${booked}`} />
            <div className={styles.barHeld} style={{ width: `${heldPct}%` }} title={`Held: ${held}`} />
            <div className={styles.barBlocked} style={{ width: `${blockedPct}%` }} title={`Blocked: ${blocked}`} />
            <div className={styles.barAvailable} style={{ width: `${availablePct}%` }} title={`Available: ${available}`} />
          </div>
        </div>

        {/* Legend */}
        <div className={styles.seatsLegend}>
          <div className={styles.legendItem}>
            <div className={styles.legendDot} style={{ background: "#3b82f6" }} />
            <span>Booked: {booked}</span>
          </div>
          <div className={styles.legendItem}>
            <div className={styles.legendDot} style={{ background: "#f59e0b" }} />
            <span>Held: {held}</span>
          </div>
          <div className={styles.legendItem}>
            <div className={styles.legendDot} style={{ background: "#64748b" }} />
            <span>Blocked: {blocked} {dep.blocked_reason ? `(${dep.blocked_reason})` : ""}</span>
          </div>
          <div className={styles.legendItem}>
            <div className={styles.legendDot} style={{ background: "#10b981" }} />
            <span>Available: {available}</span>
          </div>
        </div>

        {/* Seat Controls Actions */}
        <div className={styles.seatsActions}>
          <button className="btn primary sm" onClick={() => setManualBookingOpen(true)}>
            + Add Manual Booking
          </button>
          <button className="btn ghost sm" style={{ border: "1px solid var(--border)" }} onClick={() => setBlockSeatsOpen(true)}>
            🔒 Block Seats
          </button>
          {blocked > 0 && (
            <button className="btn ghost sm" style={{ border: "1px solid #fecaca", color: "#dc2626" }} onClick={handleUnblock}>
              🔓 Unblock Seats ({blocked})
            </button>
          )}
          <button className="btn ghost sm" style={{ border: "1px solid var(--border)" }} onClick={() => setCapacityOpen(true)}>
            ⚙️ Change Capacity ({capacity})
          </button>
        </div>

        {/* Active Holds List */}
        {holds && holds.length > 0 && (
          <div style={{ marginTop: 20, paddingTop: 14, borderTop: "1px solid var(--border)" }}>
            <h4 style={{ margin: "0 0 10px", fontSize: "0.9rem", color: "var(--muted)" }}>Active Seat Holds ({holds.length})</h4>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {holds.map((h) => (
                <div
                  key={h.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "8px 12px",
                    background: "var(--surface-alt)",
                    borderRadius: 8,
                    fontSize: "0.85rem",
                  }}
                >
                  <div>
                    <strong>{h.seats} seat(s)</strong> • Session: <code>{h.session_id.slice(0, 14)}...</code>
                    <span style={{ marginLeft: 12, color: "#f59e0b", fontWeight: 600 }}>
                      Expires at {new Date(h.expires_at).toLocaleTimeString()}
                    </span>
                  </div>
                  <button className="btn ghost sm" style={{ color: "#ef4444", padding: "3px 8px" }} onClick={() => handleReleaseHold(h.id)}>
                    Release Hold
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* TABS */}
      <div className={styles.tabNav}>
        <button
          className={`${styles.tabBtn} ${activeTab === "passengers" ? styles.tabBtnActive : ""}`}
          onClick={() => setActiveTab("passengers")}
        >
          Passengers ({passengers.length})
        </button>
        <button
          className={`${styles.tabBtn} ${activeTab === "waitlist" ? styles.tabBtnActive : ""}`}
          onClick={() => setActiveTab("waitlist")}
        >
          Waitlist ({waitlists.length})
        </button>
        <button
          className={`${styles.tabBtn} ${activeTab === "activity" ? styles.tabBtnActive : ""}`}
          onClick={() => setActiveTab("activity")}
        >
          Activity Log ({audit_logs.length})
        </button>
      </div>

      {/* TAB 1: PASSENGERS */}
      {activeTab === "passengers" && (
        <div className={styles.tableContainer}>
          <table className={styles.adminTable}>
            <thead>
              <tr>
                <th>Booking Ref</th>
                <th>Traveller Name</th>
                <th>Phone</th>
                <th>Seats</th>
                <th>Room Type</th>
                <th>Payment Status</th>
                <th>Paid Amount</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {passengers.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: "center", padding: 32, color: "var(--muted)" }}>
                    No confirmed passengers booked for this departure yet.
                  </td>
                </tr>
              ) : (
                passengers.map((p) => (
                  <tr key={p.booking_id}>
                    <td><strong>{p.booking_ref}</strong></td>
                    <td>{p.customer_name}</td>
                    <td>{p.phone || "-"}</td>
                    <td>{p.total_seats}</td>
                    <td style={{ textTransform: "capitalize" }}>{p.room_type}</td>
                    <td>
                      <span
                        style={{
                          display: "inline-block",
                          padding: "2px 8px",
                          borderRadius: 4,
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          background: p.payment_status === "CONFIRMED" ? "rgba(16, 185, 129, 0.15)" : "rgba(245, 158, 11, 0.15)",
                          color: p.payment_status === "CONFIRMED" ? "#10b981" : "#f59e0b",
                        }}
                      >
                        {p.payment_status}
                      </span>
                    </td>
                    <td>{formatINR(p.paid_amount)}</td>
                    <td>
                      <div className={styles.actionBtnGroup}>
                        <button
                          className={`${styles.btnSm} ${styles.btnSmPrimary}`}
                          onClick={() => openMoveTraveller(p)}
                        >
                          Move Departure
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 2: WAITLIST */}
      {activeTab === "waitlist" && (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <span style={{ fontSize: "0.9rem", color: "var(--muted)" }}>
              Customers waiting for seats to open up in FIFO priority order.
            </span>
            <button className="btn primary sm" onClick={handleNotifyWaitlistNext}>
              📢 Notify Next in Line
            </button>
          </div>
          <div className={styles.tableContainer}>
            <table className={styles.adminTable}>
              <thead>
                <tr>
                  <th>Position</th>
                  <th>Customer Name</th>
                  <th>Mobile</th>
                  <th>Email</th>
                  <th>Seats</th>
                  <th>Status</th>
                  <th>Priority Expiry</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {waitlists.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: "center", padding: 32, color: "var(--muted)" }}>
                      Waitlist is currently empty.
                    </td>
                  </tr>
                ) : (
                  waitlists.map((w, idx) => (
                    <tr key={w.id}>
                      <td>#{idx + 1}</td>
                      <td><strong>{w.name}</strong></td>
                      <td>{w.mobile}</td>
                      <td>{w.email}</td>
                      <td>{w.seats} seat(s)</td>
                      <td>
                        <span
                          style={{
                            padding: "2px 8px",
                            borderRadius: 4,
                            fontSize: "0.75rem",
                            fontWeight: 700,
                            background: w.status === "NOTIFIED" ? "#fef3c7" : "#e2e8f0",
                            color: w.status === "NOTIFIED" ? "#b45309" : "#475569",
                          }}
                        >
                          {w.status}
                        </span>
                      </td>
                      <td>{w.priority_expires_at ? new Date(w.priority_expires_at).toLocaleString() : "-"}</td>
                      <td>
                        <div className={styles.actionBtnGroup}>
                          <button
                            className={`${styles.btnSm} ${styles.btnSmPrimary}`}
                            onClick={() => handleOfferSeat(w.id)}
                          >
                            Offer Seat
                          </button>
                          <button
                            className={`${styles.btnSm} ${styles.btnSmDanger}`}
                            onClick={() => handleRemoveWaitlist(w.id)}
                          >
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: ACTIVITY LOG */}
      {activeTab === "activity" && (
        <div className={styles.tableContainer}>
          <table className={styles.adminTable}>
            <thead>
              <tr>
                <th>Date & Time</th>
                <th>Action</th>
                <th>Performed By</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {audit_logs.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: "center", padding: 32, color: "var(--muted)" }}>
                    No audit logs recorded for this departure yet.
                  </td>
                </tr>
              ) : (
                audit_logs.map((l) => (
                  <tr key={l.id}>
                    <td>{new Date(l.created_at).toLocaleString()}</td>
                    <td>
                      <span style={{ fontWeight: 700, color: "var(--primary)" }}>{l.action}</span>
                    </td>
                    <td>{l.performed_by_email || "System"}</td>
                    <td>
                      <pre style={{ margin: 0, fontSize: "0.75rem", background: "var(--surface-alt)", padding: "4px 8px", borderRadius: 4 }}>
                        {JSON.stringify(l.details, null, 2)}
                      </pre>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL: MANUAL BOOKING */}
      {manualBookingOpen && (
        <div className={styles.modalOverlay} onClick={() => setManualBookingOpen(false)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 style={{ margin: 0 }}>Add Manual / Offline Booking</h3>
              <button className={styles.modalClose} onClick={() => setManualBookingOpen(false)}>×</button>
            </div>
            <form onSubmit={handleManualBookingSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label style={{ fontSize: "0.85rem", fontWeight: 600 }}>Guest Name *</label>
                <input
                  type="text"
                  required
                  style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid var(--border)" }}
                  value={manualForm.name}
                  onChange={(e) => setManualForm({ ...manualForm, name: e.target.value })}
                />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: "0.85rem", fontWeight: 600 }}>Phone Number *</label>
                  <input
                    type="text"
                    required
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid var(--border)" }}
                    value={manualForm.phone}
                    onChange={(e) => setManualForm({ ...manualForm, phone: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{ fontSize: "0.85rem", fontWeight: 600 }}>Email Address</label>
                  <input
                    type="email"
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid var(--border)" }}
                    value={manualForm.email}
                    onChange={(e) => setManualForm({ ...manualForm, email: e.target.value })}
                  />
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: "0.85rem", fontWeight: 600 }}>Seats to Book *</label>
                  <input
                    type="number"
                    min="1"
                    max={available}
                    required
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid var(--border)" }}
                    value={manualForm.seats}
                    onChange={(e) => setManualForm({ ...manualForm, seats: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label style={{ fontSize: "0.85rem", fontWeight: 600 }}>Room Type</label>
                  <select
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid var(--border)" }}
                    value={manualForm.room_type}
                    onChange={(e) => setManualForm({ ...manualForm, room_type: e.target.value })}
                  >
                    <option value="twin">Twin Sharing</option>
                    <option value="triple">Triple Sharing</option>
                    <option value="single_supplement">Single Room</option>
                  </select>
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: "0.85rem", fontWeight: 600 }}>Amount Paid (Rs) *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid var(--border)" }}
                    value={manualForm.amount_paid}
                    onChange={(e) => setManualForm({ ...manualForm, amount_paid: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label style={{ fontSize: "0.85rem", fontWeight: 600 }}>Payment Mode</label>
                  <select
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid var(--border)" }}
                    value={manualForm.payment_mode}
                    onChange={(e) => setManualForm({ ...manualForm, payment_mode: e.target.value })}
                  >
                    <option value="CASH">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="BANK_TRANSFER">Bank Transfer / NEFT</option>
                    <option value="CHEQUE">Cheque</option>
                  </select>
                </div>
              </div>
              <div>
                <label style={{ fontSize: "0.85rem", fontWeight: 600 }}>Internal Notes</label>
                <textarea
                  rows="2"
                  style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid var(--border)" }}
                  value={manualForm.notes}
                  onChange={(e) => setManualForm({ ...manualForm, notes: e.target.value })}
                />
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
                <button type="button" className="btn ghost" style={{ flex: 1 }} onClick={() => setManualBookingOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn primary" style={{ flex: 1 }} disabled={submitting}>
                  {submitting ? "Booking..." : "Confirm Booking"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: BLOCK SEATS */}
      {blockSeatsOpen && (
        <div className={styles.modalOverlay} onClick={() => setBlockSeatsOpen(false)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 style={{ margin: 0 }}>Block Seats (Internal Reserve)</h3>
              <button className={styles.modalClose} onClick={() => setBlockSeatsOpen(false)}>×</button>
            </div>
            <form onSubmit={handleBlockSeatsSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label style={{ fontSize: "0.85rem", fontWeight: 600 }}>Number of Seats to Block *</label>
                <input
                  type="number"
                  min="1"
                  max={available}
                  required
                  style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid var(--border)" }}
                  value={blockForm.seats}
                  onChange={(e) => setBlockForm({ ...blockForm, seats: Number(e.target.value) })}
                />
              </div>
              <div>
                <label style={{ fontSize: "0.85rem", fontWeight: 600 }}>Internal Reason / Justification *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Corporate hold, tour leader buffer, partner quota"
                  style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid var(--border)" }}
                  value={blockForm.reason}
                  onChange={(e) => setBlockForm({ ...blockForm, reason: e.target.value })}
                />
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
                <button type="button" className="btn ghost" style={{ flex: 1 }} onClick={() => setBlockSeatsOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn primary" style={{ flex: 1 }} disabled={submitting}>
                  {submitting ? "Saving..." : "Block Seats"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CAPACITY */}
      {capacityOpen && (
        <div className={styles.modalOverlay} onClick={() => setCapacityOpen(false)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 style={{ margin: 0 }}>Change Total Capacity</h3>
              <button className={styles.modalClose} onClick={() => setCapacityOpen(false)}>×</button>
            </div>
            <form onSubmit={handleCapacitySubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label style={{ fontSize: "0.85rem", fontWeight: 600 }}>New Capacity *</label>
                <input
                  type="number"
                  min={booked + held + blocked}
                  required
                  style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid var(--border)" }}
                  value={newCapacity}
                  onChange={(e) => setNewCapacity(Number(e.target.value))}
                />
                <p style={{ margin: "4px 0 0", fontSize: "0.75rem", color: "var(--muted)" }}>
                  Cannot be lower than <strong>{booked + held + blocked}</strong> (Booked: {booked}, Held: {held}, Blocked: {blocked})
                </p>
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
                <button type="button" className="btn ghost" style={{ flex: 1 }} onClick={() => setCapacityOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn primary" style={{ flex: 1 }} disabled={submitting}>
                  {submitting ? "Updating..." : "Save Capacity"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: MOVE TRAVELLER */}
      {moveTravellerBooking && (
        <div className={styles.modalOverlay} onClick={() => setMoveTravellerBooking(null)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 style={{ margin: 0 }}>Move Traveller to Another Departure</h3>
              <button className={styles.modalClose} onClick={() => setMoveTravellerBooking(null)}>×</button>
            </div>
            <form onSubmit={handleMoveTravellerSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <p style={{ fontSize: "0.85rem", color: "var(--muted)", margin: 0 }}>
                Moving <strong>{moveTravellerBooking.customer_name}</strong> ({moveTravellerBooking.total_seats} seats) from <strong>{dep.departure_city} ({formatDate(dep.start_date)})</strong>.
              </p>
              <div>
                <label style={{ fontSize: "0.85rem", fontWeight: 600 }}>Select Target Departure *</label>
                <select
                  required
                  style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid var(--border)" }}
                  value={targetDepartureId}
                  onChange={(e) => setTargetDepartureId(e.target.value)}
                >
                  <option value="">-- Choose destination departure --</option>
                  {allDepartures.map((d) => (
                    <option key={d.id} value={d.id} disabled={d.available < moveTravellerBooking.total_seats}>
                      {formatDate(d.start_date)} - {d.departure_city} ({d.available} seats left)
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
                <button type="button" className="btn ghost" style={{ flex: 1 }} onClick={() => setMoveTravellerBooking(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn primary" style={{ flex: 1 }} disabled={submitting || !targetDepartureId}>
                  {submitting ? "Moving..." : "Confirm Move"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
