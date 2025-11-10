import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useMemo, useState } from "react";
import { OcclusiveView } from "./OcclusiveView";
import { ToothDiagnosis } from "@/types/dental";

interface Treatment {
  id: string;
  tooth_number: number;
  treatment_type: string;
  treatment_date: string;
  price?: number;
  amount_paid: number;
  status: 'pending' | 'completed' | 'paid';
}

interface DentalChartWithTableProps {
  treatments: Treatment[];
  onToothClick?: (toothNumber: number) => void;
  selectedTeeth?: number[];
  globalLabel?: string; // Nom de traitement global à afficher (optionnel)
  disableInteractions?: boolean; // Désactiver sélection/animations (ex: traitement global)
  hideDetails?: boolean; // Cacher le tableau de droite (ex: pendant l'ouverture de la modale)
}

// Configuration des dents avec leurs positions et propriétés (vue du patient)

const TEETH_CONFIG = {
  // MAXILLAIRE (HAUT - Adulte)
  // De droite à gauche (vue patient) : 18 → 28
  upperRight: [18, 17, 16, 15, 14, 13, 12, 11],
  upperLeft: [21, 22, 23, 24, 25, 26, 27, 28],

  // MANDIBULAIRE (BAS - Adulte)
  // De droite à gauche (vue patient) : 48 → 38
  lowerRight: [48, 47, 46, 45, 44, 43, 42, 41],
  lowerLeft: [31, 32, 33, 34, 35, 36, 37, 38],

  // DENTITION TEMPORAIRE (LAIT)
  // MAXILLAIRE (HAUT - Enfant)
  // De droite à gauche (vue patient) : 55 → 65
  upperRightBaby: [55, 54, 53, 52, 51],
  upperLeftBaby: [61, 62, 63, 64, 65],

  // MANDIBULAIRE (BAS - Enfant)
  // De droite à gauche (vue patient) : 85 → 75
  lowerRightBaby: [85, 84, 83, 82, 81],
  lowerLeftBaby: [71, 72, 73, 74, 75]
};

export function DentalChartWithTable({ treatments, onToothClick, selectedTeeth: selectedTeethProp, globalLabel, disableInteractions, hideDetails }: DentalChartWithTableProps): JSX.Element {
  // Grouper les traitements par numéro de dent
  const treatmentsByTooth = treatments.reduce((acc, treatment) => {
    if (!acc[treatment.tooth_number]) {
      acc[treatment.tooth_number] = [];
    }
    acc[treatment.tooth_number].push(treatment);
    return acc;
  }, {} as Record<number, Treatment[]>);

  // Fonction pour déterminer si une dent a un traitement
  const hasTreatment = (toothNumber: number) => {
    return !!treatmentsByTooth[toothNumber];
  };

  // Fonction pour déterminer si une dent est manquante
  const isToothMissing = (toothNumber: number) => {
    return treatments.some(t => 
      t.tooth_number === toothNumber && 
      t.treatment_type === 'Extraction simple' && 
      t.status === 'completed'
    );
  };

    // Fonction pour déterminer si une dent est une dent de lait
  const isBabyTooth = (toothNumber: number) => {
    return (
      (TEETH_CONFIG.upperRightBaby as readonly number[]).includes(toothNumber) ||
      (TEETH_CONFIG.upperLeftBaby as readonly number[]).includes(toothNumber) ||
      (TEETH_CONFIG.lowerRightBaby as readonly number[]).includes(toothNumber) ||
      (TEETH_CONFIG.lowerLeftBaby as readonly number[]).includes(toothNumber)
    );
  };

  const [selectedTeeth, setSelectedTeeth] = useState<number[]>([]);
  const [greyTeeth, setGreyTeeth] = useState<number[]>([]);
  const [isMultiSelect, setIsMultiSelect] = useState(false);
  // Absences marquées manuellement (clic droit depuis la vue occlusale)
  const [manualAbsent, setManualAbsent] = useState<string[]>([]);

  // Fonction pour rendre une seule dent
  const handleToothClick = (toothNumber: number, event: React.MouseEvent) => {
    if (event.type === 'contextmenu') {
      event.preventDefault(); // Empêcher le menu contextuel du navigateur
      setGreyTeeth(prev => 
        prev.includes(toothNumber)
          ? prev.filter(num => num !== toothNumber)
          : [...prev, toothNumber]
      );
      return;
    }
    
    // Clic gauche - sélection normale ou multiple
    if (isMultiSelect) {
      setSelectedTeeth(prev => 
        prev.includes(toothNumber)
          ? prev.filter(num => num !== toothNumber)
          : [...prev, toothNumber]
      );
    } else {
      // Mode sélection unique
      if (onToothClick) {
        onToothClick(toothNumber);
      }
      setSelectedTeeth(prev => 
        prev.includes(toothNumber) ? [] : [toothNumber]
      );
    }
  };

  const renderTooth = (toothNumber: number) => {
    const hasTreat = hasTreatment(toothNumber);
    const isMissing = isToothMissing(toothNumber);
    const isBaby = isBabyTooth(toothNumber);
    const isSelected = selectedTeeth.includes(toothNumber);
    const isGrey = greyTeeth.includes(toothNumber);
    
    return (
      <div 
        key={toothNumber}
        className={cn(
          "relative flex items-center justify-center w-7 h-7 rounded border-2 cursor-pointer transition-colors",
          isGrey
            ? "bg-gray-400 text-white border-gray-500"
            : isSelected 
              ? "bg-blue-500 text-white border-blue-600" 
              : isBaby
                ? "bg-blue-50 border-blue-200"
                : hasTreat
                  ? "bg-blue-100 border-blue-300"
                  : "bg-white border-gray-300 hover:bg-gray-100",
          isBaby && !isGrey && "text-blue-700",
          isMissing && "opacity-50"
        )}
        onClick={(e) => handleToothClick(toothNumber, e)}
        onContextMenu={(e) => {
          e.preventDefault();
          handleToothClick(toothNumber, e);
        }}
      >
        <span className={cn(
          'text-xs font-medium z-10',
          isGrey ? 'text-white' : isBaby ? 'text-blue-700' : 'text-gray-700'
        )}>
          {toothNumber}
        </span>
        
        {isMissing && (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-red-600 font-bold text-sm">X</span>
          </div>
        )}
        
        {hasTreat && !isMissing && !isBaby && !isGrey && (
          <div className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-blue-500 border border-white"></div>
        )}
      </div>
    );
  };


  // Convertir les traitements en diagnoses pour OcclusiveView
  const convertToDiagnoses = (): ToothDiagnosis[] => {
    return treatments.map((t, idx) => ({
      id: t.id || `temp-${idx}`,
      toothNumber: t.tooth_number.toString(),
      toothType: 'permanent',
      position: 'standard',
      diagnosis: t.status === 'completed' ? 'Traité' : 'En cours',
      treatments: [t.treatment_type],
      duration: 30,
      priority: 'medium' as const,
      cost: t.price || 0,
      date: t.treatment_date,
    }));
  };

  const diagnoses = convertToDiagnoses();
  const absentTeethList = treatments
    .filter(t => t.treatment_type === 'Extraction simple' && t.status === 'completed')
    .map(t => t.tooth_number.toString());
  // Fusionner les extractions enregistrées et les absences marquées manuellement
  const combinedAbsentTeeth = Array.from(new Set([...(absentTeethList || []), ...manualAbsent]));

  // Calculer les traitements globaux persistés (dent N -> tooth_number === 0)
  const allGlobalTreatments = useMemo(() => {
    return Array.from(new Set(
      treatments
        .filter(t => t.tooth_number === 0 && !!t.treatment_type)
        .map(t => t.treatment_type)
    ));
  }, [treatments]);

  // Séparer animations et interactions
  const disableInteractionsCompletely = Boolean(disableInteractions);
  // Masquer les animations bleues SEULEMENT en mode "Appliquer à toutes les dents"
  const hideBlueHighlights = Boolean(disableInteractions);

  const displayRows = useMemo(() => {
    let rows = [...treatments];
    let aggregatedRows: Treatment[] = [];
    
    // Traiter uniquement les types qui ont une ligne globale persistée
    allGlobalTreatments.forEach(treatmentType => {
      const matchingTreatments = rows.filter(r => {
        // regrouper par correspondance stricte du type
        return r.treatment_type === treatmentType;
      });
      if (matchingTreatments.length > 0) {
        // Créer une ligne agrégée pour ce type de traitement
        const priceSum = matchingTreatments.reduce((s, r) => s + Number(r.price ?? 0), 0);
        const paidSum = matchingTreatments.reduce((s, r) => s + Number(r.amount_paid ?? 0), 0);
        const remaining = priceSum - paidSum;
        const mostRecent = matchingTreatments[0];
        
        const globalRow: Treatment = {
          id: `global-${treatmentType}-${mostRecent.id}`,
          tooth_number: 0, // Sera affiché comme "N"
          treatment_type: treatmentType,
          treatment_date: mostRecent.treatment_date,
          price: priceSum,
          amount_paid: paidSum,
          status: remaining <= 0 ? 'paid' : (mostRecent.status || 'pending'),
        } as Treatment;
        
        aggregatedRows.push(globalRow);
        // Retirer les traitements individuels de ce type avec la même logique de correspondance
        rows = rows.filter(r => {
          if (treatmentType === 'Blanchiment par gouttières') {
            return r.treatment_type !== 'Blanchiment par gouttières';
          } else if (treatmentType === 'Blanchiment') {
            return r.treatment_type !== 'Blanchiment';
          } else if (treatmentType === 'Bridge zircone') {
            return r.treatment_type !== 'Bridge zircone';
          } else if (treatmentType === 'Bridge') {
            return r.treatment_type !== 'Bridge';
          } else {
            return !r.treatment_type.includes(treatmentType);
          }
        });
      }
    });
    
    // Ajouter les lignes agrégées au début + les autres traitements
    return [...aggregatedRows, ...rows];
  }, [treatments, allGlobalTreatments]);


  return (
    <div className="w-full bg-white rounded-lg border border-gray-200">
      <div className="p-4 border-b border-gray-200">
        <div className="flex flex-col space-y-2 sm:flex-row sm:justify-between sm:items-center">
          <div>
            <h3 className="text-lg font-semibold text-gray-800">Plan de traitement dentaire</h3>
            <p className="text-sm text-gray-500">Vue d'ensemble de la dentition du patient</p>
          </div>
          <div className="flex flex-wrap gap-4 text-xs sm:text-sm">
            <div className="flex items-center">
              <div className="w-3 h-3 rounded-full bg-white border-2 border-gray-300 mr-2"></div>
              <span className="text-gray-600">Dent définitive</span>
            </div>
            <div className="flex items-center">
              <div className="w-3 h-3 rounded-sm bg-blue-50 border border-blue-200 mr-2"></div>
              <span className="text-gray-600">Dent de lait</span>
            </div>
            <div className="flex items-center">
              <div className="w-3 h-3 rounded-full bg-blue-500 mr-2"></div>
              <span className="text-gray-600">Traitement</span>
            </div>
          </div>
        </div>
      </div>
      <div className="p-4">
        {/* Mise en page côte à côte : Plan dentaire à gauche, tableau à droite */}
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Plan dentaire - Vue occlusale vectorielle (partie gauche, plus large) */}
          <div className={cn("flex-1", hideDetails ? "lg:w-full" : "lg:w-2/3")}> 
            <div className="bg-white rounded-lg p-4 border border-gray-100 relative">
              <OcclusiveView
                diagnoses={hideBlueHighlights ? [] : diagnoses}
                absentTeeth={combinedAbsentTeeth}
                selectedTeeth={hideBlueHighlights ? [] : (selectedTeethProp ?? selectedTeeth).map(n => n.toString())}
                onToothSelect={disableInteractionsCompletely ? undefined : (tooth) => {
                  // Propager au parent pour gérer l'ouverture du formulaire
                  onToothClick?.(parseInt(tooth, 10));
                }}
                onToothRightClick={disableInteractionsCompletely ? undefined : (tooth) => {
                  setManualAbsent(prev => prev.includes(tooth) ? prev.filter(t => t !== tooth) : [...prev, tooth]);
                }}
                showBabyTeeth={true}
                globalLabel={globalLabel}
                globalLabels={allGlobalTreatments}
              />
            </div>
          </div>

          {/* Tableau des traitements (partie droite) */}
          {!hideDetails && (
            <div className="flex-1 lg:w-1/3">
              <h3 className="text-lg font-semibold mb-3 text-blue-800">Détail des traitements</h3>
              <div className="border rounded-md overflow-hidden max-h-[600px] overflow-y-auto">
              <Table>
                <TableHeader className="bg-blue-50">
                  <TableRow>
                    <TableHead className="w-[80px]">Dent</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Nature des opérations</TableHead>
                    <TableHead className="text-right">Prix convenu</TableHead>
                    <TableHead className="text-right">Reçus</TableHead>
                    <TableHead className="text-right">À recevoir</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {displayRows.length > 0 ? (
                    displayRows.map((treatment) => {
                      const remaining = Math.max(0, Number(treatment.price ?? 0));
                      const paid = Math.max(0, Number(treatment.amount_paid ?? 0));
                      const total = remaining + paid;
                      const paidDisplay = (treatment.status === 'paid' && total > 0)
                        ? total
                        : paid;
                      const toReceive = Math.max(0, total - paidDisplay);
                      return (
                        <TableRow key={treatment.id}>
                          <TableCell className="font-medium">{treatment.tooth_number === 0 ? 'N' : treatment.tooth_number}</TableCell>
                          <TableCell>
                            {treatment.treatment_date ? new Date(treatment.treatment_date).toLocaleDateString() : "—"}
                          </TableCell>
                          <TableCell>{treatment.treatment_type}</TableCell>
                          <TableCell className="text-right">{total.toFixed(2)} €</TableCell>
                          <TableCell className="text-right">{paidDisplay.toFixed(2)} €</TableCell>
                          <TableCell className="text-right">{toReceive.toFixed(2)} €</TableCell>
                        </TableRow>
                      );
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-4 text-gray-500">
                        Aucun traitement enregistré
                      </TableCell>
                    </TableRow>
                  )}
                  {displayRows.length > 0 && (
                    <TableRow className="bg-gray-50 font-semibold">
                      <TableCell colSpan={3} className="text-right">TOTAL</TableCell>
                      <TableCell className="text-right">
                        {displayRows.reduce((sum, t) => {
                          const remaining = Math.max(0, Number(t.price ?? 0));
                          const paid = Math.max(0, Number(t.amount_paid ?? 0));
                          return sum + remaining + paid;
                        }, 0).toFixed(2)} €
                      </TableCell>
                      <TableCell className="text-right">
                        {displayRows.reduce((sum, t) => {
                          const remaining = Math.max(0, Number(t.price ?? 0));
                          const paid = Math.max(0, Number(t.amount_paid ?? 0));
                          const total = remaining + paid;
                          const paidDisplay = (t.status === 'paid' && total > 0) ? total : paid;
                          return sum + paidDisplay;
                        }, 0).toFixed(2)} €
                      </TableCell>
                      <TableCell className="text-right">
                        {displayRows.reduce((sum, t) => {
                          const remaining = Math.max(0, Number(t.price ?? 0));
                          const paid = Math.max(0, Number(t.amount_paid ?? 0));
                          const total = remaining + paid;
                          const paidDisplay = (t.status === 'paid' && total > 0) ? total : paid;
                          const toReceive = Math.max(0, total - paidDisplay);
                          return sum + toReceive;
                        }, 0).toFixed(2)} €
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
