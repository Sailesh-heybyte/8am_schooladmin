import { useState, useEffect } from "react";
import StatusBadge from "../../components/StatusBadge.jsx";
import DirectionBadge from "../../components/DirectionBadge.jsx";
import { getTrip } from "../../api/trips.js";
import { formatDateTime, formatDateDMY } from "../../utils/helpers.js";
import "../SchoolAdmin/popups/ProfileModal.scss";

export default function TripDetailsModal({ isOpen = true, tripId, onClose }) {
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen || !tripId) return;

    let isMounted = true;

    getTrip(tripId)
      .then((data) => {
        if (!isMounted) return;
        setTrip(data);
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err.message || "Failed to load trip details.");
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, tripId]);

  // UI rendering
  return !isOpen || !tripId ? null : (
    <div className="profile-modal-overlay" onMouseDown={onClose}>
      <div
        className="profile-modal"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="profile-modal-header">
          <div>
            <h2>Trip Details</h2>
            <p>View trip details and execution timing.</p>
          </div>
          <button
            type="button"
            className="profile-modal-close"
            onClick={onClose}
          >
            <i className="bi bi-x"></i>
          </button>
        </div>

        {loading ? (
          <div className="profile-modal-body">
            <p className="empty-permissions">Loading trip details...</p>
          </div>
        ) : error ? (
          <div className="profile-modal-body">
            <p className="empty-permissions is-error">
              {error}
            </p>
          </div>
        ) : trip ? (
          <div className="profile-modal-body">
            <div className="profile-section">
              <h3 className="profile-section-title">Trip</h3>
              <div className="profile-account-grid">
                <div className="profile-field">
                  <span className="field-label">Date</span>
                  <strong className="field-value">{formatDateDMY(trip.tripDate)}</strong>
                </div>

                <div className="profile-field">
                  <span className="field-label">Direction</span>
                  <div className="field-badge">
                    <DirectionBadge direction={trip.direction} />
                  </div>
                </div>

                <div className="profile-field">
                  <span className="field-label">Status</span>
                  <div className="field-badge">
                    <StatusBadge status={trip.status} />
                  </div>
                </div>
              </div>
            </div>

            <div className="profile-section">
              <h3 className="profile-section-title">Timing</h3>
              <div className="profile-account-grid">
                <div className="profile-field">
                  <span className="field-label">Started At</span>
                  <span className="field-value">
                    {formatDateTime(trip.startedAt)}
                  </span>
                </div>

                <div className="profile-field">
                  <span className="field-label">Ended At</span>
                  <span className="field-value">
                    {trip.endedAt === null
                      ? "In progress"
                      : formatDateTime(trip.endedAt)}
                  </span>
                </div>
              </div>
            </div>

            <div className="profile-section">
              <h3 className="profile-section-title">Assignment</h3>
              <div className="profile-account-grid">
                <div className="profile-field">
                  <span className="field-label">Bus Number</span>
                  <span className="field-value">
                    {trip.registrationNumber}
                  </span>
                </div>

                <div className="profile-field">
                  <span className="field-label">Route</span>
                  <span className="field-value">
                    {trip.routeName}
                  </span>
                </div>

                <div className="profile-field">
                  <span className="field-label">Driver</span>
                  <span className="field-value">
                    {trip.driverName}
                  </span>
                </div>

                <div className="profile-field">
                  <span className="field-label">Branch</span>
                  <span className="field-value">
                    {trip.branchName}
                  </span>
                </div>
              </div>
            </div>

            <div className="profile-section">
              <h3 className="profile-section-title">Record</h3>
              <div className="profile-account-grid">
                <div className="profile-field">
                  <span className="field-label">Started By</span>
                  <span className="field-value">
                    {trip.startedByName}
                  </span>
                </div>

                <div className="profile-field profile-field-wide">
                  <span className="field-label">Created At</span>
                  <span className="field-value">
                    {formatDateTime(trip.createdAt)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        <div className="profile-modal-footer">
          <button type="button" className="modal-cancel" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
