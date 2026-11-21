import { createContext, useContext, type ReactNode } from 'react';
import type { Post, PostSummary } from '../types.js';

export interface PublicInitialData {
  pathname: string;
  search?: string;
  posts?: PostSummary[];
  post?: Post | null;
  loadError?: boolean;
}

const InitialDataContext = createContext<PublicInitialData | null>(null);

export function InitialDataProvider({ children, value }: { children: ReactNode; value: PublicInitialData | null }) {
  return <InitialDataContext.Provider value={value}>{children}</InitialDataContext.Provider>;
}

export function useInitialData() {
  return useContext(InitialDataContext);
}
