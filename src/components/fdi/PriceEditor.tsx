import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TREATMENT_OPTIONS } from '@/utils/dentalData';
import { toast } from 'sonner';

interface PriceEditorProps {
  onUpdatePrices: (prices: Record<string, number>) => void;
}

export const PriceEditor = ({ onUpdatePrices }: PriceEditorProps) => {
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [isEditing, setIsEditing] = useState(false);

  // Charger les prix par défaut
  useEffect(() => {
    const defaultPrices: Record<string, number> = {};
    TREATMENT_OPTIONS.forEach(treatment => {
      defaultPrices[treatment.name] = treatment.price;
    });
    setPrices(defaultPrices);
  }, []);

  const handlePriceChange = (treatment: string, value: string) => {
    const numValue = parseFloat(value) || 0;
    setPrices(prev => ({
      ...prev,
      [treatment]: numValue
    }));
  };

  const handleSave = () => {
    onUpdatePrices(prices);
    setIsEditing(false);
    toast.success('Tarifs mis à jour avec succès');
  };

  const handleCancel = () => {
    // Recharger les prix par défaut
    const defaultPrices: Record<string, number> = {};
    TREATMENT_OPTIONS.forEach(treatment => {
      defaultPrices[treatment.name] = treatment.price;
    });
    setPrices(defaultPrices);
    setIsEditing(false);
  };

  // Grouper les traitements par catégorie
  const treatmentsByCategory = TREATMENT_OPTIONS.reduce<Record<string, typeof TREATMENT_OPTIONS>>((acc, treatment) => {
    if (!acc[treatment.category]) {
      acc[treatment.category] = [];
    }
    acc[treatment.category].push(treatment);
    return acc;
  }, {});

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex justify-between items-center">
          <span>Tarifs des traitements</span>
          {!isEditing ? (
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setIsEditing(true)}
            >
              Modifier les tarifs
            </Button>
          ) : (
            <div className="space-x-2">
              <Button 
                variant="outline" 
                size="sm"
                onClick={handleCancel}
              >
                Annuler
              </Button>
              <Button 
                size="sm"
                onClick={handleSave}
              >
                Enregistrer
              </Button>
            </div>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {Object.entries(treatmentsByCategory).map(([category, treatments]) => (
          <div key={category} className="space-y-2">
            <h3 className="font-medium">{category}</h3>
            <div className="space-y-2">
              {treatments.map((treatment) => (
                <div key={treatment.name} className="grid grid-cols-2 gap-4 items-center">
                  <Label className="text-sm">{treatment.name}</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      value={prices[treatment.name] || ''}
                      onChange={(e) => handlePriceChange(treatment.name, e.target.value)}
                      disabled={!isEditing}
                      className="h-8"
                    />
                    <span className="text-sm text-muted-foreground">DHS</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
};

export default PriceEditor;
