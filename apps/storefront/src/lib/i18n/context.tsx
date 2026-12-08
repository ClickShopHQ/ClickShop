"use client"

import { createContext, useContext } from "react"

import type { StoreLang } from "./types"

/**
 * The store's language for client components. The root layout reads it on the server (`getStoreLang`) and
 * provides it here, so a client component calls `useStoreLang()` instead of receiving it as a prop.
 * No provider (tests, isolated renders) → "en".
 */
const StoreLangContext = createContext<StoreLang>("en")

export function StoreLangProvider({ lang, children }: { lang: StoreLang; children: React.ReactNode }) {
  return <StoreLangContext.Provider value={lang}>{children}</StoreLangContext.Provider>
}

export const useStoreLang = (): StoreLang => useContext(StoreLangContext)
