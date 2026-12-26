export function date(value) {
  return value
    ? new Date(value + "T12:00").toLocaleDateString("en-GB", {
        dateStyle: "medium",
      })
    : "—";
}

export function formatYmd(value) {
  if (!value) return "—";
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return value;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function formatTime12h(value) {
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
