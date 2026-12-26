import { useEffect, useState } from "react";
import { getForms, getAnswerFields } from "../../mocks/forms";
import { getAdmissionResponses } from "../../mocks/formResponses";
import { formatDateTime } from "../../utils/helpers";
import AdmissionsTable from "./AdmissionsTable";
import { RowActions } from "./RecordTable";

const formColumns = [
  {key:"title", label:"Form Name"},
  {key:"createdAt", label:"Created Date & Time", render: row => formatDateTime(row.createdAt)},
  {key:"total", label:"Total Responses"},
  {key:"status", label:"Status", render: row =>
    <span className="record-tag" data-value={row.status}>{row.status}</span>},
];

function Responses({form, responses, open, onBack}) {
  // Keep historical answers accessible when a form field has been removed.
  const fields = new Map(getAnswerFields(form).map(field => [field.id, field.label]));
  const rows = responses.map(({submission, record}) => {
    const row = {id:record.id, student:record.student, record, submittedAt:submission.submittedAt};
    submission.admission.fields.forEach((field, index) => {
      if (!fields.has(field.id)) fields.set(field.id, field.label);
      row["field-" + field.id] = record.answers[index]?.[1] ?? "";
    });
    return row;
  });
  const columns = Array.from(fields, ([id,label], index) => {
    const key = "field-" + id;
    return {key, label:label || "Question " + (index + 1), render:row =>
      <span className="response-value" title={row[key]}>{row[key] || "—"}</span>};
  });
  columns.push(
    {key:"submittedAt", label:"Received", render:row => formatDateTime(row.submittedAt)},
    {key:"actions", render:({record}) => record.step === "Enquiries" ?
      <RowActions row={record} open={open} /> :
      <span className="response-stage">{record.step}</span>},
  );
  return <AdmissionsTable title={form.title} unit="response" onBack={onBack}
    expandable={false} rows={rows} columns={columns} onRowOpen={row => open(row.record)}
    emptyText="No responses yet" />;
}

export default function EnquiriesTab({ records, open }) {
  const [forms, setForms] = useState(null);
  const [selected, setSelected] = useState(null);
  useEffect(() => {
    let current = true;
    getForms().then(list => {
      if (current) setForms(list.filter(form => form.isAdmissions));
    });
    return () => { current = false; };
  }, [records]);

  if (!forms) return <p>Loading admission forms…</p>;
  const byId = new Map(records.map(row => [row.id, row]));
  const grouped = new Map();
  for (const submission of getAdmissionResponses()) {
    const record = byId.get(submission.id);
    if (!record) continue;
    if (!grouped.has(submission.formId)) grouped.set(submission.formId, []);
    grouped.get(submission.formId).push({submission, record});
  }
  const rows = forms.map(form => ({
    ...form, title:form.title || "Untitled form", total:grouped.get(form.id)?.length || 0,
    status:form.published ? "Published" : "Draft",
  }));
  const form = rows.find(item => item.id === selected);
  return <div className="adm-leads adm-records adm-enquiries">
    {form ? <Responses key={form.id} form={form} responses={grouped.get(form.id) || []}
      open={open} onBack={() => setSelected(null)} /> :
      <AdmissionsTable title="Enquiries" unit="form" columns={formColumns} rows={rows}
        expandable={false} onRowOpen={row => setSelected(row.id)}
        emptyText="No admission forms yet. Enable Admissions in Custom Forms to get started." />}
  </div>;
}
