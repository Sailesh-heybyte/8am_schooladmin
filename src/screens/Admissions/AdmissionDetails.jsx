import { enquiryStatusLabel } from "../../api/enquiries.js";
import { formatDateTime } from "../../utils/helpers.js";

function AdmissionDetails({ row }) {
  return (
    <>
      <Facts
        title="Student details"
        items={[
          ["Student", row.student],
          ["Applying class", row.grade],
          ["Academic year", row.year],
          ["Area", row.area],
        ]}
      />
      <Facts
        title="Parent details"
        items={[
          ["Name", row.parent],
          ["Phone", row.phone],
          ["Email", row.email],
          ["Address", row.area],
        ]}
      />
      <Facts
        title="Enquiry"
        items={[
          ["Source", row.source],
          ["Status", enquiryStatusLabel(row.status)],
          ["Form", row.form],
          ["Received", formatDateTime(row.submittedAt)],
        ]}
      />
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

export { Facts };
export default AdmissionDetails;
