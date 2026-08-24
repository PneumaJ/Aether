import { useEffect, useRef } from "react";
import { Menu, MenuItem, PredefinedMenuItem } from "@tauri-apps/api/menu";
import { invoke } from "@tauri-apps/api/core";

export function useContextMenu() {
  const menuRef = useRef<Menu | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function buildMenu() {
      const showItem = await MenuItem.new({
        text: "显示 Aether",
        action: () => {
          invoke("activate_main_window").catch(() => {});
        },
      });

      const settingsItem = await MenuItem.new({
        text: "设置...",
        action: () => { invoke("show_settings_window").catch(() => {}); },
      });

      const separator = await PredefinedMenuItem.new({ item: "Separator" });

      const quitItem = await MenuItem.new({
        text: "退出",
        action: async () => {
          await invoke("quit_app");
        },
      });

      const menu = await Menu.new({
        items: [showItem, settingsItem, separator, quitItem],
      });

      if (!cancelled) {
        menuRef.current = menu;
      }
    }

    buildMenu();

    const handler = (e: MouseEvent) => {
      e.preventDefault();
      menuRef.current?.popup();
    };

    document.addEventListener("contextmenu", handler);

    return () => {
      cancelled = true;
      document.removeEventListener("contextmenu", handler);
      menuRef.current?.close();
    };
  }, []);
}
