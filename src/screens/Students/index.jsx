import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import PageTitle from "../../components/PageTitle.jsx";
import DataTable from "../../components/DataTable.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import TypeAhead from "../../components/TypeAhead.jsx";
import StudentModal from "./StudentModal.jsx";
import StudentViewModal from "./StudentViewModal.jsx";
import StudentParentsModal from "./StudentParentsModal.jsx";
import AddParentModal from "./AddParentModal.jsx";
import AssignStopModal from "./AssignStopModal.jsx";
import StudentImportModal from "./StudentImportModal.jsx";
import AccessRestricted from "../../components/AccessRestricted.jsx";
import { isPermissionDenied } from "../../utils/errors.js";
import { useDebouncedLoading } from "../../hooks/useDebouncedLoading.js";
import { getStudents, unassignStop } from "../../api/students.js";
import { getTokenPermissions } from "../../api/client.js";

function renderParentsCell(parents = []) {
  let content = <span className="muted-cell">-</span>;

  if (parents && parents.length > 0 && parents.length <= 2) {
    content = parents.map((p) => p.fullName).join(", ");
  } else if (parents && parents.length > 2) {
    const firstTwo = parents
      .slice(0, 2)
      .map((p) => p.fullName)
      .join(", ");
    content = `${firstTwo}, +${parents.length - 2} more`;
  }

  return content;
}

export default function Students() {
  // State management
  const { me } = useOutletContext();
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [stopFilter, setStopFilter] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [studentToEdit, setStudentToEdit] = useState(null);
  const [studentForView, setStudentForView] = useState(null);
  const [studentForParents, setStudentForParents] = useState(null);
  const [studentForAddParent, setStudentForAddParent] = useState(null);
  const [studentToAssign, setStudentToAssign] = useState(null);
  const [studentToUnassign, setStudentToUnassign] = useState(null);
  const [isUnassigning, setIsUnassigning] = useState(false);
  const [unassignError, setUnassignError] = useState("");

  const [openMenuStudentId, setOpenMenuStudentId] = useState(null);

  const showLoading = useDebouncedLoading(loading, 250);

  // Effects
  useEffect(() => {
    let isMounted = true;

    getStudents()
      .then((data) => {
        if (!isMounted) return;
        setStudents(data);
        setError(null);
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
  }, [reloadTick]);

  useEffect(() => {
    if (!openMenuStudentId) return;

    const handleClickOutside = (e) => {
      if (!e.target.closest(".actions-menu-container")) {
        setOpenMenuStudentId(null);
      }
    };

    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, [openMenuStudentId]);

  // Data processing
  const canImport = getTokenPermissions().includes("create_student");

  const branchOptions = [
    ...new Set(students.map((student) => student.branchName).filter(Boolean)),
  ].sort((a, b) => a.localeCompare(b));

  const isFilterActive =
    searchQuery.trim() !== "" ||
    branchFilter !== "" ||
    statusFilter !== "" ||
    stopFilter !== "";

  const filteredStudents = students.filter((student) => {
    const search = searchQuery.trim().toLowerCase();
    const matchesSearch =
      search === "" ||
      student.fullName.toLowerCase().includes(search) ||
      (student.admissionNumber
        ? student.admissionNumber.toLowerCase().includes(search)
        : false) ||
      (student.stopName
        ? student.stopName.toLowerCase().includes(search)
        : false);

    const matchesBranch =
      branchFilter === "" || student.branchName === branchFilter;

    const matchesStatus =
      statusFilter === "" ||
      (statusFilter === "Active" ? student.isActive : !student.isActive);

    const matchesStop =
      stopFilter === "" ||
      (stopFilter === "Stop assigned"
        ? Boolean(student.stopId)
        : !student.stopId);

    return matchesSearch && matchesBranch && matchesStatus && matchesStop;
  });

  // Event handlers
  const reloadStudents = () => {
    setLoading(true);
    setError(null);
    setReloadTick((prev) => prev + 1);
  };

  const handleConfirmUnassign = async () => {
    if (!studentToUnassign) return;
    setIsUnassigning(true);
    setUnassignError("");

    try {
      await unassignStop(studentToUnassign.id);
      setStudentToUnassign(null);
      reloadStudents();
    } catch (err) {
      setUnassignError(err.message || "Failed to unassign stop.");
    } finally {
      setIsUnassigning(false);
    }
  };

  const handleClear = () => {
    setSearchQuery("");
    setBranchFilter("");
    setStatusFilter("");
    setStopFilter("");
  };

  const openCreate = () => {
    setStudentToEdit(null);
    setIsModalOpen(true);
  };

  const openEdit = (student) => {
    setStudentToEdit(student);
    setIsModalOpen(true);
  };

  // UI rendering
  return isPermissionDenied(error) ? (
    <>
      <PageTitle
        title="Students"
        description="Manage student records, parent contacts, and enrollments."
      />
      <AccessRestricted resource="students" onRetry={reloadStudents} />
    </>
  ) : (
    <>
      <PageTitle
        title="Students"
        description="Manage student records, parent contacts, and enrollments."
        button="+ Add Student"
        onButtonClick={openCreate}
        secondaryButton={canImport ? "Import" : ""}
        onSecondaryButtonClick={() => setIsImportOpen(true)}
      />

      <div className="filter-card admin-filter">
        <div className="filter-row">
          {me.branch_id === null && (
            <div className="filter-group">
              <label>Branch:</label>
              <TypeAhead
                options={branchOptions.map((branch) => ({ value: branch, label: branch }))}
                value={branchFilter}
                onChange={setBranchFilter}
                placeholder="All branches"
                emptyMessage="No branches available"
                noMatchMessage="No branches found"
              />
            </div>
          )}

          <div className="filter-group">
            <label>Status:</label>
            <TypeAhead
              options={[
                { value: "Active", label: "Active" },
                { value: "Inactive", label: "Inactive" },
              ]}
              value={statusFilter}
              onChange={setStatusFilter}
              placeholder="All"
              noMatchMessage="No statuses found"
            />
          </div>

          <div className="filter-group">
            <label>Stop:</label>
            <TypeAhead
              options={[
                { value: "Stop assigned", label: "Stop assigned" },
                { value: "No stop", label: "No stop" },
              ]}
              value={stopFilter}
              onChange={setStopFilter}
              placeholder="All"
              noMatchMessage="No options found"
            />
          </div>

          {isFilterActive && (
            <button
              type="button"
              className="secondary-button"
              onClick={handleClear}
            >
              Clear
            </button>
          )}
        </div>

        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by student name or admission number..."
        />
      </div>

      {error && (
        <div className="table-state-card">
          <div className="state-icon-badge danger">
            <i className="bi bi-exclamation-triangle"></i>
          </div>
          <h3>Couldn't load students</h3>
          <p>{error.message}</p>
          <button
            type="button"
            className="state-action-btn secondary"
            onClick={reloadStudents}
          >
            <i className="bi bi-arrow-clockwise"></i>
            <span>Retry</span>
          </button>
        </div>
      )}

      {error && students.length === 0 ? null : loading && students.length === 0 ? (
        <div className="table-card">
          <div className="table-empty">
            <span>{showLoading ? "Loading…" : ""}</span>
          </div>
        </div>
      ) : students.length === 0 && !isFilterActive ? (
        <div className="branch-empty-card">
          <i className="bi bi-mortarboard"></i>
          <h3>No students found</h3>
          <p>Get started by adding the first student to your school.</p>
          <button
            type="button"
            className="branch-empty-action"
            onClick={openCreate}
          >
            + Add Student
          </button>
        </div>
      ) : (
        <DataTable
          headers={[
            { label: "Name", sortKey: "fullName" },
            { label: "Admission No.", sortKey: "admissionNumber" },
            { label: "Branch", sortKey: "branchName" },
            "Parents",
            { label: "Stop", sortKey: "stopName" },
            { label: "Status", sortKey: "isActive" },
            "Actions",
          ]}
          className="users-table-card"
          rows={filteredStudents.map((student) => [
            <strong key={`name-${student.id}`}>{student.fullName}</strong>,
            student.admissionNumber || (
              <span key={`adm-${student.id}`} className="muted-cell">
                -
              </span>
            ),
            student.branchName ? (
              student.branchName
            ) : (
              <span key={`branch-${student.id}`} className="muted-cell">
                Not assigned
              </span>
            ),
            <span key={`parents-${student.id}`}>
              {renderParentsCell(student.parents)}
            </span>,
            student.stopName ? (
              student.stopName
            ) : (
              <span key={`stop-${student.id}`} className="muted-cell">
                No stop
              </span>
            ),
            <StatusBadge
              key={`status-${student.id}`}
              status={student.isActive ? "Active" : "Inactive"}
            />,
            <div
              key={`actions-${student.id}`}
              className="action-buttons"
            >
              <button
                type="button"
                className="action-icon"
                title="View"
                onClick={() => setStudentForView(student)}
              >
                <i className="bi bi-eye"></i>
              </button>

              <div className="actions-menu-container">
                <button
                  type="button"
                  className="action-icon"
                  title="Actions"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenMenuStudentId((prev) =>
                      prev === student.id ? null : student.id,
                    );
                  }}
                >
                  <i className="bi bi-three-dots-vertical"></i>
                </button>

                {openMenuStudentId === student.id && (
                  <div className="actions-dropdown-menu">
                    <button
                      type="button"
                      className="dropdown-item"
                      onClick={() => {
                        setOpenMenuStudentId(null);
                        setStudentForParents(student);
                      }}
                    >
                      <i className="bi bi-people"></i>
                      <span>List parents</span>
                    </button>
                    <button
                      type="button"
                      className="dropdown-item"
                      onClick={() => {
                        setOpenMenuStudentId(null);
                        openEdit(student);
                      }}
                    >
                      <i className="bi bi-pencil"></i>
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      className="dropdown-item"
                      onClick={() => {
                        setOpenMenuStudentId(null);
                        setStudentForAddParent(student);
                      }}
                    >
                      <i className="bi bi-person-plus"></i>
                      <span>Add parent</span>
                    </button>
                    {student.stopId ? (
                      <button
                        type="button"
                        className="dropdown-item"
                        onClick={() => {
                          setOpenMenuStudentId(null);
                          setUnassignError("");
                          setStudentToUnassign(student);
                        }}
                      >
                        <i className="bi bi-geo-alt"></i>
                        <span>Unassign stop</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="dropdown-item"
                        onClick={() => {
                          setOpenMenuStudentId(null);
                          setStudentToAssign(student);
                        }}
                      >
                        <i className="bi bi-geo-alt"></i>
                        <span>Assign stop</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>,
          ])}
          sortValues={filteredStudents.map((student) => [
            student.fullName,
            student.admissionNumber,
            student.branchName,
            null,
            student.stopName,
            student.isActive,
            null,
          ])}
          withoutFilter={false}
          itemLabel="students"
          totalCount={students.length}
        />
      )}

      {isModalOpen && (
        <StudentModal
          isOpen={isModalOpen}
          student={studentToEdit}
          me={me}
          onClose={() => setIsModalOpen(false)}
          onSaved={reloadStudents}
        />
      )}

      {isImportOpen && (
        <StudentImportModal
          me={me}
          onClose={() => setIsImportOpen(false)}
          onImported={reloadStudents}
        />
      )}

      {Boolean(studentForView) && (
        <StudentViewModal
          isOpen={Boolean(studentForView)}
          student={studentForView}
          onClose={() => setStudentForView(null)}
        />
      )}

      {Boolean(studentForParents) && (
        <StudentParentsModal
          isOpen={Boolean(studentForParents)}
          student={studentForParents}
          onClose={() => setStudentForParents(null)}
        />
      )}

      {Boolean(studentForAddParent) && (
        <AddParentModal
          isOpen={Boolean(studentForAddParent)}
          student={studentForAddParent}
          onClose={() => setStudentForAddParent(null)}
          onSaved={reloadStudents}
        />
      )}

      {Boolean(studentToAssign) && (
        <AssignStopModal
          isOpen={Boolean(studentToAssign)}
          student={studentToAssign}
          onClose={() => setStudentToAssign(null)}
          onSaved={reloadStudents}
        />
      )}

      {studentToUnassign && (
        <div
          className="add-user-overlay"
          onMouseDown={() => !isUnassigning && setStudentToUnassign(null)}
        >
          <div
            className="add-user-modal is-confirm"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="add-user-header">
              <div>
                <h2>Unassign Stop</h2>
                <p>{studentToUnassign.fullName}</p>
              </div>
              <button
                type="button"
                className="add-user-close"
                onClick={() => setStudentToUnassign(null)}
                disabled={isUnassigning}
              >
                <i className="bi bi-x"></i>
              </button>
            </div>

            <div className="add-user-body is-padded">
              <p className="confirm-text">
                Remove this student&apos;s stop? They will no longer be picked up
                at that location.
              </p>
              {unassignError && (
                <div className="add-user-error is-inline">
                  {unassignError}
                </div>
              )}
            </div>

            <div className="add-user-footer">
              <button
                type="button"
                className="modal-cancel"
                onClick={() => setStudentToUnassign(null)}
                disabled={isUnassigning}
              >
                Cancel
              </button>
              <button
                type="button"
                className="modal-save is-danger"
                onClick={handleConfirmUnassign}
                disabled={isUnassigning}
              >
                {isUnassigning ? "Unassigning..." : "Unassign Stop"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
