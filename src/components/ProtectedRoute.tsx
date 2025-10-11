import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Session, Subscription } from "@supabase/supabase-js";
import { Loader2 } from "lucide-react";

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const location = useLocation();
  const [subscription, setSubscription] = useState<Subscription | null>(null);

  useEffect(() => {
    console.log('ProtectedRoute: Vérification de l\'authentification...');
    
    // Vérifier d'abord la session existante
    const checkSession = async () => {
      try {
        console.log('Vérification de la session existante...');
        const { data: { session: currentSession }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
          console.error('Erreur lors de la vérification de la session:', sessionError);
          setError('Erreur de vérification de session');
          return;
        }
        
        console.log('Session actuelle:', currentSession ? 'trouvée' : 'non trouvée');
        setSession(currentSession);
      } catch (err) {
        console.error('Erreur inattendue lors de la vérification de la session:', err);
        setError('Erreur inattendue');
      } finally {
        setLoading(false);
      }
    };

    // Configurer l'écouteur des changements d'état d'authentification
    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, newSession) => {
        console.log(`Changement d'état d'authentification: ${event}`, newSession);
        setSession(newSession);
        
        if (event === 'SIGNED_OUT') {
          console.log('Utilisateur déconnecté, redirection vers /login');
        } else if (event === 'SIGNED_IN') {
          console.log('Utilisateur connecté avec succès');
        }
        
        setLoading(false);
      }
    );

    // Stocker la référence à l'abonnement
    if (authListener?.subscription) {
      setSubscription(authListener.subscription);
    }

    // Vérifier la session initiale
    checkSession();

    // Nettoyer l'écouteur lors du démontage du composant
    return () => {
      console.log('Nettoyage de l\'écouteur d\'authentification');
      if (subscription) {
        subscription.unsubscribe();
      } else if (authListener?.subscription) {
        authListener.subscription.unsubscribe();
      }
    };
  }, [location.pathname]); // Se réexécute quand l'URL change

  // Afficher un indicateur de chargement
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="text-muted-foreground">Vérification de l'authentification...</p>
      </div>
    );
  }

  // Rediriger vers la page de connexion si non authentifié
  if (!session) {
    console.log('Aucune session trouvée, redirection vers /auth');
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  // Afficher une erreur si nécessaire
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4 p-4 text-center">
        <div className="bg-destructive/10 text-destructive p-4 rounded-lg max-w-md">
          <h2 className="font-bold text-lg mb-2">Erreur d'authentification</h2>
          <p className="mb-4">Une erreur est survenue lors de la vérification de votre session.</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  // Rendre les enfants si tout est bon
  console.log('Rendu des enfants protégés');
  return <>{children}</>;
}