import { useEffect, useMemo, useState } from "react";
import PageTitle from "../../components/PageTitle.jsx";
import DataTable from "../../components/DataTable.jsx";
import TypeAhead from "../../components/TypeAhead.jsx";
import AccessRestricted from "../../components/AccessRestricted.jsx";
import { isPermissionDenied } from "../../utils/errors.js";
import { useDebouncedLoading } from "../../hooks/useDebouncedLoading.js";
import { formatDateTime } from "../../utils/helpers.js";
import { deleteForm, getForm, getForms, getPublicFormUrl } from "../../mocks/forms.js";
import { downloadFormQr } from "../../utils/downloadQr.js";
import FormBuilderModal from "./FormBuilderModal.jsx";
import FormShareModal from "./FormShareModal.jsx";
import "../Roles/RoleModal.scss";
import "./CreateForms.scss";

export default function CreateForms() {
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedFormId, setSelectedFormId] = useState("");
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [formIdToEdit, setFormIdToEdit] = useState(null);
  const [shareForm, setShareForm] = useState(null);
  const [shareHeading, setShareHeading] = useState("Form created");
  const [showShareFields, setShowShareFields] = useState(false);
  const [formToDelete, setFormToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [actionError, setActionError] = useState("");
  const [copiedFormId, setCopiedFormId] = useState("");

  const loadForms = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getForms();
      setForms(data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;

    getForms()
      .then((data) => {
        if (!isMounted) return;
        setForms(data);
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
        label: form.title,
      })),
    [forms],
  );

  const visibleForms = useMemo(() => {
    if (!selectedFormId) return forms;
    return forms.filter((form) => String(form.id) === String(selectedFormId));
  }, [forms, selectedFormId]);

  const openCreate = () => {
    setFormIdToEdit(null);
    setIsBuilderOpen(true);
  };

  const openShare = (form, { heading, showFields }) => {
    setShareForm(form);
    setShareHeading(heading);
    setShowShareFields(showFields);
  };

  const handleView = async (form) => {
    setActionError("");
    try {
      const detail = await getForm(form.id);
      openShare(detail, { heading: "View form", showFields: true });
    } catch (err) {
      setActionError(err.message);
    }
  };

  useEffect(() => {
    if (!copiedFormId) return undefined;
    const timeoutId = window.setTimeout(() => setCopiedFormId(""), 2000);
    return () => window.clearTimeout(timeoutId);
  }, [copiedFormId]);

  const handleCopyLink = async (form) => {
    const publicUrl = getPublicFormUrl(form);
    if (!publicUrl) {
      setActionError("This form does not have a public link yet.");
      return;
    }

    setActionError("");
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopiedFormId(form.id);
    } catch {
      setActionError("Could not copy the form link.");
    }
  };

  const handleDownloadQr = async (form) => {
    const publicUrl = getPublicFormUrl(form);
    if (!publicUrl) {
      setActionError("This form does not have a public link yet.");
      return;
    }

    setActionError("");
    try {
      await downloadFormQr(form, publicUrl);
    } catch {
      setActionError("Could not download the QR code.");
    }
  };

  const handleSaved = async (savedForm, { created }) => {
    setForms((prev) => {
      const withoutSaved = prev.filter(
        (form) => String(form.id) !== String(savedForm.id),
      );
      return [savedForm, ...withoutSaved];
    });
    setError(null);
    setSelectedFormId("");
    await loadForms();
    if (created) {
      openShare(savedForm, { heading: "Form created", showFields: false });
    }
  };

  const handleDelete = async () => {
    if (!formToDelete) return;
    setIsDeleting(true);
    setDeleteError("");
    try {
      await deleteForm(formToDelete.id);
      setFormToDelete(null);
      if (String(selectedFormId) === String(formToDelete.id)) {
        setSelectedFormId("");
      }
      await loadForms();
    } catch (err) {
      setDeleteError(err.message);
    } finally {
      setIsDeleting(false);
    }
  };

  if (isPermissionDenied(error)) {
    return (
      <>
        <PageTitle
          title="Create Forms"
          description="Create custom forms and review the forms already created."
        />
        <AccessRestricted resource="forms" onRetry={loadForms} />
      </>
    );
  }

  return (
    <>
      <PageTitle
        title="Create Forms"
        description="Create custom forms and review the forms already created."
        button="+ Create Form"
        onButtonClick={openCreate}
      />

      <div className="filter-card admin-filter">
        <div className="filter-row">
          <div className="filter-group">
            <label>Form:</label>
            <TypeAhead
              options={formOptions}
              value={selectedFormId}
              onChange={setSelectedFormId}
              placeholder="Search forms"
              emptyMessage="No forms created"
              noMatchMessage="No forms found"
            />
          </div>

          {selectedFormId && (
            <button
              type="button"
              className="secondary-button"
              onClick={() => setSelectedFormId("")}
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {(error || actionError) && (
        <div className="table-state-card">
          <div className="state-icon-badge danger">
            <i className="bi bi-exclamation-triangle"></i>
          </div>
          <h3>{actionError ? "Couldn't complete that action" : "Couldn't load forms"}</h3>
          <p>{actionError || error.message}</p>
          <button
            type="button"
            className="state-action-btn secondary"
            onClick={loadForms}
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
      ) : forms.length === 0 ? (
        <div className="branch-empty-card">
          <i className="bi bi-ui-checks"></i>
          <h3>No forms found</h3>
          <p>Created forms will appear here.</p>
          <button type="button" className="branch-empty-action" onClick={openCreate}>
            + Create Form
          </button>
        </div>
      ) : (
        <DataTable
          headers={[
            { label: "Form name", sortKey: "name" },
            { label: "Created", sortKey: "created" },
            "Public link",
            "Actions",
          ]}
          className="users-table-card"
          rows={visibleForms.map((form) => {
            const publicUrl = getPublicFormUrl(form);
            return [
              form.title,
              formatDateTime(form.createdAt),
              publicUrl ? (
                <div key={`link-${form.id}`} className="form-public-link-cell">
                  <span className="form-public-link">{publicUrl}</span>
                  <button
                    type="button"
                    className="action-icon"
                    title={copiedFormId === form.id ? "Copied" : "Copy link"}
                    onClick={() => handleCopyLink(form)}
                  >
                    <i
                      className={`bi ${
                        copiedFormId === form.id ? "bi-check2" : "bi-copy"
                      }`}
                    ></i>
                  </button>
                </div>
              ) : (
                "-"
              ),
              <div key={`actions-${form.id}`} className="action-buttons">
                <button
                  type="button"
                  className="action-icon"
                  title="View"
                  onClick={() => handleView(form)}
                >
                  <i className="bi bi-eye"></i>
                </button>
                <button
                  type="button"
                  className="action-icon"
                  title="Download QR"
                  onClick={() => handleDownloadQr(form)}
                >
                  <i className="bi bi-download"></i>
                </button>
                <button
                  type="button"
                  className="action-icon"
                  title="Edit"
                  onClick={() => {
                    setFormIdToEdit(form.id);
                    setIsBuilderOpen(true);
                  }}
                >
                  <i className="bi bi-pencil"></i>
                </button>
                <button
                  type="button"
                  className="action-icon danger"
                  title="Delete"
                  onClick={() => {
                    setDeleteError("");
                    setFormToDelete(form);
                  }}
                >
                  <i className="bi bi-trash"></i>
                </button>
              </div>,
            ];
          })}
          sortValues={visibleForms.map((form) => [
            form.title,
            form.createdAt,
            getPublicFormUrl(form),
            null,
          ])}
          itemLabel="forms"
          totalCount={forms.length}
        />
      )}

      {isBuilderOpen && (
        <FormBuilderModal
          formId={formIdToEdit}
          onClose={() => {
            setIsBuilderOpen(false);
            setFormIdToEdit(null);
          }}
          onSaved={handleSaved}
        />
      )}

      {shareForm && (
        <FormShareModal
          form={shareForm}
          heading={shareHeading}
          showFields={showShareFields}
          onClose={() => setShareForm(null)}
        />
      )}

      {formToDelete && (
        <div
          className="add-user-overlay"
          onMouseDown={() => !isDeleting && setFormToDelete(null)}
        >
          <div
            className="add-user-modal is-confirm"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="add-user-header">
              <div>
                <h2>Delete Form</h2>
                <p>{formToDelete.title}</p>
              </div>
              <button
                type="button"
                className="add-user-close"
                onClick={() => setFormToDelete(null)}
                disabled={isDeleting}
              >
                <i className="bi bi-x"></i>
              </button>
            </div>
            <div className="add-user-body is-padded">
              <p className="confirm-text">
                Delete this form? The public link and QR code will stop working.
              </p>
              {deleteError && (
                <div className="add-user-error is-inline">{deleteError}</div>
              )}
            </div>
            <div className="add-user-footer">
              <button
                type="button"
                className="modal-cancel"
                onClick={() => setFormToDelete(null)}
                disabled={isDeleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="modal-save is-danger"
                onClick={handleDelete}
                disabled={isDeleting}
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
