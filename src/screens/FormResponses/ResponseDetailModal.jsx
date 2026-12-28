import { formatDateTime } from "../../utils/helpers.js";
import { DEFAULT_FORM_TITLE, formatAnswer } from "./responseHelpers.js";

function ResponseDetailModal({ form, response, fields, onClose }) {
  // UI rendering
  return (
    <div className="add-user-overlay" onMouseDown={onClose}>
      <div
        className="add-user-modal"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="add-user-header">
          <div>
            <h2>Response details</h2>
            <p>{form.title || DEFAULT_FORM_TITLE}</p>
          </div>
          <button type="button" className="add-user-close" onClick={onClose}>
            <i className="bi bi-x"></i>
          </button>
        </div>
        <div className="add-user-body is-padded">
          <div className="response-detail-list">
            <div className="response-detail-row">
              <span>Submitted</span>
              <strong>{formatDateTime(response.submittedAt)}</strong>
            </div>
            {fields.map((field) => (
              <div key={field.id} className="response-detail-row">
                <span>{field.label || "Untitled question"}</span>
                <strong>
                  {formatAnswer(field, response.answers?.[field.id]) || "—"}
                </strong>
              </div>
            ))}
          </div>
        </div>
        <div className="add-user-footer">
          <button type="button" className="modal-cancel" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default ResponseDetailModal;
