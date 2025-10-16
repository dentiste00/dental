import { Search, LogOut, Keyboard, Command } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { GlobalSearch } from "@/components/ui/global-search";
import { KeyboardShortcutsModal } from "@/components/ui/keyboard-shortcuts-modal";
import { useKeyboardShortcut } from "@/hooks/useKeyboardShortcut";

export function Header() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [now, setNow] = useState<Date>(new Date());
  const [searchOpen, setSearchOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Raccourcis clavier
  useKeyboardShortcut([
    {
      key: 'k',
      ctrlKey: true,
      callback: () => setSearchOpen(true)
    },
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
      await supabase.auth.signOut();
      toast({
        title: "Déconnexion réussie",
        description: "À bientôt!",
      });
      navigate("/auth");
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible de se déconnecter",
      });
    }
  };

  return (
    <header className="bg-card border-b px-6 py-4 flex items-center justify-between">
      <div className="flex items-center space-x-4 flex-1">
        <div className="relative w-96">
          <Button
            variant="outline"
            className="w-full justify-start text-sm text-muted-foreground hover:text-foreground transition-colors"
            onClick={() => setSearchOpen(true)}
          >
            <Search className="mr-2 h-4 w-4" />
            Rechercher...
            <kbd className="pointer-events-none ml-auto hidden h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium opacity-100 sm:flex">
              <Command className="h-3 w-3" />K
            </kbd>
          </Button>
        </div>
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
      <GlobalSearch open={searchOpen} onOpenChange={setSearchOpen} />
      <KeyboardShortcutsModal open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
    </header>
  );
}