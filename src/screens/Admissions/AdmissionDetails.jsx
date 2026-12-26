import { date } from "./formatDate.js";
import { rupees } from "./admissionHelpers.js";

function AdmissionDetails({ row }) {
  return (
    <>
      <Facts title="Student details" items={getStudentDetails(row)} />
      <Facts
        title="Parent details"
        items={[
          ["Name", row.parent],
          ["Phone", row.phone],
          ["Email", row.email],
          ["Address", row.address || row.area],
        ]}
      />
      {row.step === "Joined Students" ? (
        <JoinedStudentDetails row={row} />
      ) : (
        <Facts title={row.step} items={getWorkflowDetails(row)} />
      )}
    </>
  );
}

function Facts({ title, items }) {
  return (
    <section>
      <h3>{title}</h3>
      <dl>
        {items.map(([label, value], i) => (
          <div key={i}>
            <dt>{label}</dt>
            <dd>{value || "—"}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function getStudentDetails(row) {
  const details = [
    ["Student", row.student],
    ["Class", row.grade],
    ["Academic year", row.year],
    ["Area", row.area],
  ];

  if (row.step === "Joined Students") {
    details.push(
      ["Admission no.", row.admission],
      ["Section", row.section],
      ["Joined", date(row.joined)],
      ["Date of birth", date(row.dob)],
      ["Gender", row.gender],
    );
  }

  return details;
}

function getWorkflowDetails(row) {
  const details = [
    ["Received", date(row.received)],
    ["Form", row.form],
  ];

  if (row.step === "Enquiries") return details;

  details.push(
    ["Counselor", row.counselor],
    ["Contact method", row.method],
    ["Response", row.outcome],
    ["Last contact", date(row.last)],
  );

  if (row.step === "Follow-ups") {
    const nextContact = row.done
      ? "Completed"
      : `${date(row.due)} · ${row.time}`;
    details.push(["Next contact", nextContact], ["Notes", row.task]);
  }

  if (row.step === "Leads") {
    details.push(["Stage", row.stage], ["Created", date(row.created)]);
  }

  return details;
}

function JoinedStudentDetails({ row }) {
  const transport = [["Mode", row.transport]];

  if (row.transport === "School bus") {
    transport.push(["Route", row.route], ["Pickup stop", row.stop]);
  }

  return (
    <>
      <Facts
        title="Admission fees"
        items={[
          ["Total", rupees(row.total)],
          ["Discount", rupees(row.discount)],
          ["Paid", rupees(row.paid)],
          ["Balance", rupees(row.balance)],
        ]}
      />
      <Facts title="Transport" items={transport} />
    </>
  );
}

export { Facts };
export default AdmissionDetails;
