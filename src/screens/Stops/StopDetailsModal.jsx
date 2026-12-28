import StatusBadge from "../../components/StatusBadge.jsx";
import "../SchoolAdmin/popups/ProfileModal.scss";

export default function StopDetailsModal({ isOpen, stop, onClose }) {
  // UI rendering
  return !isOpen || !stop ? null : (
    <div className="profile-modal-overlay" onMouseDown={onClose}>
      <div
        className="profile-modal"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="profile-modal-header">
          <div>
            <h2>Stop Details</h2>
            <p>View stop coordinates, route and branch information.</p>
          </div>
          <button
            type="button"
            className="profile-modal-close"
            onClick={onClose}
          >
            <i className="bi bi-x"></i>
          </button>
        </div>

        <div className="profile-modal-body">
          <div className="profile-section">
            <h3 className="profile-section-title">Stop Information</h3>
            <div className="profile-account-grid">
              <div className="profile-field">
                <span className="field-label">Stop Name</span>
                <strong className="field-value">{stop.stopName || "-"}</strong>
              </div>

              <div className="profile-field">
                <span className="field-label">Latitude</span>
                <span className="field-value">
                  {stop.latitude !== null && stop.latitude !== undefined ? (
                    stop.latitude
                  ) : (
                    <span className="muted-cell">-</span>
                  )}
                </span>
              </div>

              <div className="profile-field">
                <span className="field-label">Longitude</span>
                <span className="field-value">
                  {stop.longitude !== null && stop.longitude !== undefined ? (
                    stop.longitude
                  ) : (
                    <span className="muted-cell">-</span>
                  )}
                </span>
              </div>

              <div className="profile-field">
                <span className="field-label">Route</span>
                <span className="field-value">
                  {stop.routeName ? (
                    stop.routeName
                  ) : (
                    <span className="muted-cell">Not on a route</span>
                  )}
                </span>
              </div>

              <div className="profile-field">
                <span className="field-label">Sequence</span>
                <span className="field-value">
                  {stop.sequence !== null && stop.sequence !== undefined ? (
                    stop.sequence
                  ) : (
                    <span className="muted-cell">-</span>
                  )}
                </span>
              </div>

              <div className="profile-field">
                <span className="field-label">Branch</span>
                <span className="field-value">
                  {stop.branchName ? (
                    stop.branchName
                  ) : (
                    <span className="muted-cell">Not assigned</span>
                  )}
                </span>
              </div>

              <div className="profile-field">
                <span className="field-label">Status</span>
                <div className="field-badge">
                  <StatusBadge status={stop.isActive ? "Active" : "Inactive"} />
                </div>
              </div>

              <div className="profile-field">
                <span className="field-label">Created</span>
                <span className="field-value">{stop.createdAt || "-"}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="profile-modal-footer">
          <button type="button" className="modal-cancel" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
