import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";

vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(),
}));

vi.mock("@tauri-apps/api/menu", () => ({
  Menu: { new: vi.fn() },
  MenuItem: { new: vi.fn() },
  PredefinedMenuItem: { new: vi.fn() },
}));

import { invoke } from "@tauri-apps/api/core";
import { Menu, MenuItem, PredefinedMenuItem } from "@tauri-apps/api/menu";
import { useContextMenu } from "./useContextMenu";

const mInvoke = vi.mocked(invoke);
const mMenuItemNew = vi.mocked(MenuItem.new);
const mPredefinedNew = vi.mocked(PredefinedMenuItem.new);
const mMenuNew = vi.mocked(Menu.new);

beforeEach(() => {
  vi.clearAllMocks();
  mInvoke.mockResolvedValue(undefined);
  mMenuItemNew.mockResolvedValue({} as never);
  mPredefinedNew.mockResolvedValue({} as never);
  mMenuNew.mockResolvedValue({ popup: vi.fn(), close: vi.fn() } as never);
});

describe("useContextMenu", () => {
  it("routes the show action through activate_main_window", async () => {
    renderHook(() => useContextMenu());

    await waitFor(() => expect(mMenuNew).toHaveBeenCalled());

    const showCall = mMenuItemNew.mock.calls.find(
      (c) => (c[0] as { text: string }).text === "显示 Aether"
    );
    expect(showCall).toBeDefined();

    const action = (showCall![0] as unknown as { action: () => void }).action;
    await action();

    expect(mInvoke).toHaveBeenCalledWith("activate_main_window");
  });

  it("builds a menu with show, settings, separator, and quit items", async () => {
    renderHook(() => useContextMenu());

    await waitFor(() => expect(mMenuNew).toHaveBeenCalled());

    const texts = mMenuItemNew.mock.calls.map((c) => (c[0] as { text: string }).text);
    expect(texts).toEqual(["显示 Aether", "设置...", "退出"]);
    expect(mPredefinedNew).toHaveBeenCalledWith({ item: "Separator" });
  });
});
