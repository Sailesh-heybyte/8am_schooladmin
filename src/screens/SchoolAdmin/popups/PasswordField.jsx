import { useState } from "react";

export default function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  disabled,
}) {
  // State management
  const [isVisible, setIsVisible] = useState(false);

  // UI rendering
  return (
    <div className="form-field role-description-field">
      <label htmlFor={id}>{label}</label>
      <div className="password-shell">
        <input
          id={id}
          type={isVisible ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          disabled={disabled}
        />
        <button
          type="button"
          className="password-eye"
          onClick={() => setIsVisible((visible) => !visible)}
          aria-label={isVisible ? "Hide password" : "Show password"}
          disabled={disabled}
        >
          <i className={`bi ${isVisible ? "bi-eye-slash" : "bi-eye"}`}></i>
        </button>
      </div>
    </div>
  );
}
