import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Treatment, Priority, TreatmentOption, ToothDiagnosis } from '@/types/dental';
import { TREATMENT_OPTIONS, DIAGNOSIS_OPTIONS } from '@/utils/dentalData';
import { Activity, HeartPulse, Bone, Stethoscope, Pill } from 'lucide-react';

// Fonction pour obtenir l'icône correspondant à une catégorie
const getCategoryIcon = (category: string) => {
  const iconSize = 16;
  const iconClass = 'flex-shrink-0 text-black';
  
  switch(category) {
    case 'Soins conservateurs':
      return <Activity size={iconSize} className={iconClass} />;
    case 'Endodontie':
      return <Activity size={iconSize} className={iconClass} />;
    case 'Parodontologie':
      return <HeartPulse size={iconSize} className={iconClass} />;
    case 'Chirurgie':
      return <Bone size={iconSize} className={iconClass} />;
    case 'Prothèses':
      return <Stethoscope size={iconSize} className={iconClass} />;
    case 'Orthodontie':
      return <Pill size={iconSize} className={iconClass} />;
    default:
      return <Activity size={iconSize} className={iconClass} />;
  }
};

interface DiagnosisFormProps {
  toothNumber: string | null;
  initialDiagnosis?: ToothDiagnosis | null;
  onSave: (diagnosis: string, treatments: Treatment[], priority: Priority, notes: string) => void;
  onCancel: () => void;
  customPrices: Record<string, number>;
}

export const DiagnosisForm = ({ toothNumber, initialDiagnosis, onSave, onCancel, customPrices }: DiagnosisFormProps) => {
  const [diagnosis, setDiagnosis] = useState(initialDiagnosis?.diagnosis || '');
  // Compteur pour générer des IDs uniques
  const [idCounter, setIdCounter] = useState(0);
  
  const [selectedTreatments, setSelectedTreatments] = useState<Treatment[]>(
    initialDiagnosis?.treatments?.map((t, index) => ({
      id: `treatment-${Date.now()}-${index}`,
      name: t,
      price: customPrices[t] || 0,
      duration: TREATMENT_OPTIONS.find(to => to.name === t)?.duration || 0,
      category: TREATMENT_OPTIONS.find(to => to.name === t)?.category || ''
    })) || []
  );
  const [priority, setPriority] = useState<Priority>(initialDiagnosis?.priority || 'medium');
  const [notes, setNotes] = useState(initialDiagnosis?.notes || '');
  const [activeTab, setActiveTab] = useState('Soins conservateurs');
  
  // Grouper les traitements par catégorie
  const treatmentsByCategory = TREATMENT_OPTIONS.reduce<Record<string, TreatmentOption[]>>((acc, treatment) => {
    if (!acc[treatment.category]) {
      acc[treatment.category] = [];
    }
    acc[treatment.category].push(treatment);
    return acc;
  }, {});
  
  const categories = Object.keys(treatmentsByCategory);

  if (!toothNumber) return null;

  const handleAddTreatment = (treatmentName: string) => {
    const treatmentType = TREATMENT_OPTIONS.find(t => t.name === treatmentName);
    if (!treatmentType) return;

    // Vérifier si le traitement est déjà sélectionné
    if (selectedTreatments.some(t => t.name === treatmentName)) {
      return;
    }

    const treatment: Treatment = {
      id: `treatment-${Date.now()}-${idCounter}`,
      name: treatmentType.name,
      price: customPrices[treatmentType.name] || treatmentType.price,
      duration: treatmentType.duration,
      category: treatmentType.category
    };
    
    // Incrémenter le compteur pour le prochain ID
    setIdCounter(prev => prev + 1);

    setSelectedTreatments([...selectedTreatments, treatment]);
  };

  const handleRemoveTreatment = (id: string) => {
    setSelectedTreatments(selectedTreatments.filter(t => t.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!diagnosis) return;
    
    onSave(diagnosis, selectedTreatments, priority, notes);
    setDiagnosis('');
    setSelectedTreatments([]);
    setPriority('medium');
    setNotes('');
  };

  const totalPrice = selectedTreatments.reduce((sum, t) => sum + t.price, 0);
  const totalDuration = selectedTreatments.reduce((sum, t) => sum + t.duration, 0);

  // Les traitements disponibles sont gérés directement dans le rendu via les catégories

  if (!toothNumber) return null;

  // Formater la date actuelle
  const formattedDate = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Ajouter un diagnostic</h2>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-2 mb-6">
          <Label>Diagnostic</Label>
          <div className="relative">
            <Select 
              value={diagnosis}
              onValueChange={setDiagnosis}
            >
              <SelectTrigger>
                <SelectValue placeholder="Sélectionnez un diagnostic" />
              </SelectTrigger>
              <SelectContent className="max-h-[300px] overflow-y-auto">
                {DIAGNOSIS_OPTIONS.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="mt-8">
          <div className="bg-white rounded-lg shadow-sm border">
            <div className="p-4">
              <div className="mb-4">
                <h3 className="text-base font-medium text-gray-900 mb-2">Catégories de traitements</h3>
                <p className="text-sm text-gray-500">Sélectionnez une catégorie pour voir les traitements disponibles</p>
              </div>
              
              <Tabs 
                value={activeTab} 
                onValueChange={setActiveTab}
                className="w-full"
              >
                <div className="overflow-x-auto pb-2">
                  <TabsList className="inline-flex w-auto p-1 bg-gray-50 rounded-lg border">
                    {categories.map((category, index) => {
                      const colors = [
                        'bg-blue-50 text-blue-700 hover:bg-blue-100 border-blue-200',
                        'bg-green-50 text-green-700 hover:bg-green-100 border-green-200',
                        'bg-purple-50 text-purple-700 hover:bg-purple-100 border-purple-200',
                        'bg-amber-50 text-amber-700 hover:bg-amber-100 border-amber-200',
                        'bg-rose-50 text-rose-700 hover:bg-rose-100 border-rose-200',
                        'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border-emerald-200'
                      ];
                      const activeColors = [
                        'bg-blue-600 text-white border-blue-600',
                        'bg-green-600 text-white border-green-600',
                        'bg-purple-600 text-white border-purple-600',
                        'bg-amber-600 text-white border-amber-600',
                        'bg-rose-600 text-white border-rose-600',
                        'bg-emerald-600 text-white border-emerald-600'
                      ];
                      
                      const colorClass = colors[index % colors.length];
                      const activeColorClass = activeColors[index % activeColors.length];
                      
                      return (
                        <TabsTrigger 
                          key={category} 
                          value={category}
                          className={`min-w-[120px] text-sm font-medium py-2 px-3 mx-0.5 rounded-md transition-all border
                            ${colorClass} data-[state=active]:${activeColorClass} data-[state=active]:text-white`}
                        >
                          <span className="flex items-center justify-center">
                            {getCategoryIcon(category)}
                            <span className="ml-1.5 text-black">{category}</span>
                          </span>
                        </TabsTrigger>
                      );
                    })}
                  </TabsList>
                </div>
                
                {categories.map((category) => (
                  <TabsContent key={category} value={category} className="mt-4">
                    <div className="space-y-2">
                      {TREATMENT_OPTIONS.filter(t => t.category === category).map((treatment) => (
                        <div 
                          key={treatment.name}
                          className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors ${
                            selectedTreatments.some(t => t.name === treatment.name)
                              ? 'bg-blue-50 border-blue-200'
                              : 'hover:bg-gray-50'
                          }`}
                          onClick={() => handleAddTreatment(treatment.name)}
                        >
                          <div>
                            <p className="font-medium">{treatment.name}</p>
                            <p className="text-sm text-muted-foreground">
                              {treatment.duration} min • {treatment.price} DHS
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </TabsContent>
                ))}
              </Tabs>
            </div>
          </div>
        </div>

        {selectedTreatments.length > 0 && (
          <div className="mt-8 space-y-2">
            <h4 className="text-sm font-medium">Traitements sélectionnés</h4>
            <div className="space-y-1">
              {selectedTreatments.map((treatment) => (
                <div 
                  key={treatment.id} 
                  className="flex items-center justify-between p-2 bg-muted/50 rounded"
                >
                  <div>
                    <p className="font-medium">{treatment.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {treatment.duration} min • {treatment.price} DHS
                    </p>
                  </div>
                  <Button 
                    type="button" 
                    variant="ghost" 
                    size="sm"
                    onClick={() => handleRemoveTreatment(treatment.id)}
                  >
                    Supprimer
                  </Button>
                </div>
              ))}
            </div>
            <div className="flex justify-between pt-3 text-sm font-medium border-t mt-3">
              <span>Total :</span>
              <span className="font-medium">{totalPrice} DHS • {totalDuration} min</span>
            </div>
          </div>
        )}

        <div className="space-y-2">
          <Label>Priorité</Label>
          <Select onValueChange={(value: Priority) => setPriority(value)} value={priority}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="high">Haute</SelectItem>
              <SelectItem value="medium">Moyenne</SelectItem>
              <SelectItem value="low">Basse</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="notes">Notes supplémentaires (optionnel)</Label>
          <Textarea 
            id="notes"
            placeholder="Ajoutez des notes supplémentaires..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="min-h-[100px]"
          />
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t mt-4">
          <Button type="button" variant="outline" onClick={onCancel}>
            Annuler
          </Button>
          <Button 
            type="submit"
            disabled={!diagnosis || selectedTreatments.length === 0}
          >
            Enregistrer le diagnostic
          </Button>
        </div>
      </form>
    </div>
  );
};

export default DiagnosisForm;
