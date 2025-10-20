import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { usePatients, useAddPatient, useDeletePatient } from '@/hooks/usePatients';
import { cn } from '@/lib/utils';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { ChevronDown, Printer, ArrowLeft, User, Calendar as CalendarIcon, UserPlus, Trash2 } from 'lucide-react';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList
} from '@/components/ui/command';

interface Patient {
  id: string;
  first_name: string;
  last_name: string;
  date_of_birth?: string;
  address?: string;
  phone?: string;
}

export function MedicalCertificateV2() {
  const navigate = useNavigate();
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [isPatientListOpen, setIsPatientListOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [date, setDate] = useState<Date>(new Date());
  const [startDate1, setStartDate1] = useState<Date>();
  const [endDate1, setEndDate1] = useState<Date>();
  const [startDate2, setStartDate2] = useState<Date>();
  const [endDate2, setEndDate2] = useState<Date>();
  const [notes, setNotes] = useState('');
  const [certificateType, setCertificateType] = useState<'arrete' | 'aptitude' | 'scolarite'>('arrete');
  const [includeSignature, setIncludeSignature] = useState(true);
  const [place, setPlace] = useState('Agadir');
  const [activity, setActivity] = useState('');
  
  const { data: patients = [], isLoading } = usePatients();
  const addPatient = useAddPatient();
  const deletePatient = useDeletePatient();
  
  // États pour le formulaire d'ajout de patient
  const [showAddPatientForm, setShowAddPatientForm] = useState(false);
  const [newPatientForm, setNewPatientForm] = useState({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    address: '',
    phone: ''
  });
  const printRef = useRef<HTMLDivElement>(null);

  const filteredPatients = patients.filter(patient => 
    `${patient.first_name} ${patient.last_name}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
    patient.phone?.includes(searchTerm)
  );

  const handlePatientSelect = (patient: Patient) => {
    setSelectedPatient(patient);
    setIsPatientListOpen(false);
  };

  // Fonction pour ajouter un nouveau patient
  const handleAddNewPatient = async () => {
    if (!newPatientForm.first_name || !newPatientForm.last_name) {
      alert('Le prénom et le nom sont obligatoires');
      return;
    }

    try {
      const newPatient = await addPatient.mutateAsync(newPatientForm);
      setSelectedPatient(newPatient);
      setShowAddPatientForm(false);
      setNewPatientForm({
        first_name: '',
        last_name: '',
        date_of_birth: '',
        address: '',
        phone: ''
      });
    } catch (error) {
      console.error('Erreur lors de l\'ajout du patient:', error);
      alert('Erreur lors de l\'ajout du patient');
    }
  };

  // Fonction pour supprimer un patient
  const handleDeletePatient = async (patientId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce patient ?')) {
      return;
    }

    try {
      await deletePatient.mutateAsync(patientId);
      if (selectedPatient?.id === patientId) {
        setSelectedPatient(null);
      }
    } catch (error) {
      console.error('Erreur lors de la suppression du patient:', error);
      alert('Erreur lors de la suppression du patient');
    }
  };

  const handlePrint = () => {
    if (!selectedPatient) {
      alert('Veuillez sélectionner un patient');
      return;
    }
    
    // Créer un clone du contenu à imprimer
    const printContent = printRef.current?.cloneNode(true) as HTMLElement;
    if (!printContent) return;
    
    // S'assurer que le pied de page est visible
    const footer = printContent.querySelector('.mt-8.pt-4.text-center');
    if (footer) {
      footer.classList.add('print-footer');
    }
    
    // Créer une nouvelle fenêtre avec un nom spécifique pour éviter 'about:blank'
    const printWindow = window.open('', 'printWindow');
    if (!printWindow) return;
    
    // Copier les styles du document actuel
    const styles = Array.from(document.styleSheets);
    
    // Écrire le contenu dans la nouvelle fenêtre
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Certificat Médical</title>
          <base href="${window.location.origin}" />
          <style>
            @page { 
              size: A4; 
              margin: 15mm 15mm 20mm 15mm;
              @top-center {
                content: "";
              }
              @bottom-center {
                content: "";
              }
            }
            
            body {
              margin: 0;
              padding: 0;
              font-family: 'Arial', sans-serif;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
              line-height: 1.4;
              color: #1a1a1a;
            }
            
            .print-content {
              width: 100%;
              max-width: 210mm;
              min-height: 100vh;
              margin: 0 auto;
              padding: 15mm;
              box-sizing: border-box;
              position: relative;
              background: white;
              box-shadow: 0 0 10px rgba(0,0,0,0.1);
              display: flex;
              flex-direction: column;
            }
            
            .print-footer {
              position: absolute;
              bottom: 20px;
              left: 0;
              right: 0;
              padding: 0 15mm;
              margin-top: 30px;
            }
            
            .no-print {
              display: none !important;
            }
            
            /* Styles pour l'en-tête */
            .certificate-header {
              text-align: center;
              margin-bottom: 20px;
              padding-bottom: 10px;
              border-bottom: 2px solid rgb(75, 111, 184);
            }
            
            .certificate-header h1 {
              color: rgb(4, 45, 128);
              font-size: 24px;
              margin: 0 0 5px 0;
              font-weight: 700;
            }
            
            .certificate-header p {
              margin: 5px 0;
              color: #333;
              font-size: 14px;
            }
            
            /* Styles pour le contenu principal */
            .certificate-body {
              margin: 30px 0;
              line-height: 1.6;
            }
            
            /* Styles pour le pied de page */
            .certificate-footer {
              margin-top: 50px;
              padding-top: 20px;
              border-top: 1px solid rgb(75, 111, 184);
              font-size: 11px;
              color: rgb(4, 45, 128);
              text-align: center;
            }
            
            /* Styles pour les sections médicales */
            .medical-info {
              margin: 30px 0;
            }
            
            .medical-section {
              margin-bottom: 25px;
            }
            
            .medical-item {
              background-color: #f8f9fa;
              padding: 15px;
              border-radius: 5px;
              border-left: 4px solid rgb(75, 111, 184);
            }
            
            .medical-dates {
              display: flex;
              justify-content: space-between;
              margin: 10px 0;
            }
            
            .date-range {
              flex: 1;
            }
            
            .date-label {
              font-weight: 600;
              color: rgb(4, 45, 128);
            }
            
            /* Styles pour les signatures */
            .signature-section {
              margin-top: 60px;
              display: flex;
              justify-content: space-between;
            }
            
            .signature-box {
              width: 48%;
              text-align: center;
            }
            
            .signature-line {
              height: 1px;
              background-color: #000;
              margin: 30px 0 5px;
              position: relative;
            }
            
            .signature-line:after {
              content: "";
              position: absolute;
              bottom: -10px;
              left: 0;
              right: 0;
              height: 1px;
              background-color: #000;
            }
            
            .signature-label {
              font-size: 11px;
              color: rgb(18, 77, 194);
              margin-top: 15px;
              font-weight: 500;
            }
            
            /* Styles pour les médias d'impression */
            @media print {
              @page {
                size: A4;
                margin: 15mm 15mm 20mm 15mm;
              }
              
              body {
                background: white !important;
                color: #000;
              }
              
              .print-content {
                margin: 0;
                padding: 15mm;
                box-shadow: none;
                width: 100%;
                height: 100%;
              }
              
              .no-print {
                display: none !important;
              }
              
              .page-break {
                page-break-before: always;
                margin: 0;
                padding: 0;
              }
            }
            
            .footer-print {
              position: absolute;
              bottom: 15mm;
              left: 15mm;
              right: 15mm;
              text-align: center;
              font-size: 9px;
              color: #555;
              font-style: italic;
              padding: 8px 15px;
              border-top: 1px solid #f0f0f0;
              background-color: #fff;
            }
            
            @media print {
              body {
                background: white !important;
              }
              .print-content {
                box-shadow: none;
                margin: 0;
                width: 100%;
                height: 100%;
              }
              
              @page {
                size: A4;
                margin: 15mm 15mm 25mm 15mm;
              }
              
              @page :footer {
                display: none;
              }
              
              @page :first {
                margin-top: 0;
              }
            }
            
            /* Pied de page coordonnées autonome (sans Tailwind) */
            .contact-footer {
              margin-top: 10px;
              font-family: Arial, sans-serif;
              font-size: 12px;
              color: #1f2937; /* gris foncé */
            }
            .contact-footer .box {
              background: #eaf2ff; /* équivalent bg-blue-50 */
              border: 1px solid #bfdbfe; /* équivalent border-blue-200 */
              border-radius: 8px;
              padding: 12px 16px;
            }
            .contact-footer .row { margin: 4px 0; text-align: center; }
            .contact-footer .muted { font-size: 11px; color: #6b7280; text-align: center; margin-bottom: 6px; }
            .contact-footer .emoji { margin-right: 6px; }
            /* Laisser en flux sous la phrase du pied de page */
            
            ${Array.from(styles)
              .map(sheet => {
                try {
                  const rules = Array.from(sheet.cssRules || []).map(r => r.cssText).join('\n');
                  return rules;
                } catch (e) {
                  return '';
                }
              })
              .join('\n')}
          </style>
        </head>
        <body>
          <div class="print-content">
            <div class="certificate-content">
              ${printContent.innerHTML}
              <div class="certificate-footer">
                <p>Ce document est établi à la demande du patient et ne peut être utilisé qu'à des fins médicales.</p>
                <p>La reproduction ou la modification de ce certificat est strictement interdite.</p>
                <!-- Coordonnées sous la phrase du pied de page -->
                <div class="contact-footer">
                  <div class="box">
                    <div class="row"><span class="emoji">📞</span>Tél : 06 58 44 43 43 / 05 28 22 22 49</div>
                    <div class="row">السوَيْقة حي المحمدي فوق صالون أمواج</div>
                    <div class="row"><span class="emoji">📍</span>Appartement N° 3, 1er Étage, Rue Inezgane, Hay Mohammadi - Agadir</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <script>
            // Lancer l'impression automatiquement
            window.onload = function() {
              // Forcer le chargement des polices
              document.fonts.ready.then(() => {
                setTimeout(() => {
                  window.print();
                  // Fermer après impression
                  // Désactiver la fermeture automatique pour éviter les problèmes d'affichage
                  // La fenêtre devra être fermée manuellement par l'utilisateur
                }, 500);
              });
            };
          </script>
        </body>
      </html>
    `);
    
    printWindow.document.close();
  };

  const calculateDays = (start?: Date, end?: Date) => {
    if (!start || !end) return 0;
    return Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  };

  const formatDate = (date?: Date) => {
    if (!date) return '';
    return format(date, 'dd/MM/yyyy');
  };

  if (isLoading) {
    return <div>Chargement des données...</div>;
  }

  return (
    <div className="container mx-auto p-4">
      <div className="mb-6">
        <Button
          variant="outline"
          onClick={() => navigate(-1)}
          className="mb-4 no-print"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Retour
        </Button>

        <div className="flex justify-between items-center mb-6 no-print">
          <h1 className="text-2xl font-bold">Certificat médical</h1>
          <Button 
            onClick={handlePrint}
            disabled={!selectedPatient}
            className={cn(!selectedPatient && 'opacity-50 cursor-not-allowed')}
          >
            <Printer className="mr-2 h-4 w-4" />
            Imprimer le certificat
          </Button>
        </div>
      </div>

      <div className="space-y-6">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Patient</Label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowAddPatientForm(!showAddPatientForm)}
              className="h-8"
            >
              <UserPlus className="h-4 w-4 mr-1" />
              Nouveau
            </Button>
          </div>
          
          {showAddPatientForm && (
            <div className="border rounded-lg p-4 space-y-3 bg-gray-50">
              <h3 className="font-medium text-gray-800">Ajouter un nouveau patient</h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Prénom *</Label>
                  <Input
                    placeholder="Prénom"
                    value={newPatientForm.first_name}
                    onChange={(e) => setNewPatientForm({...newPatientForm, first_name: e.target.value})}
                    className="h-9"
                  />
                </div>
                <div>
                  <Label className="text-xs">Nom *</Label>
                  <Input
                    placeholder="Nom"
                    value={newPatientForm.last_name}
                    onChange={(e) => setNewPatientForm({...newPatientForm, last_name: e.target.value})}
                    className="h-9"
                  />
                </div>
                <div>
                  <Label className="text-xs">Date de naissance</Label>
                  <Input
                    type="date"
                    value={newPatientForm.date_of_birth}
                    onChange={(e) => setNewPatientForm({...newPatientForm, date_of_birth: e.target.value})}
                    className="h-9"
                  />
                </div>
                <div>
                  <Label className="text-xs">Téléphone</Label>
                  <Input
                    placeholder="Téléphone"
                    value={newPatientForm.phone}
                    onChange={(e) => setNewPatientForm({...newPatientForm, phone: e.target.value})}
                    className="h-9"
                  />
                </div>
              </div>
              <div>
                <Label className="text-xs">Adresse</Label>
                <Input
                  placeholder="Adresse complète"
                  value={newPatientForm.address}
                  onChange={(e) => setNewPatientForm({...newPatientForm, address: e.target.value})}
                  className="h-9"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <Button
                  type="button"
                  onClick={handleAddNewPatient}
                  disabled={addPatient.isPending}
                  className="flex-1 h-9"
                >
                  {addPatient.isPending ? 'Ajout...' : 'Ajouter'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowAddPatientForm(false)}
                  className="h-9"
                >
                  Annuler
                </Button>
              </div>
            </div>
          )}
          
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
            <PopoverContent className="w-[420px] p-0" align="start">
              <Command>
                <CommandInput placeholder="Rechercher un patient..." />
                <CommandEmpty>Aucun patient trouvé</CommandEmpty>
                <CommandList>
                  <CommandGroup heading="Patients">
                    {patients.map((p) => (
                      <CommandItem
                        key={p.id}
                        value={`${p.first_name} ${p.last_name} ${p.phone || ''}`}
                        onSelect={() => {
                          setSelectedPatient(p);
                          setIsPatientListOpen(false);
                        }}
                      >
                        <div className="flex items-center justify-between w-full">
                          <div className="flex flex-col flex-1">
                            <span className="font-medium">{p.first_name} {p.last_name.toUpperCase()}</span>
                            <span className="text-xs text-gray-500">
                              {p.phone || 'Sans téléphone'}{p.date_of_birth ? ` • Né(e) le ${new Date(p.date_of_birth).toLocaleDateString('fr-FR')}` : ''}
                            </span>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeletePatient(p.id);
                            }}
                            disabled={deletePatient.isPending}
                            className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </div>
        {/* Type de certificat et options */}
        <div className="space-y-4 no-print">
          <div className="space-y-2">
            <Label>Type de certificat</Label>
            <div className="flex gap-2">
              <Button type="button" variant={certificateType === 'arrete' ? 'default' : 'outline'} onClick={() => setCertificateType('arrete')}>Arrêt de travail</Button>
              <Button type="button" variant={certificateType === 'aptitude' ? 'default' : 'outline'} onClick={() => setCertificateType('aptitude')}>Aptitude</Button>
              <Button type="button" variant={certificateType === 'scolarite' ? 'default' : 'outline'} onClick={() => setCertificateType('scolarite')}>Absence scolaire</Button>
            </div>
          </div>
          {certificateType === 'aptitude' && (
            <div className="space-y-2">
              <Label>Activité/Objet</Label>
              <Input value={activity} onChange={(e) => setActivity(e.currentTarget.value)} placeholder="Ex: pratique sportive, reprise du travail, concours..." />
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Lieu (Fait à)</Label>
              <Input value={place} onChange={(e) => setPlace(e.currentTarget.value)} />
            </div>
            <div className="space-y-2 flex items-end gap-2">
              <input id="sig_toggle" type="checkbox" checked={includeSignature} onChange={(e) => setIncludeSignature(e.currentTarget.checked)} className="h-4 w-4" />
              <Label htmlFor="sig_toggle" className="cursor-pointer">Inclure la signature</Label>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Date du certificat</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !date && "text-muted-foreground"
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

            <div className="space-y-2">
              <Label>1er arrêt de travail</Label>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs">Du</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !startDate1 && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {startDate1 ? format(startDate1, 'PPP', { locale: fr }) : <span>Début</span>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={startDate1}
                        onSelect={(newDate) => newDate && setStartDate1(newDate)}
                        initialFocus
                        locale={fr}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">Au</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !endDate1 && "text-muted-foreground"
                        )}
                        disabled={!startDate1}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {endDate1 ? format(endDate1, 'PPP', { locale: fr }) : <span>Fin</span>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={endDate1}
                        onSelect={(newDate) => newDate && setEndDate1(newDate)}
                        initialFocus
                        locale={fr}
                        disabled={(date) => startDate1 ? date < startDate1 : false}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
              {startDate1 && endDate1 && (
                <div className="text-sm text-muted-foreground">
                  Durée: {calculateDays(startDate1, endDate1)} jour(s)
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label>2ème arrêt de travail (optionnel)</Label>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs">Du</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !startDate2 && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {startDate2 ? format(startDate2, 'PPP', { locale: fr }) : <span>Début</span>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={startDate2}
                        onSelect={(newDate) => newDate && setStartDate2(newDate)}
                        initialFocus
                        locale={fr}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">Au</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !endDate2 && "text-muted-foreground"
                        )}
                        disabled={!startDate2}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {endDate2 ? format(endDate2, 'PPP', { locale: fr }) : <span>Fin</span>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={endDate2}
                        onSelect={(newDate) => newDate && setEndDate2(newDate)}
                        initialFocus
                        locale={fr}
                        disabled={(date) => startDate2 ? date < startDate2 : false}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
              {startDate2 && endDate2 && (
                <div className="text-sm text-muted-foreground">
                  Durée: {calculateDays(startDate2, endDate2)} jour(s)
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label>Observations</Label>
              <Textarea
                placeholder="Observations complémentaires..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
              />
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm border">
            <div className="print-content" ref={printRef}>
              <style>
                {`
                  @page { 
                    size: A4; 
                    margin: 10mm 15mm;
                  }
                  
                  @media print {
                    html, body {
                      height: 297mm;
                      width: 210mm;
                      margin: 0;
                      padding: 0;
                    }
                    
                    .print-content {
                      page-break-after: avoid;
                      page-break-before: avoid;
                      page-break-inside: avoid;
                    }
                    
                    .certificate-content {
                      font-size: 12px;
                      line-height: 1.4;
                    }
                    
                    .medical-info, .observations {
                      margin: 15px 0;
                    }
                    
                    .certificate-footer {
                      margin-top: 30px;
                      padding-top: 15px;
                    }
                  }  
                    @top-center {
                      content: "";
                      height: 10mm;
                      border-top: 2px solid #1e40af;
                      position: absolute;
                      top: 0;
                      left: 0;
                      right: 0;
                    }
                    
                    @bottom-center {
                      content: "";
                      height: 10mm;
                      border-bottom: 2px solid #1e40af;
                      position: absolute;
                      bottom: 0;
                      left: 0;
                      right: 0;
                    }
                  }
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
                      padding: 0;
                      margin: 0;
                    }
                    .no-print {
                      display: none !important;
                    }
                  }
                  /* En-tête simplifié */
                  .certificate-header {
                    text-align: center;
                    margin-bottom: 30px;
                    padding-bottom: 15px;
                    border-bottom: 2px solid #1e40af;
                  }
                  
                  .header-content {
                    margin-bottom: 10px;
                  }
                  
                  .doctor-name {
                    font-size: 16px;
                    font-weight: 600;
                    color: #1e40af;
                    margin-bottom: 5px;
                    text-transform: uppercase;
                    letter-spacing: 1px;
                  }
                  
                  .certificate-title {
                    font-size: 18px;
                    font-weight: 700;
                    color: #1e40af;
                    margin: 0;
                    text-transform: uppercase;
                    letter-spacing: 1px;
                  }
                  
                  .certificate-meta {
                    display: flex;
                    justify-content: space-between;
                    margin-bottom: 25px;
                    padding-bottom: 15px;
                    border-bottom: 1px solid #e5e7eb;
                  }
                  
                  .meta-row {
                    font-size: 13px;
                  }
                  
                  .meta-label {
                    font-weight: 600;
                    margin-right: 5px;
                    color: #4b5563;
                  }
                  
                  .meta-value {
                    color: #1f2937;
                    font-weight: 500;
                  }
                  /* Contenu principal */
                  .certificate-content {
                    font-size: 14px;
                    line-height: 1.6;
                  }
                  
                  .certificate-text {
                    margin-bottom: 25px;
                  }
                  
                  .patient-info {
                    margin: 20px 0;
                    padding: 15px;
                    background-color: #f9fafb;
                    border-radius: 6px;
                    border-left: 3px solid #1e40af;
                  }
                  
                  .info-row {
                    margin-bottom: 10px;
                    display: flex;
                  }
                  
                  .info-label {
                    font-weight: 600;
                    min-width: 120px;
                    color: #4b5563;
                  }
                  
                  .info-value {
                    flex: 1;
                    border-bottom: 1px solid #e5e7eb;
                    padding-bottom: 3px;
                  }
                  /* Observations */
                  .observations {
                    margin: 30px 0;
                    padding-top: 20px;
                    border-top: 1px solid #e5e7eb;
                  }
                  
                  .observations h3 {
                    color: #1e40af;
                    font-size: 15px;
                    margin-bottom: 15px;
                  }
                  
                  .notes-content {
                    background-color: #f9fafb;
                    border-radius: 6px;
                    padding: 15px;
                    min-height: 80px;
                  }
                  
                  .notes-content p {
                    margin: 0 0 10px 0;
                  }
                  
                  .notes-content p:last-child {
                    margin-bottom: 0;
                  }
                  /* Section médicale */
                  .medical-info {
                    margin: 30px 0;
                  }
                  
                  .medical-info h3 {
                    color: #1e40af;
                    font-size: 15px;
                    margin-bottom: 15px;
                    padding-bottom: 5px;
                    border-bottom: 1px solid #e5e7eb;
                  }
                  
                  .medical-info h4 {
                    color: #374151;
                    font-size: 14px;
                    margin: 20px 0 10px 0;
                  }
                  
                  .medical-section {
                    margin-bottom: 20px;
                  }
                  
                  .medical-item {
                    background-color: #f8fafc;
                    border: 1px solid #e5e7eb;
                    border-radius: 6px;
                    padding: 15px;
                    margin-bottom: 15px;
                  }
                  
                  .medical-duration {
                    display: flex;
                    align-items: center;
                    margin-bottom: 10px;
                  }
                  
                  .duration-label {
                    font-weight: 600;
                    margin-right: 8px;
                    color: #4b5563;
                  }
                  
                  .duration-value {
                    font-weight: 500;
                    color: #1e40af;
                  }
                  
                  .medical-dates {
                    display: flex;
                    gap: 20px;
                    margin-bottom: 10px;
                  }
                  
                  .date-range {
                    display: flex;
                    align-items: center;
                  }
                  
                  .date-label {
                    margin-right: 5px;
                    color: #4b5563;
                  }
                  
                  .date-value {
                    font-weight: 500;
                  }
                  
                  .medical-note {
                    font-size: 13px;
                    color: #6b7280;
                    font-style: italic;
                  }
                  
                  .no-dates {
                    color: #9ca3af;
                    font-style: italic;
                    text-align: center;
                    padding: 15px;
                    background-color: #f9fafb;
                    border-radius: 6px;
                  }
                  /* Pied de page */
                  .certificate-footer {
                    margin-top: 30px;
                    padding-top: 20px;
                    border-top: 1px solidrgb(75, 111, 184);
                    font-size: 11px;
                    color:rgb(4, 45, 128);
                    text-align: center;
                  }
                  
                  .signature-section {
                    text-align: center;
                    width: 200px;
                    margin: 0 auto;
                    padding: 20px 0;
                  }
                  
                  .signature-line {
                    height: 1px;
                    background-color: #000;
                    width: 80%;
                    margin: 0 auto 5px;
                    position: relative;
                  }
                  
                  .signature-line:after {
                    content: '';
                    position: absolute;
                    bottom: -2px;
                    left: 0;
                    right: 0;
                    height: 1px;
                    background-color: #000;
                  }
                  
                  .signature-line {
                    height: 1px;
                    background-color: #000;
                    margin: 0 auto 5px;
                    width: 80%;
                    position: relative;
                  }
                  
                  .signature-label {
                    font-size: 11px;
                    color:rgb(18, 77, 194);
                    margin-top: 5px;
                  }
                  
                  .signature-name {
                    font-size: 12px;
                    font-weight: 600;
                    margin-top: 5px;
                  }
                  
                  .certificate-stamp {
                    position: absolute;
                    right: 0;
                    bottom: 0;
                  }
                  
                  .stamp {
                    border: 1px solid #d1d5db;
                    color: #6b7280;
                    padding: 10px 20px;
                    text-align: center;
                    border-radius: 8px;
                    background-color: white;
                    display: inline-block;
                    min-width: 180px;
                    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
                  }
                  
                  .stamp-text {
                    font-weight: 700;
                    font-size: 12px;
                    line-height: 1.2;
                  }
                  
                  .stamp-subtext {
                    font-size: 10px;
                    font-weight: 500;
                  }
                  
                  .legal-notes {
                    font-size: 10px;
                    color: #9ca3af;
                    text-align: center;
                    max-width: 100%;
                    margin-top: 30px;
                    line-height: 1.5;
                  }
                  
                  .legal-notes p {
                    margin: 0 0 5px 0;
                    line-height: 1.4;
                  }
                      
                      @media print {
                        body, html {
                          padding: 0 !important;
                          margin: 0 !important;
                          height: 100%;
                        }
                        
                        .print-content {
                          padding: 15mm !important;
                          margin: 0 auto !important;
                          min-height: 100% !important;
                          height: auto !important;
                          position: relative;
                          page-break-after: always;
                        }
                        
                        .certificate-header {
                          margin-top: 0;
                          padding-top: 0;
                        }
                        
                        .certificate-footer, .print-footer {
                          position: absolute;
                          bottom: 15mm;
                          left: 15mm;
                          right: 15mm;
                          margin: 0;
                          padding: 0;
                          width: auto;
                        }
                        
                        .no-print {
                          display: none !important;
                        }
                        
                        @page {
                          size: A4;
                          margin: 15mm 15mm 25mm 15mm;
                        }
                      }
                `}
              </style>

              {/* En-tête du certificat */}
              <div className="flex items-center justify-between mb-6">
                <div className="w-24 h-24">
                  <img 
                    src="/images/logo.png" 
                    alt="Logo du cabinet" 
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="text-center flex-1">
                  <h1 className="text-xl font-bold text-blue-800">CENTRE DE MÉDECINE DENTAIRE SPÉCIALISÉE</h1>
                  <p className="text-gray-700 font-medium">Dr. IKRAM JADDI</p>
                  <p className="text-sm text-gray-700">Médecin dentiste attachée</p>
                  <p className="text-sm text-gray-700">à l'hôpital Ibn Rochd Casablanca</p>
                </div>
              </div>

              <div className="certificate-meta">
                <div className="meta-row">
                  <span className="meta-label">Date :</span>
                  <span className="meta-value">{format(date, 'dd/MM/yyyy')}</span>
                </div>
              </div>

              <div className="certificate-content">
                <div className="certificate-text">
                  <p>
                    Je soussigné(e) <strong>Dr IKRAM JADDI</strong>, certifie avoir examiné ce jour :
                  </p>
                  
                  <div className="patient-info">
                    <div className="info-row">
                      <span className="info-label">Nom et prénom :</span>
                      <span className="info-value">
                        {selectedPatient ? 
                          `${selectedPatient.last_name} ${selectedPatient.first_name}` : 
                          '_________________________________'
                        }
                      </span>
                    </div>
                    
                    {selectedPatient?.date_of_birth && (
                      <div className="info-row">
                        <span className="info-label">Né(e) le :</span>
                        <span className="info-value">
                          {new Date(selectedPatient.date_of_birth).toLocaleDateString('fr-FR')}
                        </span>
                      </div>
                    )}
                    
                    {selectedPatient?.address && (
                      <div className="info-row">
                        <span className="info-label">Demeurant :</span>
                        <span className="info-value">{selectedPatient.address}</span>
                      </div>
                    )}
                  </div>
                </div>

                {certificateType === 'arrete' ? (
                  <div className="medical-info">
                    <h3>ARRÊT DE TRAVAIL</h3>
                    <div className="medical-section">
                      {(startDate1 && endDate1) ? (
                        <div className="medical-item">
                          <div className="medical-duration">
                            <span className="duration-label">Durée :</span>
                            <span className="duration-value">{calculateDays(startDate1, endDate1)} jour(s)</span>
                          </div>
                          <div className="medical-dates">
                            <div className="date-range">
                              <span className="date-label">Du :</span>
                              <span className="date-value">{formatDate(startDate1)}</span>
                            </div>
                            <div className="date-range">
                              <span className="date-label">Au :</span>
                              <span className="date-value">{formatDate(endDate1)}</span>
                            </div>
                          </div>
                          <div className="medical-note">
                            <span className="note">(sauf complications)</span>
                          </div>
                        </div>
                      ) : (
                        <div className="no-dates">Aucune période d'arrêt de travail spécifiée</div>
                      )}
                    </div>
                    {(startDate2 && endDate2) && (
                      <div className="medical-section">
                        <h4>Prolongation</h4>
                        <div className="medical-item">
                          <div className="medical-duration">
                            <span className="duration-label">Durée :</span>
                            <span className="duration-value">{calculateDays(startDate2, endDate2)} jour(s)</span>
                          </div>
                          <div className="medical-dates">
                            <div className="date-range">
                              <span className="date-label">Du :</span>
                              <span className="date-value">{formatDate(startDate2)}</span>
                            </div>
                            <div className="date-range">
                              <span className="date-label">Au :</span>
                              <span className="date-value">{formatDate(endDate2)}</span>
                            </div>
                          </div>
                          <div className="medical-note">
                            <span className="note">(sauf complications)</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ) : certificateType === 'aptitude' ? (
                  <div className="medical-info">
                    <h3>APTITUDE</h3>
                    <div className="medical-section">
                      <div className="medical-item">
                        <p>Certifie que {selectedPatient ? `${selectedPatient.last_name} ${selectedPatient.first_name}` : 'le patient susnommé'} est apte à {activity || '____________________'}.</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="medical-info">
                    <h3>ABSENCE SCOLAIRE</h3>
                    <div className="medical-section">
                      {(startDate1 && endDate1) ? (
                        <div className="medical-item">
                          <div className="medical-dates">
                            <div className="date-range">
                              <span className="date-label">Du :</span>
                              <span className="date-value">{formatDate(startDate1)}</span>
                            </div>
                            <div className="date-range">
                              <span className="date-label">Au :</span>
                              <span className="date-value">{formatDate(endDate1)}</span>
                            </div>
                          </div>
                          <p className="medical-note">Certifie l'absence pour raison médicale.</p>
                        </div>
                      ) : (
                        <div className="no-dates">Précisez la période d'absence (Du/Au)</div>
                      )}
                    </div>
                  </div>
                )}
                
                {notes && (
                  <div className="observations mt-8">
                    <h3>OBSERVATIONS</h3>
                    <div className="notes-content">
                      {notes.split('\n').map((line, i) => (
                        <p key={i}>{line || <br />}</p>
                      ))}
                    </div>
                  </div>
                )}  
                    {includeSignature && (
                      <div className="text-center w-1/2">
                        <div className="inline-block border-t border-gray-400 w-32 mt-2"></div>
                        <p className="text-sm text-gray-600">Signature et cachet du médecin</p>
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="mt-8 pt-4 border-t text-center">
                  <p className="text-xs text-gray-500">
                    Fait à {place}, le {format(new Date(), 'dd/MM/yyyy')}
                  </p>
                </div>
                
                <div className="print-footer">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-gray-700">
                    <div className="space-y-1">
                      <p className="flex items-center justify-center">
                        <span className="inline-block mr-2">📞</span>
                        <span>Tél : 06 58 44 43 43 / 05 28 22 22 49</span>
                      </p>
                      <p className="flex items-start justify-center">
                        <span>
                          <span className="block">السوَيْقة حي المحمدي فوق صالون أمواج</span>
                          <span>📍Appartement N° 3, 1er Étage, Rue Inezgane, Hay Mohammadi - Agadir</span>
                        </span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
  );
}

export default MedicalCertificateV2;
