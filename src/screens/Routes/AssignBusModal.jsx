import { useState, useEffect } from "react";
import { assignBus } from "../../api/routes.js";
import { getBuses } from "../../api/buses.js";
import "../Roles/RoleModal.scss";
import TypeAhead from "../../components/TypeAhead.jsx";

export default function AssignBusModal({
  isOpen,
  route,
  onClose,
  onSaved,
}) {
  const [buses, setBuses] = useState([]);
  const [selectedBusId, setSelectedBusId] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    setLoading(true);
    setLoadError("");
    setError("");
    setSelectedBusId("");

    getBuses()
      .then((data) => {
        if (!isMounted) return;
        setBuses(data.filter((bus) => bus.branchId === route.branchId));
      })
      .catch((err) => {
        if (!isMounted) return;
        setLoadError(err.message || "Failed to load buses.");
      })
      .finally(() => {
        if (isMounted) {
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, route]);

  // Event handlers
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!selectedBusId) {
      setError("Please select a bus.");
      return;
    }

    setIsSubmitting(true);

    try {
      await assignBus(route.id, selectedBusId);
      if (onSaved) {
        await onSaved();
      }
      onClose();
    } catch (err) {
      setError(err.message || "Failed to assign bus. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const isSaveDisabled =
    isSubmitting ||
    loading ||
    Boolean(loadError) ||
    buses.length === 0 ||
    !selectedBusId;

  const requestClose = () => {
    if (isSubmitting) return;
    onClose();
  };

  // UI rendering
  return !isOpen || !route ? null : (
    <div className="add-user-overlay">
      <div
        className="add-user-modal is-narrow"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="add-user-header">
          <div>
            <h2>Assign Bus</h2>
            <p>Assign a bus to {route.routeName}.</p>
          </div>
          <button
            type="button"
            className="add-user-close"
            onClick={requestClose}
            disabled={isSubmitting}
          >
            <i className="bi bi-x"></i>
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="add-user-body">
            <div className="form-section">
              <h3 className="form-section-title">Bus Assignment</h3>

              <div className="form-row">
                <div className="form-field is-full">
                  <label htmlFor="assign-route-name">Route</label>
                  <input
                    id="assign-route-name"
                    type="text"
                    value={route.routeName}
                    readOnly
                    disabled
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-field is-full">
                  <label htmlFor="assign-bus-select">Bus *</label>
                  <TypeAhead
                    options={buses.map((b) => ({
                      value: b.id,
                      label: b.registrationNumber
                        ? `${b.busName} (${b.registrationNumber})`
                        : b.busName,
                    }))}
                    value={selectedBusId}
                    onChange={setSelectedBusId}
                    placeholder="Select a bus..."
                    disabled={isSubmitting || loading || Boolean(loadError)}
                    loading={loading}
                    emptyMessage="No buses in this branch. Add a bus first."
                    noMatchMessage="No buses found"
                  />

                  {loadError && (
                    <span className="roles-error">
                      {loadError}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {error && <div className="add-user-error">{error}</div>}

          <div className="add-user-footer">
            <button
              type="button"
              className="modal-cancel"
              onClick={requestClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="modal-save"
              disabled={isSaveDisabled}
            >
              {isSubmitting ? "Assigning..." : "Assign Bus"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
