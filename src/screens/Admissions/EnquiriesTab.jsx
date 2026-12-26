import { useEffect, useState } from "react";

import AdmissionsTable from "./AdmissionsTable.jsx";
import { RowActions } from "./RecordTable.jsx";

import {
  getForms,
  getAnswerFields,
  getPublicFormUrl,
} from "../../mocks/forms.js";
import { formatDateTime } from "../../utils/helpers.js";

function EnquiriesTab({ records, open }) {
  const [forms, setForms] = useState(null);
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let current = true;
    getForms().then((list) => {
      if (current) setForms(list.filter((form) => form.isAdmissions));
    });
    return () => {
      current = false;
    };
  }, [records]);

  const grouped = new Map();
  for (const record of records) {
    if (!record.formId) continue;
    if (!grouped.has(record.formId)) grouped.set(record.formId, []);
    grouped.get(record.formId).push(record);
  }

  const rows = (forms || []).map((form) => ({
    ...form,
    title: form.title || "Untitled form",
    total: grouped.get(form.id)?.length || 0,
    status: form.published ? "Published" : "Draft",
  }));
  const form = rows.find((item) => item.id === selected);

  const handleForm = async (row, mode) => {
    if (mode === "Copy Form Link") {
      const link = getPublicFormUrl(row);
      try {
        await navigator.clipboard.writeText(link);
        setNotice("Link copied for " + row.title);
      } catch {
        setNotice("Copy this link manually: " + link);
      }
    } else {
      setNotice("");
      setSelected(row.id);
    }
  };

  const columns = [
    ...formColumns,
    {
      key: "actions",
      render: (row) => (
        <RowActions
          row={row}
          modes={["View Responses", "Copy Form Link"]}
          open={handleForm}
          disabled={getPublicFormUrl(row) ? [] : ["Copy Form Link"]}
        />
      ),
    },
  ];

  if (!forms) return <p>Loading admission forms…</p>;

  return (
    <div className="adm-leads adm-records adm-enquiries">
      {notice && (
        <div role="status" className="flow-message">
          {notice}
          <button aria-label="Dismiss" onClick={() => setNotice("")}>
            <i className="bi bi-x" />
          </button>
        </div>
      )}
      {form ? (
        <Responses
          key={form.id}
          form={form}
          responses={grouped.get(form.id) || []}
          open={open}
          onBack={() => setSelected(null)}
        />
      ) : (
        <AdmissionsTable
          title="Enquiries"
          unit="form"
          columns={columns}
          rows={rows}
          onRowOpen={handleForm}
          emptyText="No admission forms yet. Enable Admissions in Custom Forms to get started."
        />
      )}
    </div>
  );
}

function DateTimeCell({ value }) {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return (
    <>
      {parsed.toLocaleDateString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })}
      <small>
        {parsed.toLocaleTimeString("en-IN", {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        })}
      </small>
    </>
  );
}

const formColumns = [
  { key: "title", label: "Form Name" },
  {
    key: "createdAt",
    label: "Created Date & Time",
    render: (row) => <DateTimeCell value={row.createdAt} />,
  },
  { key: "total", label: "Total Responses" },
  {
    key: "status",
    label: "Status",
    render: (row) => (
      <span className="record-tag" data-value={row.status}>
        {row.status}
      </span>
    ),
  },
];

function Responses({ form, responses, open, onBack }) {
  // Keep historical answers accessible when a form field has been removed.
  const fields = new Map(
    getAnswerFields(form).map((field) => [field.id, field.label]),
  );
  const rows = responses.map((record) => {
    const row = {
      id: record.id,
      student: record.student,
      record,
      submittedAt: record.submittedAt,
    };
    (record.fields || []).forEach(([fieldId, label], index) => {
      if (!fields.has(fieldId)) fields.set(fieldId, label);
      row["field-" + fieldId] = record.answers[index]?.[1] ?? "";
    });
    return row;
  });
  const columns = Array.from(fields, ([id, label], index) => {
    const key = "field-" + id;
    return {
      key,
      label: label || "Question " + (index + 1),
      render: (row) => (
        <span className="response-value" title={row[key]}>
          {row[key] || "—"}
        </span>
      ),
    };
  });
  columns.push(
    {
      key: "submittedAt",
      label: "Received",
      render: (row) => formatDateTime(row.submittedAt),
    },
    {
      key: "actions",
      render: ({ record }) =>
        record.step === "Enquiries" ? (
          <RowActions row={record} open={open} />
        ) : (
          <span className="response-stage">{record.step}</span>
        ),
    },
  );

  return (
    <AdmissionsTable
      title={form.title}
      unit="response"
      onBack={onBack}
      rows={rows}
      columns={columns}
      onRowOpen={(row) => open(row.record)}
      emptyText="No responses yet"
    />
  );
}

export default EnquiriesTab;
