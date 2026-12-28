import { useState, useEffect, useMemo } from "react";
import PageTitle from "../../components/PageTitle.jsx";
import DataTable from "../../components/DataTable.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import TypeAhead from "../../components/TypeAhead.jsx";
import DirectionBadge from "../../components/DirectionBadge.jsx";
import TripDetailsModal from "./TripDetailsModal.jsx";
import AccessRestricted from "../../components/AccessRestricted.jsx";
import { isPermissionDenied } from "../../utils/errors.js";
import { useDebouncedLoading } from "../../hooks/useDebouncedLoading.js";
import { getTrips } from "../../api/trips.js";
import { normalizeDateToYMD, formatDateDMY } from "../../utils/helpers.js";

const formatTime = (dateStr) => {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? "-" : d.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata" });
};

export default function Trips() {
  // State management
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [direction, setDirection] = useState("");
  const [status, setStatus] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTripId, setSelectedTripId] = useState(null);

  const showLoading = useDebouncedLoading(loading, 250);

  // Effects
  useEffect(() => {
    let isMounted = true;

    getTrips()
      .then((data) => {
        if (!isMounted) return;
        setTrips(data);
        setError(null);
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [reloadTick]);

  // Data processing
  const filteredTrips = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();

    return trips.filter((trip) => {
      if (query) {
        const busMatch = (trip.busId || "").toLowerCase().includes(query);
        const routeMatch = (trip.routeId || "").toLowerCase().includes(query);
        const routeNameMatch = (trip.routeName || "").toLowerCase().includes(query);
        const regMatch = (trip.registrationNumber || "").toLowerCase().includes(query);
        const driverMatch = (trip.driverName || "").toLowerCase().includes(query);
        if (
          !busMatch &&
          !routeMatch &&
          !routeNameMatch &&
          !regMatch &&
          !driverMatch
        )
          return false;
      }

      if (direction && trip.direction !== direction) {
        return false;
      }

      if (status && trip.status !== status) {
        return false;
      }

      if (selectedDate && normalizeDateToYMD(trip.tripDate) !== selectedDate) {
        return false;
      }

      return true;
    });
  }, [trips, searchQuery, direction, status, selectedDate]);

  const hasActiveFilters = Boolean(
    searchQuery || direction || status || selectedDate
  );

  // Event handlers
  const reloadTrips = () => {
    setLoading(true);
    setError(null);
    setReloadTick((prev) => prev + 1);
  };

  const handleClearFilters = () => {
    setSearchQuery("");
    setDirection("");
    setStatus("");
    setSelectedDate("");
  };

  // UI rendering
  return isPermissionDenied(error) ? (
    <>
      <PageTitle
        title="Trips"
        description="View driver trips and transport runs."
      />
      <AccessRestricted resource="trips" onRetry={reloadTrips} />
    </>
  ) : (
    <>
      <PageTitle
        title="Trips"
        description="View driver trips and transport runs."
      />

      <div className="filter-card admin-filter">
        <div className="filter-row">
          <div className="filter-group">
            <label>Direction:</label>
            <TypeAhead
              options={[
                { value: "AM_PICKUP", label: "Morning pickup" },
                { value: "PM_DROP", label: "Evening drop" },
              ]}
              value={direction}
              onChange={setDirection}
              placeholder="All"
              noMatchMessage="No directions found"
            />
          </div>

          <div className="filter-group">
            <label>Status:</label>
            <TypeAhead
              options={[
                { value: "active", label: "Active" },
                { value: "ended", label: "Ended" },
              ]}
              value={status}
              onChange={setStatus}
              placeholder="All"
              noMatchMessage="No statuses found"
            />
          </div>

          <div className="filter-group">
            <label>Date:</label>
            <input
              id="trip-date"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              className="secondary-button"
              onClick={handleClearFilters}
            >
              Clear
            </button>
          )}
        </div>

        <input
          id="trip-search"
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by bus, route or driver..."
        />
      </div>

      {error && (
        <div className="table-state-card">
          <div className="state-icon-badge danger">
            <i className="bi bi-exclamation-triangle"></i>
          </div>
          <h3>Couldn't load trips</h3>
          <p>{error.message}</p>
          <button
            type="button"
            className="state-action-btn secondary"
            onClick={reloadTrips}
          >
            <i className="bi bi-arrow-clockwise"></i>
            <span>Retry</span>
          </button>
        </div>
      )}

      {error && trips.length === 0 ? null : loading ? (
        <div className="table-card">
          <div className="table-empty">
            <span>{showLoading ? "Loading…" : ""}</span>
          </div>
        </div>
      ) : trips.length === 0 ? (
        <div className="branch-empty-card">
          <i className="bi bi-clock-history"></i>
          <h3>No trips found</h3>
          <p>Trips started by drivers will appear here.</p>
        </div>
      ) : filteredTrips.length === 0 ? (
        <div className="branch-empty-card">
          <i className="bi bi-funnel"></i>
          <h3>No matching trips found</h3>
          <p>
            No trips match your filter criteria. Try adjusting or clearing your
            filters.
          </p>
          <button
            type="button"
            className="branch-empty-action"
            onClick={handleClearFilters}
          >
            Clear filters
          </button>
        </div>
      ) : (
        <DataTable
          headers={[
            { label: "Date", sortKey: "tripDate" },
            "Direction",
            { label: "Bus Number", sortKey: "registrationNumber" },
            { label: "Route", sortKey: "routeName" },
            { label: "Started", sortKey: "startedAt" },
            { label: "Status", sortKey: "status" },
            "Actions",
          ]}
          className="users-table-card"
          rows={filteredTrips.map((trip) => [
            <strong key={`date-${trip.id}`}>{formatDateDMY(trip.tripDate)}</strong>,
            <DirectionBadge
              key={`direction-${trip.id}`}
              direction={trip.direction}
            />,
            <span key={`bus-${trip.id}`}>{trip.registrationNumber}</span>,
            <span key={`route-${trip.id}`}>{trip.routeName}</span>,
            <span key={`started-${trip.id}`}>
              {formatTime(trip.startedAt)}
            </span>,
            <StatusBadge key={`status-${trip.id}`} status={trip.status} />,
            <div key={`actions-${trip.id}`} className="action-buttons">
              <button
                type="button"
                className="action-icon"
                title="View details"
                onClick={() => setSelectedTripId(trip.id)}
              >
                <i className="bi bi-eye"></i>
              </button>
            </div>,
          ])}
          sortValues={filteredTrips.map((trip) => [
            normalizeDateToYMD(trip.tripDate),
            null,
            trip.registrationNumber,
            trip.routeName,
            trip.startedAt,
            trip.status,
            null,
          ])}
          withoutFilter={false}
          itemLabel="trips"
          totalCount={trips.length}
        />
      )}

      {Boolean(selectedTripId) && (
        <TripDetailsModal
          isOpen={Boolean(selectedTripId)}
          tripId={selectedTripId}
          onClose={() => setSelectedTripId(null)}
        />
      )}
    </>
  );
}

