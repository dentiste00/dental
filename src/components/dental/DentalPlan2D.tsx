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

// Dents définitives (adultes) - Vue du patient (de gauche à droite)
const FDI_PERMANENT: number[] = [
  // Maxillaire (haut) - De la 18 à la 11 (de gauche à droite)
  18,17,16,15,14,13,12,11,
  // Mandibule (bas) - De la 48 à la 41 (de gauche à droite)
  48,47,46,45,44,43,42,41
];

// Dents temporaires (enfant) - Vue du patient (de gauche à droite)
const FDI_DECIDUOUS: number[] = [
  // Maxillaire (haut) - De la 55 à la 51 (de gauche à droite)
  55,54,53,52,51,
  // Mandibule (bas) - De la 85 à la 81 (de gauche à droite)
  85,84,83,82,81
];

// Mappage des dents de lait vers les dents définitives
const DECIDUOUS_TO_PERMANENT: Record<number, number> = {
  // Maxillaire droit (55-51) → (18-11)
  55: 18, 54: 17, 53: 16, 52: 15, 51: 11,
  // Maxillaire gauche (61-65) → (21-25)
  61: 21, 62: 22, 63: 23, 64: 24, 65: 25,
  // Mandibule droite (85-81) → (48-41)
  85: 48, 84: 47, 83: 46, 82: 45, 81: 41,
  // Mandibule gauche (71-75) → (31-35)
  71: 31, 72: 32, 73: 33, 74: 34, 75: 35
};

export function DentalPlan2D({ patientId, planned, onChanged, patientType = 'adult' }: DentalPlan2DProps) {
  const isChild = patientType === 'child';
  const teethNumbers = isChild ? FDI_DECIDUOUS : FDI_PERMANENT;
  const [enabled, setEnabled] = useState(true); // Start with editing enabled by default
  const [scope, setScope] = useState<'tooth' | 'global'>('tooth');
  const [selectedTooth, setSelectedTooth] = useState<number | undefined>(undefined);
  const [type, setType] = useState<PlanType | undefined>(undefined);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState("");
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  // Fetch patient type if not provided (still needed for other logic)
  const [patientTypeState, setPatientTypeState] = useState<'adult' | 'child'>(patientType);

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

  // Fonction pour déterminer le type de dent en fonction du numéro FDI
  const getToothType = (toothNumber: number) => {
    // Pour les dents de lait, on utilise la dent définitive correspondante pour la logique
    const toothToCheck = isChild && toothNumber in DECIDUOUS_TO_PERMANENT 
      ? DECIDUOUS_TO_PERMANENT[toothNumber as keyof typeof DECIDUOUS_TO_PERMANENT] 
      : toothNumber;
      
    const lastDigit = toothToCheck % 10;
    
    if (isChild) {
      // Logique pour les dents de lait
      if ([1, 2].includes(lastDigit)) return 'Incisive de lait';
      if (lastDigit === 3) return 'Canine de lait';
      if ([4, 5, 6, 7, 8].includes(lastDigit)) return 'Molaire de lait';
    } else {
      // Logique pour les dents définitives
      if ([1, 2].includes(lastDigit)) return 'Incisive';
      if (lastDigit === 3) return 'Canine';
      if ([4, 5].includes(lastDigit)) return 'Prémolaire';
      if ([6, 7, 8].includes(lastDigit)) return 'Molaire';
    }
    
    return 'Autre';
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

  // Dernier plan global (par date)
  const latestGlobalPlan = useMemo(() => {
    if (!globalPlans || globalPlans.length === 0) return null;
    const sorted = [...globalPlans].sort((a, b) => {
      const da = a.treatment_date ? new Date(a.treatment_date).getTime() : 0;
      const db = b.treatment_date ? new Date(b.treatment_date).getTime() : 0;
      return db - da;
    });
    return sorted[0];
  }, [globalPlans]);

  const grouped = useMemo(() => {
    const adultMap = new Map<number, PlanItem[]>();
    const childMap = new Map<number, PlanItem[]>();

    planned.forEach((p: PlanItem) => {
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

  // ---- Helpers: positions en arc pour l'affichage 2D ----
  const degreesToRadians = (deg: number) => (deg * Math.PI) / 180;

  /**
   * Calcule des positions sur un arc (semi-cercle) pour n éléments
   * - startDeg, endDeg en degrés (ex: -80 à 80)
   * - radius en pixels
   * - invertY pour inverser la courbure (arc du bas)
   */
  const computeArc = (count: number, options?: { startDeg?: number; endDeg?: number; radius?: number; invertY?: boolean }) => {
    const startDeg = options?.startDeg ?? -80;
    const endDeg = options?.endDeg ?? 80;
    const radius = options?.radius ?? 180;
    const invertY = options?.invertY ?? false;
    if (count <= 1) return [{ x: 0, y: 0, angle: 0 }];
    const res: { x: number; y: number; angle: number }[] = [];
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const deg = startDeg + (endDeg - startDeg) * t;
      const rad = degreesToRadians(deg);
      const x = Math.cos(rad) * radius;
      const yBase = Math.sin(rad) * radius;
      const y = invertY ? -yBase : yBase;
      res.push({ x, y, angle: deg });
    }
    return res;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((scope === 'tooth' && !selectedTooth) || !type) {
      toast({ variant: "destructive", title: "Données manquantes", description: "Sélectionnez une dent et un type" });
      return;
    }

    const dataToInsert = {
      patient_id: patientId,
      tooth_number: scope === 'global' ? 1 : selectedTooth as number,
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

  // Fonction pour obtenir le nom complet d'une dent
  const getToothName = (toothNumber: number) => {
    const lastDigit = toothNumber % 10;
    const quadrant = Math.floor(toothNumber / 10);
    
    let position = '';
    if (quadrant === 1 || quadrant === 2) {
      position = 'supérieure';
    } else {
      position = 'inférieure';
    }
    
    let side = '';
    if (quadrant === 1 || quadrant === 4) {
      side = 'droite';
    } else {
      side = 'gauche';
    }
    
    // Pour les dents de lait, on précise qu'il s'agit d'une dent de lait
    const isDeciduous = toothNumber >= 51 && toothNumber <= 85;
    const milkToothSuffix = isDeciduous ? ' de lait' : '';
    
    return `${getToothType(toothNumber)}${milkToothSuffix} ${position} ${side}`;
  };

  const renderTeeth = () => {
    const renderTooth = (toothNumber: number) => {
      const isDeciduous = toothNumber >= 51 && toothNumber <= 85;
      const permanentTooth = isDeciduous ? DECIDUOUS_TO_PERMANENT[toothNumber as keyof typeof DECIDUOUS_TO_PERMANENT] : null;
      
      // Obtenir les traitements pour cette dent
      const treatments = isChild 
        ? [...(grouped.child.get(toothNumber) || [])]
        : [...(grouped.adult.get(toothNumber) || [])];
      
      // Si c'est une dent de lait, on ajoute aussi les traitements de la dent définitive correspondante
      if (isDeciduous && permanentTooth) {
        const permanentTreatments = grouped.adult.get(permanentTooth) || [];
        treatments.push(...permanentTreatments);
      }
      
      return (
        <div key={toothNumber} className="flex flex-col items-center">
          <div className="text-xs font-medium mb-1">
            {toothNumber}
            {isDeciduous && permanentTooth && (
              <span className="text-xs text-gray-500 ml-1">
                ({permanentTooth})
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => openAdd(toothNumber)}
            className={`w-10 h-10 rounded border ${
              (!enabled || scope === 'global') 
                ? 'bg-muted/50 cursor-not-allowed' 
                : 'bg-background hover:bg-muted'
            } transition-colors flex items-center justify-center`}
            title={`${getToothName(toothNumber)} - ${
              (!enabled || scope === 'global') 
                ? 'Édition désactivée' 
                : 'Ajouter au plan'
            }`}
            disabled={!enabled || scope === 'global'}
          >
            <span className="text-xs font-semibold">{toothNumber}</span>
          </button>
          <div className="flex flex-wrap gap-1 justify-center min-h-5">
            {treatments.map((p) => (
              <span key={p.id} className="relative">
                <Badge 
                  style={{ 
                    backgroundColor: planColors[p.treatment_type] || '#ced4da',
                    opacity: isDeciduous && p.tooth_number === permanentTooth ? 0.7 : 1
                  }}
                  title={`${p.treatment_type} (${p.notes || 'sans note'})`}
                >
                  {abbrev(p.treatment_type)}
                </Badge>
                <button 
                  className="absolute -top-2 -right-2" 
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(p.id);
                  }} 
                  title="Supprimer"
                >
                  <X className="w-3 h-3 text-destructive" />
                </button>
              </span>
            ))}
          </div>
        </div>
      );
    };
    
    // Séparer les dents du haut (maxillaire) et du bas (mandibule)
    const upperTeeth = teethNumbers.filter(num => 
      isChild 
        ? num >= 51 && num <= 65  // Dents de lait du haut (51-55 droite, 61-65 gauche)
        : (num >= 11 && num <= 18) || (num >= 21 && num <= 28)  // Dents adultes du haut
    );
    
    const lowerTeeth = teethNumbers.filter(num => 
      isChild
        ? (num >= 71 && num <= 75) || (num >= 81 && num <= 85)  // Dents de lait du bas
        : (num >= 31 && num <= 38) || (num >= 41 && num <= 48)  // Dents adultes du bas
    );
    
    return (
      <div className="relative flex flex-col gap-4 max-w-4xl mx-auto">
        {latestGlobalPlan?.treatment_type && (
          <div className="absolute left-2 top-2 z-10">
            <Badge variant="secondary" className="text-xs">
              {latestGlobalPlan.treatment_type}
            </Badge>
          </div>
        )}
        {/* En-tête Maxillaire */}
        <div className="text-center">
          <h3 className="text-sm font-semibold text-blue-800">MAXILLAIRE (HAUT)</h3>
        </div>
        
        {/* Dents du haut - Maxillaire (arc) */}
        <div className="relative mx-auto" style={{ width: 480, height: 220 }}>
          {computeArc(upperTeeth.length, { startDeg: -85, endDeg: 85, radius: 180, invertY: false }).map((p, idx) => {
            const toothNumber = upperTeeth[idx];
            return (
              <div
                key={toothNumber}
                style={{
                  position: 'absolute',
                  left: 240 + p.x - 20, // centre (240) - moitié du bouton (~40px)
                  top: 110 - p.y - 20,  // centre vertical (110) - y - moitié
                }}
              >
                {renderTooth(toothNumber)}
              </div>
            );
          })}
        </div>
        
        {/* Ligne de séparation */}
        <div className="h-px bg-gray-200 my-2 w-full"></div>
        
        {/* En-tête Mandibule */}
        <div className="text-center">
          <h3 className="text-sm font-semibold text-blue-800">MANDIBULAIRE (BAS)</h3>
        </div>
        
        {/* Dents du bas - Mandibule (arc inversé) */}
        <div className="relative mx-auto" style={{ width: 480, height: 220 }}>
          {computeArc(lowerTeeth.length, { startDeg: -85, endDeg: 85, radius: 170, invertY: true }).map((p, idx) => {
            const toothNumber = lowerTeeth[idx];
            return (
              <div
                key={toothNumber}
                style={{
                  position: 'absolute',
                  left: 240 + p.x - 20,
                  top: 110 - p.y - 20,
                }}
              >
                {renderTooth(toothNumber)}
              </div>
            );
          })}
        </div>
      </div>
    );
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle>Plan de traitement</CardTitle>
        <CardDescription>Gérez le plan de traitement dentaire du patient</CardDescription>
      </CardHeader>
      <CardContent>
        {renderTeeth()}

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
