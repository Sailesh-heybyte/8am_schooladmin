import { useCallback, useEffect, useState } from "react";

import { useNavigate, useParams } from "react-router-dom";

import ResponsesTable from "./ResponsesTable.jsx";

import { useDebouncedLoading } from "../../hooks/useDebouncedLoading.js";

import { getAnswerFields, getForm } from "../../mocks/forms.js";
import { getFormResponses } from "../../mocks/formResponses.js";
import { DEFAULT_FORM_TITLE } from "./responseHelpers.js";

import "../../components/DataTable.scss";
import "../Roles/RoleModal.scss";
import "./FormResponses.scss";

function FormResponses() {
  const { formId } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState(null);
  const [responses, setResponses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notFound, setNotFound] = useState(false);

  const showLoading = useDebouncedLoading(loading, 250);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const nextForm = await getForm(formId);
      if (!nextForm.published) {
        setForm(null);
        setResponses([]);
        setNotFound(true);
        return;
      }
      const nextResponses = await getFormResponses(formId);
      setForm(nextForm);
      setResponses(nextResponses);
    } catch (err) {
      setForm(null);
      setResponses([]);
      if (err.status === 404) {
        setNotFound(true);
      } else {
        setError(err);
      }
    } finally {
      setLoading(false);
    }
  }, [formId]);

  useEffect(() => {
    let isMounted = true;

    getForm(formId)
      .then(async (nextForm) => {
        if (!isMounted) return;
        if (!nextForm.published) {
          setForm(null);
          setResponses([]);
          setNotFound(true);
          return;
        }
        const nextResponses = await getFormResponses(formId);
        if (!isMounted) return;
        setForm(nextForm);
        setResponses(nextResponses);
      })
      .catch((err) => {
        if (!isMounted) return;
        setForm(null);
        setResponses([]);
        if (err.status === 404) {
          setNotFound(true);
        } else {
          setError(err);
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [formId]);

  const fields = form ? getAnswerFields(form) : [];

  return (
    <div className="form-responses-screen is-detail">
      <div className="form-responses-detail-heading">
        <button
          type="button"
          className="form-responses-back"
          onClick={() => navigate("/create-forms")}
          aria-label="Back to forms"
        >
          <i className="bi bi-arrow-left"></i>
        </button>
        <div>
          <h2>{form?.title || DEFAULT_FORM_TITLE}</h2>
          <p>
            {form
              ? `${responses.length} response${
                  responses.length === 1 ? "" : "s"
                }`
              : "Review submissions for this form."}
          </p>
        </div>
      </div>

      {error && (
        <div className="table-state-card">
          <div className="state-icon-badge danger">
            <i className="bi bi-exclamation-triangle"></i>
          </div>
          <h3>Couldn't load responses</h3>
          <p>{error.message}</p>
          <button
            type="button"
            className="state-action-btn secondary"
            onClick={loadDetail}
          >
            <i className="bi bi-arrow-clockwise"></i>
            <span>Retry</span>
          </button>
        </div>
      )}

      {notFound ? (
        <div className="branch-empty-card">
          <i className="bi bi-inbox"></i>
          <h3>Form not available</h3>
          <p>Only published forms can show responses.</p>
          <button
            type="button"
            className="branch-empty-action"
            onClick={() => navigate("/create-forms")}
          >
            Back to forms
          </button>
        </div>
      ) : loading ? (
        <div className="table-card">
          <div className="table-empty">
            <span>{showLoading ? "Loading…" : ""}</span>
          </div>
        </div>
      ) : form ? (
        <ResponsesTable form={form} fields={fields} responses={responses} />
      ) : null}
    </div>
  );
}

export default FormResponses;
