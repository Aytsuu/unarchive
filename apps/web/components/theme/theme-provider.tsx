"use client"

import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react"

export type ThemeChoice = "system" | "light" | "dark"
const storageKey = "theme"

function isTheme(value: string | null): value is ThemeChoice {
  return value === "system" || value === "light" || value === "dark"
}

export function applyTheme(theme: ThemeChoice) {
  const dark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches)
  document.documentElement.classList.toggle("dark", dark)
  document.documentElement.style.colorScheme = dark ? "dark" : "light"
}

const ThemeContext = createContext<{ theme: ThemeChoice; setTheme: (theme: ThemeChoice) => void } | null>(null)

// The stored choice is an external store: localStorage, changed by setTheme here or by another tab.
const themeListeners = new Set<() => void>()

function subscribeTheme(listener: () => void) {
  themeListeners.add(listener)
  window.addEventListener("storage", listener)
  return () => {
    themeListeners.delete(listener)
    window.removeEventListener("storage", listener)
  }
}

function storedTheme(): ThemeChoice {
  try {
    const stored = localStorage.getItem(storageKey)
    return isTheme(stored) ? stored : "system"
  } catch {
    return "system"
  }
}

// The server and the hydrating client both render "system"; the boot script has already applied
// the stored theme to <html>, and the stored value replaces "system" right after hydration.
const serverTheme = (): ThemeChoice => "system"

export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(subscribeTheme, storedTheme, serverTheme)

  useEffect(() => {
    applyTheme(storedTheme())
    const media = window.matchMedia("(prefers-color-scheme: dark)")
    const onChange = () => {
      const current = localStorage.getItem(storageKey)
      if (!isTheme(current) || current === "system") applyTheme("system")
    }
    media.addEventListener("change", onChange)
    return () => media.removeEventListener("change", onChange)
  }, [])

  function setTheme(next: ThemeChoice) {
    localStorage.setItem(storageKey, next)
    applyTheme(next)
    for (const listener of themeListeners) listener()
  }

  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const value = useContext(ThemeContext)
  if (!value) throw new Error("ThemeProvider is required.")
  return value
}
