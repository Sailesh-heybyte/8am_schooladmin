import { useEffect, useMemo, useState } from "react";

import { useNavigate } from "react-router-dom";

import PageTitle from "../../components/PageTitle.jsx";
import DataTable from "../../components/DataTable.jsx";
import TypeAhead from "../../components/TypeAhead.jsx";
import FormFillView from "./FormFillView.jsx";
import FormBuilder from "./FormBuilder.jsx";
import FormShareModal from "./FormShareModal.jsx";

import { useDebouncedLoading } from "../../hooks/useDebouncedLoading.js";

import { formatDateTime } from "../../utils/helpers.js";
import { deleteForm, getForms, getPublicFormUrl } from "../../mocks/forms.js";
import { deleteResponsesForForm } from "../../mocks/formResponses.js";
import { DEFAULT_FORM_TITLE } from "./formHelpers.js";

import "../Roles/RoleModal.scss";
import "./CreateForms.scss";
import "./FormFillView.scss";
import "./FormBuilder.scss";

function CreateForms() {
  const navigate = useNavigate();

  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedFormId, setSelectedFormId] = useState("");

  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [formIdToEdit, setFormIdToEdit] = useState(null);
  const [shareForm, setShareForm] = useState(null);
  const [qrForm, setQrForm] = useState(null);
  const [viewForm, setViewForm] = useState(null);

  const [formToDelete, setFormToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [actionError, setActionError] = useState("");
  const [copiedFormId, setCopiedFormId] = useState("");

  const showLoading = useDebouncedLoading(loading, 250);

  // Form loading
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

  useEffect(() => {
    if (!copiedFormId) return undefined;
    const timeoutId = window.setTimeout(() => setCopiedFormId(""), 2000);
    return () => window.clearTimeout(timeoutId);
  }, [copiedFormId]);

  const formOptions = useMemo(
    () =>
      forms.map((form) => ({
        value: form.id,
        label: form.title || DEFAULT_FORM_TITLE,
      })),
    [forms],
  );

  const visibleForms = useMemo(() => {
    if (!selectedFormId) return forms;
    return forms.filter((form) => String(form.id) === String(selectedFormId));
  }, [forms, selectedFormId]);

  // Form actions
  const handleCreate = () => {
    setFormIdToEdit(null);
    setIsBuilderOpen(true);
  };

  const handleEdit = (form) => {
    setFormIdToEdit(form.id);
    setIsBuilderOpen(true);
  };

  const handleDeleteClick = (form) => {
    setDeleteError("");
    setFormToDelete(form);
  };

  const handleView = (form) => {
    setActionError("");
    setViewForm(form);
  };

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

  const handlePublished = async (savedForm) => {
    setIsBuilderOpen(false);
    setFormIdToEdit(null);
    setError(null);
    setSelectedFormId("");
    await loadForms();
    setShareForm(savedForm);
  };

  const handleBuilderClose = async () => {
    setIsBuilderOpen(false);
    setFormIdToEdit(null);
    await loadForms();
  };

  const handleDelete = async () => {
    if (!formToDelete) return;
    setIsDeleting(true);
    setDeleteError("");
    try {
      await deleteForm(formToDelete.id);
      await deleteResponsesForForm(formToDelete.id);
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

  return (
    <div className="create-forms-screen">
      <PageTitle
        title="Create Forms"
        description="Create custom forms and review the forms already created."
        button="+ Create Form"
        onButtonClick={handleCreate}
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
          <h3>
            {actionError
              ? "Couldn't complete that action"
              : "Couldn't load forms"}
          </h3>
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
          <button
            type="button"
            className="branch-empty-action"
            onClick={handleCreate}
          >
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
            const isPublished = Boolean(form.published && publicUrl);
            return [
              form.title || DEFAULT_FORM_TITLE,
              formatDateTime(form.createdAt),
              <div key={`link-${form.id}`} className="form-public-link-cell">
                {isPublished ? (
                  <span className="form-public-link-wrap">
                    <button
                      type="button"
                      className="form-public-link is-copyable"
                      title="Tap to copy"
                      aria-label={`Copy public link for ${
                        form.title || DEFAULT_FORM_TITLE
                      }`}
                      onClick={() => handleCopyLink(form)}
                    >
                      {publicUrl}
                    </button>
                    {String(copiedFormId) === String(form.id) && (
                      <span className="form-public-link-copied" role="status">
                        Copied to clipboard
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="form-public-link is-draft">Draft</span>
                )}
              </div>,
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
                  className={`action-icon${
                    isPublished ? "" : " is-unavailable"
                  }`}
                  title={isPublished ? "View QR" : "Available after publish"}
                  disabled={!isPublished}
                  onClick={() => setQrForm(form)}
                >
                  <i className="bi bi-qr-code"></i>
                </button>
                <button
                  type="button"
                  className="action-icon"
                  title="Edit"
                  onClick={() => handleEdit(form)}
                >
                  <i className="bi bi-pencil"></i>
                </button>
                <button
                  type="button"
                  className="action-icon danger"
                  title="Delete"
                  onClick={() => handleDeleteClick(form)}
                >
                  <i className="bi bi-trash"></i>
                </button>
                <button
                  type="button"
                  className={`action-icon${
                    isPublished ? "" : " is-unavailable"
                  }`}
                  title={
                    isPublished ? "View responses" : "Available after publish"
                  }
                  disabled={!isPublished}
                  onClick={() => navigate(`/create-forms/${form.id}/responses`)}
                >
                  <i className="bi bi-inbox"></i>
                </button>
              </div>,
            ];
          })}
          sortValues={visibleForms.map((form) => [
            form.title || DEFAULT_FORM_TITLE,
            form.createdAt,
            getPublicFormUrl(form),
            null,
          ])}
          itemLabel="forms"
          totalCount={forms.length}
        />
      )}

      {isBuilderOpen && (
        <FormBuilder
          formId={formIdToEdit}
          onClose={handleBuilderClose}
          onPublished={handlePublished}
        />
      )}

      {shareForm && (
        <FormShareModal form={shareForm} onClose={() => setShareForm(null)} />
      )}

      {qrForm && (
        <FormShareModal
          form={qrForm}
          heading="Form QR"
          qrView
          onClose={() => setQrForm(null)}
        />
      )}

      {viewForm && (
        <div className="builder-preview-overlay">
          <FormFillView
            form={viewForm}
            preview
            onClose={() => setViewForm(null)}
            onSubmit={async () => {}}
          />
        </div>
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
    </div>
  );
}

export { default as PublicForm } from "./PublicForm.jsx";
export default CreateForms;
