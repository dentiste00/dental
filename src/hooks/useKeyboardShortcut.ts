import { useEffect } from 'react';

interface ShortcutConfig {
  key: string;
  ctrlKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
  callback: () => void;
  description?: string;
}

export function useKeyboardShortcut(shortcuts: ShortcutConfig[]) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      shortcuts.forEach(shortcut => {
        const {
          key,
          ctrlKey = false,
          shiftKey = false,
          altKey = false,
          callback
        } = shortcut;

        // Vérifier si la combinaison de touches correspond
        if (
          event.key && 
          key &&
          event.key.toLowerCase() === key.toLowerCase() &&
          event.ctrlKey === ctrlKey &&
          event.shiftKey === shiftKey &&
          event.altKey === altKey
        ) {
          event.preventDefault();
          callback();
        }
      });
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [shortcuts]);
}

// Raccourcis prédéfinis pour l'application
export const APP_SHORTCUTS = {
  // Navigation
  DASHBOARD: { key: 'd', ctrlKey: true, description: 'Aller au tableau de bord' },
  PATIENTS: { key: 'p', ctrlKey: true, description: 'Aller à la liste des patients' },
  APPOINTMENTS: { key: 'r', ctrlKey: true, description: 'Aller aux rendez-vous' },
  PAYMENTS: { key: 'm', ctrlKey: true, description: 'Aller aux paiements' },
  
  // Actions
  NEW_PATIENT: { key: 'n', ctrlKey: true, shiftKey: true, description: 'Nouveau patient' },
  SEARCH: { key: 'k', ctrlKey: true, description: 'Rechercher' },
  SAVE: { key: 's', ctrlKey: true, description: 'Enregistrer' },
  CANCEL: { key: 'Escape', description: 'Annuler/Fermer' },
  
  // Aide
  HELP: { key: '?', shiftKey: true, description: 'Afficher l\'aide' }
};
