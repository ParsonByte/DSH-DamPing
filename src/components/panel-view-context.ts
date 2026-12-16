import { createContext, useContext } from 'react'

export const PanelViewActiveContext = createContext(true)

export function usePanelViewActive(): boolean {
  return useContext(PanelViewActiveContext)
}
