import { useState, useEffect } from "react";
import { Search, User, Calendar, FileText, Command } from "lucide-react";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import { Input } from "./input";
import { fetchJson } from "@/lib/api";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";

interface SearchResult {
  id: string;
  type: 'patient' | 'appointment' | 'document';
  title: string;
  subtitle?: string;
  link: string;
}

interface GlobalSearchProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function GlobalSearch({ open, onOpenChange }: GlobalSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) {
      setQuery("");
      setResults([]);
      setSelectedIndex(0);
    }
  }, [open]);

  useEffect(() => {
    const searchTimeout = setTimeout(async () => {
      if (query.length < 2) {
        setResults([]);
        return;
      }

      setLoading(true);
      try {
        const searchResults: SearchResult[] = [];

        // Rechercher des patients (API supporte ?search=)
        const patients = await fetchJson<Array<{ id: string; first_name: string; last_name: string; phone?: string }>>(
          `/api/patients?search=${encodeURIComponent(query)}`
        );
        (patients || []).slice(0, 5).forEach((patient) => {
          searchResults.push({
            id: patient.id,
            type: 'patient',
            title: `${patient.first_name} ${patient.last_name}`,
            subtitle: patient.phone || undefined,
            link: `/patients/${patient.id}`,
          });
        });

        // Rechercher des rendez-vous à venir et filtrer par nom de patient
        const [allAppointments, allPatients] = await Promise.all([
          fetchJson<Array<{ id: string; date: string; time: string; type: string; patient_id: string }>>('/api/appointments'),
          fetchJson<Array<{ id: string; first_name: string; last_name: string }>>('/api/patients'),
        ]);
        const today = new Date().toISOString().split('T')[0];
        const patientMap = new Map((allPatients || []).map((p) => [p.id, p]));
        (allAppointments || [])
          .filter((a) => a.date >= today)
          .map((a) => ({
            ...a,
            patient: patientMap.get(a.patient_id),
          }))
          .filter((a) => {
            const name = `${a.patient?.first_name || ''} ${a.patient?.last_name || ''}`.toLowerCase();
            return name.includes(query.toLowerCase());
          })
          .slice(0, 5)
          .forEach((appt) => {
            searchResults.push({
              id: appt.id,
              type: 'appointment',
              title: `RDV - ${appt.patient?.first_name || ''} ${appt.patient?.last_name || ''}`.trim(),
              subtitle: `${appt.date} à ${appt.time}`,
              link: `/appointments`,
            });
          });

        setResults(searchResults);
        setSelectedIndex(0);
      } catch (error) {
        console.error('Erreur de recherche:', error);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(searchTimeout);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => Math.min(prev + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter' && results[selectedIndex]) {
      handleSelect(results[selectedIndex]);
    }
  };

  const handleSelect = (result: SearchResult) => {
    navigate(result.link);
    onOpenChange(false);
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'patient':
        return <User className="h-4 w-4" />;
      case 'appointment':
        return <Calendar className="h-4 w-4" />;
      case 'document':
        return <FileText className="h-4 w-4" />;
      default:
        return <Search className="h-4 w-4" />;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'patient':
        return 'Patient';
      case 'appointment':
        return 'Rendez-vous';
      case 'document':
        return 'Document';
      default:
        return '';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl p-0 gap-0">
        <div className="flex items-center border-b px-4">
          <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Rechercher un patient, rendez-vous..."
            className="border-0 focus-visible:ring-0 focus-visible:ring-offset-0"
            autoFocus
          />
          <kbd className="pointer-events-none hidden h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium opacity-100 sm:flex">
            <Command className="h-3 w-3" />K
          </kbd>
        </div>

        <div className="max-h-[400px] overflow-y-auto p-2">
          {loading && (
            <div className="py-8 text-center text-sm text-muted-foreground">
              Recherche en cours...
            </div>
          )}

          {!loading && query.length >= 2 && results.length === 0 && (
            <div className="py-8 text-center text-sm text-muted-foreground">
              Aucun résultat trouvé
            </div>
          )}

          {!loading && query.length < 2 && (
            <div className="py-8 text-center text-sm text-muted-foreground">
              Tapez au moins 2 caractères pour rechercher
            </div>
          )}

          {!loading && results.length > 0 && (
            <div className="space-y-1">
              {results.map((result, index) => (
                <button
                  key={result.id}
                  onClick={() => handleSelect(result)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg p-3 text-left transition-colors",
                    index === selectedIndex
                      ? "bg-accent"
                      : "hover:bg-accent/50"
                  )}
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                    {getIcon(result.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium truncate">{result.title}</p>
                      <span className="text-xs text-muted-foreground">
                        {getTypeLabel(result.type)}
                      </span>
                    </div>
                    {result.subtitle && (
                      <p className="text-xs text-muted-foreground truncate">
                        {result.subtitle}
                      </p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
