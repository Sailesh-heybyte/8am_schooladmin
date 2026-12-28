export default function DirectionBadge({ direction }) {
  // Data processing
  const isPickup = direction === "AM_PICKUP";
  const isDrop = direction === "PM_DROP";
  const variant = isPickup ? "am-pickup" : isDrop ? "pm-drop" : "default";
  const icon = isPickup
    ? "bi-sun-fill"
    : isDrop
      ? "bi-moon-stars-fill"
      : null;
  const label = isPickup
    ? "Morning pickup"
    : isDrop
      ? "Evening Drop"
      : direction || "-";

  // UI rendering
  return (
    <span className={`direction-badge ${variant}`}>
      {icon && <i className={`bi ${icon}`} />}
      <span>{label}</span>
    </span>
  );
}
