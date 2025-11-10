import type React from 'react';
import { AuthGuard } from '@/components/auth/AuthGuard';

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  // Auth désactivée: rendre directement les enfants
  return <AuthGuard>{children}</AuthGuard>;
}