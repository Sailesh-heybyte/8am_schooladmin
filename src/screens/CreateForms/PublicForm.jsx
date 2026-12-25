import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getPublicForm } from "../../mocks/forms.js";
import "./PublicForm.scss";

export default function PublicForm() {
  const { publicId } = useParams();
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError("");

    getPublicForm(publicId)
      .then((data) => {
        if (isMounted) setForm(data);
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(
          err.status === 404
            ? "This form is not available."
            : err.message || "Could not open this form.",
        );
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [publicId]);

  return (
    <div className="public-form-page">
      <div className="public-form-card">
        {loading ? (
          <p>Loading form...</p>
        ) : error ? (
          <>
            <h1>Form unavailable</h1>
            <p>{error}</p>
          </>
        ) : (
          <>
            <h1>{form.title}</h1>
            {form.description && <p>{form.description}</p>}
          </>
        )}
      </div>
    </div>
  );
}
