import { enquiryDay } from "../../mocks/admissions";
import { useState } from "react";
import "./OverviewTab.scss";

const sum = values => values.reduce((a, b) => a + b, 0);
const money = amount => "₹" + amount.toLocaleString("en-IN");

function Card({ span, title, subtitle, extra, children }) {
  return <section style={{ "--span": span }}>
    <div className="ov-heading">
      <div><h3>{title}</h3>{subtitle && <small>{subtitle}</small>}</div>
      {extra}
      <i aria-hidden="true" className="bi bi-arrow-up-right" />
    </div>
    {children}
  </section>;
}

function Trend({ daily, annual }) {
  const labels = daily ? ["Received", "Pending"] : ["Enquiries", "Joined"];
  const series = daily ? daily.series : annual;
  const months = daily ? daily.days.map(day => new Date(day + "T12:00").toLocaleDateString("en-GB", {weekday:"short"})) : "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ").slice(-series[0].length);
  const peak = Math.max(1, ...series.flat());
  function curve(values) {
    const step = 500 / (values.length - 1);
    const y = i => 144 - values[i] * 136 / peak;
    return values.reduce((path, _, i) => {
      const mid = (i - 0.5) * step;
      return i ? path + ` C${mid} ${y(i-1)} ${mid} ${y(i)} ${step*i} ${y(i)}` : "M0 " + y(0);
    }, "");
  }
  return <Card span={daily ? 5 : 7} title={labels.join(" vs ")}
    extra={<div className="ov-key">{labels.map((label, i) =>
      <span key={label}><em />{label} <b>{sum(series[i])}</b></span>)}</div>}>
    <div className="ov-plot">
      <svg viewBox="0 0 500 150" preserveAspectRatio="none" role="img" aria-label={months.map((m,i) => m + ": " + series[0][i] + " vs " + series[1][i]).join(", ")}>
        {[10, 77, 144].map(y => <line key={y} x2="500" y1={y} y2={y} />)}
        <path d={curve(series[0]) + " L500 150 H0 Z"} fill="currentColor" opacity=".09" />
        {series.map((values, i) => <path key={i} d={curve(values)} fill="none" stroke={i ? "var(--second)" : "currentColor"} strokeWidth="2" vectorEffect="non-scaling-stroke" />)}
      </svg>
      <div>{months.map(m => <span key={m}>{m}</span>)}</div>
    </div>
  </Card>;
}

function Gauge({ stats, percent, daily }) {
  return <Card span={3} title={daily ? "Enquiries to leads" : "Conversion rate"}>
    <div className="ov-gauge">
      <svg viewBox="0 0 164 86" aria-hidden="true">
        {Array.from({ length: 41 }, (_, i) => <line key={i} x1="5" x2="25" y1="80" y2="80"
          transform={`rotate(${i * 4.5} 82 80)`} stroke={i < percent * .41 ? "currentColor" : "var(--track)"}
          strokeWidth="2.4" strokeLinecap="round" />)}
      </svg>
      <div><strong>{percent}%</strong>{daily ? "converted" : "joined"}</div>
    </div>
    <div className="ov-stats">{stats.map(([name, value]) => <div key={name}>{name}<b>{value}</b></div>)}</div>
  </Card>;
}

function Split({ items }) {
  const total = sum(items.map(item => item[1]));
  return <Card span={4} title="Class-wise split">
    <div className="ov-split">
      <div className="ov-ring">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          {items.map(([label, count], i) => count > 0 && <circle key={label} cx="50" cy="50" r="44" fill="none"
            strokeWidth="10" stroke={`var(--c${i})`} pathLength="100" transform="rotate(-90 50 50)"
            strokeDasharray={`${count * 100 / total - 1} 100`}
            strokeDashoffset={-sum(items.slice(0, i).map(item => item[1])) * 100 / total} />)}
        </svg>
        <div><b>{total}</b>joined</div>
      </div>
      <div>{items.map(([label, count], i) => <span key={label}>
        <em style={{ background: `var(--c${i})` }} />{label}<b>{count}</b>
      </span>)}</div>
    </div>
  </Card>;
}

const percent = (value, total) => total ? Math.round(100 * value / total) : 0;

function formatYmd(value) {
  if (!value) return "—";
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return value;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function formatTime12h(value) {
  if (!value) return "";
  const match = String(value).match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return value;
  const hour24 = Number(match[1]);
  const minute = match[2];
  if (!Number.isFinite(hour24) || hour24 > 23) return value;
  const period = hour24 >= 12 ? "pm" : "am";
  const hour12 = String(hour24 % 12 || 12).padStart(2, "0");
  return `${hour12}:${minute} ${period}`;
}

function DailyEnquiries({ records, open }) {
  const today = enquiryDay(0);
  const days = Array.from({length:7}, (_, i) => enquiryDay(6-i));
  const recent = records.filter(row => days.includes(row.received));
  const pending = records.filter(row => row.step === "Enquiries");
  const queue = records.filter(row => row.step === "Follow-ups" && !row.done && row.due <= today)
    .sort((a,b) => (a.due+a.time).localeCompare(b.due+b.time));
  const late = queue.filter(row => row.due < today).length;
  const converted = records.filter(row => row.created || row.step === "Joined Students");
  const joined = records.filter(row => row.step === "Joined Students");
  const count = list => days.map(day => list.filter(row => row.received === day).length);
  const funnel = [records.length, records.filter(row => !["Enquiries","Rejected"].includes(row.step)).length,
    converted.length, joined.length];
  return <>
    <Gauge daily percent={percent(converted.length,records.length)}
      stats={[["Today",count(recent)[6]],["Pending",pending.length],["Converted",converted.length]]} />
    <Trend daily={{days, series:[count(recent),count(pending)]}} />
    <Card span={4} title="Follow-ups due" subtitle={queue.length-late + " today · " + late + " overdue"}>
      <div className="ov-work">{queue.map(row => {
        const isOverdue = row.due < today;
        return <button key={row.id} onClick={() => open(row)}>
          <span><b>{row.student}</b>{row.counselor} · {row.method}</span>
          <span className="ov-due-meta">
            <span className={`ov-due-tag${isOverdue ? " is-overdue" : ""}`}>{isOverdue ? "Overdue" : "Today"}</span>
            <span className="ov-due-dt">
              {formatYmd(row.due)}
              {row.time && <small>{formatTime12h(row.time)}</small>}
            </span>
          </span>
        </button>;
      })}{!queue.length && <p>No follow-ups due.</p>}</div>
    </Card>
    <Card span={7} title="Awaiting follow-up" subtitle="New enquiries and older requests still pending">
      <div className="ov-work">{pending.map(row => <button key={row.id} onClick={() => open(row)}>
        <span><b>{row.student} · {row.grade}</b>{row.form} · {row.phone}</span>
        <span>{row.received === today ? "Today" : formatYmd(row.received)} ↗</span>
      </button>)}{!pending.length && <p>All enquiries reviewed.</p>}</div>
    </Card>
    <Card span={5} title="Admission funnel" subtitle="Students reaching each stage">
      {["Enquiries","Follow-ups","Leads","Joined"].map((label,i) =>
        <div key={label} className="ov-step">{label}<b>{funnel[i]}</b>
          <div><div style={{width:percent(funnel[i],records.length)+"%"}} /></div></div>)}
    </Card>
  </>;
}

export default function OverviewTab({ records, open }) {
  const [daily, setDaily] = useState(false);
  const year = enquiryDay(0).slice(0,4);
  const cohort = records.filter(row => row.received.startsWith(year));
  const joined = cohort.filter(row => row.step === "Joined Students");
  const lost = cohort.filter(row => ["Lost","Rejected"].includes(row.step)).length;
  const monthly = (rows,key) => Array.from({length:12}, (_,i) =>
    rows.filter(row => Number(row[key].slice(5,7)) === i+1).length);
  const fees = joined.filter(row => row.balance > 0);
  const classes = [...new Set(joined.map(row => row.grade))].map(grade =>
    [grade, joined.filter(row => row.grade === grade).length]);
  if (classes.length > 5) classes.push(["Other",sum(classes.splice(4).map(item => item[1]))]);
  const sources = [...new Set(cohort.map(row => row.source))].map(name =>
    [name, ({"Walk-in":"building", Referral:"people", WhatsApp:"whatsapp", "Custom form":"file-text"})[name] || "globe",
      cohort.filter(row => row.source === name).length, joined.filter(row => row.source === name).length]);
  return <div className="adm-overview">
    <div className="ov-top">
      <div><h2>Overview</h2>{daily ? "Today’s enquiries and pending requests" : "Enquiries, admissions and fees"}</div>
      {daily ? <span>7-day trend · All open tasks</span> : <button disabled className="ov-date"><i className="bi bi-chevron-left" />This year <span>1 Jan – 31 Dec</span>
        <i className="bi bi-chevron-down" /><i className="bi bi-chevron-right" /></button>}
      <div className="ov-switch">
        <button aria-pressed={!daily} onClick={() => setDaily(false)}>Admissions</button>
        <button aria-pressed={daily} onClick={() => setDaily(true)}>Enquiries</button>
      </div>
    </div>
    <div className="ov-grid">
      {daily ? <DailyEnquiries records={records} open={open} /> : <>
        <Trend annual={[monthly(cohort,"received"), monthly(joined,"joined")]} />
        <Card span={5} title="To collect" subtitle="Pending admission fees" extra={<strong>{money(sum(fees.map(row => row.balance)))}</strong>}>
          <div className="ov-minis">{fees.map(row =>
            <div key={row.id}>{row.student}<b>{money(row.balance)}</b>{row.grade} · {row.fees}</div>)}
            {!fees.length && <p>No outstanding fees.</p>}</div>
        </Card>
        <Gauge percent={percent(joined.length,cohort.length)}
          stats={[["Joined",joined.length],["In pipeline",cohort.length-joined.length-lost],["Lost",lost]]} />
        <Card span={5} title="Enquiry sources" subtitle="Rings show the percentage who joined">
          <div className="ov-sources">{sources.map(([name, icon, leads, joined]) =>
            <div key={name}><i className={"bi bi-" + icon} style={{ "--rate": joined / leads * 100 + "%" }} />
              <b>{leads} total</b>{name}<small>{Math.round(joined / leads * 100)}% joined</small></div>)}</div>
        </Card>
        <Split items={classes} />
      </>}
    </div>
  </div>;
}
