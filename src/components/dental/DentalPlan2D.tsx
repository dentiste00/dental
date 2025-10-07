import { useState, useMemo, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

export type PlanType =
  | "Composite"
  | "Composite et tenon"
  | "Pulpectomie"
  | "Pulpotomie"
  | "Coiffage"
  | "Couronne ccm"
  | "Couronne zircone"
  | "Emax"
  | "Facette"
  | "Bridge ccm"
  | "Bridge zircone"
  | "Inlay core"
  | "Extraction simple"
  | "Extraction chirurgicale"
  | "Apicectomie"
  | "Frenectomie"
  | "Kystectomie"
  | "Greffe gingivale"
  | "PAP"
  | "TCS PAP"
  | "Stellite"
  | "PAT"
  | "attachement"
  | "Détartrage"
  | "Surface"
  | "Blanchiment"
  | "Aeropolissage"
  | "Orthodontie"
  | "Contention";

const planColors: Partial<Record<PlanType, string>> = {
  "Composite": "#ff6b6b",
  "Composite et tenon": "#ffa94d",
  "Pulpectomie": "#e03131",
  "Pulpotomie": "#f06595",
  "Coiffage": "#cc5de8",
  "Couronne ccm": "#ffd43b",
  "Couronne zircone": "#fab005",
  "Emax": "#ffc078",
  "Facette": "#ffe8cc",
  "Bridge ccm": "#adb5bd",
  "Bridge zircone": "#868e96",
  "Inlay core": "#c0eb75",
  "Extraction simple": "#495057",
  "Extraction chirurgicale": "#343a40",
  "Apicectomie": "#845ef7",
  "Frenectomie": "#9775fa",
  "Kystectomie": "#7048e8",
  "Greffe gingivale": "#20c997",
  "PAP": "#12b886",
  "TCS PAP": "#0ca678",
  "Stellite": "#66a80f",
  "PAT": "#40c057",
  "attachement": "#69db7c",
  "Détartrage": "#4dabf7",
  "Surface": "#74c0fc",
  "Blanchiment": "#e3fafc",
  "Aeropolissage": "#63e6be",
  "Orthodontie": "#339af0",
  "Contention": "#748ffc",
};

// Group all plan types for selector and legend
const PLAN_GROUPS: { title: string; items: PlanType[] }[] = [
  {
    title: "Soins conservateurs",
    items: [
      "Composite",
      "Composite et tenon",
      "Pulpectomie",
      "Pulpotomie",
      "Coiffage",
      "Inlay core",
    ],
  },
  {
    title: "Prothèses",
    items: [
      "Couronne ccm",
      "Couronne zircone",
      "Emax",
      "Facette",
      "Bridge ccm",
      "Bridge zircone",
      "Stellite",
      "attachement",
    ],
  },
  {
    title: "Chirurgie",
    items: [
      "Extraction simple",
      "Extraction chirurgicale",
      "Apicectomie",
      "Frenectomie",
      "Kystectomie",
      "Greffe gingivale",
    ],
  },
  {
    title: "Parodontie",
    items: [
      "PAP",
      "TCS PAP",
      "PAT",
      "Détartrage",
      "Surface",
    ],
  },
  {
    title: "Esthétique",
    items: [
      "Blanchiment",
      "Aeropolissage",
    ],
  },
  {
    title: "Orthodontie",
    items: [
      "Orthodontie",
      "Contention",
    ],
  },
];

interface PlanItem {
  id: string;
  tooth_number: number;
  treatment_type: PlanType;
  treatment_date: string | null;
  notes?: string | null;
}

interface DentalPlan2DProps {
  patientId: string;
  planned: any[];
  onChanged: () => void;
  patientType?: 'adult' | 'child';
}

const FDI_PERMANENT: number[] = [
  18,17,16,15,14,13,12,11,
  21,22,23,24,25,26,27,28,
  48,47,46,45,44,43,42,41,
  31,32,33,34,35,36,37,38,
];

// Dents temporaires (enfant) selon FDI: 51-55, 61-65, 71-75, 81-85
const FDI_DECIDUOUS: number[] = [
  55,54,53,52,51,
  61,62,63,64,65,
  85,84,83,82,81,
  71,72,73,74,75,
];

export function DentalPlan2D({ patientId, planned, onChanged, patientType }: DentalPlan2DProps) {
  const [enabled, setEnabled] = useState(true); // Start with editing enabled by default
  const [scope, setScope] = useState<'tooth' | 'global'>('tooth');
  const [selectedTooth, setSelectedTooth] = useState<number | undefined>(undefined);
  const [type, setType] = useState<PlanType | undefined>(undefined);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState("");
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  // Fetch patient type if not provided (still needed for other logic)
  const [patientTypeState, setPatientTypeState] = useState<'adult' | 'child'>(patientType || 'adult');

  useEffect(() => {
    if (!patientType) {
      (async () => {
        try {
          // For now, default to 'adult' since patient_type column might not exist yet
          setPatientTypeState('adult');
        } catch (err) {
          console.error('Error fetching patient type:', err);
          setPatientTypeState('adult');
        }
      })();
    } else {
      setPatientTypeState(patientType);
    }
  }, [patientId, patientType]);

  // No encoding needed - use FDI numbers directly up to 99
  const encodeToothNumber = (toothNumber: number): number => {
    return toothNumber;
  };

  const abbrev = (t: PlanType): string => {
    switch (t) {
      case "Composite": return "Comp";
      case "Composite et tenon": return "Comp+tenon";
      case "Pulpectomie": return "Pulpec";
      case "Pulpotomie": return "Pulpot";
      case "Coiffage": return "Coif";
      case "Couronne ccm": return "Crn CCM";
      case "Couronne zircone": return "Crn Zirc";
      case "Emax": return "Emax";
      case "Facette": return "Fac";
      case "Bridge ccm": return "Bri CCM";
      case "Bridge zircone": return "Bri Zirc";
      case "Inlay core": return "Inlay";
      case "Extraction simple": return "Extr S";
      case "Extraction chirurgicale": return "Extr C";
      case "Apicectomie": return "Apic";
      case "Frenectomie": return "Fren";
      case "Kystectomie": return "Kyst";
      case "Greffe gingivale": return "Greffe";
      case "PAP": return "PAP";
      case "TCS PAP": return "TCS";
      case "Stellite": return "Stel";
      case "PAT": return "PAT";
      case "attachement": return "Att";
      case "Détartrage": return "Dét";
      case "Surface": return "Surf";
      case "Blanchiment": return "Blan";
      case "Aeropolissage": return "Aero";
      case "Orthodontie": return "Ortho";
      case "Contention": return "Cont";
      default: return (t as string).length > 8 ? `${(t as string).slice(0,8)}…` : t as string;
    }
  };

  const globalPlans = useMemo(() => {
    return planned.filter(p => p.notes?.includes('[GLOBAL-PLAN]'));
  }, [planned]);

  const grouped = useMemo(() => {
    const adultMap = new Map<number, PlanItem[]>();
    const childMap = new Map<number, PlanItem[]>();

    planned.forEach(p => {
      const toothNumber = p.tooth_number;

      // Dents adultes (11-48) - using real FDI numbers
      if (toothNumber >= 11 && toothNumber <= 48) {
        const arr = adultMap.get(toothNumber) || [];
        arr.push(p);
        adultMap.set(toothNumber, arr);
      }
      // Dents enfants (51-99) - using real FDI numbers
      else if (toothNumber >= 51 && toothNumber <= 99) {
        const arr = childMap.get(toothNumber) || [];
        arr.push(p);
        childMap.set(toothNumber, arr);
      }
    });

    return { adult: adultMap, child: childMap };
  }, [planned]);

  const openAdd = (tooth: number) => {
    if (!enabled) return;
    console.log('Ouverture ajout pour dent :', tooth);
    setSelectedTooth(tooth);
    setType(undefined);
    setDate(new Date().toISOString().split('T')[0]);
    setNotes("");
    setOpen(true);
  };

  const openGlobalAdd = () => {
    if (!enabled) return;
    setSelectedTooth(1); // Plan global reste 1
    setType(undefined);
    setDate(new Date().toISOString().split('T')[0]);
    setNotes("");
    setScope("global");
    setOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((scope === 'tooth' && !selectedTooth) || !type) {
      toast({ variant: "destructive", title: "Données manquantes", description: "Sélectionnez une dent et un type" });
      return;
    }

    const dataToInsert = {
      patient_id: patientId,
      tooth_number: scope === 'global' ? 1 : encodeToothNumber(selectedTooth as number),
      treatment_type: type,
      treatment_date: date,
      notes: `${scope === 'global' ? '[GLOBAL-PLAN]' : '[PLAN]'} ${notes || ''}`.trim(),
    };

    console.log('=== DIAGNOSTIC DENTAL PLAN 2D ===');
    console.log('Données à insérer :', dataToInsert);
    console.log('Dent sélectionnée :', selectedTooth);

    try {
      console.log('Tentative d\'insertion...');
      const { error } = await supabase.from("dental_treatments").insert(dataToInsert);
      if (error) {
        console.error('❌ Erreur Supabase détaillée :', error);
        console.error('Code erreur :', error.code);
        console.error('Message erreur :', error.message);
        console.error('Détails erreur :', error.details);
        console.error('Hint erreur :', error.hint);
        throw error;
      }
      console.log('✅ Insertion réussie !');
      toast({ title: "Plan ajouté", description: scope === 'global' ? "Plan global enregistré avec succès" : `Plan enregistré pour la dent ${selectedTooth}` });
      setOpen(false);
      setScope("tooth");
      onChanged();
    } catch (err) {
      console.error('❌ Erreur complète :', err);
      toast({ variant: "destructive", title: "Erreur", description: "Impossible d'enregistrer le plan" });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase.from("dental_treatments").delete().eq("id", id).eq("patient_id", patientId);
      if (error) throw error;
      toast({ title: "Plan supprimé", description: "L'élément de plan a été retiré" });
      onChanged();
    } catch (err) {
      console.error(err);
      toast({ variant: "destructive", title: "Erreur", description: "Suppression impossible" });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Plan de traitement (schéma 2D)</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Colonne gauche: options & légende */}
          <div className="w-full lg:w-64 space-y-4">
            <div className="p-3 border rounded-md">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Activer l'édition</span>
                <div className="flex gap-2">
                  {enabled ? (
                    <Button
                      variant="default"
                      size="sm"
                      onClick={() => setEnabled(false)} // Disable editing when clicked
                    >
                      Désactiver
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setEnabled(true)} // Re-enable editing when clicked
                    >
                      Réactiver
                    </Button>
                  )}
                </div>
              </div>
              <div className="mt-3">
                <Label className="text-sm">Dentition</Label>
              </div>
              <div className="mt-3">
                <Label className="text-sm">Portée</Label>
                <div className="mt-2 flex gap-2">
                  <Button size="sm" variant={scope === 'tooth' ? 'default' : 'outline'} onClick={() => setScope('tooth')}>Par dent</Button>
                  <Button size="sm" variant={scope === 'global' ? 'default' : 'outline'} onClick={() => setScope('global')}>Globale</Button>
                </div>
                <div className="mt-2">
                  <Button size="sm" className="w-full" onClick={openGlobalAdd} disabled={!enabled}>Ajouter plan global</Button>
                </div>
              </div>
            </div>

            <div className="p-3 border rounded-md max-h-[420px] overflow-auto">
              <p className="text-sm font-semibold mb-2">Légende</p>
              <div className="space-y-3 text-sm">
                {PLAN_GROUPS.map((group) => (
                  <div key={group.title}>
                    <p className="text-xs font-semibold text-muted-foreground mb-1">{group.title}</p>
                    <div className="grid grid-cols-1 gap-1">
                      {group.items.map((t) => (
                        <div key={t} className="flex items-center gap-2">
                          <span className="w-4 h-4 rounded" style={{ backgroundColor: planColors[t] || '#ced4da' }} /> {t}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Colonne droite: plans globaux + grilles dentaires (both adult and child schemas) */}
          <div className="flex-1">
            {/* Plans globaux */}
            {globalPlans.length > 0 && (
              <div className="mb-4 p-3 border rounded-md">
                <p className="text-sm font-semibold mb-2">Plans globaux (bouche entière)</p>
                <div className="flex flex-wrap gap-2">
                  {globalPlans.map((p) => (
                    <span key={p.id} className="relative">
                      <Badge style={{ backgroundColor: planColors[p.treatment_type] || '#ced4da' }}>
                        {p.treatment_type}
                      </Badge>
                      <button className="absolute -top-2 -right-2" onClick={() => handleDelete(p.id)} title="Supprimer">
                        <X className="w-3 h-3 text-destructive" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Both adult and child dental schemas displayed together */}
            <div className="mb-6">
              <div className="mb-2 flex justify-between text-xs text-muted-foreground">
                <span>DROITE</span>
                <span>ADULTE</span>
                <span>GAUCHE</span>
              </div>
              <div className={`grid ${scope === 'global' ? 'opacity-60' : ''}`} style={{ gridTemplateColumns: `repeat(16, minmax(2rem, 3rem))`, gap: '0.5rem' }}>
                {FDI_PERMANENT.map((tooth, idx, arr) => (
                  <div key={tooth} className="flex flex-col items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openAdd(tooth)}
                      className={`w-10 h-10 rounded border ${(!enabled || scope==='global') ? 'bg-muted/50 cursor-not-allowed' : 'bg-background hover:bg-muted'} transition-colors flex items-center justify-center`}
                      title={`Dent ${tooth} - ${(!enabled || scope==='global') ? 'Edition désactivée' : 'Ajouter au plan'}`}
                      disabled={!enabled || scope==='global'}
                    >
                      <span className="text-xs font-semibold">{tooth}</span>
                    </button>
                    <div className="flex flex-wrap gap-1 justify-center min-h-5">
                      {(grouped.adult.get(tooth) || []).map((p) => (
                        <span key={p.id} className="relative">
                          <Badge style={{ backgroundColor: planColors[p.treatment_type] || '#ced4da' }}>
                            {abbrev(p.treatment_type)}
                          </Badge>
                          <button className="absolute -top-2 -right-2" onClick={() => handleDelete(p.id)} title="Supprimer">
                            <X className="w-3 h-3 text-destructive" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Child dental schema displayed below adult schema */}
            <div>
              <div className="mb-2 flex justify-between text-xs text-muted-foreground">
                <span>DROITE</span>
                <span>ENFANT</span>
                <span>GAUCHE</span>
              </div>
              <div className={`grid ${scope === 'global' ? 'opacity-60' : ''}`} style={{ gridTemplateColumns: `repeat(10, minmax(2rem, 3rem))`, gap: '0.5rem' }}>
                {FDI_DECIDUOUS.map((tooth, idx, arr) => (
                  <div key={tooth} className="flex flex-col items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openAdd(tooth)}
                      className={`w-10 h-10 rounded border ${(!enabled || scope==='global') ? 'bg-muted/50 cursor-not-allowed' : 'bg-background hover:bg-muted'} transition-colors flex items-center justify-center`}
                      title={`Dent ${tooth} - ${(!enabled || scope==='global') ? 'Edition désactivée' : 'Ajouter au plan'}`}
                      disabled={!enabled || scope==='global'}
                    >
                      <span className="text-xs font-semibold">{tooth}</span>
                    </button>
                    <div className="flex flex-wrap gap-1 justify-center min-h-5">
                      {(grouped.child.get(tooth) || []).map((p) => (
                        <span key={p.id} className="relative">
                          <Badge style={{ backgroundColor: planColors[p.treatment_type] || '#ced4da' }}>
                            {abbrev(p.treatment_type)}
                          </Badge>
                          <button className="absolute -top-2 -right-2" onClick={() => handleDelete(p.id)} title="Supprimer">
                            <X className="w-3 h-3 text-destructive" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Liste des traitements ajoutés - même format que la partie médicale */}
        <div className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Traitements ajoutés au plan</CardTitle>
              <CardDescription>Liste de tous les traitements prévus pour ce patient</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {planned.length === 0 ? (
                  <p className="text-muted-foreground">Aucun traitement prévu pour ce patient.</p>
                ) : (
                  planned.map((treatment) => (
                    <div key={treatment.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <p className="font-medium text-foreground">
                          {treatment.treatment_type}
                          {treatment.tooth_number && treatment.tooth_number !== 1 ?
                            (treatment.tooth_number >= 51 && treatment.tooth_number <= 99 ? ` • Dent enfant ${treatment.tooth_number}` :
                             treatment.tooth_number >= 11 && treatment.tooth_number <= 48 ? ` • Dent ${treatment.tooth_number}` : ` • Dent ${treatment.tooth_number}`)
                            : ""}
                          {treatment.tooth_number === 1 ? " • Plan global" : ""}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {treatment.treatment_date ? new Date(treatment.treatment_date).toLocaleDateString('fr-FR') : "Date non définie"}
                          {treatment.notes ? ` • ${treatment.notes.replace(/^\[PLAN\] /, '').replace(/^\[GLOBAL-PLAN\] /, '')}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="destructive" size="icon">
                              <X className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Supprimer ce traitement ?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Cette action est irréversible et retirera définitivement le traitement du plan.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Annuler</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDelete(treatment.id)}>Supprimer</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Ajouter au plan - Dent {selectedTooth}</DialogTitle>
              <DialogDescription>Définissez l'acte prévu pour cette dent</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-2">
                <Label>Type de soin</Label>
                <Select value={type} onValueChange={(v) => setType(v as PlanType)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner" />
                  </SelectTrigger>
                  <SelectContent className="max-h-[420px] overflow-auto">
                    {PLAN_GROUPS.map((group) => (
                      <div key={group.title}>
                        <div className="px-2 py-1 text-xs font-semibold text-muted-foreground">
                          {group.title}
                        </div>
                        {group.items.map((t) => (
                          <SelectItem key={t} value={t}>{t}</SelectItem>
                        ))}
                      </div>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Date prévue</Label>
                <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea placeholder="Détails / surfaces (M, D, O...)" value={notes} onChange={(e) => setNotes(e.target.value)} />
              </div>
              <Button type="submit" className="w-full">Ajouter au plan</Button>
            </form>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
