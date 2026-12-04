"use client";

import { createContext, useContext, type ReactNode } from "react";

const BackendContext = createContext(false);

/** Tells the browser whether Firebase is switched on. Off = the frontend demo (data kept in this browser). */
export function BackendProvider({ live, children }: { live: boolean; children: ReactNode }) {
  return <BackendContext.Provider value={live}>{children}</BackendContext.Provider>;
}

export const useBackendLive = (): boolean => useContext(BackendContext);
