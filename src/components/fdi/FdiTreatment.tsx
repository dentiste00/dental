import { useState, useEffect, useMemo } from 'react';
import { fetchJson } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { ToothChart } from './ToothChart';
import { DiagnosisForm } from './DiagnosisForm';
import { TreatmentPlanTable } from './TreatmentPlanTable';
import { type PatientType, ToothDiagnosis, Treatment, Priority } from '@/types/dental';
// import { Database } from '@/integrations/supabase/types';
import { ADULT_TEETH, CHILD_TEETH, getToothType, getToothPosition } from '@/utils/dentalData';
import { FileText, User } from 'lucide-react';
import { toast } from 'sonner';
import { getUniqueTreatments, TreatmentLegend } from './ToothChart';

interface FdiTreatmentProps {
  patientId: string;
  onDiagnosisUpdate?: () => void;
}

export const FdiTreatment = ({ patientId, onDiagnosisUpdate }: FdiTreatmentProps) => {
  const [patientType, setPatientType] = useState<PatientType>('adult');
  const [selectedTeeth, setSelectedTeeth] = useState<string[]>([]);
  const [diagnoses, setDiagnoses] = useState<ToothDiagnosis[]>([]);
  const [currentTooth, setCurrentTooth] = useState<string | null>(null);
  const [editingDiagnosis, setEditingDiagnosis] = useState<ToothDiagnosis | null>(null);
  const [absentTeeth, setAbsentTeeth] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showDiagnosisForm, setShowDiagnosisForm] = useState(false);
  const [isMultiSelectMode, setIsMultiSelectMode] = useState(false);

  const teeth = patientType === 'adult' ? ADULT_TEETH : CHILD_TEETH;

  // Helpers to order teeth inside each quadrant to match DentalPlan layout
  const orderQuadrant = (list: string[], prefixes: string[], ascending: boolean) => {
    const filtered = list.filter(t => prefixes.some(p => t.startsWith(p)));
    // map to {n: number, s: string} to sort on numeric value
    const withNum = filtered.map(s => ({ s, n: parseInt(s, 10) }));
    // For FDI, last digit drives the intra-quadrant order (1..8)
    withNum.sort((a, b) => {
      const da = a.n % 10;
      const db = b.n % 10;
      return ascending ? da - db : db - da;
    });
    return withNum.map(x => x.s);
  };

  // Charger les diagnostics au montage du composant (via API backend)
  useEffect(() => {
    const loadDiagnoses = async () => {
      try {
        setIsLoading(true);
        
        // Récupérer via l'API
        const data = await fetchJson<any[]>(`/api/fdi?patientId=${patientId}`);
        if (!data) return;

        const loadedDiagnoses: ToothDiagnosis[] = data.map(d => ({
          id: d.id,
          toothNumber: d.tooth_number,
          toothType: d.tooth_type,
          position: d.position,
          diagnosis: d.diagnosis,
          treatments: d.treatments as string[],
          duration: d.duration,
          priority: d.priority as Priority,
          cost: Number(d.cost),
          notes: d.notes || '',
          date: d.date || new Date().toISOString()
        }));

        setDiagnoses(loadedDiagnoses);
      } catch (error) {
        console.error('Erreur lors du chargement des diagnostics:', error);
        // Ne pas afficher de toast d'erreur au chargement pour éviter les faux positifs
      } finally {
        setIsLoading(false);
      }
    };

    loadDiagnoses();
  }, [patientId]);

  const handleToothSelect = (tooth: string, isRightClick?: boolean, isNewDiagnosis: boolean = false) => {
    if (isRightClick) {
      // Si la dent est déjà absente, la retirer de la liste
      if (absentTeeth.includes(tooth)) {
        setAbsentTeeth(prev => prev.filter(t => t !== tooth));
      } else {
        // Sinon, l'ajouter à la liste des dents absentes
        setAbsentTeeth(prev => [...prev, tooth]);
        // Retirer la dent de la sélection si elle y était
        setSelectedTeeth(prev => prev.filter(t => t !== tooth));
      }
    } else if (isNewDiagnosis) {
      // Ouvrir le formulaire de diagnostic pour un nouveau diagnostic
      setCurrentTooth(tooth);
      setSelectedTeeth([tooth]);
      setShowDiagnosisForm(true);
      setEditingDiagnosis(null);
    } else if (isMultiSelectMode) {
      // Mode multi-sélection : ajouter/retirer la dent de la sélection
      setSelectedTeeth(prev => 
        prev.includes(tooth) 
          ? prev.filter(t => t !== tooth)
          : [...prev, tooth]
      );
    } else {
      // Sélection normale : ouvrir le formulaire pour une dent
      setCurrentTooth(tooth);
      setShowDiagnosisForm(true);
      setSelectedTeeth([tooth]);
      setEditingDiagnosis(null);
    }
  };

  // Fonction pour activer/désactiver le mode multi-sélection
  const toggleMultiSelectMode = () => {
    setIsMultiSelectMode(!isMultiSelectMode);
    if (isMultiSelectMode) {
      // Désactiver le mode multi-sélection : vider la sélection
      setSelectedTeeth([]);
    }
  };

  // Gestionnaire de clic global pour désélectionner les dents
  useEffect(() => {
    const handleGlobalClick = (event: MouseEvent) => {
      // Vérifier si le clic est à l'extérieur des dents et boutons
      const target = event.target as HTMLElement;
      const isToothButton = target.closest('button[class*="w-10 h-10 rounded-full"]');
      const isMultiButton = target.closest('button[class*="text-orange-700"]') || target.closest('button[class*="bg-orange-600"]');
      const isGeneralButton = target.closest('button[class*="text-purple-700"]');
      const isDialogArea = target.closest('[role="dialog"]') || target.closest('.fixed.inset-0');
      const isCancelButton = target.closest('button[class*="text-orange-600"]');
      
      if (!isToothButton && !isMultiButton && !isGeneralButton && !isDialogArea && !isCancelButton && isMultiSelectMode) {
        setSelectedTeeth([]);
        setIsMultiSelectMode(false);
      }
    };

    document.addEventListener('click', handleGlobalClick);
    return () => {
      document.removeEventListener('click', handleGlobalClick);
    };
  }, [isMultiSelectMode]);

  // Désactiver le mode multi-sélection si toutes les dents sont désélectionnées
  useEffect(() => {
    if (isMultiSelectMode && selectedTeeth.length === 0) {
      // Garde le mode actif mais vide pour permettre la sélection
    }
  }, [selectedTeeth.length, isMultiSelectMode]);

  const handleEditDiagnosis = (diagnosis: ToothDiagnosis) => {
    setEditingDiagnosis(diagnosis);
    setCurrentTooth(diagnosis.toothNumber);
    // Ajouter la dent aux dents sélectionnées si ce n'est pas déjà fait
    setSelectedTeeth(prev => 
      prev.includes(diagnosis.toothNumber) ? prev : [...prev, diagnosis.toothNumber]
    );
  };

  const handleSaveDiagnosis = async (diagnosis: string, treatments: Treatment[], priority: Priority, notes: string) => {
    if (!currentTooth) return;
    
    try {
      // Traitement général (dent "N") ou multi-dents
      if (currentTooth === "N") {
        // Traitement général - créer un seul diagnostic avec dent "N"
        const newDiagnosis: Omit<ToothDiagnosis, 'id' | 'date'> = {
          toothNumber: "N",
          toothType: "Général",
          position: "Générale",
          diagnosis,
          treatments: treatments.map(t => t.name),
          duration: treatments.reduce((sum, t) => sum + t.duration, 0),
          priority,
          cost: treatments.reduce((sum, t) => sum + t.price, 0),
          notes: `${notes} ${selectedTeeth.length > 0 ? `(Dents concernées: ${selectedTeeth.join(', ')})` : '(Traitement général)'}`
        };

        const created = await fetchJson<any>(`/api/fdi`, {
          method: 'POST',
          body: JSON.stringify({
            patient_id: patientId,
            tooth_number: newDiagnosis.toothNumber,
            tooth_type: newDiagnosis.toothType,
            position: newDiagnosis.position,
            diagnosis: newDiagnosis.diagnosis,
            treatments: newDiagnosis.treatments,
            duration: newDiagnosis.duration,
            priority: newDiagnosis.priority,
            cost: newDiagnosis.cost,
            notes: newDiagnosis.notes
          })
        });

        const savedDiagnosis: ToothDiagnosis = {
          ...newDiagnosis,
          id: created.id,
          date: created.date || new Date().toISOString()
        };

        setDiagnoses(prev => [...prev, savedDiagnosis]);
        toast.success('Traitement général enregistré avec succès');
        
      } else if (currentTooth.startsWith("Multi-")) {
        // Traitement multi-dents - créer un diagnostic pour chaque dent sélectionnée
        const treatmentName = treatments.map(t => t.name).join(', ');
        const treatmentsByTooth = treatments.length > 0 ? treatments : [];
        
        for (const toothNumber of selectedTeeth) {
          const newDiagnosis: Omit<ToothDiagnosis, 'id' | 'date'> = {
            toothNumber: toothNumber,
            toothType: getToothType(toothNumber, patientType),
            position: getToothPosition(toothNumber),
            diagnosis,
            treatments: treatmentsByTooth.map(t => t.name),
            duration: treatmentsByTooth.reduce((sum, t) => sum + t.duration, 0),
            priority,
            cost: treatmentsByTooth.reduce((sum, t) => sum + t.price, 0),
            notes: `${notes} (Multi-dents: ${treatmentName})`
          };

          const created = await fetchJson<any>(`/api/fdi`, {
            method: 'POST',
            body: JSON.stringify({
              patient_id: patientId,
              tooth_number: newDiagnosis.toothNumber,
              tooth_type: newDiagnosis.toothType,
              position: newDiagnosis.position,
              diagnosis: newDiagnosis.diagnosis,
              treatments: newDiagnosis.treatments,
              duration: newDiagnosis.duration,
              priority: newDiagnosis.priority,
              cost: newDiagnosis.cost,
              notes: newDiagnosis.notes
            })
          });

          const savedDiagnosis: ToothDiagnosis = {
            ...newDiagnosis,
            id: created.id,
            date: created.date || new Date().toISOString()
          };

          setDiagnoses(prev => [...prev, savedDiagnosis]);
        }
        
        toast.success(`Traitement multi-dents appliqué à ${selectedTeeth.length} dents`);
        
      } else {
        // Traitement normal pour une dent spécifique
        const newDiagnosis: Omit<ToothDiagnosis, 'id' | 'date'> = {
          toothNumber: currentTooth,
          toothType: getToothType(currentTooth, patientType),
          position: getToothPosition(currentTooth),
          diagnosis,
          treatments: treatments.map(t => t.name),
          duration: treatments.reduce((sum, t) => sum + t.duration, 0),
          priority,
          cost: treatments.reduce((sum, t) => sum + t.price, 0),
          notes
        };

        if (editingDiagnosis) {
          // Mise à jour via API
          await fetchJson(`/api/fdi/${editingDiagnosis.id}`, {
            method: 'PUT',
            body: JSON.stringify({
              tooth_number: newDiagnosis.toothNumber,
              tooth_type: newDiagnosis.toothType,
              position: newDiagnosis.position,
              diagnosis: newDiagnosis.diagnosis,
              treatments: newDiagnosis.treatments,
              duration: newDiagnosis.duration,
              priority: newDiagnosis.priority,
              cost: newDiagnosis.cost,
              notes: newDiagnosis.notes,
              date: editingDiagnosis.date,
            })
          });

          const updatedDiagnosis: ToothDiagnosis = {
            ...newDiagnosis,
            id: editingDiagnosis.id,
            date: editingDiagnosis.date
          };

          setDiagnoses(prev => 
            prev.map(d => d.id === editingDiagnosis.id ? updatedDiagnosis : d)
          );
          
          toast.success('Diagnostic mis à jour avec succès');
        } else {
          // Création via API
          const created = await fetchJson<any>(`/api/fdi`, {
            method: 'POST',
            body: JSON.stringify({
              patient_id: patientId,
              tooth_number: newDiagnosis.toothNumber,
              tooth_type: newDiagnosis.toothType,
              position: newDiagnosis.position,
              diagnosis: newDiagnosis.diagnosis,
              treatments: newDiagnosis.treatments,
              duration: newDiagnosis.duration,
              priority: newDiagnosis.priority,
              cost: newDiagnosis.cost,
              notes: newDiagnosis.notes
            })
          });

          const savedDiagnosis: ToothDiagnosis = {
            ...newDiagnosis,
            id: created.id,
            date: created.date || new Date().toISOString()
          };

          setDiagnoses(prev => [...prev, savedDiagnosis]);
          toast.success('Diagnostic enregistré avec succès');
        }
      }

      // Réinitialiser les états
      setCurrentTooth(null);
      setEditingDiagnosis(null);
      setSelectedTeeth([]); // Réinitialiser la sélection après traitement multi-dents
      
      // Appeler la callback si elle existe
      if (onDiagnosisUpdate) onDiagnosisUpdate();
    } catch (error) {
      console.error('Erreur lors de la sauvegarde du diagnostic:', error);
      toast.error('Erreur lors de la sauvegarde du diagnostic');
    }
  };

  const handleDeleteDiagnosis = async (id: string) => {
    try {
      const response = await fetch(`/api/fdi/${id}`, { 
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      if (response.status === 404) {
        // Le diagnostic n'existe plus, le retirer quand même de la liste locale
        setDiagnoses(prev => prev.filter(d => d.id !== id));
        toast.info('Ce diagnostic a déjà été supprimé');
        if (onDiagnosisUpdate) onDiagnosisUpdate();
        return;
      }

      if (!response.ok) {
        throw new Error(`Erreur ${response.status}: ${response.statusText}`);
      }

      // Recharger les diagnostics depuis l'API pour être sûr d'être à jour
      const updatedDiagnoses = await fetchJson<any[]>(`/api/fdi?patientId=${patientId}`);
      setDiagnoses(updatedDiagnoses.map(d => ({
        id: d.id,
        toothNumber: d.tooth_number,
        toothType: d.tooth_type,
        position: d.position,
        diagnosis: d.diagnosis,
        treatments: d.treatments,
        duration: d.duration,
        priority: d.priority as Priority,
        cost: parseFloat(d.cost?.toString() || '0'),
        notes: d.notes,
        date: d.date || d.created_at
      })));
      
      toast.success('Diagnostic supprimé avec succès');
      
      // Appeler la callback si elle existe
      if (onDiagnosisUpdate) onDiagnosisUpdate();
    } catch (error) {
      console.error('Erreur lors de la suppression du diagnostic:', error);
      toast.error('Erreur lors de la suppression du diagnostic');
    }
  };


  const allTeeth = useMemo(() => {
    return [
      ...teeth.filter(t => t.startsWith('1') || t.startsWith('5')), // Quadrant supérieur droit
      ...teeth.filter(t => t.startsWith('2') || t.startsWith('6')), // Quadrant supérieur gauche
      ...teeth.filter(t => t.startsWith('3') || t.startsWith('7')), // Quadrant inférieur gauche
      ...teeth.filter(t => t.startsWith('4') || t.startsWith('8'))  // Quadrant inférieur droit
    ];
  }, [teeth]);

  // Récupérer tous les traitements uniques pour la légende
  const allTreatments = useMemo(() => {
    return getUniqueTreatments(diagnoses);
  }, [diagnoses]);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-96">
        <div className="text-center space-y-4">
          <div className="animate-pulse">
            <div className="h-12 w-12 mx-auto bg-blue-100 rounded-full"></div>
          </div>
          <p className="text-lg font-medium text-gray-700">Chargement des données...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full overflow-hidden space-y-6">
      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-4 border-b border-blue-100">
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-xl font-semibold text-gray-900 mb-2">Plan de traitement FDI</CardTitle>
              <CardDescription className="text-gray-600 mb-2">
                Sélectionnez les dents et définissez les diagnostics et traitements nécessaires
              </CardDescription>
              {diagnoses.length > 0 && (
                <div className="flex gap-4 text-sm">
                  <span className="text-blue-600 font-medium">
                    {diagnoses.length} diagnostic{diagnoses.length > 1 ? 's' : ''}
                  </span>
                </div>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-4">
          <Tabs 
            defaultValue="adult" 
            onValueChange={(value) => setPatientType(value as PatientType)}
            className="mt-2"
          >
            <TabsList className="h-10 bg-gray-50 p-1">
              <TabsTrigger 
                value="adult" 
                className="data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-blue-600 px-6 py-2 rounded-md"
              >
                Adulte (11-48)
              </TabsTrigger>
              <TabsTrigger 
                value="child" 
                className="data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-blue-600 px-6 py-2 rounded-md"
              >
                Enfant (51-85)
              </TabsTrigger>
            </TabsList>
            
            {/* Boutons de traitement spéciaux */}
            <div className="flex items-center justify-center gap-4 mt-6 mb-4">
              <Button 
                variant="outline" 
                className="flex items-center justify-center gap-2 h-10 text-purple-700 hover:bg-purple-50 border-purple-200"
                onClick={() => {
                  setCurrentTooth("N"); // "N" pour traitement général (non spécifique)
                  setSelectedTeeth([]); // Aucune dent spécifique sélectionnée
                  setShowDiagnosisForm(true);
                  setEditingDiagnosis(null);
                }}
              >
                <span className="text-sm font-medium">🦷 Traitement Général</span>
              </Button>

              <Button 
                variant={isMultiSelectMode ? "default" : "outline"}
                className={`flex items-center justify-center gap-2 h-10 transition-colors ${
                  isMultiSelectMode 
                    ? "bg-orange-600 hover:bg-orange-700 text-white border-orange-600" 
                    : "text-orange-700 hover:bg-orange-50 border-orange-200"
                }`}
                onClick={() => {
                  if (isMultiSelectMode && selectedTeeth.length > 1) {
                    // Si on est en mode multi-sélection et qu'on a plusieurs dents, ouvrir le formulaire
                    setCurrentTooth(`Multi-${selectedTeeth.length}`);
                    setShowDiagnosisForm(true);
                    setEditingDiagnosis(null);
                    setIsMultiSelectMode(false);
                  } else {
                    // Sinon, basculer le mode multi-sélection
                    toggleMultiSelectMode();
                  }
                }}
              >
                <span className="text-sm font-medium">
                  🔗 Multi-dents ({selectedTeeth.length})
                  {isMultiSelectMode && selectedTeeth.length === 0 && " - Sélectionnez des dents"}
                  {isMultiSelectMode && selectedTeeth.length > 1 && " - Cliquer pour traiter"}
                </span>
              </Button>
            </div>
            
            {/* Indicateur du mode multi-sélection */}
            {isMultiSelectMode && (
              <div className="mt-4 p-3 bg-orange-100 border border-orange-300 rounded-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-orange-800 font-medium">🔗 Mode Multi-dents activé</span>
                    <span className="text-orange-600 text-sm">
                      {selectedTeeth.length === 0 && "Cliquez sur les dents pour les sélectionner"}
                      {selectedTeeth.length === 1 && "Sélectionnez au moins une autre dent"}
                      {selectedTeeth.length > 1 && `${selectedTeeth.length} dents sélectionnées - Cliquez sur le bouton Multi-dents pour traiter`}
                    </span>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => {
                      setIsMultiSelectMode(false);
                      setSelectedTeeth([]);
                    }}
                    className="text-orange-600 hover:text-orange-800 hover:bg-orange-200"
                  >
                    ✕ Annuler
                  </Button>
                </div>
              </div>
            )}
            
            <TabsContent value="adult" className="mt-6 space-y-8">
              {/* Statistiques rapides */}
              {diagnoses.length > 0 && (
                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div className="bg-red-50 p-3 rounded-lg border border-red-200">
                    <div className="text-xs text-red-600 font-medium mb-1">PRIORITÉ ÉLEVÉE</div>
                    <div className="text-lg font-bold text-red-800">
                      {diagnoses.filter(d => d.priority === 'high').length}
                    </div>
                  </div>
                  <div className="bg-yellow-50 p-3 rounded-lg border border-yellow-200">
                    <div className="text-xs text-yellow-600 font-medium mb-1">PRIORITÉ MOYENNE</div>
                    <div className="text-lg font-bold text-yellow-800">
                      {diagnoses.filter(d => d.priority === 'medium').length}
                    </div>
                  </div>
                  <div className="bg-green-50 p-3 rounded-lg border border-green-200">
                    <div className="text-xs text-green-600 font-medium mb-1">PRIORITÉ FAIBLE</div>
                    <div className="text-lg font-bold text-green-800">
                      {diagnoses.filter(d => d.priority === 'low').length}
                    </div>
                  </div>
                </div>
              )}

              {/* Ligne des quadrants supérieurs */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Quadrant supérieur droit */}
                <div className="bg-gradient-to-br from-blue-50 to-white border-2 border-blue-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-all duration-200">
                  <div className="border-b border-blue-100 pb-3 mb-4">
                    <h3 className="text-base font-semibold text-blue-800 flex items-center gap-2">
                      <span className="w-3 h-3 bg-blue-500 rounded-full"></span>
                      Quadrant supérieur droit
                    </h3>
                    <div className="text-xs text-blue-600 mt-1">
                      {teeth.filter(t => t.startsWith('1') || t.startsWith('5')).length} dents
                    </div>
                  </div>
                  <div className="p-1">
                    <ToothChart
                      teeth={orderQuadrant(teeth, ['1','5'], false)}
                      selectedTeeth={selectedTeeth}
                      onToothSelect={handleToothSelect}
                      quadrantLabel=""
                      isTop={true}
                      layout="line"
                      diagnoses={diagnoses}
                      absentTeeth={absentTeeth}
                      hideBadges={true}
                    />
                  </div>
                </div>

                {/* Quadrant supérieur gauche */}
                <div className="bg-gradient-to-bl from-green-50 to-white border-2 border-green-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-all duration-200">
                  <div className="border-b border-green-100 pb-3 mb-4">
                    <h3 className="text-base font-semibold text-green-800 flex items-center gap-2">
                      <span className="w-3 h-3 bg-green-500 rounded-full"></span>
                      Quadrant supérieur gauche
                    </h3>
                    <div className="text-xs text-green-600 mt-1">
                      {teeth.filter(t => t.startsWith('2') || t.startsWith('6')).length} dents
                    </div>
                  </div>
                  <div className="p-1">
                    <ToothChart
                      teeth={orderQuadrant(teeth, ['2','6'], true)}
                      selectedTeeth={selectedTeeth}
                      onToothSelect={handleToothSelect}
                      quadrantLabel=""
                      isTop={true}
                      layout="line"
                      diagnoses={diagnoses}
                      absentTeeth={absentTeeth}
                      hideBadges={true}
                    />
                  </div>
                </div>
              </div>

              {/* Ligne des quadrants inférieurs */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Gauche: afficher le quadrant inférieur droit (48 → 41) */}
                <div className="bg-gradient-to-tl from-orange-50 to-white border-2 border-orange-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-all duration-200">
                  <div className="border-b border-orange-100 pb-3 mb-4">
                    <h3 className="text-base font-semibold text-orange-800 flex items-center gap-2">
                      <span className="w-3 h-3 bg-orange-500 rounded-full"></span>
                      Quadrant inférieur droit
                    </h3>
                    <div className="text-xs text-orange-600 mt-1">
                      {teeth.filter(t => t.startsWith('4') || t.startsWith('8')).length} dents
                    </div>
                  </div>
                  <div className="p-1">
                    <ToothChart
                      teeth={orderQuadrant(teeth, ['4','8'], false)}
                      selectedTeeth={selectedTeeth}
                      onToothSelect={handleToothSelect}
                      quadrantLabel=""
                      isTop={false}
                      layout="line"
                      diagnoses={diagnoses}
                      absentTeeth={absentTeeth}
                      hideBadges={true}
                    />
                  </div>
                </div>

                {/* Droite: afficher le quadrant inférieur gauche (31 → 38) */}
                <div className="bg-gradient-to-tr from-purple-50 to-white border-2 border-purple-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-all duration-200">
                  <div className="border-b border-purple-100 pb-3 mb-4">
                    <h3 className="text-base font-semibold text-purple-800 flex items-center gap-2">
                      <span className="w-3 h-3 bg-purple-500 rounded-full"></span>
                      Quadrant inférieur gauche
                    </h3>
                    <div className="text-xs text-purple-600 mt-1">
                      {teeth.filter(t => t.startsWith('3') || t.startsWith('7')).length} dents
                    </div>
                  </div>
                  <div className="p-1">
                    <ToothChart
                      teeth={orderQuadrant(teeth, ['3','7'], true)}
                      selectedTeeth={selectedTeeth}
                      onToothSelect={handleToothSelect}
                      quadrantLabel=""
                      isTop={false}
                      layout="line"
                      diagnoses={diagnoses}
                      absentTeeth={absentTeeth}
                      hideBadges={true}
                    />
                  </div>
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="child" className="mt-6 space-y-8">
              {/* Indicateur du mode multi-sélection pour enfant */}
              {isMultiSelectMode && (
                <div className="p-3 bg-orange-100 border border-orange-300 rounded-lg mb-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-orange-800 font-medium">🔗 Mode Multi-dents activé</span>
                      <span className="text-orange-600 text-sm">
                        {selectedTeeth.length === 0 && "Cliquez sur les dents pour les sélectionner"}
                        {selectedTeeth.length === 1 && "Sélectionnez au moins une autre dent"}
                        {selectedTeeth.length > 1 && `${selectedTeeth.length} dents sélectionnées - Cliquez sur le bouton Multi-dents pour traiter`}
                      </span>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => {
                        setIsMultiSelectMode(false);
                        setSelectedTeeth([]);
                      }}
                      className="text-orange-600 hover:text-orange-800 hover:bg-orange-200"
                    >
                      ✕ Annuler
                    </Button>
                  </div>
                </div>
              )}
              
              {/* Statistiques rapides */}
              {diagnoses.length > 0 && (
                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div className="bg-red-50 p-3 rounded-lg border border-red-200">
                    <div className="text-xs text-red-600 font-medium mb-1">PRIORITÉ ÉLEVÉE</div>
                    <div className="text-lg font-bold text-red-800">
                      {diagnoses.filter(d => d.priority === 'high').length}
                    </div>
                  </div>
                  <div className="bg-yellow-50 p-3 rounded-lg border border-yellow-200">
                    <div className="text-xs text-yellow-600 font-medium mb-1">PRIORITÉ MOYENNE</div>
                    <div className="text-lg font-bold text-yellow-800">
                      {diagnoses.filter(d => d.priority === 'medium').length}
                    </div>
                  </div>
                  <div className="bg-green-50 p-3 rounded-lg border border-green-200">
                    <div className="text-xs text-green-600 font-medium mb-1">PRIORITÉ FAIBLE</div>
                    <div className="text-lg font-bold text-green-800">
                      {diagnoses.filter(d => d.priority === 'low').length}
                    </div>
                  </div>
                </div>
              )}

              {/* Ligne des quadrants supérieurs */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Quadrant supérieur droit */}
                <div className="bg-gradient-to-br from-blue-50 to-white border-2 border-blue-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-all duration-200">
                  <div className="border-b border-blue-100 pb-3 mb-4">
                    <h3 className="text-base font-semibold text-blue-800 flex items-center gap-2">
                      <span className="w-3 h-3 bg-blue-500 rounded-full"></span>
                      Quadrant supérieur droit
                    </h3>
                    <div className="text-xs text-blue-600 mt-1">
                      {teeth.filter(t => t.startsWith('5')).length} dents
                    </div>
                  </div>
                  <div className="p-1">
                    <ToothChart
                      teeth={teeth.filter(t => t.startsWith('5'))}
                      selectedTeeth={selectedTeeth}
                      onToothSelect={handleToothSelect}
                      quadrantLabel=""
                      isTop={true}
                      layout="line"
                      diagnoses={diagnoses}
                      absentTeeth={absentTeeth}
                      hideBadges={true}
                    />
                  </div>
                </div>

                {/* Quadrant supérieur gauche */}
                <div className="bg-gradient-to-bl from-green-50 to-white border-2 border-green-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-all duration-200">
                  <div className="border-b border-green-100 pb-3 mb-4">
                    <h3 className="text-base font-semibold text-green-800 flex items-center gap-2">
                      <span className="w-3 h-3 bg-green-500 rounded-full"></span>
                      Quadrant supérieur gauche
                    </h3>
                    <div className="text-xs text-green-600 mt-1">
                      {teeth.filter(t => t.startsWith('6')).length} dents
                    </div>
                  </div>
                  <div className="p-1">
                    <ToothChart
                      teeth={teeth.filter(t => t.startsWith('6'))}
                      selectedTeeth={selectedTeeth}
                      onToothSelect={handleToothSelect}
                      quadrantLabel=""
                      isTop={true}
                      layout="line"
                      diagnoses={diagnoses}
                      absentTeeth={absentTeeth}
                      hideBadges={true}
                    />
                  </div>
                </div>
              </div>

              {/* Ligne des quadrants inférieurs */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Gauche: afficher le quadrant inférieur droit (85 → 81) */}
                <div className="bg-gradient-to-tl from-orange-50 to-white border-2 border-orange-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-all duration-200">
                  <div className="border-b border-orange-100 pb-3 mb-4">
                    <h3 className="text-base font-semibold text-orange-800 flex items-center gap-2">
                      <span className="w-3 h-3 bg-orange-500 rounded-full"></span>
                      Quadrant inférieur droit
                    </h3>
                    <div className="text-xs text-orange-600 mt-1">
                      {teeth.filter(t => t.startsWith('8')).length} dents
                    </div>
                  </div>
                  <div className="p-1">
                    <ToothChart
                      teeth={orderQuadrant(teeth, ['8'], false)}
                      selectedTeeth={selectedTeeth}
                      onToothSelect={handleToothSelect}
                      quadrantLabel=""
                      isTop={false}
                      layout="line"
                      diagnoses={diagnoses}
                      absentTeeth={absentTeeth}
                      hideBadges={true}
                    />
                  </div>
                </div>

                {/* Droite: afficher le quadrant inférieur gauche (71 → 75) */}
                <div className="bg-gradient-to-tr from-purple-50 to-white border-2 border-purple-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-all duration-200">
                  <div className="border-b border-purple-100 pb-3 mb-4">
                    <h3 className="text-base font-semibold text-purple-800 flex items-center gap-2">
                      <span className="w-3 h-3 bg-purple-500 rounded-full"></span>
                      Quadrant inférieur gauche
                    </h3>
                    <div className="text-xs text-purple-600 mt-1">
                      {teeth.filter(t => t.startsWith('7')).length} dents
                    </div>
                  </div>
                  <div className="p-1">
                    <ToothChart
                      teeth={orderQuadrant(teeth, ['7'], true)}
                      selectedTeeth={selectedTeeth}
                      onToothSelect={handleToothSelect}
                      quadrantLabel=""
                      isTop={false}
                      layout="line"
                      diagnoses={diagnoses}
                      absentTeeth={absentTeeth}
                      hideBadges={true}
                    />
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Conteneur pour le formulaire et le tableau */}
      <div className="flex-1 flex flex-col overflow-hidden space-y-6">
        {/* Formulaire de diagnostic */}
        {(showDiagnosisForm || currentTooth) && (
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold text-gray-900">
                {currentTooth === "N"
                  ? 'Diagnostic pour traitement général'
                  : currentTooth && currentTooth.startsWith("Multi-")
                  ? `Diagnostic multi-dents (${selectedTeeth.length} dents: ${selectedTeeth.join(', ')})`
                  : currentTooth 
                  ? `Diagnostic pour la dent ${currentTooth}` 
                  : 'Sélectionnez une dent pour ajouter un diagnostic'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <DiagnosisForm
                key={editingDiagnosis?.id || 'new'}
                toothNumber={currentTooth}
                initialDiagnosis={editingDiagnosis}
                onSave={(diagnosis, treatments, priority, notes) => {
                  handleSaveDiagnosis(diagnosis, treatments, priority, notes);
                  setShowDiagnosisForm(false);
                }}
                onCancel={() => {
                  setCurrentTooth(null);
                  setEditingDiagnosis(null);
                  setShowDiagnosisForm(false);
                }}
                customPrices={{}}
              />
            </CardContent>
          </Card>
        )}

        {/* Tableau des traitements avec fonctionnalités avancées */}
        <Card className="border-0 shadow-sm flex-1 flex flex-col">
          <CardHeader className="pb-4 border-b border-gray-100">
            <div className="flex justify-between items-start">
              <div>
                <CardTitle className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <FileText className="h-5 w-5 text-blue-600" />
                  Plan de traitement
                </CardTitle>
                <CardDescription className="text-gray-600">
                  Liste des diagnostics et traitements planifiés ({diagnoses.length} diagnostic{diagnoses.length !== 1 ? 's' : ''})
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex-1 overflow-auto p-0">
            <div className="max-h-[400px] overflow-y-auto">
              <TreatmentPlanTable 
                diagnoses={diagnoses} 
                onDelete={handleDeleteDiagnosis}
                onEdit={handleEditDiagnosis}
                customPrices={{}} 
              />
            </div>
          </CardContent>
        </Card>

        {/* Panneau des actions et outils */}
        <Card className="border-0 shadow-sm mt-6">
          <CardHeader className="pb-4 border-b border-gray-100">
            <CardTitle className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <User className="h-5 w-5 text-blue-600" />
              Outils et Actions
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Button 
                variant="outline" 
                className="flex items-center justify-center gap-2 h-10 text-gray-700 hover:bg-blue-50 border-blue-200"
                onClick={() => {
                  const report = `Plan de traitement FDI\n\nNombre de diagnostics: ${diagnoses.length}\n\nDétails:\n${diagnoses.map(d => `- Dent ${d.toothNumber}: ${d.diagnosis}`).join('\n')}`;
                  navigator.clipboard.writeText(report);
                  toast.success('Rapport copié dans le presse-papiers');
                }}
                disabled={diagnoses.length === 0}
              >
                <span className="text-sm font-medium">Copier Rapport</span>
              </Button>
              
              <Button 
                variant="outline" 
                className="flex items-center justify-center gap-2 h-10 text-gray-700 hover:bg-green-50 border-green-200"
                onClick={() => {
                  const urgentCases = diagnoses.filter(d => d.priority === 'high');
                  if (urgentCases.length > 0) {
                    setSelectedTeeth(urgentCases.map(d => d.toothNumber));
                    toast.success(`${urgentCases.length} cas prioritaire(s) sélectionné(s)`);
                  } else {
                    toast.info('Aucun cas prioritaire trouvé');
                  }
                }}
                disabled={diagnoses.length === 0}
              >
                <span className="text-sm font-medium">Cas Urgents</span>
              </Button>
            </div>
            
            {/* Légende des couleurs */}
            {diagnoses.length > 0 && (
              <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-100">
                <h4 className="text-sm font-medium text-blue-800 mb-2">Légende des priorités</h4>
                <div className="flex flex-wrap gap-3 text-xs">
                  <div className="flex items-center gap-1">
                    <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                    <span className="text-red-700">Priorité élevée</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                    <span className="text-yellow-700">Priorité moyenne</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                    <span className="text-green-700">Priorité faible</span>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default FdiTreatment;
