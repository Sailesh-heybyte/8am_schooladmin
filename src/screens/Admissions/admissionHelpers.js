export const rupees = (amount) => "₹" + Number(amount).toLocaleString("en-IN");

export const sum = (values) => values.reduce((a, b) => a + b, 0);

export const percent = (value, total) =>
  total ? Math.round((100 * value) / total) : 0;
