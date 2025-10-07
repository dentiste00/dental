import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { ToothChart } from './ToothChart';
import { DiagnosisForm } from './DiagnosisForm';
import { TreatmentPlanTable } from './TreatmentPlanTable';
import { PriceEditor } from './PriceEditor';
import { type PatientType, ToothDiagnosis, Treatment, Priority } from '@/types/dental';
import { Database } from '@/integrations/supabase/types';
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
  const [customPrices, setCustomPrices] = useState<Record<string, number>>({});
  const [absentTeeth, setAbsentTeeth] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showPriceEditor, setShowPriceEditor] = useState(false);
  const [showPrices, setShowPrices] = useState(false);
  const [showDiagnosisForm, setShowDiagnosisForm] = useState(false);

  const teeth = patientType === 'adult' ? ADULT_TEETH : CHILD_TEETH;

  // Charger les diagnostics au montage du composant
  useEffect(() => {
    const loadDiagnoses = async () => {
      try {
        setIsLoading(true);
        
        // Récupérer les diagnostics depuis Supabase avec le bon typage
        const { data, error } = await supabase
          .from('fdi_diagnoses')
          .select('*')
          .eq('patient_id', patientId) as { 
            data: Database['public']['Tables']['fdi_diagnoses']['Row'][] | null, 
            error: Error | null 
          };

        if (error) throw error;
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
        toast.error('Erreur lors du chargement des données');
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
    } else {
      // Sélection/désélection normale
      setCurrentTooth(tooth);
      setShowDiagnosisForm(true);
      setSelectedTeeth(prev => 
        prev.includes(tooth) 
          ? prev.filter(t => t !== tooth)
          : [...prev, tooth]
      );
    }
  };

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
      const newDiagnosis: Omit<ToothDiagnosis, 'id' | 'date'> = {
        toothNumber: currentTooth,
        toothType: getToothType(currentTooth, patientType),
        position: getToothPosition(currentTooth),
        diagnosis,
        treatments: treatments.map(t => t.name),
        duration: treatments.reduce((sum, t) => sum + t.duration, 0),
        priority,
        cost: treatments.reduce((sum, t) => sum + (customPrices[t.name] || t.price), 0),
        notes
      };

      if (editingDiagnosis) {
        // Mise à jour d'un diagnostic existant
        const { error } = await supabase
          .from('fdi_diagnoses')
          .update({
            tooth_number: newDiagnosis.toothNumber,
            tooth_type: newDiagnosis.toothType,
            position: newDiagnosis.position,
            diagnosis: newDiagnosis.diagnosis,
            treatments: newDiagnosis.treatments,
            duration: newDiagnosis.duration,
            priority: newDiagnosis.priority,
            cost: newDiagnosis.cost,
            notes: newDiagnosis.notes,
            updated_at: new Date().toISOString()
          })
          .eq('id', editingDiagnosis.id);

        if (error) throw error;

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
        // Création d'un nouveau diagnostic
        const { data, error } = await supabase
          .from('fdi_diagnoses')
          .insert([{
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
          }])
          .select();

        if (error) throw error;

        const savedDiagnosis: ToothDiagnosis = {
          ...newDiagnosis,
          id: data[0].id,
          date: data[0].date || new Date().toISOString()
        };

        setDiagnoses(prev => [...prev, savedDiagnosis]);
        setSelectedTeeth(prev => prev.filter(t => t !== currentTooth));
        
        toast.success('Diagnostic enregistré avec succès');
      }

      // Réinitialiser les états
      setCurrentTooth(null);
      setEditingDiagnosis(null);
      
      // Appeler la callback si elle existe
      if (onDiagnosisUpdate) onDiagnosisUpdate();
    } catch (error) {
      console.error('Erreur lors de la sauvegarde du diagnostic:', error);
      toast.error('Erreur lors de la sauvegarde du diagnostic');
    }
  };

  const handleDeleteDiagnosis = async (id: string) => {
    try {
      const { error } = await supabase
        .from('fdi_diagnoses')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setDiagnoses(prev => prev.filter(d => d.id !== id));
      toast.success('Diagnostic supprimé avec succès');
      
      // Appeler la callback si elle existe
      if (onDiagnosisUpdate) onDiagnosisUpdate();
    } catch (error) {
      console.error('Erreur lors de la suppression du diagnostic:', error);
      toast.error('Erreur lors de la suppression du diagnostic');
    }
  };

  const handleUpdatePrices = (prices: Record<string, number>) => {
    setCustomPrices(prices);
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
    <div className="flex flex-col h-full overflow-hidden">
      <Card className="border-0 shadow-sm flex flex-col h-full">
        <CardHeader className="pb-4 border-b border-gray-100">
          <CardTitle className="text-xl font-semibold text-gray-900">Plan de traitement FDI</CardTitle>
          <CardDescription>
            Sélectionnez les dents et définissez les diagnostics et traitements nécessaires
          </CardDescription>
        </CardHeader>
        <CardContent className="flex-1 overflow-auto p-0">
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
            
            <div className="mt-6 space-y-8">
              {/* Ligne des quadrants supérieurs */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Quadrant supérieur droit */}
                <div className="bg-white border-2 border-blue-100 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
                  <div className="border-b border-gray-100 pb-2 mb-3">
                    <h3 className="text-base font-semibold text-blue-800">Quadrant supérieur droit</h3>
                  </div>
                  <div className="p-1">
                    <ToothChart
                      teeth={teeth.filter(t => t.startsWith('1') || t.startsWith('5'))}
                      selectedTeeth={selectedTeeth}
                      onToothSelect={handleToothSelect}
                      quadrantLabel=""
                      isTop={true}
                      diagnoses={diagnoses}
                      absentTeeth={absentTeeth}
                      hideBadges={true}
                    />
                  </div>
                </div>

                {/* Quadrant supérieur gauche */}
                <div className="bg-white border-2 border-blue-100 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
                  <div className="border-b border-gray-100 pb-2 mb-3">
                    <h3 className="text-base font-semibold text-blue-800">Quadrant supérieur gauche</h3>
                  </div>
                  <div className="p-1">
                    <ToothChart
                      teeth={teeth.filter(t => t.startsWith('2') || t.startsWith('6'))}
                      selectedTeeth={selectedTeeth}
                      onToothSelect={handleToothSelect}
                      quadrantLabel=""
                      isTop={true}
                      diagnoses={diagnoses}
                      absentTeeth={absentTeeth}
                      hideBadges={true}
                    />
                  </div>
                </div>
              </div>

              {/* Ligne des quadrants inférieurs */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Quadrant inférieur gauche */}
                <div className="bg-white border-2 border-blue-100 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
                  <div className="border-b border-gray-100 pb-2 mb-3">
                    <h3 className="text-base font-semibold text-blue-800">Quadrant inférieur gauche</h3>
                  </div>
                  <div className="p-1">
                    <ToothChart
                      teeth={teeth.filter(t => t.startsWith('3') || t.startsWith('7'))}
                      selectedTeeth={selectedTeeth}
                      onToothSelect={handleToothSelect}
                      quadrantLabel=""
                      isTop={false}
                      diagnoses={diagnoses}
                      absentTeeth={absentTeeth}
                      hideBadges={true}
                    />
                  </div>
                </div>

                {/* Quadrant inférieur droit */}
                <div className="bg-white border-2 border-blue-100 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
                  <div className="border-b border-gray-100 pb-2 mb-3">
                    <h3 className="text-base font-semibold text-blue-800">Quadrant inférieur droit</h3>
                  </div>
                  <div className="p-1">
                    <ToothChart
                      teeth={teeth.filter(t => t.startsWith('4') || t.startsWith('8'))}
                      selectedTeeth={selectedTeeth}
                      onToothSelect={handleToothSelect}
                      quadrantLabel=""
                      isTop={false}
                      diagnoses={diagnoses}
                      absentTeeth={absentTeeth}
                      hideBadges={true}
                    />
                  </div>
                </div>
              </div>
            </div>
          </Tabs>
        </CardContent>
      </Card>

      {/* Conteneur pour le formulaire et le tableau */}
      <div className="mt-6 flex-1 flex flex-col overflow-hidden">
        {/* Formulaire de diagnostic */}
        {(showDiagnosisForm || currentTooth) && (
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold text-gray-900">
                {currentTooth 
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
                customPrices={customPrices}
              />
            </CardContent>
          </Card>
        )}

        {/* Tableau des traitements */}
        <Card className="border-0 shadow-sm flex-1 flex flex-col">
          <CardHeader className="pb-2 border-b border-gray-100">
            <CardTitle className="text-lg font-semibold text-gray-900">
              Plan de traitement
            </CardTitle>
            <CardDescription className="text-gray-600">
              Liste des diagnostics et traitements planifiés
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1 overflow-auto p-0">
            <div className="max-h-[400px] overflow-y-auto">
              <TreatmentPlanTable 
                diagnoses={diagnoses} 
                onDelete={handleDeleteDiagnosis}
                onEdit={handleEditDiagnosis}
                customPrices={customPrices} 
              />
            </div>
          </CardContent>
        </Card>

        {/* Panneau des actions */}
        <Card className="border-0 shadow-sm mt-6">
          <CardHeader className="pb-2 border-b border-gray-100">
            <CardTitle className="text-lg font-semibold text-gray-900">Actions</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <Button 
              variant="outline" 
              className="w-full flex items-center justify-center gap-2 h-11 text-gray-700 hover:bg-gray-50 border-gray-200"
              onClick={() => setShowPriceEditor(!showPriceEditor)}
            >
              <span className="font-medium">
                {showPriceEditor ? 'Masquer' : 'Afficher'} les tarifs
              </span>
            </Button>
            
            {showPriceEditor && (
              <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-100">
                <PriceEditor onUpdatePrices={setCustomPrices} />
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default FdiTreatment;
