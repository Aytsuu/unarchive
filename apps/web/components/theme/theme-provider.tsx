"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"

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

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeChoice>("system")

  useEffect(() => {
    const stored = localStorage.getItem(storageKey)
    const next = isTheme(stored) ? stored : "system"
    setThemeState(next)
    applyTheme(next)
    const media = window.matchMedia("(prefers-color-scheme: dark)")
    const onChange = () => {
      const current = localStorage.getItem(storageKey)
      if (!isTheme(current) || current === "system") applyTheme("system")
    }
    media.addEventListener("change", onChange)
    return () => media.removeEventListener("change", onChange)
  }, [])

  function setTheme(next: ThemeChoice) {
    setThemeState(next)
    localStorage.setItem(storageKey, next)
    applyTheme(next)
  }

  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const value = useContext(ThemeContext)
  if (!value) throw new Error("ThemeProvider is required.")
  return value
}
