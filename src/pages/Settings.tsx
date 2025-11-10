import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UserCog } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { fetchJson } from "@/lib/api";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function Settings() {
  const [loading, setLoading] = useState(false);
  const [currentUsername, setCurrentUsername] = useState<string>("ikram");
  const [username, setUsername] = useState<string>("ikram");
  const navigate = useNavigate();

  useEffect(() => {
    fetchJson<{ id: string; username: string; role: string }>("/api/auth/me")
      .then((me) => {
        const u = me?.username || "ikram";
        setCurrentUsername(u);
        setUsername(u);
      })
      .catch(() => {
        toast({ variant: "destructive", title: "Session expirée", description: "Veuillez vous reconnecter" });
        navigate('/auth');
      });
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Paramètres</h1>
        <p className="text-muted-foreground">Gérez les comptes utilisateurs</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <UserCog className="h-5 w-5 text-primary" />
            <span>Gestion des comptes</span>
          </CardTitle>
          <CardDescription>Modifiez l'identifiant et le mot de passe du docteur</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="doctor" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="doctor">Docteur</TabsTrigger>
              <TabsTrigger value="assistant">Assistante</TabsTrigger>
            </TabsList>
            <TabsContent value="doctor" className="space-y-4 mt-4">
              <form onSubmit={async (e) => {
                e.preventDefault();
                setLoading(true);
                const form = e.currentTarget as HTMLFormElement;
                const formData = new FormData(form);
                const oldPassword = formData.get("doctor-old-password") as string;
                const newUsername = username;
                const newPassword = formData.get("doctor-new-password") as string;
                const confirmPassword = formData.get("doctor-confirm-password") as string;

                if (newPassword && newPassword !== confirmPassword) {
                  toast({ variant: "destructive", title: "Erreur", description: "Les mots de passe ne correspondent pas" });
                  setLoading(false);
                  return;
                }

                try {
                  const usernameChanged = newUsername && newUsername.trim() !== "" && newUsername !== currentUsername;
                  const wantsPasswordChange = newPassword && newPassword.trim() !== "";

                  if (!usernameChanged && !wantsPasswordChange) {
                    throw new Error("Aucun changement à enregistrer");
                  }

                  // Changer le mot de passe
                  if (wantsPasswordChange) {
                    if (!oldPassword || oldPassword.trim() === "") {
                      throw new Error("L'ancien mot de passe est requis pour changer le mot de passe");
                    }
                    await fetchJson<undefined>('/api/auth/change-password', {
                      method: 'POST',
                      headers: { 'X-Skip-Auth-Redirect': '1' },
                      body: JSON.stringify({ oldPassword, newPassword })
                    });
                  }

                  // Changer l'identifiant
                  let updatedUsername = currentUsername;
                  if (usernameChanged) {
                    const updated = await fetchJson<{ id: string; username: string }>(
                      '/api/auth/update-profile',
                      { method: 'POST', headers: { 'X-Skip-Auth-Redirect': '1' }, body: JSON.stringify({ newUsername: newUsername.trim() }) }
                    );
                    if (updated?.username) {
                      updatedUsername = updated.username;
                      setCurrentUsername(updated.username);
                      setUsername(updated.username);
                    }
                  }

                  form.reset();

                  if (wantsPasswordChange && usernameChanged) {
                    toast({ title: "Identifiant et mot de passe mis à jour", description: `Nouvel identifiant: ${updatedUsername}` });
                  } else if (wantsPasswordChange) {
                    toast({ title: "Mot de passe modifié avec succès", description: "Reconnectez-vous avec le nouveau mot de passe si vous vous déconnectez" });
                  } else if (usernameChanged) {
                    toast({ title: "Identifiant mis à jour", description: `Nouvel identifiant: ${updatedUsername}` });
                  }
                } catch (error: any) {
                  const msg = String(error?.message || "");
                  if (msg.toLowerCase().includes('unauthorized')) {
                    toast({ variant: "destructive", title: "Session expirée", description: "Veuillez vous reconnecter" });
                    navigate('/auth');
                    return;
                  }
                  toast({ variant: "destructive", title: "Échec", description: msg || "Impossible de mettre à jour le compte" });
                } finally {
                  setLoading(false);
                }
              }} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="doctor-username">Identifiant</Label>
                  <Input id="doctor-username" name="doctor-username" value={username} onChange={(e) => setUsername(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="doctor-old-password">Ancien mot de passe</Label>
                  <Input id="doctor-old-password" name="doctor-old-password" type="password" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="doctor-new-password">Nouveau mot de passe</Label>
                  <Input id="doctor-new-password" name="doctor-new-password" type="password" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="doctor-confirm-password">Confirmer le nouveau mot de passe</Label>
                  <Input id="doctor-confirm-password" name="doctor-confirm-password" type="password" />
                </div>
                <Button type="submit" disabled={loading}>{loading ? "Mise à jour..." : "Enregistrer"}</Button>
              </form>
            </TabsContent>
            <TabsContent value="assistant" className="space-y-4 mt-4">
              <div className="rounded-lg border border-muted bg-muted/50 p-6 space-y-3">
                <div className="space-y-2">
                  <Label>Identifiant</Label>
                  <Input value="assistante" readOnly className="bg-background" />
                </div>
                <div className="space-y-2">
                  <Label>Mot de passe</Label>
                  <Input value="assistante" readOnly className="bg-background" type="password" />
                </div>
                <div className="text-sm text-muted-foreground mt-4 p-3 bg-blue-50 dark:bg-blue-950/20 rounded border border-blue-200 dark:border-blue-800">
                  🔒 Le compte assistante utilise un mot de passe fixe qui ne peut pas être modifié.
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
