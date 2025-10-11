import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Printer, ArrowLeft, User, ChevronDown } from 'lucide-react';
import { usePatients } from '@/hooks/usePatients';
import { cn } from '@/lib/utils';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

interface Patient {
  id: string;
  first_name: string;
  last_name: string;
  date_of_birth?: string;
  address?: string;
  phone?: string;
}

export function MedicalCertificateForm() {
  const navigate = useNavigate();
  const printRef = useRef<HTMLDivElement>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isPatientListOpen, setIsPatientListOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  
  const { data: patients = [], isLoading } = usePatients();
  
  const [formData, setFormData] = useState({
    diagnosis: 'Soins dentaires nécessitant un arrêt de travail',
    startDate: format(new Date(), 'yyyy-MM-dd'),
    endDate: format(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
    doctorName: 'Dr. Jean Dupont',
    rppsNumber: '12345678901',
    clinicAddress: '123 Avenue des Dentistes, 75000 Paris',
    phone: '01 23 45 67 89',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handlePrint = () => {
    window.print();
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return format(date, 'dd MMMM yyyy', { locale: fr });
  };

  const filteredPatients = patients.filter(patient => 
    `${patient.first_name} ${patient.last_name}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
    patient.phone?.includes(searchTerm)
  );

  if (isLoading) {
    return <div>Chargement des données...</div>;
  }

  const duration = Math.ceil(
    (new Date(formData.endDate).getTime() - new Date(formData.startDate).getTime()) / (1000 * 60 * 60 * 24)
  );

  const handlePatientSelect = (patient: Patient) => {
    setSelectedPatient(patient);
    setIsPatientListOpen(false);
  };

  return (
    <div className="container mx-auto p-4">
      <div className="mb-6">
        <Button
          variant="outline"
          onClick={() => navigate(-1)}
          className="mb-4"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Retour
        </Button>

        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">Certificat médical</h1>
          <div className="space-x-2">
            <Button 
              onClick={handlePrint}
              disabled={!selectedPatient}
              title={!selectedPatient ? 'Veuillez sélectionner un patient' : ''}
            >
              <Printer className="mr-2 h-4 w-4" />
              {selectedPatient ? 'Imprimer le certificat' : 'Sélectionnez un patient'}
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Patient</Label>
            <Popover open={isPatientListOpen} onOpenChange={setIsPatientListOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  className={cn(
                    "w-full justify-between",
                    !selectedPatient && "text-muted-foreground"
                  )}
                >
                  {selectedPatient ? (
                    <div className="flex items-center">
                      <User className="mr-2 h-4 w-4" />
                      {selectedPatient.first_name} {selectedPatient.last_name}
                    </div>
                  ) : (
                    "Sélectionner un patient"
                  )}
                  <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[300px] p-0" align="start">
                <div className="p-2 border-b">
                  <Input
                    placeholder="Rechercher un patient..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="h-9"
                  />
                </div>
                <div className="max-h-[300px] overflow-y-auto">
                  {filteredPatients.length > 0 ? (
                    filteredPatients.map((patient) => (
                      <div
                        key={patient.id}
                        className="p-2 hover:bg-accent cursor-pointer"
                        onClick={() => handlePatientSelect(patient)}
                      >
                        <div className="font-medium">
                          {patient.first_name} {patient.last_name}
                        </div>
                        {patient.phone && (
                          <div className="text-sm text-muted-foreground">
                            {patient.phone}
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="p-4 text-center text-sm text-muted-foreground">
                      Aucun patient trouvé
                    </div>
                  )}
                </div>
              </PopoverContent>
            </Popover>
          </div>

          <div>
            <Label htmlFor="doctorName">Nom du médecin</Label>
            <Input
              id="doctorName"
              name="doctorName"
              value={formData.doctorName}
              onChange={handleChange}
            />
          </div>
          
          <div>
            <Label htmlFor="rppsNumber">N° RPPS</Label>
            <Input
              id="rppsNumber"
              name="rppsNumber"
              value={formData.rppsNumber}
              onChange={handleChange}
            />
          </div>
          
          <div>
            <Label htmlFor="clinicAddress">Adresse du cabinet</Label>
            <Input
              id="clinicAddress"
              name="clinicAddress"
              value={formData.clinicAddress}
              onChange={handleChange}
            />
          </div>
          
          <div>
            <Label htmlFor="phone">Téléphone</Label>
            <Input
              id="phone"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
            />
          </div>

          <div>
            <Label htmlFor="diagnosis">Diagnostic</Label>
            <Textarea
              id="diagnosis"
              name="diagnosis"
              value={formData.diagnosis}
              onChange={handleChange}
              rows={4}
            />
          </div>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="startDate">Date de début</Label>
              <Input
                type="date"
                id="startDate"
                name="startDate"
                value={formData.startDate}
                onChange={handleChange}
              />
            </div>
            
            <div>
              <Label htmlFor="endDate">Date de fin</Label>
              <Input
                type="date"
                id="endDate"
                name="endDate"
                value={formData.endDate}
                min={formData.startDate}
                onChange={handleChange}
              />
            </div>
          </div>
          
          <div className="p-4 bg-gray-50 rounded-md">
            <p className="text-sm text-gray-600">
              Durée: <span className="font-medium">{duration} jour(s)</span>
            </p>
          </div>

          <div className="mt-4">
            <h3 className="font-medium mb-2">Aperçu du certificat</h3>
            <div className="p-4 border rounded-md bg-gray-50">
              <p className="text-sm text-gray-600">
                Le certificat sera généré avec les informations saisies ci-dessus.
                Cliquez sur "Imprimer" pour visualiser et imprimer le certificat.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Aperçu du certificat (caché à l'impression) */}
      <div className="hidden print:block">
        <div className="p-8" ref={printRef}>
          <div className="text-center mb-8">
            <div className="text-2xl font-bold mb-2">CABINET DENTAIRE</div>
            <div className="text-lg">Dr. {formData.doctorName}</div>
            <div className="text-sm">Chirurgien-Dentiste</div>
            <div className="text-sm">N° ADELI: {formData.rppsNumber}</div>
          </div>

          <div className="text-right mb-12 text-sm">
            <div>{formData.clinicAddress}</div>
            <div>Tél: {formData.phone}</div>
          </div>

          <div className="text-center mb-12">
            <h1 className="text-2xl font-bold mb-4">CERTIFICAT MÉDICAL</h1>
            <div className="border-t-2 border-b-2 border-black py-2 inline-block px-8">
              D'ARRÊT DE TRAVAIL
            </div>
          </div>

          <div className="mb-8 space-y-6">
            <div className="text-right">
              Fait à <span className="font-semibold">Casablanca</span>, le {formatDate(new Date().toISOString())}
            </div>

            <div>
              <p>Je soussigné(e), Dr. {formData.doctorName}, chirurgien-dentiste,</p>
              <p>certifie avoir examiné ce jour :</p>
            </div>

            <div className="pl-8">
              <p>Nom et prénom : <span className="font-semibold">
                {selectedPatient ? 
                  `${selectedPatient.first_name} ${selectedPatient.last_name}` : 
                  'Veuillez sélectionner un patient'}
              </span></p>
              <p>Né(e) le : <span className="font-semibold">
                {selectedPatient?.date_of_birth ? 
                  formatDate(selectedPatient.date_of_birth) : 'Non spécifié'}
              </span></p>
              <p>Demeurant : <span className="font-semibold">
                {selectedPatient?.address || 'Non spécifié'}
              </span></p>
            </div>

            <div>
              <p>Et avoir constaté les faits suivants :</p>
              <p className="italic mt-2">{formData.diagnosis}</p>
            </div>

            <div>
              <p>En conséquence, je prescris :</p>
              <p className="mt-2">
                Un arrêt de travail de principe pour la période du
                <span className="font-semibold"> {formatDate(formData.startDate)} </span>
                au
                <span className="font-semibold"> {formatDate(formData.endDate)}</span>.
              </p>
              <p className="mt-2">
                Durée : <span className="font-semibold">{duration} jour(s)</span>
              </p>
            </div>

            <div>
              <p>En foi de quoi, le présent certificat est établi pour servir et valoir ce que de droit.</p>
            </div>
          </div>

          <div className="mt-16 text-right">
            <div className="mb-4">Le Chirurgien-Dentiste</div>
            <div className="mt-16">
              <div className="border-t-2 border-black w-1/3 ml-auto"></div>
              <div>Dr. {formData.doctorName}</div>
            </div>
          </div>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{
        __html: `
          @media print {
            body * {
              visibility: hidden;
            }
            .print-content, .print-content * {
              visibility: visible;
            }
            .print-content {
              position: absolute;
              left: 0;
              top: 0;
              width: 100%;
            }
            .no-print {
              display: none !important;
            }
          }
        `
      }} />
    </div>
  );
}
