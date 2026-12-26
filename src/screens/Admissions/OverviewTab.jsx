import { useState } from "react";

import { Card, Trend, Gauge, Split } from "./OverviewCharts.jsx";

import { enquiryDay } from "../../mocks/admissions.js";
import { formatYmd, formatTime12h } from "./formatDate.js";
import { sum, percent, rupees } from "./admissionHelpers.js";

import "./OverviewTab.scss";

function OverviewTab({ records, open }) {
  const [daily, setDaily] = useState(false);

  return (
    <div className="adm-overview">
      <div className="ov-top">
        <div>
          <h2>Overview</h2>
          {daily
            ? "Today’s enquiries and pending requests"
            : "Enquiries, admissions and fees"}
        </div>
        {daily ? (
          <span>7-day trend · All open tasks</span>
        ) : (
          <button disabled className="ov-date">
            <i className="bi bi-chevron-left" />
            This year <span>1 Jan – 31 Dec</span>
            <i className="bi bi-chevron-down" />
            <i className="bi bi-chevron-right" />
          </button>
        )}
        <div className="ov-switch">
          <button aria-pressed={!daily} onClick={() => setDaily(false)}>
            Admissions
          </button>
          <button aria-pressed={daily} onClick={() => setDaily(true)}>
            Enquiries
          </button>
        </div>
      </div>
      <div className="ov-grid">
        {daily ? (
          <DailyEnquiries records={records} open={open} />
        ) : (
          <AnnualAdmissions records={records} />
        )}
      </div>
    </div>
  );
}

function DailyEnquiries({ records, open }) {
  const today = enquiryDay(0);
  const days = Array.from({ length: 7 }, (_, i) => enquiryDay(6 - i));
  const pending = records.filter((row) => row.step === "Enquiries");
  const queue = records
    .filter((row) => row.step === "Follow-ups" && !row.done && row.due <= today)
    .sort((a, b) => (a.due + a.time).localeCompare(b.due + b.time));
  const late = queue.filter((row) => row.due < today).length;
  const converted = records.filter(
    (row) => row.created || row.step === "Joined Students",
  );
  const joined = records.filter((row) => row.step === "Joined Students");
  const count = (list) =>
    days.map((day) => list.filter((row) => row.received === day).length);
  const received = count(records);
  const funnel = [
    records.length,
    records.filter((row) => !["Enquiries", "Rejected"].includes(row.step))
      .length,
    converted.length,
    joined.length,
  ];

  return (
    <>
      <Gauge
        daily
        percent={percent(converted.length, records.length)}
        stats={[
          ["Today", received.at(-1)],
          ["Pending", pending.length],
          ["Converted", converted.length],
        ]}
      />
      <Trend daily={{ days, series: [received, count(pending)] }} />
      <Card
        span={4}
        title="Follow-ups due"
        subtitle={queue.length - late + " today · " + late + " overdue"}
      >
        <div className="ov-work">
          {queue.map((row) => {
            const isOverdue = row.due < today;
            return (
              <button key={row.id} onClick={() => open(row)}>
                <span>
                  <b>{row.student}</b>
                  {row.counselor} · {row.method}
                </span>
                <span className="ov-due-meta">
                  <span
                    className={`ov-due-tag${isOverdue ? " is-overdue" : ""}`}
                  >
                    {isOverdue ? "Overdue" : "Today"}
                  </span>
                  <span className="ov-due-dt">
                    {formatYmd(row.due)}
                    {row.time && <small>{formatTime12h(row.time)}</small>}
                  </span>
                </span>
              </button>
            );
          })}
          {!queue.length && <p>No follow-ups due.</p>}
        </div>
      </Card>
      <Card
        span={7}
        title="Awaiting follow-up"
        subtitle="New enquiries and older requests still pending"
      >
        <div className="ov-work">
          {pending.map((row) => (
            <button key={row.id} onClick={() => open(row)}>
              <span>
                <b>
                  {row.student} · {row.grade}
                </b>
                {row.form} · {row.phone}
              </span>
              <span>
                {row.received === today ? "Today" : formatYmd(row.received)} ↗
              </span>
            </button>
          ))}
          {!pending.length && <p>All enquiries reviewed.</p>}
        </div>
      </Card>
      <Card
        span={5}
        title="Admission funnel"
        subtitle="Students reaching each stage"
      >
        {["Enquiries", "Follow-ups", "Leads", "Joined"].map((label, i) => (
          <div key={label} className="ov-step">
            {label}
            <b>{funnel[i]}</b>
            <div>
              <div
                style={{ width: percent(funnel[i], records.length) + "%" }}
              />
            </div>
          </div>
        ))}
      </Card>
    </>
  );
}

function AnnualAdmissions({ records }) {
  const year = enquiryDay(0).slice(0, 4);
  const cohort = records.filter((row) => row.received.startsWith(year));
  const joined = cohort.filter((row) => row.step === "Joined Students");
  const lost = cohort.filter((row) =>
    ["Lost", "Rejected"].includes(row.step),
  ).length;
  const monthly = (rows, key) =>
    Array.from(
      { length: 12 },
      (_, i) =>
        rows.filter((row) => Number(row[key].slice(5, 7)) === i + 1).length,
    );
  const fees = joined.filter((row) => row.balance > 0);
  const classes = [...new Set(joined.map((row) => row.grade))].map((grade) => [
    grade,
    joined.filter((row) => row.grade === grade).length,
  ]);
  if (classes.length > 5)
    classes.push(["Other", sum(classes.splice(4).map((item) => item[1]))]);
  const sources = [...new Set(cohort.map((row) => row.source))].map((name) => [
    name,
    {
      "Walk-in": "building",
      Referral: "people",
      WhatsApp: "whatsapp",
      "Custom form": "file-text",
    }[name] || "globe",
    cohort.filter((row) => row.source === name).length,
    joined.filter((row) => row.source === name).length,
  ]);

  return (
    <>
      <Trend
        annual={[monthly(cohort, "received"), monthly(joined, "joined")]}
      />
      <Card
        span={5}
        title="To collect"
        subtitle="Pending admission fees"
        extra={<strong>{rupees(sum(fees.map((row) => row.balance)))}</strong>}
      >
        <div className="ov-minis">
          {fees.map((row) => (
            <div key={row.id}>
              {row.student}
              <b>{rupees(row.balance)}</b>
              {row.grade} · {row.fees}
            </div>
          ))}
          {!fees.length && <p>No outstanding fees.</p>}
        </div>
      </Card>
      <Gauge
        percent={percent(joined.length, cohort.length)}
        stats={[
          ["Joined", joined.length],
          ["In pipeline", cohort.length - joined.length - lost],
          ["Lost", lost],
        ]}
      />
      <Card
        span={5}
        title="Enquiry sources"
        subtitle="Rings show the percentage who joined"
      >
        <div className="ov-sources">
          {sources.map(([name, icon, leads, joined]) => (
            <div key={name}>
              <i
                className={"bi bi-" + icon}
                style={{ "--rate": (joined / leads) * 100 + "%" }}
              />
              <b>{leads} total</b>
              {name}
              <small>{Math.round((joined / leads) * 100)}% joined</small>
            </div>
          ))}
        </div>
      </Card>
      <Split items={classes} />
    </>
  );
}

export default OverviewTab;
