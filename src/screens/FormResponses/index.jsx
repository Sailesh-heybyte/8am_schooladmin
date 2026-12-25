import { useEffect, useMemo, useState } from "react";
import PageTitle from "../../components/PageTitle.jsx";
import DataTable from "../../components/DataTable.jsx";
import TypeAhead from "../../components/TypeAhead.jsx";
import { useDebouncedLoading } from "../../hooks/useDebouncedLoading.js";
import { formatDateTime } from "../../utils/helpers.js";
import { getAnswerFields, getForms } from "../../mocks/forms.js";
import { getAllFormResponses } from "../../mocks/formResponses.js";
import "../Roles/RoleModal.scss";
import "./FormResponses.scss";

const DEFAULT_FORM_TITLE = "Untitled form";

function formatDateAnswer(value) {
  const text = String(value ?? "").trim();
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;
  return text;
}

function formatTimeAnswer(value) {
  const match = String(value ?? "")
    .trim()
    .match(/^(\d{1,2}):(\d{2})/);
  if (!match) return String(value ?? "").trim();
  const hour24 = Number(match[1]);
  return `${hour24 % 12 || 12}:${match[2]} ${hour24 >= 12 ? "PM" : "AM"}`;
}

function formatAnswer(field, value) {
  if (field.type === "checkboxes") {
    return Array.isArray(value) && value.length > 0 ? value.join(", ") : "";
  }
  if (field.type === "file_upload") {
    return Array.isArray(value) && value.length > 0
      ? value.map((file) => file.name || "File").join(", ")
      : "";
  }
  if (field.type === "date") return formatDateAnswer(value);
  if (field.type === "time") return formatTimeAnswer(value);
  if (field.type === "rating") {
    const rating = Number(value);
    if (!Number.isFinite(rating) || rating <= 0) return "";
    return `${rating} / ${Math.max(1, Number(field.ratingMax) || 5)}`;
  }
  return String(value ?? "").trim();
}

function getFormTitle(form) {
  return form?.title?.trim() || DEFAULT_FORM_TITLE;
}

function ResponseDetailModal({ form, response, onClose }) {
  const fields = getAnswerFields(form);

  return (
    <div className="add-user-overlay" onClick={onClose}>
      <div
        className="add-user-modal is-medium"
        role="dialog"
        aria-modal="true"
        aria-labelledby="form-response-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="add-user-header">
          <div>
            <h2 id="form-response-title">{getFormTitle(form)}</h2>
            <p>Submitted {formatDateTime(response.submittedAt)}</p>
          </div>
          <button
            type="button"
            className="add-user-close"
            aria-label="Close"
            onClick={onClose}
          >
            <i className="bi bi-x"></i>
          </button>
        </div>
        <div className="add-user-body is-padded">
          {fields.length === 0 ? (
            <p className="form-response-empty-copy">This form has no answer fields.</p>
          ) : (
            <dl className="form-response-answers">
              {fields.map((field) => {
                const answer = formatAnswer(field, response.answers?.[field.id]);
                return (
                  <div key={field.id} className="form-response-answer">
                    <dt>{field.label?.trim() || "Question"}</dt>
                    <dd>{answer || "—"}</dd>
                  </div>
                );
              })}
            </dl>
          )}
        </div>
      </div>
    </div>
  );
}

export default function FormResponses() {
  const [forms, setForms] = useState([]);
  const [responses, setResponses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedFormId, setSelectedFormId] = useState("");
  const [selectedResponse, setSelectedResponse] = useState(null);

  const loadPage = async () => {
    setLoading(true);
    setError(null);
    try {
      const [formData, responseData] = await Promise.all([
        getForms(),
        getAllFormResponses(),
      ]);
      setForms(formData);
      setResponses(responseData);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;

    Promise.all([getForms(), getAllFormResponses()])
      .then(([formData, responseData]) => {
        if (!isMounted) return;
        setForms(formData);
        setResponses(responseData);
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
  }, []);

  const showLoading = useDebouncedLoading(loading, 250);

  const formOptions = useMemo(
    () =>
      forms.map((form) => ({
        value: form.id,
        label: getFormTitle(form),
      })),
    [forms],
  );

  const selectedForm = useMemo(
    () => forms.find((form) => String(form.id) === String(selectedFormId)) || null,
    [forms, selectedFormId],
  );

  const selectedResponses = useMemo(() => {
    if (!selectedForm) return [];
    return responses
      .filter((response) => String(response.formId) === String(selectedForm.id))
      .sort((a, b) => String(b.submittedAt).localeCompare(String(a.submittedAt)));
  }, [responses, selectedForm]);

  const previewFields = selectedForm ? getAnswerFields(selectedForm).slice(0, 2) : [];

  return (
    <div className="form-responses-screen">
      <PageTitle
        title="Form Responses"
        description="Select a created form to review the responses submitted for it."
      />

      <div className="filter-card admin-filter">
        <div className="filter-row">
          <div className="filter-group">
            <label>Form:</label>
            <TypeAhead
              options={formOptions}
              value={selectedFormId}
              onChange={(formId) => {
                setSelectedFormId(formId);
                setSelectedResponse(null);
              }}
              placeholder="Search forms"
              emptyMessage="No forms created"
              noMatchMessage="No forms found"
            />
          </div>

          {selectedFormId && (
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                setSelectedFormId("");
                setSelectedResponse(null);
              }}
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="table-state-card">
          <div className="state-icon-badge danger">
            <i className="bi bi-exclamation-triangle"></i>
          </div>
          <h3>Couldn't load form responses</h3>
          <p>{error.message}</p>
          <button
            type="button"
            className="state-action-btn secondary"
            onClick={loadPage}
          >
            <i className="bi bi-arrow-clockwise"></i>
            <span>Retry</span>
          </button>
        </div>
      )}

      {error && forms.length === 0 ? null : loading ? (
        <div className="table-card">
          <div className="table-empty">
            <span>{showLoading ? "Loading…" : ""}</span>
          </div>
        </div>
      ) : !selectedForm ? (
        <div className="branch-empty-card">
          <i className="bi bi-ui-checks"></i>
          <h3>No form selected</h3>
          <p>Select a form to view its responses.</p>
        </div>
      ) : selectedResponses.length === 0 ? (
        <div className="branch-empty-card">
          <i className="bi bi-inbox"></i>
          <h3>No responses yet</h3>
          <p>
            Responses for {getFormTitle(selectedForm)} will appear here after
            someone submits the form.
          </p>
        </div>
      ) : (
        <>
          <div className="form-responses-selected">
            <h3>{getFormTitle(selectedForm)}</h3>
            <p>
              {selectedResponses.length}{" "}
              {selectedResponses.length === 1 ? "response" : "responses"}
            </p>
          </div>
          <DataTable
            headers={[
              { label: "Submitted", sortKey: "submitted" },
              ...previewFields.map((field) => field.label?.trim() || "Question"),
              "Actions",
            ]}
            className="users-table-card"
            rows={selectedResponses.map((response) => [
              formatDateTime(response.submittedAt),
              ...previewFields.map(
                (field) => formatAnswer(field, response.answers?.[field.id]) || "—",
              ),
              <div key={`actions-${response.id}`} className="action-buttons">
                <button
                  type="button"
                  className="action-icon"
                  title="View response"
                  onClick={() => setSelectedResponse(response)}
                >
                  <i className="bi bi-eye"></i>
                </button>
              </div>,
            ])}
            sortValues={selectedResponses.map((response) => [
              response.submittedAt,
              ...previewFields.map((field) =>
                formatAnswer(field, response.answers?.[field.id]),
              ),
              "",
            ])}
            itemLabel="responses"
            onRowClick={(index) => setSelectedResponse(selectedResponses[index])}
          />
        </>
      )}

      {selectedForm && selectedResponse && (
        <ResponseDetailModal
          form={selectedForm}
          response={selectedResponse}
          onClose={() => setSelectedResponse(null)}
        />
      )}
    </div>
  );
}
