export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  // Auth désactivée: rendre directement les enfants
  return <>{children}</>;
}