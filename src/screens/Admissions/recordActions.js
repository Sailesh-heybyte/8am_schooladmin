export const actions = {
  Enquiries: ["Move to follow-up", "Reject enquiry"],
  "Follow-ups": [
    "Log follow-up",
    "Reschedule",
    "Convert to lead",
    "Mark as lost",
  ],
  Leads: [
    "Update stage",
    "Schedule follow-up",
    "Confirm admission",
    "Mark as lost",
  ],
};

export const actionMenuLabels = {
  "Move to follow-up": "Follow-up",
  "Reject enquiry": "Reject",
};

export const dangerActions = new Set(["Reject enquiry", "Mark as lost"]);
export const primaryActions = new Set([
  "Move to follow-up",
  "Convert to lead",
  "Confirm admission",
]);
