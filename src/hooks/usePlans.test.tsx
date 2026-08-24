import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";

vi.mock("../db/database", () => ({
  fetchPlansByDate: vi.fn().mockResolvedValue([]),
  insertPlan: vi.fn(),
  updatePlan: vi.fn(),
  deletePlan: vi.fn(),
  bulkUpdateSortOrders: vi.fn(),
}));

import { usePlans } from "./usePlans";
import { useUIStore } from "../stores/uiStore";
import { fetchPlansByDate } from "../db/database";

const mFetch = vi.mocked(fetchPlansByDate);

beforeEach(() => {
  vi.clearAllMocks();
  useUIStore.setState({ selectedDate: "2026-08-18", isLoading: false });
});

describe("usePlans", () => {
  it("loads plans for the selected date", async () => {
    const { result } = renderHook(() => usePlans());
    expect(result.current.selectedDate).toBe("2026-08-18");
    await waitFor(() => expect(useUIStore.getState().isLoading).toBe(false));
  });

  it("surfaces an error when loading fails", async () => {
    mFetch.mockRejectedValueOnce(new Error("boom"));
    const { result } = renderHook(() => usePlans());
    await waitFor(() => expect(result.current.error).not.toBeNull());
  });

  it("retry reloads and clears the error", async () => {
    mFetch.mockRejectedValueOnce(new Error("boom")).mockResolvedValueOnce([]);
    const { result } = renderHook(() => usePlans());
    await waitFor(() => expect(result.current.error).not.toBeNull());

    act(() => {
      result.current.retry();
    });
    await waitFor(() => expect(result.current.error).toBeNull());
    expect(mFetch).toHaveBeenCalledTimes(2);
  });
});
