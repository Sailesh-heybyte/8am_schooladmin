function BuilderPageTabs({
  pages,
  activePageIndex,
  onSelectPage,
  onAddPage,
  onRemovePage,
}) {
  const handleTabKeyDown = (event, index) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelectPage(index);
    }
  };

  const handleRemovePage = (event, index) => {
    event.stopPropagation();
    onRemovePage(index);
  };

  return (
    <div className="builder-chrome-tabs" role="tablist" aria-label="Form pages">
      <div className="builder-chrome-tab-list">
        {pages.map((page, index) => {
          const isActive = index === activePageIndex;
          return (
            <div
              key={page.id}
              role="tab"
              aria-selected={isActive}
              tabIndex={0}
              className={`builder-chrome-tab${isActive ? " is-active" : ""}`}
              onClick={() => onSelectPage(index)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
            >
              <span className="builder-chrome-tab-main">
                <i
                  className="bi bi-file-earmark-text builder-chrome-tab-icon"
                  aria-hidden="true"
                ></i>
                <span className="builder-chrome-tab-title">
                  Page {index + 1}
                </span>
              </span>
              {pages.length > 1 && (
                <button
                  type="button"
                  className="builder-chrome-tab-close"
                  aria-label={`Remove Page ${index + 1}`}
                  title={`Remove Page ${index + 1}`}
                  onClick={(event) => handleRemovePage(event, index)}
                >
                  <i className="bi bi-x" aria-hidden="true"></i>
                </button>
              )}
            </div>
          );
        })}
        <button
          type="button"
          className="builder-chrome-tab-add"
          aria-label="Add page"
          title="Add page"
          onClick={onAddPage}
        >
          <i className="bi bi-plus" aria-hidden="true"></i>
        </button>
      </div>
    </div>
  );
}

export default BuilderPageTabs;
