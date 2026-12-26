import { actions } from "./recordActions";
import { useState } from "react";
import { counselors, enquiryDay, methods, outcomes, stages } from "../../mocks/admissions";
import { date } from "./formatDate";

const tabs = ["Details","Form Response","Activity History"];
const rupees = amount => "₹" + Number(amount).toLocaleString("en-IN");

function Facts({title, items}) {
  return <section><h3>{title}</h3><dl>
    {items.map(([label,value], i) => <div key={i}><dt>{label}</dt><dd>{value || "—"}</dd></div>)}
  </dl></section>;
}

function Details({row}) {
  const joined = row.step === "Joined Students";
  return <>
    <Facts title="Student details" items={[
      ["Student",row.student],["Class",row.grade],["Academic year",row.year],["Area",row.area],
      ...(joined ? [["Admission no.",row.admission],["Section",row.section],["Joined",date(row.joined)],
        ["Date of birth",date(row.dob)],["Gender",row.gender]] : []),
    ]} />
    <Facts title="Parent details" items={[["Name",row.parent],["Phone",row.phone],["Email",row.email],
      ["Address",row.address || row.area]]} />
    {joined ? <>
      <Facts title="Admission fees" items={[["Total",rupees(row.total)],["Discount",rupees(row.discount)],
        ["Paid",rupees(row.paid)],["Balance",rupees(row.balance)]]} />
      <Facts title="Transport" items={[["Mode",row.transport],...(row.transport === "School bus" ?
        [["Route",row.route],["Pickup stop",row.stop]] : [])]} />
    </> : <Facts title={row.step} items={[
      ["Received",date(row.received)], ["Form",row.form],
      ...(row.step === "Enquiries" ? [] : [["Counselor",row.counselor],["Contact method",row.method],
        ["Response",row.outcome],["Last contact",date(row.last)]]),
      ...(row.step === "Follow-ups" ? [["Next contact",row.done ? "Completed" : date(row.due)+" · "+row.time],["Notes",row.task]] : []),
      ...(row.step === "Leads" ? [["Stage",row.stage],["Created",date(row.created)]] : []),
    ]} />}
  </>;
}

function ActionForm({row, records, mode, save, cancel}) {
  const today = enquiryDay(0);
  const [data, setData] = useState({
    counselor:row.counselor || counselors[0], method:row.method || methods[0],
    due:row.due >= today ? row.due : today, time:row.time || "10:00", outcome:row.outcome || outcomes[0],
    stage:row.stage && stages.includes(row.stage) ? row.stage : stages[0],
    student:row.student, parent:row.parent, phone:row.phone, email:row.email, grade:row.grade,
    year:row.year, address:row.area, joined:today, gender:"Prefer not to say", transport:"Self pickup",
    discount:0, paid:0, note:"",
  });
  const [error,setError] = useState("");
  const balance = Number((Number(data.total || 0) - Number(data.discount) - Number(data.paid)).toFixed(2));
  const schedule = ["Move to follow-up","Schedule follow-up","Reschedule"].includes(mode);
  const closing = ["Reject enquiry","Mark as lost"].includes(mode);
  const confirm = mode === "Confirm admission";

  function field(key, label, type = "text", required = true) {
    const props = {name:key, required, value:data[key] ?? "", onChange:e => {
      setData({...data,[key]:e.target.value}); setError("");
    }};
    return <label>{label}{Array.isArray(type) ?
      <select {...props}>{type.map(value => <option key={value}>{value}</option>)}</select> :
      <input {...props} type={type} min={type === "number" ? 0 : key === "due" ? today : undefined}
        max={key === "dob" ? today : undefined} step={type === "number" ? "0.01" : undefined}
        pattern={type === "text" && required ? ".*\\S.*" : undefined} />}</label>;
  }

  function submit(event) {
    event.preventDefault();
    const {counselor,method,due,time,note,outcome,stage} = data;
    if (closing) return save({step:mode === "Reject enquiry" ? "Rejected" : "Lost"}, mode === "Reject enquiry" ? "Enquiry rejected" : "Marked as lost",note);
    if (schedule) return save({step:"Follow-ups", counselor,method,due,time,done:false,task:note || row.task},
      (mode === "Reschedule" ? "Rescheduled" : "Moved to Follow-ups") + " · " + date(due) + " " + time,
      [counselor,method,note].filter(Boolean).join(" · "));
    if (mode === "Log follow-up") return save({method,outcome,last:today,done:true,task:note},
      "Follow-up completed · " + outcome, method + " · " + note);
    if (mode === "Convert to lead") return save({step:"Leads",stage,created:row.converted || today,converted:row.converted || today,done:true},
      "Converted to lead · " + stage,note);
    if (mode === "Update stage") return save({stage},"Stage updated · " + stage,note);
    if (!confirm) return;
    if (balance < 0) return setError("Paid amount and discount cannot exceed the total fee.");
    const admission = data.admission.trim();
    if (records.some(item => item.admission?.toLowerCase() === admission.toLowerCase())) {
      return setError("This admission number is already in use.");
    }
    const bus = data.transport === "School bus";
    save({...data, admission, route:bus ? data.route : "", stop:bus ? data.stop : "",
      step:"Joined Students", stage:"Confirmed", balance, fees:balance === 0 ? "Paid" : Number(data.paid) ? "Part paid" : "Pending"},
      "Admission confirmed · " + admission,note);
  }

  return <form onSubmit={submit}>
    <h3>{mode}</h3>
    {schedule && <>
      {field("counselor","Counselor",counselors)}
      <div className="flow-pair">{field("due","Follow-up date","date")}{field("time","Time","time")}</div>
    </>}
    {(schedule || mode === "Log follow-up") && field("method","Contact method",methods)}
    {mode === "Log follow-up" && field("outcome","Response status",outcomes)}
    {["Convert to lead","Update stage"].includes(mode) && field("stage","Admission stage",stages)}
    {confirm && <>
      {field("admission","Admission number")}
      {field("student","Student name")}
      <div className="flow-pair">{field("dob","Date of birth","date")}{field("gender","Gender",["Prefer not to say","Female","Male","Other"])}</div>
      <div className="flow-pair">{field("grade","Class")}{field("section","Section")}</div>
      <div className="flow-pair">{field("year","Academic year")}{field("joined","Joining date","date")}</div>
      <h3>Parent details</h3>
      {field("parent","Parent name")}{field("phone","Phone","tel")}{field("email","Email","email",false)}{field("address","Address")}
      <h3>Admission fees</h3>
      {field("total","Total fee (₹)","number")}
      <div className="flow-pair">{field("discount","Discount (₹)","number")}{field("paid","Paid (₹)","number")}</div>
      <strong>Balance · {rupees(balance)}</strong>
      {field("transport","Transport",["Self pickup","School bus"])}
      {data.transport === "School bus" && <>{field("route","Route")}{field("stop","Pickup stop")}</>}
    </>}
    <label>{closing ? "Reason" : "Notes"}<textarea rows="3" required={closing || mode === "Log follow-up"}
      value={data.note} onChange={e => setData({...data,note:e.target.value})} /></label>
    {error && <p role="alert">{error}</p>}
    <div className="lead-line"><button type="button" onClick={cancel}>Cancel</button>
      <button className={closing ? "flow-danger" : "lead-save"}>{mode}</button></div>
  </form>;
}

export default function AdmissionDrawer({row, mode, close, save, records}) {
  const [view,setView] = useState(mode);
  return <dialog className="lead-drawer student-drawer flow-drawer" aria-label={row.student}
    ref={node => { if (node && !node.open) node.showModal(); }} onCancel={close}>
    <div className="lead-line"><div><small>{row.step}</small><h2>{row.student}</h2></div>
      <button aria-label="Close" onClick={close}><i className="bi bi-x-lg" /></button></div>
    {tabs.includes(view) ? <>
      <div className="flow-tabs">{tabs.map(tab =>
        <button key={tab} aria-pressed={view === tab} onClick={() => setView(tab)}>{tab}</button>)}</div>
      {view === "Details" && <Details row={row} />}
      {view === "Form Response" && <Facts title={row.form} items={row.answers} />}
      {view === "Activity History" && row.history.map((entry,index) =>
        <section key={index}><h3>{entry.label}</h3><small>{new Date(entry.at).toLocaleString("en-IN")}</small><p>{entry.note}</p></section>)}
      <div className="flow-actions">{actions[row.step].map(action =>
        <button key={action} className={["Move to follow-up","Convert to lead","Confirm admission"].includes(action) ? "lead-save" : ""}
          onClick={() => setView(action)}>{action}</button>)}</div>
    </> : <ActionForm row={row} mode={view} records={records} save={save} cancel={() => setView("Details")} />}
  </dialog>;
}
