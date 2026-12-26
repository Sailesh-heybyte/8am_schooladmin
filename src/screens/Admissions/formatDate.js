export function date(value) {
  return value ? new Date(value + "T12:00").toLocaleDateString("en-GB", {dateStyle:"medium"}) : "—";
}
