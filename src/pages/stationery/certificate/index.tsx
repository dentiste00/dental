import { useSearchParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, ArrowLeft } from 'lucide-react';
import { usePatients } from '@/hooks/usePatients';

export function CertificatePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const template = searchParams.get('template');
  const { data: patients = [], isLoading } = usePatients();
  
  const handlePatientSelect = (patientId: string) => {
    navigate(`/stationery/certificate/medical?patientId=${patientId}`);
  };

  if (template === 'medical-certificate') {
    return (
      <div className="p-4">
        <div className="flex items-center mb-6">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => navigate(-1)}
            className="mr-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Retour
          </Button>
          <h1 className="text-2xl font-bold">Sélectionner un patient</h1>
        </div>
        
        <div className="mb-4">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Rechercher un patient..."
              className="pl-8"
            />
          </div>
        </div>
        
        <div className="space-y-2">
          {isLoading ? (
            <div>Chargement des patients...</div>
          ) : patients.length > 0 ? (
            patients.map((patient) => (
              <div 
                key={patient.id}
                className="p-4 border rounded-md hover:bg-accent cursor-pointer"
                onClick={() => handlePatientSelect(patient.id)}
              >
                <div className="font-medium">{patient.first_name} {patient.last_name}</div>
                <div className="text-sm text-muted-foreground">
                  {patient.date_of_birth ? new Date(patient.date_of_birth).toLocaleDateString() : 'Date de naissance non renseignée'}
                </div>
                {patient.phone && (
                  <div className="text-sm text-muted-foreground">{patient.phone}</div>
                )}
              </div>
            ))
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              Aucun patient trouvé
            </div>
          )}
        </div>
      </div>
    );
  }

  return null;
}
