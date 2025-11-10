import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
// Signup removed: no tabs needed
import { useToast } from "@/hooks/use-toast";
import { Eye, EyeOff } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fetchJson } from "@/lib/api";

export default function Auth() {
  const [username, setUsername] = useState("ikram");
  const [password, setPassword] = useState("jaddi95");
  const [role, setRole] = useState<"doctor" | "assistant">("doctor");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const rolePresets: Record<typeof role, { label: string; username: string; password: string }> = {
    doctor: { label: "Docteur", username: "ikram", password: "jaddi95" },
    assistant: { label: "Assistante", username: "assistante", password: "assistante" },
  };

  useEffect(() => {
    // Si déjà connecté (cookie JWT), rediriger sans bruiter la console.
    fetchJson<{ id?: string; username?: string; role?: string }>("/api/auth/session", {
      headers: { "X-Skip-Auth-Redirect": "1" }
    })
      .then((session) => {
        if (session?.id) navigate("/appointments");
      })
      .catch(() => {});
  }, [navigate]);

  // Inscription désactivée

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await fetchJson("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });

      toast({ title: "Connexion réussie!", description: `Bienvenue ${username}!` });
      navigate("/appointments");
    } catch (error: any) {
      console.error('Erreur connexion:', error);

      let errorMessage = "Identifiant ou mot de passe incorrect";
      if (error.message?.includes('Email not confirmed')) {
        errorMessage = "Veuillez confirmer votre email avant de vous connecter";
      } else if (error.message?.includes('Invalid login credentials')) {
        errorMessage = "Identifiant ou mot de passe incorrect";
      } else if (error.message) {
        errorMessage = error.message;
      }

      toast({
        variant: "destructive",
        title: "Erreur de connexion",
        description: errorMessage,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-primary/10 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-center">Cabinet Dentaire</CardTitle>
          <CardDescription className="text-center">
            Accédez à votre espace de gestion
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSignIn} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="account-role">Type de compte</Label>
              <Select
                value={role}
                onValueChange={(value) => {
                  const nextRole = (value as typeof role) || "doctor";
                  setRole(nextRole);
                  const preset = rolePresets[nextRole];
                  setUsername(preset.username);
                  setPassword(preset.password);
                }}
              >
                <SelectTrigger id="account-role">
                  <SelectValue placeholder="Sélectionner un compte" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(rolePresets).map(([key, option]) => (
                    <SelectItem key={key} value={key}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="signin-username">Identifiant</Label>
              <Input
                id="signin-username"
                type="text"
                placeholder="ikram"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="signin-password">Mot de passe</Label>
              <div className="relative">
                <Input
                  id="signin-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <Eye className="h-4 w-4 text-muted-foreground" />
                  )}
                </Button>
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Connexion..." : "Se connecter"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}