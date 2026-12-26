import { useCallback, useEffect, useState } from "react";

import { useParams } from "react-router-dom";

import FormFillView from "./FormFillView.jsx";

import { getPublicForm } from "../../mocks/forms.js";
import { submitPublicForm } from "../../mocks/formResponses.js";

import logoMark from "../../assets/8am-mark.png";

function PublicForm() {
  const { publicId } = useParams();

  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [notFound, setNotFound] = useState(false);

  const loadForm = useCallback(() => {
    setLoading(true);
    setLoadError("");
    setNotFound(false);

    getPublicForm(publicId)
      .then((data) => {
        setForm(data);
      })
      .catch((err) => {
        setForm(null);
        if (err.status === 404) {
          setNotFound(true);
        } else {
          setLoadError(err.message || "Could not open this form.");
        }
      })
      .finally(() => {
        setLoading(false);
      });
  }, [publicId]);

  useEffect(() => {
    loadForm();
  }, [loadForm]);

  if (loading || notFound || loadError || !form) {
    return (
      <div className="public-form-page">
        <header className="site-brand-bar">
          <img src={logoMark} alt="" className="site-brand-logo" />
          <span>8AM</span>
        </header>
        <main className="typeform-stage">
          {loading ? (
            <div className="schema-state-card" role="status">
              <div className="schema-state-spinner" aria-hidden="true" />
              <p>Loading form...</p>
            </div>
          ) : notFound ? (
            <div className="schema-state-card" role="status">
              <i
                className="bi bi-file-earmark-x schema-state-icon"
                aria-hidden="true"
              />
              <h2 className="schema-state-title">Form does not exist</h2>
              <p>The link may be invalid or no longer accepting responses.</p>
            </div>
          ) : (
            <div className="schema-state-card" role="alert">
              <i
                className="bi bi-exclamation-triangle schema-state-icon"
                aria-hidden="true"
              />
              <h2 className="schema-state-title">Form unavailable</h2>
              {loadError && <p>{loadError}</p>}
              <button
                type="button"
                className="hero-register-btn"
                onClick={loadForm}
              >
                Try again
              </button>
            </div>
          )}
        </main>
      </div>
    );
  }

  return <FormFillView form={form} onSubmit={submitPublicForm} />;
}

export default PublicForm;
