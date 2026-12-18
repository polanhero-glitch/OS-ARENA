import type { ReactNode } from 'react'
import { AuthContext, useAuthState } from './auth'

export function AuthProvider({ children }: { children: ReactNode }) {
  const value = useAuthState()
  return <AuthContext value={value}>{children}</AuthContext>
}
