import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Keyboard, Command } from "lucide-react";
import { Badge } from "./badge";

interface KeyboardShortcutsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface Shortcut {
  keys: string[];
  description: string;
  category: string;
}

const shortcuts: Shortcut[] = [
  // Navigation
  { keys: ['Ctrl', 'D'], description: 'Tableau de bord', category: 'Navigation' },
  { keys: ['Ctrl', 'P'], description: 'Patients', category: 'Navigation' },
  { keys: ['Ctrl', 'R'], description: 'Rendez-vous', category: 'Navigation' },
  { keys: ['Ctrl', 'M'], description: 'Paiements', category: 'Navigation' },
  
  // Actions
  { keys: ['Ctrl', 'Shift', 'N'], description: 'Nouveau patient', category: 'Actions' },
  { keys: ['Ctrl', 'K'], description: 'Rechercher', category: 'Actions' },
  { keys: ['Ctrl', 'S'], description: 'Enregistrer', category: 'Actions' },
  { keys: ['Esc'], description: 'Annuler/Fermer', category: 'Actions' },
  
  // Aide
  { keys: ['Shift', '?'], description: 'Afficher cette aide', category: 'Aide' },
];

export function KeyboardShortcutsModal({ open, onOpenChange }: KeyboardShortcutsModalProps) {
  const categories = Array.from(new Set(shortcuts.map(s => s.category)));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Keyboard className="h-5 w-5" />
            Raccourcis clavier
          </DialogTitle>
          <DialogDescription>
            Gagnez du temps avec ces raccourcis clavier
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6 py-4">
          {categories.map(category => (
            <div key={category}>
              <h3 className="mb-3 text-sm font-semibold text-muted-foreground">
                {category}
              </h3>
              <div className="space-y-2">
                {shortcuts
                  .filter(s => s.category === category)
                  .map((shortcut, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between rounded-lg border p-3 hover:bg-accent/50 transition-colors"
                    >
                      <span className="text-sm">{shortcut.description}</span>
                      <div className="flex gap-1">
                        {shortcut.keys.map((key, i) => (
                          <div key={i} className="flex items-center gap-1">
                            <kbd className="pointer-events-none inline-flex h-7 select-none items-center gap-1 rounded border bg-muted px-2 font-mono text-xs font-medium text-muted-foreground">
                              {key === 'Ctrl' ? <Command className="h-3 w-3" /> : key}
                            </kbd>
                            {i < shortcut.keys.length - 1 && (
                              <span className="text-xs text-muted-foreground">+</span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2 rounded-lg border bg-muted/50 p-3 text-xs text-muted-foreground">
          <Badge variant="secondary" className="text-xs">
            Astuce
          </Badge>
          <span>
            Appuyez sur <kbd className="rounded bg-background px-1.5 py-0.5">Shift + ?</kbd> à tout moment pour afficher cette aide
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
