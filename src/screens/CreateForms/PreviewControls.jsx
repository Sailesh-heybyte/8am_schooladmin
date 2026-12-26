function PhoneStatusBar() {
  return (
    <div className="preview-phone-status" aria-hidden="true">
      <span className="preview-phone-time">9:19</span>
      <span className="preview-phone-trailing">
        <svg
          className="preview-phone-wifi"
          viewBox="0 0 12 12"
          width="12"
          height="12"
        >
          <path
            d="M1.2 4.35c2.7-2.45 6.9-2.45 9.6 0"
            fill="none"
            stroke="#000"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
          <path
            d="M2.85 6.15c1.75-1.55 4.55-1.55 6.3 0"
            fill="none"
            stroke="#000"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
          <path
            d="M4.5 7.9c.85-.75 2.15-.75 3 0"
            fill="none"
            stroke="#000"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
          <circle cx="6" cy="9.55" r="0.7" fill="#000" />
        </svg>
        <span className="preview-phone-battery">
          <span className="preview-phone-battery-level"></span>
        </span>
      </span>
    </div>
  );
}

function ViewModeToggle({ value, onChange }) {
  return (
    <div className="view-mode-toggle" role="group" aria-label="Form view">
      <button
        type="button"
        className={value === "desktop" ? "is-active" : ""}
        aria-pressed={value === "desktop"}
        aria-label="Desktop"
        title="Desktop"
        onClick={() => onChange("desktop")}
      >
        <i className="bi bi-display" aria-hidden="true"></i>
      </button>
      <button
        type="button"
        className={value === "mobile" ? "is-active" : ""}
        aria-pressed={value === "mobile"}
        aria-label="Mobile"
        title="Mobile"
        onClick={() => onChange("mobile")}
      >
        <i className="bi bi-phone" aria-hidden="true"></i>
      </button>
    </div>
  );
}

export { PhoneStatusBar, ViewModeToggle };
