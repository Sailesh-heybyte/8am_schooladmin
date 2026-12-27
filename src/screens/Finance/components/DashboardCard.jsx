function DashboardCard({ title, wide, onExpand, children }) {
  // UI rendering
  return (
    <article className={wide ? "finance-card wide" : "finance-card"}>
      <div className="finance-heading">
        <h3>{title}</h3>
        {onExpand && (
          <button
            type="button"
            aria-label={`View ${title.toLowerCase()}`}
            onClick={onExpand}
          >
            <i aria-hidden="true" className="bi bi-arrow-up-right" />
          </button>
        )}
      </div>
      {children}
    </article>
  );
}

export default DashboardCard;
