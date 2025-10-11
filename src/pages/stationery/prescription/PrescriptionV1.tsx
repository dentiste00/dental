import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { usePatients } from '@/hooks/usePatients';
import { cn } from '@/lib/utils';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { ChevronDown, Printer, ArrowLeft, User, Calendar as CalendarIcon, Pill, Plus, X, Pencil, Copy, FileText, Info } from 'lucide-react';

interface Patient {
  id: string;
  first_name: string;
  last_name: string;
  date_of_birth?: string;
  address?: string;
  phone?: string;
}

export function PrescriptionV1() {
  const navigate = useNavigate();
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [isPatientListOpen, setIsPatientListOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [date, setDate] = useState<Date>(new Date());
  const [duration, setDuration] = useState<number>(1);
  const [durationUnit, setDurationUnit] = useState<'jours' | 'semaines' | 'mois'>('jours');
  const [medications, setMedications] = useState<Array<{
    id: string;
    name: string;
    dosage: string;
    duration: number;
    durationUnit: 'jours' | 'semaines' | 'mois';
    frequency: string;
    instructions?: string;
  }>>([{ 
    id: Date.now().toString(),
    name: '', 
    dosage: '', 
    duration: 1,
    durationUnit: 'jours',
    frequency: '1x/jour',
    instructions: ''
  }]);
  const [notes, setNotes] = useState('');
  const [showPatientSearch, setShowPatientSearch] = useState(false);
  
  const { data: patients = [], isLoading } = usePatients();
  const printRef = useRef<HTMLDivElement>(null);

  const filteredPatients = patients.filter(patient => 
    `${patient.first_name} ${patient.last_name}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
    patient.phone?.includes(searchTerm)
  );

  const handlePatientSelect = (patient: Patient) => {
    setSelectedPatient(patient);
    setIsPatientListOpen(false);
  };

  const handleAddMedication = () => {
    setMedications([...medications, { 
      id: Date.now().toString(),
      name: '', 
      dosage: '', 
      duration: 1,
      durationUnit: 'jours',
      frequency: '1x/jour',
      instructions: ''
    }]);
  };

  const handleRemoveMedication = (id: string) => {
    if (medications.length > 1) {
      setMedications(medications.filter(med => med.id !== id));
    }
  };

  const handleMedicationChange = (id: string, field: string, value: any) => {
    setMedications(medications.map(med => 
      med.id === id ? { ...med, [field]: value } : med
    ));
  };

  const frequencyOptions = [
    '1x/jour',
    '2x/jour',
    '3x/jour',
    '4x/jour',
    'Toutes les 6h',
    'Toutes les 8h',
    'Toutes les 12h',
    'Au coucher',
    'Matin et soir',
    'Matin, midi et soir'
  ];

  const durationUnitOptions = [
    { value: 'jours', label: 'Jours' },
    { value: 'semaines', label: 'Semaines' },
    { value: 'mois', label: 'Mois' }
  ];

  const handlePrint = () => {
    const printWindow = window.open('', 'printWindow', 'width=800,height=900');
    if (!printWindow) return;

    const patientInfo = selectedPatient 
      ? `${selectedPatient.first_name} ${selectedPatient.last_name.toUpperCase()}`
      : 'Nouveau patient';

    const medsList = medications
      .filter(med => med.name.trim() !== '')
      .map(med => {
        const durationText = med.duration > 1 ? `${med.duration} ${med.durationUnit}` : `1 ${med.durationUnit.replace('s$', '')}`;
        return `• ${med.name} ${med.dosage} - ${med.frequency} - ${durationText}`;
      })
      .join('<br/>');

    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Ordonnance Médicale</title>
        <style>
          @page { 
            size: A4; 
            margin: 2cm 1.5cm;
            @top-center {
              content: "";
            }
            @bottom-center {
              content: "Ordonnance valable 3 mois à compter de la date d'édition";
              font-size: 10px;
              color: #666;
            }
          }
          body { 
            font-family: Arial, sans-serif; 
            line-height: 1.6;
            color: #333;
          }
          .header { 
            text-align: center; 
            margin-bottom: 30px;
            border-bottom: 1px solid #eee;
            padding-bottom: 20px;
          }
          .header h1 { 
            margin: 0; 
            font-size: 24px;
            color: #1a365d;
            font-weight: 600;
          }
          .header p { 
            margin: 5px 0; 
            color: #4a5568;
          }
          .patient-info { 
            margin: 25px 0; 
            padding: 15px; 
            background-color: #f8fafc;
            border-left: 4px solid #4299e1;
            border-radius: 4px;
          }
          .patient-info p {
            margin: 5px 0;
          }
          .medication { 
            margin: 15px 0;
            padding: 10px 0;
            border-bottom: 1px dashed #e2e8f0;
          }
          .medication:last-child {
            border-bottom: none;
          }
          .signature { 
            margin-top: 60px;
            text-align: right;
          }
          .signature-line { 
            display: inline-block; 
            width: 250px; 
            border-top: 1px solid #000; 
            margin: 10px 0 5px;
          }
          .signature p {
            margin: 5px 0;
          }
          .footer { 
            position: fixed; 
            bottom: 20px; 
            left: 0;
            right: 0;
            text-align: center; 
            font-size: 10px; 
            color: #718096;
          }
          .prescription-title {
            font-size: 16px;
            font-weight: 600;
            color: #2d3748;
            margin: 20px 0 10px;
            padding-bottom: 5px;
            border-bottom: 1px solid #e2e8f0;
          }
          .medication-name {
            font-weight: 600;
            color: #2b6cb0;
          }
          .medication-details {
            margin-left: 20px;
            color: #4a5568;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>ORDONNANCE MÉDICALE</h1>
          <p>Dr. Ikram Jaddi</p>
          <p>Médecin Dentiste</p>
          <p>Agadir</p>
        </div>

        <div class="patient-info">
          <p><strong>Nom du patient:</strong> ${patientInfo}</p>
          <p><strong>Date:</strong> ${format(date, 'dd/MM/yyyy', { locale: fr })}</p>
          ${selectedPatient?.date_of_birth ? `<p><strong>Né(e) le:</strong> ${selectedPatient.date_of_birth}</p>` : ''}
        </div>

        <div class="prescription">
          <div class="prescription-title">TRAITEMENT PRESCRIT</div>
          <div class="medications">
            ${medsList || '<p>Aucun médicament ajouté</p>'}
          </div>
          
          ${notes ? `
          <div class="notes">
            <div class="prescription-title">INSTRUCTIONS PARTICULIÈRES</div>
            <p>${notes.replace(/\n/g, '<br/>')}</p>
          </div>
          ` : ''}
        </div>

        <div class="signature">
          <p>Fait à [Ville], le ${format(date, 'dd/MM/yyyy', { locale: fr })}</p>
          <div class="signature-line"></div>
          <p>Signature et cachet du médecin</p>
        </div>
      </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(printContent);
    printWindow.document.close();
    
    // Délai pour s'assurer que le contenu est chargé avant l'impression
    setTimeout(() => {
      printWindow.print();
    }, 500);
  };

  if (isLoading) {
    return <div>Chargement des données...</div>;
  }

  return (
    <div className="p-4 max-w-6xl mx-auto">
      <div className="flex items-center mb-6">
        <Button variant="ghost" size="icon" onClick={() => window.history.back()} className="mr-2">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-2xl font-bold">Nouvelle Ordonnance</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Formulaire */}
        <div className="lg:col-span-2 space-y-6">
          {/* Carte Patient */}
          <div className="bg-white p-6 rounded-lg shadow-md border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-800 flex items-center">
                <User className="h-5 w-5 mr-2 text-blue-600" />
                Informations du patient
              </h2>
              {selectedPatient && (
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setShowPatientSearch(true)}
                  className="text-sm"
                >
                  Changer de patient
                </Button>
              )}
            </div>
            
            {!selectedPatient || showPatientSearch ? (
              <div className="space-y-4">
                <div>
                  <Label>Rechercher un patient</Label>
                  <div className="relative mt-1">
                    <Input
                      type="text"
                      placeholder="Nom, prénom ou numéro de dossier..."
                      className="pr-10 h-11"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      autoFocus
                    />
                    <User className="absolute right-3 top-3 h-5 w-5 text-gray-400" />
                  </div>
                  
                  {searchTerm && (
                    <div className="mt-2 border rounded-md bg-white shadow-lg max-h-60 overflow-auto">
                      {filteredPatients.length > 0 ? (
                        filteredPatients.map((patient) => (
                          <div
                            key={patient.id}
                            className="p-3 hover:bg-blue-50 cursor-pointer border-b last:border-b-0 transition-colors"
                            onClick={() => {
                              setSelectedPatient(patient);
                              setSearchTerm('');
                              setShowPatientSearch(false);
                            }}
                          >
                            <div className="font-medium text-gray-900">
                              {patient.first_name} {patient.last_name.toUpperCase()}
                            </div>
                            {patient.date_of_birth && (
                              <div className="text-sm text-gray-600">
                                Né(e) le {new Date(patient.date_of_birth).toLocaleDateString('fr-FR')}
                                {patient.phone && ` • ${patient.phone}`}
                              </div>
                            )}
                          </div>
                        ))
                      ) : (
                        <div className="p-3 text-gray-500">Aucun patient trouvé</div>
                      )}
                    </div>
                  )}
                </div>
                
                <div className="flex justify-end">
                  <Button 
                    variant="ghost" 
                    onClick={() => {
                      setShowPatientSearch(false);
                      if (selectedPatient) setSearchTerm('');
                    }}
                  >
                    Annuler
                  </Button>
                </div>
              </div>
            ) : (
              <div className="p-4 bg-blue-50 rounded-lg border border-blue-100">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-semibold text-gray-900">
                      {selectedPatient.first_name} {selectedPatient.last_name.toUpperCase()}
                    </h3>
                    {selectedPatient.date_of_birth && (
                      <p className="text-sm text-gray-600">
                        Né(e) le {new Date(selectedPatient.date_of_birth).toLocaleDateString('fr-FR')}
                      </p>
                    )}
                    {selectedPatient.phone && (
                      <p className="text-sm text-gray-600 mt-1">
                        Tél: {selectedPatient.phone}
                      </p>
                    )}
                  </div>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 text-gray-500 hover:text-blue-600"
                    onClick={() => setShowPatientSearch(true)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Carte Médicaments */}
          <div className="bg-white p-6 rounded-lg shadow-md border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-800 flex items-center">
                <Pill className="h-5 w-5 mr-2 text-green-600" />
                Traitement prescrit
              </h2>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="text-sm"
                  onClick={() => {
                    const newMeds = [...medications];
                    newMeds[0] = { 
                      ...newMeds[0], 
                      name: 'PARACETAMOL 1000mg',
                      dosage: '1 comprimé',
                      frequency: '3x/jour',
                      duration: 5,
                      durationUnit: 'jours',
                      instructions: 'À prendre en cas de douleur, sans dépasser 3g par jour'
                    };
                    setMedications(newMeds);
                  }}
                >
                  Exemple
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-sm"
                  onClick={() => {
                    setMedications([{ 
                      id: Date.now().toString(),
                      name: '', 
                      dosage: '', 
                      duration: 1,
                      durationUnit: 'jours',
                      frequency: '1x/jour'
                    }]);
                  }}
                >
                  Réinitialiser
                </Button>
              </div>
            </div>
            
            <div className="space-y-4">
              {medications.map((med) => (
                <div key={med.id} className="border border-gray-200 rounded-lg p-4 hover:border-blue-200 transition-colors">
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="font-medium text-gray-900">Médicament</h3>
                    {medications.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-red-500 hover:bg-red-50"
                        onClick={() => handleRemoveMedication(med.id)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                  
                  <div className="space-y-4">
                    <div>
                      <Label className="text-sm font-medium text-gray-700">Nom du médicament *</Label>
                      <Input
                        placeholder="Ex: PARACETAMOL 1000mg"
                        value={med.name}
                        onChange={(e) => handleMedicationChange(med.id, 'name', e.target.value)}
                        className="mt-1 h-10"
                      />
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm font-medium text-gray-700">Posologie *</Label>
                        <Input
                          placeholder="Ex: 1 comprimé"
                          value={med.dosage}
                          onChange={(e) => handleMedicationChange(med.id, 'dosage', e.target.value)}
                          className="mt-1 h-10"
                        />
                      </div>
                      
                      <div>
                        <Label className="text-sm font-medium text-gray-700">Fréquence *</Label>
                        <select
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 mt-1"
                          value={med.frequency}
                          onChange={(e) => handleMedicationChange(med.id, 'frequency', e.target.value)}
                        >
                          {frequencyOptions.map(option => (
                            <option key={option} value={option}>{option}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm font-medium text-gray-700">Durée du traitement *</Label>
                        <div className="flex mt-1">
                          <Input
                            type="number"
                            min="1"
                            value={med.duration}
                            onChange={(e) => handleMedicationChange(med.id, 'duration', parseInt(e.target.value) || 1)}
                            className="h-10 rounded-r-none border-r-0"
                          />
                          <select
                            className="flex h-10 rounded-l-none rounded-r-md border border-l-0 border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            value={med.durationUnit}
                            onChange={(e) => handleMedicationChange(med.id, 'durationUnit', e.target.value as 'jours' | 'semaines' | 'mois')}
                          >
                            <option value="jours">Jours</option>
                            <option value="semaines">Semaines</option>
                            <option value="mois">Mois</option>
                          </select>
                        </div>
                      </div>
                      
                      <div className="flex items-end">
                        <Button
                          type="button"
                          variant="outline"
                          className="w-full h-10 text-sm"
                          onClick={() => {
                            // Dupliquer ce médicament
                            const newMed = { ...med, id: Date.now().toString() };
                            setMedications([...medications, newMed]);
                          }}
                        >
                          <Copy className="h-4 w-4 mr-2" />
                          Dupliquer
                        </Button>
                      </div>
                    </div>
                    
                    <div>
                      <Label className="text-sm font-medium text-gray-700">Instructions particulières (optionnel)</Label>
                      <Input
                        placeholder="Ex: À prendre au cours des repas"
                        value={med.instructions || ''}
                        onChange={(e) => handleMedicationChange(med.id, 'instructions', e.target.value)}
                        className="mt-1 h-10"
                      />
                    </div>
                  </div>
                </div>
              ))}
              
              <Button
                type="button"
                variant="outline"
                className="w-full mt-2 h-11 border-dashed border-2 border-gray-300 hover:border-blue-400 bg-gray-50 hover:bg-blue-50 transition-colors"
                onClick={handleAddMedication}
              >
                <Plus className="mr-2 h-5 w-5 text-blue-600" />
                <span className="text-blue-700 font-medium">Ajouter un médicament</span>
              </Button>
            </div>
          </div>

          {/* Carte Instructions */}
          <div className="bg-white p-6 rounded-lg shadow-md border border-gray-100">
            <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
              <FileText className="h-5 w-5 mr-2 text-purple-600" />
              Instructions générales
            </h2>
            
            <div className="space-y-4">
              <div>
                <Label className="text-sm font-medium text-gray-700">Date de l'ordonnance</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        'w-full justify-start text-left font-normal h-11 mt-1',
                        !date && 'text-muted-foreground'
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {date ? format(date, 'PPP', { locale: fr }) : <span>Choisir une date</span>}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={date}
                      onSelect={(newDate) => newDate && setDate(newDate)}
                      initialFocus
                      locale={fr}
                    />
                  </PopoverContent>
                </Popover>
              </div>
              
              <div>
                <Label className="text-sm font-medium text-gray-700">Instructions supplémentaires (optionnel)</Label>
                <Textarea
                  placeholder="Ex: Renouvellement possible 1 fois, Arrêt du traitement en cas d'effets indésirables..."
                  className="min-h-[120px] mt-1"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
              
              <div className="pt-2">
                <Label className="text-sm font-medium text-gray-700">Durée de validité de l'ordonnance</Label>
                <div className="flex items-center space-x-4 mt-2">
                  <div className="flex-1">
                    <Input
                      type="number"
                      min="1"
                      max="12"
                      value={duration}
                      onChange={(e) => setDuration(parseInt(e.target.value) || 1)}
                      className="h-10"
                    />
                  </div>
                  <select
                    className="flex h-10 w-40 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    value={durationUnit}
                    onChange={(e) => setDurationUnit(e.target.value as 'jours' | 'semaines' | 'mois')}
                  >
                    <option value="jours">Jours</option>
                    <option value="semaines">Semaines</option>
                    <option value="mois">Mois</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
          
          <div className="flex justify-end space-x-3 pt-2">
            <Button 
              variant="outline" 
              onClick={() => window.history.back()}
              className="h-11 px-6"
            >
              Annuler
            </Button>
            <Button 
              onClick={handlePrint}
              className="h-11 px-6 bg-blue-600 hover:bg-blue-700"
              disabled={!selectedPatient || medications.every(m => !m.name.trim())}
            >
              <Printer className="mr-2 h-4 w-4" />
              Imprimer l'ordonnance
            </Button>
          </div>
        </div>

        {/* Aperçu */}
        <div className="lg:col-span-1">
          <div className="sticky top-4">
            <div className="bg-white p-6 rounded-lg shadow-lg border border-gray-200">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold text-gray-800">Aperçu</h2>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={handlePrint}
                  disabled={!selectedPatient || medications.every(m => !m.name.trim())}
                  className="text-blue-600 hover:bg-blue-50"
                >
                  <Printer className="h-4 w-4 mr-1" />
                  Imprimer
                </Button>
              </div>
              
              <div className="border-2 border-gray-100 rounded bg-white p-4 min-h-[800px] overflow-auto">
                <div className="text-center mb-6">
                  <h1 className="text-xl font-bold text-blue-800">ORDONNANCE MÉDICALE</h1>
                  <p className="text-gray-700">Dr. [Votre Nom] - [Spécialité]</p>
                  <p className="text-sm text-gray-600">[Adresse du cabinet] - Tél: [Votre téléphone]</p>
                  <p className="text-xs text-gray-500 mt-1">N° RPPS: [Votre numéro RPPS]</p>
                </div>
                
                <div className="border-t border-b border-gray-200 py-3 my-4">
                  <p className="font-medium">
                    <span className="text-gray-600">Nom:</span>{' '}
                    <span className="text-gray-900">
                      {selectedPatient ? `${selectedPatient.first_name} ${selectedPatient.last_name.toUpperCase()}` : '____________________'}
                    </span>
                  </p>
                  <div className="grid grid-cols-2 gap-4 mt-2">
                    <p className="text-sm">
                      <span className="text-gray-500">Date:</span>{' '}
                      <span className="font-medium">{format(date, 'dd/MM/yyyy', { locale: fr })}</span>
                    </p>
                    {selectedPatient?.date_of_birth && (
                      <p className="text-sm">
                        <span className="text-gray-500">Né(e) le:</span>{' '}
                        <span className="font-medium">
                          {new Date(selectedPatient.date_of_birth).toLocaleDateString('fr-FR')}
                        </span>
                      </p>
                    )}
                  </div>
                </div>
                
                <div className="mb-6">
                  <h3 className="text-md font-semibold text-gray-800 border-b border-gray-200 pb-1 mb-3">
                    TRAITEMENT PRESCRIT
                  </h3>
                  
                  {medications.filter(m => m.name.trim() !== '').length > 0 ? (
                    <ul className="space-y-4">
                      {medications
                        .filter(m => m.name.trim() !== '')
                        .map((med, index) => {
                          const durationText = med.duration > 1 
                            ? `${med.duration} ${med.durationUnit}` 
                            : `1 ${med.durationUnit.replace('s$', '')}`;
                            
                          return (
                            <li key={med.id} className="border-b border-gray-100 pb-3 last:border-0 last:pb-0">
                              <div className="font-medium text-blue-700">
                                {med.name}
                              </div>
                              <div className="ml-4 text-gray-800">
                                <p>• {med.dosage} - {med.frequency}</p>
                                <p>• Durée: {durationText}</p>
                                {med.instructions && (
                                  <p className="mt-1 text-sm text-gray-600">
                                    <span className="font-medium">Note:</span> {med.instructions}
                                  </p>
                                )}
                              </div>
                            </li>
                          );
                      })}
                    </ul>
                  ) : (
                    <p className="text-gray-500 italic">Aucun médicament ajouté</p>
                  )}
                </div>
                
                {notes && (
                  <div className="mt-6 pt-4 border-t">
                    <h3 className="text-md font-semibold text-gray-800 mb-2">INSTRUCTIONS PARTICULIÈRES</h3>
                    <p className="whitespace-pre-line text-gray-800">{notes}</p>
                  </div>
                )}
                
                <div className="mt-12 pt-4 text-right">
                  <p className="text-sm text-gray-600">
                    Fait à [Ville], le {format(date, 'dd/MM/yyyy', { locale: fr })}
                  </p>
                  <div className="mt-10">
                    <div className="inline-block border-t border-gray-400 w-48 mt-2"></div>
                    <p className="text-sm text-gray-600">Signature et cachet du médecin</p>
                  </div>
                </div>
                
                <div className="mt-8 pt-4 border-t text-center">
                  <p className="text-xs text-gray-500">
                    Ordonnance valable {duration} {durationUnit} à compter de la date d'édition
                  </p>
                </div>
              </div>
            </div>
            
            <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <h3 className="font-medium text-yellow-800 mb-2 flex items-center">
                <Info className="h-4 w-4 mr-2 text-yellow-500" />
                Conseils pour l'ordonnance
              </h3>
              <ul className="text-sm text-yellow-700 space-y-1 list-disc pl-5">
                <li>Vérifiez les allergies du patient</li>
                <li>Vérifiez les interactions médicamenteuses</li>
                <li>Adaptez les posologies selon l'âge et le poids</li>
                <li>Précisez la durée du traitement</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PrescriptionV1;
