import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { fetchJson } from "@/lib/api";

const Index = () => {
  const navigate = useNavigate();

  useEffect(() => {
    // Check if user is logged in (JWT cookie), redirect to appointments
    fetchJson("/api/auth/me", { headers: { "X-Skip-Auth-Redirect": "1" } })
      .then(() => navigate("/appointments"))
      .catch(() => {});
  }, [navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background via-background to-primary/10">
      <div className="text-center space-y-6 p-8">
        <h1 className="text-5xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
          Cabinet Dentaire
        </h1>
        <p className="text-xl text-muted-foreground max-w-md">
          Système de gestion complet pour votre cabinet dentaire
        </p>
        <div className="flex gap-4 justify-center pt-4">
          <Button size="lg" onClick={() => navigate("/auth")}>
            Se connecter
          </Button>
          <Button size="lg" variant="outline" onClick={() => navigate("/auth")}>
            S'inscrire
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Index;
