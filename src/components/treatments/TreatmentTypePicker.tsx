import React, { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Check, ChevronsUpDown, Star, Globe, Target } from "lucide-react";

export interface TreatmentOption {
  name: string;
  price: number;
  duration: number;
  category: string;
}

interface TreatmentTypePickerProps {
  name: string;
  value: string;
  options: TreatmentOption[];
  scope: "per_tooth" | "global";
  onScopeChange?: (scope: "per_tooth" | "global") => void;
  onValueChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

const FAVORITES_KEY = "favorite_treatments";
const RECENTS_KEY = "recent_treatments";

export const TreatmentTypePicker: React.FC<TreatmentTypePickerProps> = ({
  name,
  value,
  options,
  scope,
  onScopeChange,
  onValueChange,
  placeholder = "Choisir un traitement...",
  disabled,
}) => {
  const [open, setOpen] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recents, setRecents] = useState<string[]>([]);

  useEffect(() => {
    try {
      const fav = JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]");
      setFavorites(Array.isArray(fav) ? fav : []);
    } catch {}
    try {
      const rec = JSON.parse(localStorage.getItem(RECENTS_KEY) || "[]");
      setRecents(Array.isArray(rec) ? rec : []);
    } catch {}
  }, []);

  const grouped = useMemo(() => {
    const byCat: Record<string, TreatmentOption[]> = {};
    for (const opt of options) {
      if (!byCat[opt.category]) byCat[opt.category] = [];
      byCat[opt.category].push(opt);
    }
    // Tri alpha par catégorie et par nom
    const entries = Object.entries(byCat)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => [k, v.sort((a, b) => a.name.localeCompare(b.name))] as const);
    return entries;
  }, [options]);

  const favoriteOptions = useMemo(() => {
    const set = new Set(favorites);
    return options.filter((o) => set.has(o.name));
  }, [favorites, options]);

  const recentOptions = useMemo(() => {
    const set = new Set(recents);
    return options.filter((o) => set.has(o.name));
  }, [recents, options]);

  const selected = useMemo(() => options.find((o) => o.name === value), [options, value]);

  const toggleFavorite = (name: string) => {
    setFavorites((prev) => {
      const next = prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name];
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
      return next;
    });
  };

  const pushRecent = (name: string) => {
    setRecents((prev) => {
      const next = [name, ...prev.filter((n) => n !== name)].slice(0, 8);
      localStorage.setItem(RECENTS_KEY, JSON.stringify(next));
      return next;
    });
  };

  const handleSelect = (name: string) => {
    onValueChange(name);
    pushRecent(name);
    setOpen(false);
  };

  return (
    <div className="w-full">
      <input type="hidden" name={name} value={value} required />
      <div className="flex items-center gap-2">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              role="combobox"
              aria-expanded={open}
              disabled={disabled}
              className={cn("w-full justify-between", !value && "text-muted-foreground")}
            >
              <div className="flex flex-col items-start">
                <span className="text-sm font-medium">
                  {selected ? selected.name : placeholder}
                </span>
                {selected && (
                  <span className="text-[11px] text-muted-foreground">
                    {selected.category} · {selected.price} DH · {selected.duration} min
                  </span>
                )}
              </div>
              <ChevronsUpDown className="ml-2 h-4 w-4 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[420px] p-0" align="start">
            <div className="flex items-center justify-between px-3 py-2 border-b">
              <div className="flex items-center gap-2">
                <Badge
                  variant={scope === "per_tooth" ? "default" : "outline"}
                  className="cursor-pointer"
                  onClick={() => onScopeChange?.("per_tooth")}
                >
                  <Target className="h-3.5 w-3.5 mr-1" /> Dent(s)
                </Badge>
                <Badge
                  variant={scope === "global" ? "default" : "outline"}
                  className="cursor-pointer"
                  onClick={() => onScopeChange?.("global")}
                >
                  <Globe className="h-3.5 w-3.5 mr-1" /> Toute la bouche
                </Badge>
              </div>
              <div className="text-[11px] text-muted-foreground pr-1">/ pour rechercher</div>
            </div>
            <Command>
              <CommandInput placeholder="Rechercher un traitement..." />
              <CommandList>
                <CommandEmpty>Aucun traitement trouvé</CommandEmpty>
                {favoriteOptions.length > 0 && (
                  <CommandGroup heading="Favoris">
                    {favoriteOptions.map((opt) => (
                      <CommandItem key={`fav-${opt.name}`} value={opt.name} onSelect={() => handleSelect(opt.name)}>
                        <span className="mr-2" onMouseDown={(e) => e.preventDefault()} onClick={(e) => { e.stopPropagation(); toggleFavorite(opt.name); }}>
                          <Star className="h-4 w-4 text-yellow-500" />
                        </span>
                        <div className="flex flex-col">
                          <span>{opt.name}</span>
                          <span className="text-[11px] text-muted-foreground">{opt.category} · {opt.price} DH · {opt.duration} min</span>
                        </div>
                        {value === opt.name && <Check className="ml-auto h-4 w-4" />}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}
                {recentOptions.length > 0 && (
                  <CommandGroup heading="Récents">
                    {recentOptions.map((opt) => (
                      <CommandItem key={`rec-${opt.name}`} value={opt.name} onSelect={() => handleSelect(opt.name)}>
                        <span className="mr-2" onMouseDown={(e) => e.preventDefault()} onClick={(e) => { e.stopPropagation(); toggleFavorite(opt.name); }}>
                          <Star className={cn("h-4 w-4", favorites.includes(opt.name) ? "text-yellow-500" : "opacity-30")} />
                        </span>
                        <div className="flex flex-col">
                          <span>{opt.name}</span>
                          <span className="text-[11px] text-muted-foreground">{opt.category} · {opt.price} DH · {opt.duration} min</span>
                        </div>
                        {value === opt.name && <Check className="ml-auto h-4 w-4" />}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}
                {favoriteOptions.length > 0 || recentOptions.length > 0 ? <CommandSeparator /> : null}
                {grouped.map(([cat, opts]) => (
                  <CommandGroup key={cat} heading={cat}>
                    {opts.map((opt) => (
                      <CommandItem key={opt.name} value={opt.name} onSelect={() => handleSelect(opt.name)}>
                        <span className="mr-2" onMouseDown={(e) => e.preventDefault()} onClick={(e) => { e.stopPropagation(); toggleFavorite(opt.name); }}>
                          <Star className={cn("h-4 w-4", favorites.includes(opt.name) ? "text-yellow-500" : "opacity-30")} />
                        </span>
                        <div className="flex flex-col">
                          <span>{opt.name}</span>
                          <span className="text-[11px] text-muted-foreground">{opt.price} DH · {opt.duration} min</span>
                        </div>
                        {value === opt.name && <Check className="ml-auto h-4 w-4" />}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                ))}
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
};

export default TreatmentTypePicker;
