import { useState } from "react";

import { dangerActions } from "./recordActions.js";
import {
  counselors,
  enquiryDay,
  methods,
  outcomes,
  stages,
} from "../../mocks/admissions.js";
import { date } from "./formatDate.js";
import { rupees } from "./admissionHelpers.js";

function AdmissionActionForm({ row, records, mode, save, cancel }) {
  const [data, setData] = useState(() => {
    const today = enquiryDay(0);
    return {
      counselor: row.counselor || counselors[0],
      method: row.method || methods[0],
      due: row.due >= today ? row.due : today,
      time: row.time || "10:00",
      outcome: row.outcome || outcomes[0],
      stage: row.stage && stages.includes(row.stage) ? row.stage : stages[0],
      student: row.student,
      parent: row.parent,
      phone: row.phone,
      email: row.email,
      grade: row.grade,
      year: row.year,
      address: row.area,
      joined: today,
      gender: "Prefer not to say",
      transport: "Self pickup",
      discount: 0,
      paid: 0,
      note: "",
    };
  });
  const [error, setError] = useState("");

  const today = enquiryDay(0);
  const balance = Number(
    (
      Number(data.total || 0) -
      Number(data.discount) -
      Number(data.paid)
    ).toFixed(2),
  );
  const isScheduling = [
    "Move to follow-up",
    "Schedule follow-up",
    "Reschedule",
  ].includes(mode);
  const isClosing = dangerActions.has(mode);
  const isConfirming = mode === "Confirm admission";

  const handleConfirmAdmission = () => {
    if (balance < 0) {
      setError("Paid amount and discount cannot exceed the total fee.");
      return;
    }

    const admission = data.admission.trim();
    const isDuplicate = records.some(
      (item) => item.admission?.toLowerCase() === admission.toLowerCase(),
    );

    if (isDuplicate) {
      setError("This admission number is already in use.");
      return;
    }

    const usesBus = data.transport === "School bus";
    const fees =
      balance === 0 ? "Paid" : Number(data.paid) ? "Part paid" : "Pending";

    save(
      {
        ...data,
        admission,
        route: usesBus ? data.route : "",
        stop: usesBus ? data.stop : "",
        step: "Joined Students",
        stage: "Confirmed",
        balance,
        fees,
      },
      `Admission confirmed · ${admission}`,
      data.note,
    );
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const { counselor, method, due, time, note, outcome, stage } = data;

    if (isClosing) {
      const isRejection = mode === "Reject enquiry";
      return save(
        { step: isRejection ? "Rejected" : "Lost" },
        isRejection ? "Enquiry rejected" : "Marked as lost",
        note,
      );
    }

    if (isScheduling) {
      const label =
        mode === "Reschedule" ? "Rescheduled" : "Moved to Follow-ups";

      return save(
        {
          step: "Follow-ups",
          counselor,
          method,
          due,
          time,
          done: false,
          task: note || row.task,
        },
        `${label} · ${date(due)} ${time}`,
        [counselor, method, note].filter(Boolean).join(" · "),
      );
    }

    if (mode === "Log follow-up") {
      return save(
        { method, outcome, last: today, done: true, task: note },
        `Follow-up completed · ${outcome}`,
        `${method} · ${note}`,
      );
    }

    if (mode === "Convert to lead") {
      return save(
        { step: "Leads", stage, created: row.created || today, done: true },
        `Converted to lead · ${stage}`,
        note,
      );
    }

    if (mode === "Update stage") {
      return save({ stage }, `Stage updated · ${stage}`, note);
    }

    if (isConfirming) handleConfirmAdmission();
  };

  const handleFieldChange = (event) => {
    const { name, value } = event.target;
    setData({ ...data, [name]: value });
    setError("");
  };

  const renderField = (key, label, type = "text", required = true) => {
    const props = {
      name: key,
      required,
      value: data[key] ?? "",
      onChange: handleFieldChange,
    };
    return (
      <label>
        {label}
        {Array.isArray(type) ? (
          <select {...props}>
            {type.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        ) : (
          <input
            {...props}
            type={type}
            min={type === "number" ? 0 : key === "due" ? today : undefined}
            max={key === "dob" ? today : undefined}
            step={type === "number" ? "0.01" : undefined}
            pattern={type === "text" && required ? ".*\\S.*" : undefined}
          />
        )}
      </label>
    );
  };

  return (
    <form onSubmit={handleSubmit}>
      <h3>{mode}</h3>
      {isScheduling && (
        <>
          {renderField("counselor", "Counselor", counselors)}
          <div className="flow-pair">
            {renderField("due", "Follow-up date", "date")}
            {renderField("time", "Time", "time")}
          </div>
        </>
      )}
      {(isScheduling || mode === "Log follow-up") &&
        renderField("method", "Contact method", methods)}
      {mode === "Log follow-up" &&
        renderField("outcome", "Response status", outcomes)}
      {["Convert to lead", "Update stage"].includes(mode) &&
        renderField("stage", "Admission stage", stages)}
      {isConfirming && (
        <>
          {renderField("admission", "Admission number")}
          {renderField("student", "Student name")}
          <div className="flow-pair">
            {renderField("dob", "Date of birth", "date")}
            {renderField("gender", "Gender", [
              "Prefer not to say",
              "Female",
              "Male",
              "Other",
            ])}
          </div>
          <div className="flow-pair">
            {renderField("grade", "Class")}
            {renderField("section", "Section")}
          </div>
          <div className="flow-pair">
            {renderField("year", "Academic year")}
            {renderField("joined", "Joining date", "date")}
          </div>
          <h3>Parent details</h3>
          {renderField("parent", "Parent name")}
          {renderField("phone", "Phone", "tel")}
          {renderField("email", "Email", "email", false)}
          {renderField("address", "Address")}
          <h3>Admission fees</h3>
          {renderField("total", "Total fee (₹)", "number")}
          <div className="flow-pair">
            {renderField("discount", "Discount (₹)", "number")}
            {renderField("paid", "Paid (₹)", "number")}
          </div>
          <strong>Balance · {rupees(balance)}</strong>
          {renderField("transport", "Transport", ["Self pickup", "School bus"])}
          {data.transport === "School bus" && (
            <>
              {renderField("route", "Route")}
              {renderField("stop", "Pickup stop")}
            </>
          )}
        </>
      )}
      <label>
        {isClosing ? "Reason" : "Notes"}
        <textarea
          rows="3"
          required={isClosing || mode === "Log follow-up"}
          value={data.note}
          onChange={(e) => setData({ ...data, note: e.target.value })}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <div className="lead-line">
        <button type="button" onClick={cancel}>
          Cancel
        </button>
        <button className={isClosing ? "flow-danger" : "lead-save"}>
          {mode}
        </button>
      </div>
    </form>
  );
}

export default AdmissionActionForm;
