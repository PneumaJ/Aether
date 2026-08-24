import { useEffect } from "react";
import { useSettingsStore } from "../stores/settingsStore";

export function useSettings() {
  const settings = useSettingsStore((s) => s.settings);
  const loaded = useSettingsStore((s) => s.loaded);
  const load = useSettingsStore((s) => s.load);
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  const save = useSettingsStore((s) => s.save);
  const resetDefaults = useSettingsStore((s) => s.resetDefaults);

  useEffect(() => {
    if (!loaded) {
      load();
    }
  }, [loaded, load]);

  return { settings, updateSetting, save, resetDefaults };
}
