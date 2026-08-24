import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { mClose, mSave, mUpdateSetting, mResetDefaults, defaultSettings } = vi.hoisted(() => {
  const defaultSettings = {
    font_color: "rgba(255,255,255,0.95)",
    font_size: 14,
    bg_color_focused: "#000000",
    bg_opacity_focused: 0.45,
    bg_color_blurred: "#FFFFFF",
    bg_opacity_blurred: 0.08,
    bg_image_path: null,
    bg_image_opacity: 1.0,
    bg_image_position_x: 50,
    bg_image_position_y: 50,
    click_through: false,
    remember_position: false,
    auto_start: false,
    window_x: null,
    window_y: null,
    window_width: null,
    window_height: null,
  };
  return {
    mClose: vi.fn(),
    mSave: vi.fn(),
    mUpdateSetting: vi.fn(),
    mResetDefaults: vi.fn(),
    defaultSettings,
  };
});

vi.mock("@tauri-apps/api/webviewWindow", () => ({
  getCurrentWebviewWindow: () => ({ close: mClose }),
}));

vi.mock("@tauri-apps/api/event", () => ({
  emit: vi.fn().mockResolvedValue(undefined),
  listen: vi.fn().mockResolvedValue(() => {}),
}));

vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(),
  convertFileSrc: vi.fn((p: string) => `asset://${p}`),
}));

vi.mock("@tauri-apps/plugin-dialog", () => ({
  open: vi.fn(),
}));

vi.mock("./hooks/useSettings", () => ({
  useSettings: () => ({
    settings: defaultSettings,
    save: mSave,
    updateSetting: mUpdateSetting,
    resetDefaults: mResetDefaults,
  }),
}));

vi.mock("./stores/settingsStore", () => ({
  useSettingsStore: {
    getState: () => ({ settings: defaultSettings, setSettings: vi.fn() }),
  },
}));

import { SettingsApp } from "./SettingsApp";
import { emit } from "@tauri-apps/api/event";

const mEmit = vi.mocked(emit);

beforeEach(() => {
  vi.clearAllMocks();
  mSave.mockResolvedValue(undefined);
});

describe("SettingsApp", () => {
  it("closes the window on successful save", async () => {
    const user = userEvent.setup();
    render(<SettingsApp />);

    await user.click(screen.getByRole("button", { name: "保存" }));

    expect(mSave).toHaveBeenCalled();
    expect(mClose).toHaveBeenCalled();
    expect(screen.queryByText("保存失败，请重试")).toBeNull();
  });

  it("shows an error and keeps the window open when save fails", async () => {
    mSave.mockRejectedValue(new Error("disk full"));
    const user = userEvent.setup();
    render(<SettingsApp />);

    await user.click(screen.getByRole("button", { name: "保存" }));

    expect(screen.getByText("保存失败，请重试")).toBeTruthy();
    expect(mClose).not.toHaveBeenCalled();
  });

  it("reverts the preview on unmount when save failed", async () => {
    mSave.mockRejectedValue(new Error("disk full"));
    const user = userEvent.setup();
    const { unmount } = render(<SettingsApp />);

    await user.click(screen.getByRole("button", { name: "保存" }));
    unmount();

    expect(mEmit).toHaveBeenCalledWith("app://preview-revert");
  });
});
