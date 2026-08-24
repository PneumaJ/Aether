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
  it("wraps updates in a transaction", async () => {
    await bulkUpdateSortOrders([
      { id: 1, sort_order: 0 },
      { id: 2, sort_order: 1 },
    ]);

    const statements = mExecute.mock.calls.map((c) => c[0] as string);
    expect(statements[0]).toBe("BEGIN");
    expect(statements[statements.length - 1]).toBe("COMMIT");
    expect(
      statements.filter((s) => s === "UPDATE plans SET sort_order = $1 WHERE id = $2")
    ).toHaveLength(2);
  });

  it("rolls back and rethrows on failure", async () => {
    mExecute
      .mockResolvedValueOnce(undefined) // BEGIN
      .mockResolvedValueOnce(undefined) // first UPDATE
      .mockRejectedValueOnce(new Error("boom")); // second UPDATE

    await expect(
      bulkUpdateSortOrders([
        { id: 1, sort_order: 0 },
        { id: 2, sort_order: 1 },
      ])
    ).rejects.toThrow("boom");

    const statements = mExecute.mock.calls.map((c) => c[0] as string);
    expect(statements).toContain("ROLLBACK");
  });

  it("does nothing for an empty list", async () => {
    await bulkUpdateSortOrders([]);
    expect(mExecute).not.toHaveBeenCalled();
  });
});
