import { describe, it, expect, vi, beforeEach } from "vitest";

const { mExecute } = vi.hoisted(() => ({
  mExecute: vi.fn(),
}));

vi.mock("@tauri-apps/plugin-sql", () => ({
  default: {
    load: vi.fn().mockResolvedValue({ select: vi.fn(), execute: mExecute }),
  },
}));

import { bulkUpdateSortOrders } from "./database";

beforeEach(() => {
  mExecute.mockReset();
  mExecute.mockResolvedValue(undefined);
});

describe("bulkUpdateSortOrders", () => {
  it("runs a single atomic CASE WHEN update", async () => {
    await bulkUpdateSortOrders([
      { id: 1, sort_order: 0 },
      { id: 2, sort_order: 1 },
    ]);

    expect(mExecute).toHaveBeenCalledTimes(1);
    const [sql, params] = mExecute.mock.calls[0] as [string, unknown[]];
    expect(sql).toBe(
      "UPDATE plans SET sort_order = CASE id WHEN $1 THEN $2 WHEN $3 THEN $4 END WHERE id IN ($1, $3)"
    );
    expect(params).toEqual([1, 0, 2, 1]);
  });

  it("rethrows when the update fails", async () => {
    mExecute.mockRejectedValueOnce(new Error("boom"));

    await expect(
      bulkUpdateSortOrders([
        { id: 1, sort_order: 0 },
        { id: 2, sort_order: 1 },
      ])
    ).rejects.toThrow("boom");
  });

  it("does nothing for an empty list", async () => {
    await bulkUpdateSortOrders([]);
    expect(mExecute).not.toHaveBeenCalled();
  });
});
