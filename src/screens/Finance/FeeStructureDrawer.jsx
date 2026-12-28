import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { money } from "./overviewData.js";

function formatLockDate(iso) {
  if (!iso) return "";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function FeeStructureDrawer({
  structure,
  yearLabel,
  activeGrade,
  siblingDraftSections,
  saving,
  error,
  onSave,
  onClose,
}) {
  // State management
  const dialogRef = useRef(null);
  const [draftComponents, setDraftComponents] = useState(() =>
    structure.components.map((item) => ({ ...item })),
  );
  const [applyAllSections, setApplyAllSections] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Effects
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  // Data processing
  const isLocked = Boolean(structure.finalized);
  const lockedDate = formatLockDate(structure.finalized_at);
  const draftTotal = (isLocked ? structure.components : draftComponents).reduce(
    (sum, item) => sum + Math.max(0, Number(item.amount) || 0),
    0,
  );

  // Event handlers
  const handleConfirmDialogRef = (node) => {
    if (node && !node.open) node.showModal();
  };

  const handleComponentChange = (id, patch) => {
    setDraftComponents((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  };

  const handleAddComponent = () => {
    setDraftComponents((prev) => [
      ...prev,
      {
        id: `cmp-${Date.now()}-${prev.length}`,
        name: "",
        amount: 0,
        note: "",
      },
    ]);
  };

  const handleRemoveComponent = (id) => {
    setDraftComponents((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (isLocked) return;
    onSave(draftComponents, applyAllSections, false);
  };

  // UI rendering
  return (
    <>
      <dialog
        ref={dialogRef}
        className="fin-fs-drawer"
        aria-labelledby="fs-drawer-heading"
        onCancel={onClose}
        onMouseDown={(event) => {
          if (event.target === dialogRef.current) onClose();
        }}
      >
        <header className="fin-fs-drawer-head">
          <div>
            <div className="fin-fs-drawer-meta">
              <span>{yearLabel}</span>
              <span
                className={`fin-fs-state-tag${isLocked ? " is-locked" : ""}`}
              >
                {isLocked ? (
                  <>
                    <i className="bi bi-lock-fill" aria-hidden="true" />
                    <span>Finalized</span>
                  </>
                ) : (
                  <span>Draft</span>
                )}
              </span>
            </div>
            <h2 id="fs-drawer-heading">
              {structure.grade} · {structure.section}
            </h2>
          </div>
          <button
            type="button"
            className="fin-fs-drawer-close"
            aria-label="Close"
            onClick={onClose}
          >
            <i className="bi bi-x-lg" aria-hidden="true" />
          </button>
        </header>

        <div className="fin-fs-drawer-hero">
          <span>Total lump-sum fee</span>
          <strong>{money(draftTotal)}</strong>
        </div>

        {isLocked ? (
          <>
            <div className="fin-fs-drawer-body">
              <p className="fin-fs-desk-notice">
                <i className="bi bi-lock-fill" aria-hidden="true" />
                <span>
                  This fee structure is finalized for {yearLabel}
                  {lockedDate ? ` (${lockedDate})` : ""} and cannot be edited.
                </span>
              </p>

              <div className="fin-fs-items-head">
                <span>Component</span>
                <span>Fixed price</span>
              </div>

              <ul className="fin-fs-readonly-list">
                {structure.components.map((item) => (
                  <li key={item.id}>
                    <div>
                      <strong>{item.name}</strong>
                      {item.note && <small>{item.note}</small>}
                    </div>
                    <b>{money(item.amount)}</b>
                  </li>
                ))}
              </ul>
            </div>

            <footer className="fin-fs-drawer-foot">
              <div className="fin-fs-foot-actions">
                <button
                  type="button"
                  className="fin-fs-btn is-primary"
                  onClick={onClose}
                >
                  Close
                </button>
              </div>
            </footer>
          </>
        ) : (
          <>
            <form
              id="fee-structure-form"
              className="fin-fs-drawer-body"
              onSubmit={handleSubmit}
            >
              <div className="fin-fs-items-head">
                <span>Component</span>
                <span>Fixed price</span>
              </div>

              <div className="fin-fs-items">
                {draftComponents.map((item, idx) => (
                  <div className="fin-fs-item" key={item.id}>
                    <div className="fin-fs-item-name">
                      <input
                        type="text"
                        className="is-title"
                        aria-label={`Component ${idx + 1} name`}
                        placeholder="Component name (e.g. Tuition Fee)"
                        value={item.name}
                        onChange={(e) =>
                          handleComponentChange(item.id, {
                            name: e.target.value,
                          })
                        }
                      />
                      <input
                        type="text"
                        className="is-note"
                        aria-label={`Component ${idx + 1} note`}
                        placeholder="Add note (optional)"
                        value={item.note || ""}
                        onChange={(e) =>
                          handleComponentChange(item.id, {
                            note: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="fin-fs-item-price">
                      <span>₹</span>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        aria-label={`Component ${idx + 1} price`}
                        value={item.amount}
                        onChange={(e) =>
                          handleComponentChange(item.id, {
                            amount: e.target.value,
                          })
                        }
                      />
                    </div>

                    <button
                      type="button"
                      className="fin-fs-item-remove"
                      aria-label="Remove component"
                      disabled={draftComponents.length === 1}
                      onClick={() => handleRemoveComponent(item.id)}
                    >
                      <i className="bi bi-trash" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                className="fin-fs-add-link"
                onClick={handleAddComponent}
              >
                <i className="bi bi-plus-lg" aria-hidden="true" />
                <span>Add fee component</span>
              </button>

              {error && (
                <p className="fin-fs-drawer-error" role="alert">
                  {error}
                </p>
              )}
            </form>

            <footer className="fin-fs-drawer-foot">
              {activeGrade && siblingDraftSections.length > 1 && (
                <label className="fin-fs-apply-all">
                  <input
                    type="checkbox"
                    checked={applyAllSections}
                    onChange={(e) => setApplyAllSections(e.target.checked)}
                  />
                  <span>
                    Apply to draft sections of {structure.grade} (
                    {siblingDraftSections.map((s) => s.section_id).join(", ")})
                  </span>
                </label>
              )}

              <div className="fin-fs-foot-actions">
                <button
                  type="button"
                  className="fin-fs-btn"
                  disabled={saving}
                  onClick={onClose}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="fee-structure-form"
                  className="fin-fs-btn"
                  disabled={saving}
                >
                  {saving ? "Saving…" : "Save draft"}
                </button>
                <button
                  type="button"
                  className="fin-fs-btn is-primary"
                  disabled={saving}
                  onClick={() => setConfirmOpen(true)}
                >
                  <i className="bi bi-lock" aria-hidden="true" />
                  <span>Finalize &amp; lock</span>
                </button>
              </div>
            </footer>
          </>
        )}
      </dialog>

      {confirmOpen &&
        createPortal(
          <dialog
            ref={handleConfirmDialogRef}
            className="fin-fs-confirm-dialog"
            aria-labelledby="fs-confirm-title"
            onCancel={(event) => {
              event.preventDefault();
              event.stopPropagation();
              if (!saving) setConfirmOpen(false);
            }}
            onMouseDown={(event) => {
              event.stopPropagation();
              if (event.target === event.currentTarget && !saving) {
                setConfirmOpen(false);
              }
            }}
          >
            <div className="fin-fs-confirm-body">
              <span className="fin-fs-confirm-icon" aria-hidden="true">
                <i className="bi bi-lock-fill" />
              </span>
              <div>
                <h3 id="fs-confirm-title">
                  {`Finalize ${
                    applyAllSections
                      ? `${structure.grade} (${siblingDraftSections
                          .map((s) => s.section_id)
                          .join(", ")})`
                      : `${structure.grade} · ${structure.section}`
                  }?`}
                </h3>
                <p>
                  {`Once finalized, these fee components and fixed prices will be permanently locked for ${yearLabel} and cannot be edited.`}
                </p>
              </div>
            </div>
            <footer className="fin-fs-confirm-foot">
              <button
                type="button"
                className="fin-fs-btn"
                disabled={saving}
                onClick={() => setConfirmOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="fin-fs-btn is-primary"
                disabled={saving}
                onClick={() => {
                  setConfirmOpen(false);
                  onSave(draftComponents, applyAllSections, true);
                }}
              >
                <i className="bi bi-lock-fill" aria-hidden="true" />
                <span>{saving ? "Finalizing…" : "Confirm & lock"}</span>
              </button>
            </footer>
          </dialog>,
          document.body,
        )}
    </>
  );
}

export default FeeStructureDrawer;
