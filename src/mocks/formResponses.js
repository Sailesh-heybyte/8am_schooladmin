// Local mock storage for public form responses.
// Other files in src/api call real backend endpoints.

import { getAnswerFields } from "./forms.js";

const STORAGE_KEY = "school_custom_form_responses";

function readStoredResponses() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredResponses(responses) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(responses));
}

function serializeAnswer(value) {
  if (Array.isArray(value)) {
    return value.map((item) =>
      item && typeof item === "object" && item.name
        ? { name: item.name, size: item.size, type: item.type }
        : item,
    );
  }

  return value ?? "";
}

export const getAllFormResponses = async () => readStoredResponses();

export const deleteResponsesForForm = async (formId) => {
  writeStoredResponses(
    readStoredResponses().filter((item) => String(item.formId) !== String(formId)),
  );
};

export const submitPublicForm = async (form, values) => {
  const record = {
    id: crypto.randomUUID(),
    formId: form.id,
    publicId: form.publicId,
    submittedAt: new Date().toISOString(),
    answers: Object.fromEntries(
      getAnswerFields(form).map((field) => [
        field.id,
        serializeAnswer(values[field.id]),
      ]),
    ),
  };

  writeStoredResponses([record, ...readStoredResponses()]);
  return record;
};
