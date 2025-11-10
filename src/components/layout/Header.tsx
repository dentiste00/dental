import { Search, LogOut, Keyboard, Command } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { GlobalSearch } from "@/components/ui/global-search";
import { KeyboardShortcutsModal } from "@/components/ui/keyboard-shortcuts-modal";
import { useKeyboardShortcut } from "@/hooks/useKeyboardShortcut";
import { fetchJson } from "@/lib/api";

export function Header() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [now, setNow] = useState<Date>(new Date());
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Raccourcis clavier
  useKeyboardShortcut([
    {
      key: '?',
      shiftKey: true,
      callback: () => setShortcutsOpen(true)
    },
    {
      key: 'd',
      ctrlKey: true,
      callback: () => navigate('/')
    },
    {
      key: 'p',
      ctrlKey: true,
      callback: () => navigate('/patients')
    },
    {
      key: 'r',
      ctrlKey: true,
      callback: () => navigate('/appointments')
    }
  ]);

  const handleLogout = async () => {
    try {
      await fetchJson('/api/auth/logout', { method: 'POST' });
      toast({ title: 'Déconnexion réussie', description: 'À bientôt!' });
    } catch (error) {
      toast({ variant: 'destructive', title: 'Erreur', description: 'Impossible de se déconnecter' });
    } finally {
      // Hard redirect pour réinitialiser tout état
      window.location.assign('/auth');
    }
  };

  return (
    <header className="bg-card border-b px-6 py-4 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <span className="text-base font-semibold text-primary">
          🩺 Bienvenue — Docteur Ikram Prenez soin de vos patients aujourd'hui !
        </span>
      </div>

      <div className="flex items-center space-x-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setShortcutsOpen(true)}
          className="hover:bg-accent transition-colors"
          title="Raccourcis clavier (Shift + ?)"
        >
          <Keyboard className="h-4 w-4" />
        </Button>
        <div className="text-right">
          <p className="text-sm font-medium">
            {now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </p>
          <p className="text-xs text-muted-foreground">
            {now.toLocaleDateString('fr-FR', { 
              weekday: 'long', 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}
          </p>
        </div>

        <Button 
          variant="ghost" 
          size="sm" 
          onClick={handleLogout} 
          className="gap-2 hover:bg-destructive/10 hover:text-destructive transition-all"
        >
          <LogOut className="h-4 w-4" />
          Déconnexion
        </Button>
      </div>

      {/* Modals */}
      <GlobalSearch open={false} onOpenChange={() => {}} />
      <KeyboardShortcutsModal open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
    </header>
  );
}