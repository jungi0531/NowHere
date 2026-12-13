"use client";

import { useEffect } from "react";
import { applyTheme, readThemeChoice, subscribeTheme } from "@/lib/theme";

export function ThemeBridge() {
  useEffect(() => {
    applyTheme(readThemeChoice());
    return subscribeTheme(() => {
      applyTheme(readThemeChoice());
    });
  }, []);

  return null;
}
