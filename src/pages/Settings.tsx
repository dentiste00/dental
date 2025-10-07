import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Settings as SettingsIcon, Building2, User, Bell, Shield } from "lucide-react";
import { toast } from "@/hooks/use-toast";

export function Settings() {
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [emailReminders, setEmailReminders] = useState(true);
  const [smsReminders, setSmsReminders] = useState(false);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    toast({
      title: "Profil mis à jour",
      description: "Vos informations ont été sauvegardées avec succès",
    });
  };

  const handleSaveCabinet = (e: React.FormEvent) => {
    e.preventDefault();
    toast({
      title: "Informations du cabinet mises à jour",
      description: "Les paramètres du cabinet ont été sauvegardés",
    });
  };

  const handleSaveNotifications = (e: React.FormEvent) => {
    e.preventDefault();
    toast({
      title: "Préférences de notification mises à jour",
      description: "Vos préférences ont été sauvegardées",
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">Paramètres</h1>
        <p className="text-muted-foreground">Gérez les paramètres de votre cabinet</p>
      </div>

      {/* Profile Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <User className="h-5 w-5 text-primary" />
            <span>Profil utilisateur</span>
          </CardTitle>
          <CardDescription>Gérez vos informations personnelles</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">Prénom</Label>
                <Input id="firstName" defaultValue="Amina" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Nom</Label>
                <Input id="lastName" defaultValue="Benali" />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" defaultValue="dr.amina@dentalpro.ma" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Téléphone</Label>
              <Input id="phone" type="tel" defaultValue="+212 6 12 34 56 78" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="specialty">Spécialité</Label>
              <Input id="specialty" defaultValue="Dentiste généraliste" />
            </div>
            <Button type="submit">Enregistrer les modifications</Button>
          </form>
        </CardContent>
      </Card>

      {/* Cabinet Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Building2 className="h-5 w-5 text-primary" />
            <span>Informations du cabinet</span>
          </CardTitle>
          <CardDescription>Configurez les informations de votre cabinet dentaire</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveCabinet} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="cabinetName">Nom du cabinet</Label>
              <Input id="cabinetName" defaultValue="Cabinet Dentaire Dr. Amina Benali" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">Adresse</Label>
              <Textarea
                id="address"
                defaultValue="123 Avenue Mohammed V, Casablanca 20000, Maroc"
                rows={3}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="cabinetPhone">Téléphone du cabinet</Label>
                <Input id="cabinetPhone" type="tel" defaultValue="+212 5 22 12 34 56" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cabinetEmail">Email du cabinet</Label>
                <Input id="cabinetEmail" type="email" defaultValue="contact@dentalpro.ma" />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="openingHours">Horaires d'ouverture</Label>
                <Input id="openingHours" defaultValue="Lun-Ven: 9h-18h" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="inpe">N° INPE</Label>
                <Input id="inpe" defaultValue="12345678" />
              </div>
            </div>
            <Button type="submit">Enregistrer les modifications</Button>
          </form>
        </CardContent>
      </Card>

      {/* Notification Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Bell className="h-5 w-5 text-primary" />
            <span>Notifications</span>
          </CardTitle>
          <CardDescription>Gérez vos préférences de notification</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveNotifications} className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="notifications">Activer les notifications</Label>
                <p className="text-sm text-muted-foreground">
                  Recevez des notifications pour les rendez-vous et les paiements
                </p>
              </div>
              <Switch
                id="notifications"
                checked={notificationsEnabled}
                onCheckedChange={setNotificationsEnabled}
              />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="emailReminders">Rappels par email</Label>
                <p className="text-sm text-muted-foreground">
                  Envoyer des rappels de rendez-vous par email
                </p>
              </div>
              <Switch
                id="emailReminders"
                checked={emailReminders}
                onCheckedChange={setEmailReminders}
              />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="smsReminders">Rappels par SMS</Label>
                <p className="text-sm text-muted-foreground">
                  Envoyer des rappels de rendez-vous par SMS
                </p>
              </div>
              <Switch
                id="smsReminders"
                checked={smsReminders}
                onCheckedChange={setSmsReminders}
              />
            </div>
            <Button type="submit">Enregistrer les préférences</Button>
          </form>
        </CardContent>
      </Card>

      {/* Security Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Shield className="h-5 w-5 text-primary" />
            <span>Sécurité</span>
          </CardTitle>
          <CardDescription>Gérez les paramètres de sécurité de votre compte</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="currentPassword">Mot de passe actuel</Label>
            <Input id="currentPassword" type="password" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="newPassword">Nouveau mot de passe</Label>
            <Input id="newPassword" type="password" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Confirmer le mot de passe</Label>
            <Input id="confirmPassword" type="password" />
          </div>
          <Button>Changer le mot de passe</Button>
        </CardContent>
      </Card>
    </div>
  );
}
