import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import AdmissionsTable from "../Admissions/AdmissionsTable.jsx";
import { RowActions } from "../Admissions/RecordTable.jsx";
import SelectDropdown from "../../components/SelectDropdown.jsx";
import {
  finalizeFeeStructures,
  getFeeStructures,
  saveFeeStructure,
} from "../../api/financeCollections.js";
import { money } from "./overviewData.js";
import { downloadExcel, toExcelFileName } from "../../utils/exportExcel.js";

import "../Admissions/Admissions.scss";
import "../Admissions/EnquiryFiltersButton.scss";
import "./FeeStructureTab.scss";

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

function ConfirmLockDialog({
  title,
  message,
  confirmLabel,
  busy,
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  return createPortal(
    <dialog
      ref={dialogRef}
      className="fin-fs-confirm-dialog"
      aria-labelledby="fs-confirm-title"
      onCancel={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (!busy) onCancel();
      }}
      onMouseDown={(event) => {
        event.stopPropagation();
        if (event.target === dialogRef.current && !busy) onCancel();
      }}
    >
      <div className="fin-fs-confirm-body">
        <span className="fin-fs-confirm-icon" aria-hidden="true">
          <i className="bi bi-lock-fill" />
        </span>
        <div>
          <h3 id="fs-confirm-title">{title}</h3>
          <p>{message}</p>
        </div>
      </div>
      <footer className="fin-fs-confirm-foot">
        <button
          type="button"
          className="fin-fs-btn"
          disabled={busy}
          onClick={onCancel}
        >
          Cancel
        </button>
        <button
          type="button"
          className="fin-fs-btn is-primary"
          disabled={busy}
          onClick={onConfirm}
        >
          <i className="bi bi-lock-fill" aria-hidden="true" />
          <span>{busy ? "Finalizing…" : confirmLabel}</span>
        </button>
      </footer>
    </dialog>,
    document.body,
  );
}

function StructureFiltersButton({ classes, filters, onChange }) {
  const [open, setOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState(null);
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);

  const activeCount =
    (filters.status !== "all" ? 1 : 0) + (filters.class_id !== "all" ? 1 : 0);

  const place = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const width = Math.min(340, window.innerWidth - 16);
    const left = Math.max(
      8,
      Math.min(rect.right - width, window.innerWidth - width - 8),
    );
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openUp = spaceBelow < 320 && spaceAbove > spaceBelow;
    return {
      width,
      left,
      top: openUp ? "auto" : rect.bottom + 8,
      bottom: openUp ? window.innerHeight - rect.top + 8 : "auto",
      maxHeight: Math.max(220, Math.min(440, openUp ? spaceAbove : spaceBelow)),
    };
  };

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (event) => {
      if (
        triggerRef.current?.contains(event.target) ||
        popoverRef.current?.contains(event.target)
      ) {
        return;
      }
      setOpen(false);
    };
    const onReposition = () => {
      const next = place();
      if (next) setMenuStyle(next);
    };
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onReposition, true);
    window.addEventListener("resize", onReposition);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onReposition, true);
      window.removeEventListener("resize", onReposition);
    };
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={`enq-filters-trigger${open ? " is-open" : ""}${
          activeCount > 0 ? " is-set" : ""
        }`}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => {
          if (open) {
            setOpen(false);
            return;
          }
          const pos = place();
          if (pos) {
            setMenuStyle(pos);
            setOpen(true);
          }
        }}
      >
        <i className="bi bi-sliders2" aria-hidden="true" />
        <span>Filters</span>
        {activeCount > 0 && (
          <span className="enq-filters-badge">{activeCount}</span>
        )}
      </button>

      {open &&
        menuStyle &&
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label="Filter fee structures"
            className="enq-filters-popover"
            style={menuStyle}
          >
            <div className="enq-filters-head">
              <p className="enq-filters-title">Filters</p>
              {activeCount > 0 && (
                <button
                  type="button"
                  className="enq-filters-reset"
                  onClick={() => onChange({ status: "all", class_id: "all" })}
                >
                  Reset
                </button>
              )}
            </div>

            <section className="enq-filters-group">
              <p className="enq-filters-label">Status</p>
              <div className="enq-filters-choices">
                {[
                  { value: "all", label: "All statuses" },
                  { value: "draft", label: "Draft" },
                  { value: "finalized", label: "Finalized" },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    className={`enq-filter-chip${
                      filters.status === opt.value ? " is-active" : ""
                    }`}
                    onClick={() => onChange({ ...filters, status: opt.value })}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </section>

            <section className="enq-filters-group">
              <p className="enq-filters-label">Class</p>
              <div className="enq-filters-choices">
                <button
                  type="button"
                  className={`enq-filter-chip${
                    filters.class_id === "all" ? " is-active" : ""
                  }`}
                  onClick={() => onChange({ ...filters, class_id: "all" })}
                >
                  All classes
                </button>
                {classes.map((grade) => (
                  <button
                    key={grade.id}
                    type="button"
                    className={`enq-filter-chip${
                      filters.class_id === grade.id ? " is-active" : ""
                    }`}
                    onClick={() => onChange({ ...filters, class_id: grade.id })}
                  >
                    {grade.label}
                  </button>
                ))}
              </div>
            </section>

            <div className="enq-filters-foot">
              <button
                type="button"
                className="enq-filters-done"
                onClick={() => setOpen(false)}
              >
                Done
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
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
  const dialogRef = useRef(null);
  const [draftComponents, setDraftComponents] = useState(() =>
    structure.components.map((item) => ({ ...item })),
  );
  const [applyAllSections, setApplyAllSections] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const isLocked = Boolean(structure.finalized);
  const lockedDate = formatLockDate(structure.finalized_at);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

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

  const draftTotal = (isLocked ? structure.components : draftComponents).reduce(
    (sum, item) => sum + Math.max(0, Number(item.amount) || 0),
    0,
  );

  const handleSubmit = (event) => {
    event.preventDefault();
    if (isLocked) return;
    onSave(draftComponents, applyAllSections, false);
  };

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

      {confirmOpen && (
        <ConfirmLockDialog
          title={`Finalize ${
            applyAllSections
              ? `${structure.grade} (${siblingDraftSections.map((s) => s.section_id).join(", ")})`
              : `${structure.grade} · ${structure.section}`
          }?`}
          message={`Once finalized, these fee components and fixed prices will be permanently locked for ${yearLabel} and cannot be edited.`}
          confirmLabel="Confirm & lock"
          busy={saving}
          onCancel={() => setConfirmOpen(false)}
          onConfirm={() => {
            setConfirmOpen(false);
            onSave(draftComponents, applyAllSections, true);
          }}
        />
      )}
    </>
  );
}

function FeeStructureTab({
  year,
  academicYears,
  classes,
  onYearChange,
  onSaved,
}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({ status: "all", class_id: "all" });
  const [editingId, setEditingId] = useState(null);
  const [lockTarget, setLockTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirmYearModal, setConfirmYearModal] = useState(false);
  const [drawerError, setDrawerError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        const res = await getFeeStructures(year, controller.signal);
        if (!controller.signal.aborted) {
          setData(res);
          setError("");
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.message || "Unable to load fee structures.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    load();
    return () => controller.abort();
  }, [year]);

  const structures = useMemo(() => data?.structures || [], [data]);
  const finalizedCount = structures.filter((item) => item.finalized).length;
  const draftCount = structures.length - finalizedCount;
  const hasDrafts = draftCount > 0;
  const totals = structures.map((item) => item.total).filter((v) => v > 0);
  const minFee = totals.length ? Math.min(...totals) : 0;
  const maxFee = totals.length ? Math.max(...totals) : 0;

  const filteredStructures = useMemo(
    () =>
      structures
        .filter((item) => {
          if (filters.status === "finalized" && !item.finalized) return false;
          if (filters.status === "draft" && item.finalized) return false;
          if (
            filters.class_id !== "all" &&
            item.class_id !== filters.class_id
          ) {
            return false;
          }
          return true;
        })
        .map((item) => ({
          ...item,
          title: `${item.grade} · ${item.section}`,
          component_count: `${item.components.length} component${
            item.components.length === 1 ? "" : "s"
          }`,
          status_label: item.finalized ? "Finalized" : "Draft",
        })),
    [structures, filters],
  );

  const editingStructure =
    structures.find((item) => item.id === editingId) || null;
  const activeGrade = classes.find(
    (c) => c.id === editingStructure?.class_id,
  );
  const siblingDraftSections = editingStructure
    ? structures.filter(
        (s) => s.class_id === editingStructure.class_id && !s.finalized,
      )
    : [];
  const yearLabel = academicYears.find((y) => y.id === year)?.label || year;

  const handleSave = async (draftComponents, applyAllSections, finalize) => {
    if (!editingStructure) return;

    const validComponents = draftComponents.filter((c) => c.name.trim());
    if (!validComponents.length) {
      setDrawerError("Add at least one fee component with a name.");
      return;
    }

    const sectionIds = applyAllSections
      ? siblingDraftSections.map((s) => s.section_id)
      : [editingStructure.section_id];

    setSaving(true);
    setDrawerError("");
    setNotice("");
    try {
      const updated = await saveFeeStructure({
        year,
        class_id: editingStructure.class_id,
        section_ids: sectionIds,
        components: validComponents,
        finalize,
      });
      setData(updated);
      const targetLabel = applyAllSections
        ? `all draft sections of ${editingStructure.grade}`
        : `${editingStructure.grade} · ${editingStructure.section}`;
      setNotice(
        finalize
          ? `Finalized and locked fee structure for ${targetLabel} (${yearLabel}).`
          : `Saved draft fee structure for ${targetLabel}.`,
      );
      setEditingId(null);
      onSaved?.();
    } catch (err) {
      setDrawerError(err.message || "Could not save fee structure.");
    } finally {
      setSaving(false);
    }
  };

  const handleFinalizeYear = async () => {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const updated = await finalizeFeeStructures({ year });
      setData(updated);
      setConfirmYearModal(false);
      setNotice(
        `All fee structures for ${yearLabel} have been finalized and locked.`,
      );
      onSaved?.();
    } catch (err) {
      setError(err.message || "Could not finalize academic year.");
    } finally {
      setSaving(false);
    }
  };

  const handleRowAction = (row, mode) => {
    if (mode === "Finalize & lock") {
      setLockTarget(row);
      return;
    }
    setDrawerError("");
    setEditingId(row.id);
  };

  const handleFinalizeRow = async () => {
    if (!lockTarget) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const updated = await finalizeFeeStructures({
        year,
        targets: [
          { class_id: lockTarget.class_id, section_id: lockTarget.section_id },
        ],
      });
      setData(updated);
      setNotice(
        `Finalized and locked fee structure for ${lockTarget.grade} · ${lockTarget.section} (${yearLabel}).`,
      );
      setLockTarget(null);
      onSaved?.();
    } catch (err) {
      setError(err.message || "Could not finalize fee structure.");
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async (exportRows) => {
    try {
      await downloadExcel(
        toExcelFileName("fee-structures", yearLabel),
        ["Class", "Section", "Components", "Total Lump Sum", "Status"],
        exportRows.map((row) => [
          row.grade,
          row.section,
          row.components.map((c) => `${c.name}: ₹${c.amount}`).join(" | "),
          row.total,
          row.status_label,
        ]),
      );
    } catch {
      setError("Could not export fee structures.");
    }
  };

  const columns = [
    {
      key: "grade",
      label: "Class",
      render: (row) => <strong>{row.grade}</strong>,
    },
    { key: "section", label: "Section" },
    {
      key: "component_count",
      label: "Components",
      render: (row) => (
        <span className="fin-fs-comp-count">{row.component_count}</span>
      ),
    },
    {
      key: "total",
      label: "Total Lump Sum",
      render: (row) => <strong>{money(row.total)}</strong>,
    },
    {
      key: "status_label",
      label: "Status",
      render: (row) => (
        <span
          className={`fin-fs-state-tag${row.finalized ? " is-locked" : ""}`}
        >
          {row.finalized ? (
            <>
              <i className="bi bi-lock-fill" aria-hidden="true" />
              <span>Finalized</span>
            </>
          ) : (
            <span>Draft</span>
          )}
        </span>
      ),
    },
    {
      key: "actions",
      render: (row) => (
        <RowActions
          row={row}
          modes={
            row.finalized
              ? ["View structure"]
              : ["Edit structure", "Finalize & lock"]
          }
          open={handleRowAction}
        />
      ),
    },
  ];

  const yearOptions = academicYears.map((item) => ({
    value: item.id,
    label: item.label,
  }));

  if (loading) {
    return <p className="fin-fs-loading">Loading fee structures…</p>;
  }

  const filterKey = `${year}|${filters.status}|${filters.class_id}`;

  return (
    <div className="fin-structure">
      <div className="fin-fs-canvas">
        <section className="fin-fs-strip" aria-label="Academic year setup summary">
          <div className="fin-fs-strip-head">
            <div>
              <h2>Fee Structure · {yearLabel}</h2>
              <p>
                Annual setup per class &amp; section. Finalized structures are
                locked for the year.
              </p>
            </div>
            <div className="fin-fs-strip-action">
              {structures.length > 0 &&
                (hasDrafts ? (
                  <button
                    type="button"
                    className="fin-fs-year-lock-btn"
                    disabled={saving}
                    onClick={() => setConfirmYearModal(true)}
                  >
                    <i className="bi bi-lock" aria-hidden="true" />
                    <span>Finalize year</span>
                  </button>
                ) : (
                  <span className="fin-fs-year-locked-pill">
                    <i className="bi bi-lock-fill" aria-hidden="true" />
                    <span>Locked for {yearLabel}</span>
                  </span>
                ))}
            </div>
          </div>

          <div className="fin-fs-strip-items">
            <div className="fin-fs-strip-item">
              <span className="fin-fs-badge is-good" aria-hidden="true">
                <i className="bi bi-lock-fill" />
              </span>
              <div>
                <strong>
                  {finalizedCount} / {structures.length}
                </strong>
                <small>Sections finalized</small>
              </div>
            </div>

            <div className="fin-fs-strip-item">
              <span className="fin-fs-badge is-warn" aria-hidden="true">
                <i className="bi bi-pencil-square" />
              </span>
              <div>
                <strong>{draftCount}</strong>
                <small>Drafts remaining</small>
              </div>
            </div>

            <div className="fin-fs-strip-item">
              <span className="fin-fs-badge is-accent" aria-hidden="true">
                <i className="bi bi-currency-rupee" />
              </span>
              <div>
                <strong>
                  {totals.length
                    ? `${money(minFee)} – ${money(maxFee)}`
                    : "—"}
                </strong>
                <small>Annual fee range</small>
              </div>
            </div>

            <div className="fin-fs-strip-item">
              <span className="fin-fs-badge is-info" aria-hidden="true">
                <i className="bi bi-layers" />
              </span>
              <div>
                <strong>{hasDrafts ? "In setup" : "Finalized"}</strong>
                <small>
                  {hasDrafts
                    ? "Editable until finalized"
                    : "Read-only for this year"}
                </small>
              </div>
            </div>
          </div>
        </section>

        {error && (
          <div className="fin-fs-alert is-error" role="alert">
            <span>{error}</span>
            <button type="button" onClick={() => setError("")}>
              <i className="bi bi-x" />
            </button>
          </div>
        )}

        {notice && (
          <div className="fin-fs-alert is-success" role="status">
            <span>
              <i className="bi bi-check-circle-fill" aria-hidden="true" />{" "}
              {notice}
            </span>
            <button type="button" onClick={() => setNotice("")}>
              <i className="bi bi-x" />
            </button>
          </div>
        )}

        <div className="admissions fin-fs-table">
          <AdmissionsTable
            key={filterKey}
            title="Class & Section Structures"
            unit="section"
            toolbar={
              <div className="fin-fs-tools">
                {yearOptions.length > 0 && (
                  <SelectDropdown
                    ariaLabel="Academic year"
                    options={yearOptions}
                    value={year}
                    onChange={(nextYear) => {
                      setLoading(true);
                      setEditingId(null);
                      setConfirmYearModal(false);
                      setNotice("");
                      onYearChange(nextYear);
                    }}
                    searchable={false}
                  />
                )}
                <StructureFiltersButton
                  classes={classes}
                  filters={filters}
                  onChange={setFilters}
                />
              </div>
            }
            rows={filteredStructures}
            columns={columns}
            searchKeys={["grade", "section", "status_label", "component_count"]}
            onExport={handleExport}
            onRowOpen={(row) => {
              setDrawerError("");
              setEditingId(row.id);
            }}
            emptyText="No fee structures match the selected filters."
          />
        </div>
      </div>

      {editingStructure && (
        <FeeStructureDrawer
          key={`${editingStructure.id}-${editingStructure.finalized}`}
          structure={editingStructure}
          yearLabel={yearLabel}
          activeGrade={activeGrade}
          siblingDraftSections={siblingDraftSections}
          saving={saving}
          error={drawerError}
          onSave={handleSave}
          onClose={() => {
            setDrawerError("");
            setEditingId(null);
          }}
        />
      )}

      {confirmYearModal && (
        <ConfirmLockDialog
          title={`Finalize ${yearLabel} fee structures?`}
          message={`Once finalized, fee components and fixed prices for all classes and sections in ${yearLabel} will be permanently locked and cannot be edited.`}
          confirmLabel={`Finalize ${yearLabel}`}
          busy={saving}
          onCancel={() => setConfirmYearModal(false)}
          onConfirm={handleFinalizeYear}
        />
      )}

      {lockTarget && (
        <ConfirmLockDialog
          title={`Finalize ${lockTarget.grade} · ${lockTarget.section}?`}
          message={`Once finalized, these fee components and fixed prices will be permanently locked for ${yearLabel} and cannot be edited.`}
          confirmLabel="Confirm & lock"
          busy={saving}
          onCancel={() => setLockTarget(null)}
          onConfirm={handleFinalizeRow}
        />
      )}
    </div>
  );
}

export default FeeStructureTab;
