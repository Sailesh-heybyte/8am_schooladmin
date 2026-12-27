import DashboardCard from "./components/DashboardCard.jsx";
import Trend from "./components/Trend.jsx";
import Breakdown from "./components/Breakdown.jsx";
import PaymentModes from "./components/PaymentModes.jsx";
import Schedule from "./components/Schedule.jsx";
import Transactions from "./components/Transactions.jsx";
import PaymentStatus from "./components/PaymentStatus.jsx";

function OverviewCharts({ data, collections, open }) {
  // Data processing
  const { period, attention } = data;
  const { span } = period;
  const trendTitle = collections ? "Payments received" : "Collection trends";

  // Event handlers
  const handleExpand = () =>
    open(trendTitle, collections ? "receipts" : "rows");

  // UI rendering
  return (
    <div className="finance-grid">
      <DashboardCard title={trendTitle} wide onExpand={handleExpand}>
        <Trend
          key={period.label + "-" + span}
          items={data.collection_trends}
          collections={collections}
        />
      </DashboardCard>
      {collections ? (
        <PaymentModes data={data} open={open} />
      ) : (
        <DashboardCard title="Needs attention">
          <div className="finance-attention">
            {!attention.length && <p>Nothing needs attention.</p>}
            {attention.map((item) => (
              <button
                type="button"
                key={item.group}
                onClick={() => open(item.label, item.group)}
              >
                {item.label}
                <strong>{item.count}</strong>
                <i aria-hidden="true" className="bi bi-arrow-up-right" />
              </button>
            ))}
          </div>
        </DashboardCard>
      )}
      <Breakdown
        title="Fee breakdown"
        items={data.fee_breakdown}
        records="receipts"
        group="fee"
        open={open}
      />
      {!collections && <PaymentModes data={data} open={open} />}
      {!collections && <Schedule days={data.upcoming_dues} open={open} />}
      {collections && (
        <Transactions items={data.recent_receipts} open={open} collections />
      )}
      <Breakdown
        key={period.label}
        title="Class-wise collection"
        items={data.class_collections}
        records="rows"
        group="grade"
        open={open}
      />
      {collections ? (
        <PaymentStatus data={data} open={open} />
      ) : (
        <Transactions items={data.recent_transactions} open={open} />
      )}
    </div>
  );
}

export default OverviewCharts;
