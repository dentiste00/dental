import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useState } from "react";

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

export function DentalChartWithTable({ treatments, onToothClick }: DentalChartWithTableProps): JSX.Element {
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

  // Fonction pour rendre une rangée de dents
  const renderTeethRow = (teeth: readonly number[], className = '') => {
    return (
      <div className={cn('flex', className)}>
        {teeth.map((toothNumber) => renderTooth(toothNumber))}
      </div>
    );
  };

  // Fonction pour rendre une rangée de dents centrée
  const renderCenteredTeeth = (
    leftTeeth: readonly number[], 
    centerTeeth: readonly number[], 
    rightTeeth: readonly number[], 
    className = ''
  ) => {
    return (
      <div className={cn('flex justify-center items-center', className)}>
        <div className="flex">
          {leftTeeth.map((toothNumber) => renderTooth(toothNumber))}
        </div>
        <div className="flex mx-2">
          {centerTeeth.map((toothNumber) => renderTooth(toothNumber))}
        </div>
        <div className="flex">
          {rightTeeth.map((toothNumber) => renderTooth(toothNumber))}
        </div>
      </div>
    );
  };

  // Fonction pour rendre le plan dentaire
  const renderDentalChart = () => {
    return (
      <div className="w-full max-w-3xl mx-auto">
        {/* En-tête */}
        <div className="text-center mb-2">
          <h3 className="text-sm font-semibold text-blue-800">MAXILLAIRE (HAUT)</h3>
        </div>
        
        {/* Dents définitives supérieures */}
        <div className="flex justify-center">
          <div className="w-full">
            <div className="flex justify-between items-center mb-1 px-2">
              <span className="text-xs text-gray-500">DROITE</span>
              <span className="text-xs text-gray-500">GAUCHE</span>
            </div>
            <div className="flex justify-center">
              <div className="flex space-x-1">
                {renderTeethRow([...TEETH_CONFIG.upperRight])}
                {renderTeethRow(TEETH_CONFIG.upperLeft, 'ml-4')}
              </div>
            </div>
          </div>
        </div>
        
        {/* Dents de lait supérieures */}
        <div className="flex justify-center my-1">
          <div className="w-1/2 border-t-2 border-blue-100 pt-2">
            <div className="flex justify-center">
              <div className="flex space-x-1">
                {renderTeethRow([...TEETH_CONFIG.upperRightBaby])}
                {renderTeethRow(TEETH_CONFIG.upperLeftBaby, 'ml-1')}
              </div>
            </div>
          </div>
        </div>
        
        {/* Ligne de séparation */}
        <div className="h-px bg-gray-200 my-2 w-full"></div>
        
        {/* Dents de lait inférieures */}
        <div className="flex justify-center my-1">
          <div className="w-1/2 border-b-2 border-blue-100 pb-2">
            <div className="flex justify-center">
              <div className="flex space-x-1">
                {renderTeethRow([...TEETH_CONFIG.lowerRightBaby])}
                {renderTeethRow(TEETH_CONFIG.lowerLeftBaby, 'ml-1')}
              </div>
            </div>
          </div>
        </div>
        
        {/* Dents définitives inférieures */}
        <div className="flex justify-center mt-1">
          <div className="w-full">
            <div className="flex justify-between items-center mt-1 px-2">
              <span className="text-xs text-gray-500">GAUCHE</span>
              <span className="text-xs text-gray-500">DROITE</span>
            </div>
            <div className="flex justify-center">
              <div className="flex space-x-1">
                {renderTeethRow([...TEETH_CONFIG.lowerRight])}
                {renderTeethRow(TEETH_CONFIG.lowerLeft, 'ml-4')}
              </div>
            </div>
          </div>
        </div>
        
        {/* Pied de page */}
        <div className="text-center mt-2">
          <h3 className="text-sm font-semibold text-blue-800">MANDIBULAIRE (BAS)</h3>
        </div>
      </div>
    );
  };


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
        {/* Plan dentaire */}
        <div className="bg-white rounded-lg p-4">
          {renderDentalChart()}
        </div>

        {/* Tableau des traitements */}
        <div className="mt-6">
          <h3 className="text-lg font-semibold mb-3 text-blue-800">Détail des traitements</h3>
          <div className="border rounded-md overflow-hidden">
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
                {treatments.length > 0 ? (
                  treatments.map((treatment) => (
                    <TableRow key={treatment.id}>
                      <TableCell className="font-medium">{treatment.tooth_number}</TableCell>
                      <TableCell>
                        {treatment.treatment_date ? new Date(treatment.treatment_date).toLocaleDateString() : "—"}
                      </TableCell>
                      <TableCell>{treatment.treatment_type}</TableCell>
                      <TableCell className="text-right">{(Number(treatment.price ?? 0)).toFixed(2)} €</TableCell>
                      <TableCell className="text-right">
                        {(Number(treatment.amount_paid ?? 0)).toFixed(2)} €
                      </TableCell>
                      <TableCell className="text-right">
                        {(Number(treatment.price ?? 0) - Number(treatment.amount_paid ?? 0)).toFixed(2)} €
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-4 text-gray-500">
                      Aucun traitement enregistré
                    </TableCell>
                  </TableRow>
                )}
                {treatments.length > 0 && (
                  <TableRow className="bg-gray-50 font-semibold">
                    <TableCell colSpan={3} className="text-right">TOTAL</TableCell>
                    <TableCell className="text-right">
                      {treatments.reduce((sum, t) => sum + Number(t.price ?? 0), 0).toFixed(2)} €
                    </TableCell>
                    <TableCell className="text-right">
                      {treatments.reduce((sum, t) => sum + Number(t.amount_paid ?? 0), 0).toFixed(2)} €
                    </TableCell>
                    <TableCell className="text-right">
                      {treatments.reduce((sum, t) => sum + (Number(t.price ?? 0) - Number(t.amount_paid ?? 0)), 0).toFixed(2)} €
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    </div>
  );
};
