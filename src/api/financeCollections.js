import { apiCall } from "./client.js";

const useApi = import.meta.env.VITE_FINANCE_API_ENABLED === "true";

export async function getFinanceOptions() {
  if (!useApi) {
    const { getMockOptions } = await import("../mocks/financeStore.js");
    return getMockOptions();
  }
  return apiCall("/finance/options", { cache: "no-store" });
}

export async function getFinanceOverview(year, signal) {
  if (!useApi) {
    const { getMockFinanceOverview } = await import("../mocks/financeStore.js");
    return getMockFinanceOverview(year);
  }
  return apiCall(`/finance/overview?year=${encodeURIComponent(year)}`, {
    signal,
    cache: "no-store",
  });
}

export async function getFeeStructures(year, signal) {
  if (!useApi) {
    const { getMockFeeStructures } = await import("../mocks/financeStore.js");
    return getMockFeeStructures(year);
  }
  return apiCall(`/finance/fee-structures?year=${encodeURIComponent(year)}`, {
    signal,
    cache: "no-store",
  });
}

export async function saveFeeStructure(payload, signal) {
  if (!useApi) {
    const { saveMockFeeStructure } = await import("../mocks/financeStore.js");
    return saveMockFeeStructure(payload);
  }
  return apiCall("/finance/fee-structures", {
    method: "PUT",
    body: payload,
    signal,
  });
}

export async function finalizeFeeStructures(payload, signal) {
  if (!useApi) {
    const { finalizeMockFeeStructures } = await import(
      "../mocks/financeStore.js"
    );
    return finalizeMockFeeStructures(payload);
  }
  return apiCall("/finance/fee-structures/finalize", {
    method: "POST",
    body: payload,
    signal,
  });
}

export async function lookupCollectStudents(year, query, signal) {
  if (!useApi) {
    const { lookupMockStudents } = await import("../mocks/financeStore.js");
    return lookupMockStudents(year, query);
  }
  const params = new URLSearchParams({ year, query });
  const data = await apiCall(`/finance/collect/lookup?${params}`, {
    signal,
    cache: "no-store",
  });
  return data.matches || data;
}

export async function getCollectSectionStudents(
  year,
  classId,
  sectionId,
  signal,
) {
  if (!useApi) {
    const { getMockSectionStudents } = await import(
      "../mocks/financeStore.js"
    );
    return getMockSectionStudents(year, classId, sectionId);
  }
  const params = new URLSearchParams({
    year,
    class_id: classId,
    section_id: sectionId,
  });
  return apiCall(`/finance/collect/section?${params}`, {
    signal,
    cache: "no-store",
  });
}

export async function getCollectStudentDetail(year, studentId, signal) {
  if (!useApi) {
    const { getMockStudentFeeDetail } = await import(
      "../mocks/financeStore.js"
    );
    return getMockStudentFeeDetail(year, studentId);
  }
  const params = new URLSearchParams({ year, student_id: studentId });
  return apiCall(`/finance/collect/student?${params}`, {
    signal,
    cache: "no-store",
  });
}

export async function collectStudentFee(payload, signal) {
  if (!useApi) {
    const { collectMockStudentFee } = await import("../mocks/financeStore.js");
    return collectMockStudentFee(payload);
  }
  return apiCall("/finance/collect/pay", {
    method: "POST",
    body: payload,
    signal,
  });
}

export async function getFinanceTransactions(year, filters = {}, signal) {
  if (!useApi) {
    const { getMockTransactions } = await import("../mocks/financeStore.js");
    return getMockTransactions(year, filters);
  }
  const params = new URLSearchParams({ year });
  if (filters.mode && filters.mode !== "all") params.set("mode", filters.mode);
  if (filters.class_id && filters.class_id !== "all") {
    params.set("class_id", filters.class_id);
  }
  if (filters.search) params.set("search", filters.search);
  return apiCall(`/finance/transactions?${params}`, {
    signal,
    cache: "no-store",
  });
}
