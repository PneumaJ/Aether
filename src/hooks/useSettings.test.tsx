import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";

vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(),
  convertFileSrc: vi.fn((p: string) => `asset://${p}`),
}));

vi.mock("@tauri-apps/api/webviewWindow", () => ({
  getCurrentWebviewWindow: vi.fn(),
}));

vi.mock("@tauri-apps/plugin-autostart", () => ({
  enable: vi.fn(),
  disable: vi.fn(),
}));

import { invoke } from "@tauri-apps/api/core";
import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";
import { useSettingsStore } from "../stores/settingsStore";
import { DEFAULT_SETTINGS } from "../types/settings";
import { useSettings } from "./useSettings";

const mInvoke = vi.mocked(invoke);

beforeEach(() => {
  vi.clearAllMocks();
  useSettingsStore.setState({ settings: { ...DEFAULT_SETTINGS }, loaded: false });
  document.documentElement.style.cssText = "";
  vi.mocked(getCurrentWebviewWindow).mockReturnValue({
    label: "main",
    listen: vi.fn().mockResolvedValue(() => {}),
  } as never);
});

describe("useSettings", () => {
  it("loads settings on mount when not loaded", async () => {
    mInvoke.mockResolvedValue({ font_size: 18 });
    renderHook(() => useSettings());
    await waitFor(() => expect(useSettingsStore.getState().loaded).toBe(true));
    expect(mInvoke).toHaveBeenCalledWith("get_settings");
  });

  it("returns field-selected values and actions", async () => {
    mInvoke.mockResolvedValue({});
    const { result } = renderHook(() => useSettings());
    await waitFor(() => expect(useSettingsStore.getState().loaded).toBe(true));

    expect(result.current.settings).toEqual(
      expect.objectContaining({ font_size: DEFAULT_SETTINGS.font_size })
    );
    expect(typeof result.current.updateSetting).toBe("function");
    expect(typeof result.current.save).toBe("function");
    expect(typeof result.current.resetDefaults).toBe("function");
  });

  it("skips load when already loaded", async () => {
    mInvoke.mockResolvedValue({});
    useSettingsStore.setState({ settings: { ...DEFAULT_SETTINGS }, loaded: true });
    renderHook(() => useSettings());
    await waitFor(() => expect(useSettingsStore.getState().loaded).toBe(true));
    expect(mInvoke).not.toHaveBeenCalled();
  });
});
