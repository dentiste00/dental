import { useState, useRef, useEffect } from 'react';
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

export function PrescriptionV1() {
  const navigate = useNavigate();
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [patientComboOpen, setPatientComboOpen] = useState(false);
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
    category?: string;
  }>>([{ 
    id: Date.now().toString(),
    name: '', 
    dosage: '', 
    duration: 1,
    durationUnit: 'jours',
    frequency: '1x/jour',
    instructions: '',
    category: ''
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
  };

  // Valeurs par défaut proposées lors de la sélection d'un médicament
  const medicationDefaults: Record<string, { dosage: string; frequency: string; duration: number; durationUnit: 'jours' | 'semaines' | 'mois'; instructions?: string }> = {
    'Paracétamol 500 mg': { dosage: '1 comprimé', frequency: '3x/jour', duration: 5, durationUnit: 'jours' },
    'Paracétamol 1 g': { dosage: '1 comprimé', frequency: '3x/jour', duration: 5, durationUnit: 'jours' },
    'Ibuprofène 400 mg': { dosage: '1 comprimé', frequency: '3x/jour', duration: 5, durationUnit: 'jours', instructions: 'À prendre au cours des repas' },
    'Amoxicilline 1 g': { dosage: '1 comprimé', frequency: '3x/jour', duration: 7, durationUnit: 'jours' },
    'Amoxicilline/Ac. clavulanique 1 g/125 mg': { dosage: '1 comprimé', frequency: '3x/jour', duration: 7, durationUnit: 'jours' },
    'Azithromycine 500 mg': { dosage: '1 comprimé', frequency: '1x/jour', duration: 3, durationUnit: 'jours' },
    'Clindamycine 300 mg': { dosage: '1 gélule', frequency: '3x/jour', duration: 5, durationUnit: 'jours' },
    'Chlorhexidine bain de bouche 0,12 %': { dosage: '10 ml', frequency: '2x/jour', duration: 7, durationUnit: 'jours', instructions: 'Gargariser 30s, ne pas avaler' },
    'Chlorhexidine gel 0,2 %': { dosage: 'Application locale', frequency: '2x/jour', duration: 7, durationUnit: 'jours' },
    'Nystatine suspension 100 000 UI': { dosage: '1 ml', frequency: '4x/jour', duration: 7, durationUnit: 'jours' },
    'Miconazole gel buccal': { dosage: 'Application locale', frequency: '2x/jour', duration: 7, durationUnit: 'jours' },
    'Aciclovir 200 mg': { dosage: '1 comprimé', frequency: '5x/jour', duration: 5, durationUnit: 'jours' },
    'Prednisone 20 mg': { dosage: '1 comprimé', frequency: '1x/jour', duration: 5, durationUnit: 'jours', instructions: 'Le matin' },
    'Triamcinolone pâte 0,1 %': { dosage: 'Application locale', frequency: '2x/jour', duration: 7, durationUnit: 'jours' },
    'Acide tranexamique 1 g': { dosage: '1 comprimé', frequency: '3x/jour', duration: 5, durationUnit: 'jours' },
    'Éponge gélatine hémostatique': { dosage: 'Application locale', frequency: '1x/jour', duration: 1, durationUnit: 'jours' },
    'Thiocolchicoside 4 mg': { dosage: '1 comprimé', frequency: '2x/jour', duration: 5, durationUnit: 'jours' },
    'Hydroxyzine 25 mg': { dosage: '1 comprimé', frequency: '1x/jour', duration: 3, durationUnit: 'jours', instructions: 'Au coucher' },
    'Fluorure de sodium gel 1,23 %': { dosage: 'Application locale', frequency: '1x/jour', duration: 7, durationUnit: 'jours' },
    'Dentifrice 1450 ppm': { dosage: 'Brossage', frequency: '2x/jour', duration: 1, durationUnit: 'mois' },
    'Bicarbonate de sodium rinçage 1,4 %': { dosage: 'Rinçage', frequency: '2x/jour', duration: 7, durationUnit: 'jours' },
    'Acide hyaluronique gel buccal': { dosage: 'Application locale', frequency: '2x/jour', duration: 7, durationUnit: 'jours' },
    'Amoxicilline 2 g (prophylaxie)': { dosage: '2 g (dose unique)', frequency: '1x/jour', duration: 1, durationUnit: 'jours', instructions: "1h avant l'acte" },
    'Clindamycine 600 mg (prophylaxie)': { dosage: '600 mg (dose unique)', frequency: '1x/jour', duration: 1, durationUnit: 'jours', instructions: "1h avant l'acte" }
    ,
    // Ajouts Antibiotiques (valeurs indicatives à adapter selon contexte clinique)
    'Birodogyl (cp)': { dosage: '1 comprimé', frequency: '2x/jour', duration: 7, durationUnit: 'jours' },
    'Rodogyl (cp)': { dosage: '1 comprimé', frequency: '2x/jour', duration: 7, durationUnit: 'jours' },
    'Amoxil 1g (cp)': { dosage: '1 comprimé', frequency: '2x/jour', duration: 7, durationUnit: 'jours' },
    'Amoxil 500mg (cp)': { dosage: '1 gélule', frequency: '3x/jour', duration: 7, durationUnit: 'jours' },
    'Amoxil 250mg (poudre en suspension)': { dosage: 'Selon poids', frequency: '2x/jour', duration: 7, durationUnit: 'jours', instructions: 'Adapter selon poids et âge' },
    'Bispirazole (cp)': { dosage: '1 comprimé', frequency: '2x/jour', duration: 7, durationUnit: 'jours' },
    'Co amoxiclav 1g (cp)': { dosage: '1 comprimé', frequency: '2x/jour', duration: 7, durationUnit: 'jours' },
    'Co amoxiclav 500mg (cp)': { dosage: '1 comprimé', frequency: '3x/jour', duration: 7, durationUnit: 'jours' },
    'Co amoxiclav 100mg (poudre en suspension)': { dosage: 'Selon poids', frequency: '2x/jour', duration: 7, durationUnit: 'jours', instructions: 'Adapter selon poids et âge' },
    'Aclav 1g (cp)': { dosage: '1 comprimé', frequency: '2x/jour', duration: 7, durationUnit: 'jours' },
    'Aclav 500mg (cp)': { dosage: '1 comprimé', frequency: '3x/jour', duration: 7, durationUnit: 'jours' },
    'Aclav 100mg ( sirop en suspension)': { dosage: 'Selon poids', frequency: '2x/jour', duration: 7, durationUnit: 'jours', instructions: 'Adapter selon poids et âge' },
    'Zamox 1g (cp)': { dosage: '1 comprimé', frequency: '2x/jour', duration: 7, durationUnit: 'jours' }
  };

  // UI état pour le popover catalogue et recherche
  const [openCatalogForMed, setOpenCatalogForMed] = useState<string | null>(null);
  const [catalogSearch, setCatalogSearch] = useState('');
  const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  // Affichage lisible (nom + forme) à partir du libellé
  const getItemDisplay = (item: string): { label: string; form?: string } => {
    let label = item;
    let form: string | undefined;
    if (/\(cp\)/i.test(label)) {
      label = label.replace(/\s*\(cp\)\s*/i, '').trim();
      form = 'cp';
    }
    if (/poudre en suspension/i.test(label)) {
      label = label.replace(/\s*poudre en suspension/ig, '').trim();
      form = form || 'poudre';
    }
    if (/sirop en suspension/i.test(label) || /sirop/i.test(label)) {
      label = label.replace(/\s*sirop en suspension/ig, '').replace(/\s*sirop/ig, '').trim();
      form = form || 'sirop';
    }
    return { label, form };
  };

  // Filtre par catégorie et "récents" pour améliorer la navigation
  const [catalogCategoryFilter, setCatalogCategoryFilter] = useState<string>('');

  // Récents (persistés localement)
  const [recentPicks, setRecentPicks] = useState<Array<{ category: string; name: string }>>(() => {
    try {
      const raw = localStorage.getItem('rx_recent_picks');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem('rx_recent_picks', JSON.stringify(recentPicks.slice(0, 24)));
    } catch {}
  }, [recentPicks]);
  const pushRecent = (category: string, name: string) => {
    setRecentPicks((prev) => {
      const without = prev.filter((r) => !(r.category === category && r.name === name));
      return [{ category, name }, ...without].slice(0, 24);
    });
  };

  const handlePatientSelectById = (id: string) => {
    const patient = patients.find(p => p.id === id);
    if (patient) {
      setSelectedPatient(patient);
      setShowPatientSearch(false);
      setSearchTerm('');
    }
  };

  const handleAddMedication = () => {
    setMedications([...medications, { 
      id: Date.now().toString(),
      name: '', 
      dosage: '', 
      duration: 1,
      durationUnit: 'jours',
      frequency: '1x/jour',
      instructions: '',
      category: ''
    }]);
  };

  const handleRemoveMedication = (id: string) => {
    if (medications.length > 1) {
      setMedications(medications.filter(med => med.id !== id));
    }
  };

  const handleMedicationChange = (id: string, field: string, value: any) => {
    // Utiliser l'updater fonctionnel pour éviter les écrasements entre mises à jour successives
    setMedications(prev => prev.map(med => 
      med.id === id ? { ...med, [field]: value } : med
    ));
  };

  // Appliquer plusieurs champs d'un coup pour un médicament (évite les problèmes de concurrence)
  const applyMedicationPatch = (id: string, patch: Partial<{ name: string; category: string; dosage: string; frequency: string; duration: number; durationUnit: 'jours' | 'semaines' | 'mois'; instructions?: string }>) => {
    setMedications(prev => prev.map(med => med.id === id ? { ...med, ...patch } : med));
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

  // Catégories de médicaments demandées (affichage en plusieurs colonnes)
  const categoryOptions = [
    'Antalgiques',
    'Antibiotiques',
    'Antiseptiques / anti-infectieux locaux',
    'Antifongiques',
    'Antiviraux',
    'Anesthésiques locaux',
    'Corticoïdes',
    'Hémostatiques / soins anticoagulés',
    'Troubles TMD / bruxisme / anxiété',
    'Fluor et prévention',
    'Divers utiles',
    'Situations particulières'
  ];

  // Petit catalogue d'exemples (modifiable) pour accélérer la saisie
  const medicationCatalog: Record<string, string[]> = {
    'Antalgiques': ['Paracétamol 500 mg', 'Paracétamol 1 g', 'Ibuprofène 400 mg'],
    'Antibiotiques': [
      'Amoxicilline 1 g',
      'Amoxicilline/Ac. clavulanique 1 g/125 mg',
      'Azithromycine 500 mg',
      'Clindamycine 300 mg',
      // Ajouts demandés
      'Birodogyl (cp)',
      'Rodogyl (cp)',
      'Amoxil 1g (cp)',
      'Amoxil 500mg (cp)',
      'Amoxil 250mg (poudre en suspension)',
      'Bispirazole (cp)',
      'Co amoxiclav 1g (cp)',
      'Co amoxiclav 500mg (cp)',
      'Co amoxiclav 100mg (poudre en suspension)',
      'Aclav 1g (cp)',
      'Aclav 500mg (cp)',
      'Aclav 100mg ( sirop en suspension)',
      'Zamox 1g (cp)'
    ],
    'Antiseptiques / anti-infectieux locaux': ['Chlorhexidine bain de bouche 0,12 %', 'Chlorhexidine gel 0,2 %'],
    'Antifongiques': ['Nystatine suspension 100 000 UI', 'Miconazole gel buccal'],
    'Antiviraux': ['Aciclovir 200 mg'],
    'Anesthésiques locaux': ["Articaïne 4% adrénaline 1:100 000", 'Lidocaïne 2% adrénaline 1:100 000'],
    'Corticoïdes': ['Prednisone 20 mg', 'Triamcinolone pâte 0,1 %'],
    'Hémostatiques / soins anticoagulés': ['Acide tranexamique 1 g', 'Éponge gélatine hémostatique'],
    'Troubles TMD / bruxisme / anxiété': ['Thiocolchicoside 4 mg', 'Hydroxyzine 25 mg'],
    'Fluor et prévention': ['Fluorure de sodium gel 1,23 %', 'Dentifrice 1450 ppm'],
    'Divers utiles': ['Bicarbonate de sodium rinçage 1,4 %', 'Acide hyaluronique gel buccal'],
    'Situations particulières': ['Amoxicilline 2 g (prophylaxie)', 'Clindamycine 600 mg (prophylaxie)']
  };

  const handlePrint = () => {
    const printWindow = window.open('', 'printWindow', 'width=800,height=900');
    if (!printWindow) return;

    const patientInfo = selectedPatient 
      ? `${selectedPatient.first_name} ${selectedPatient.last_name.toUpperCase()}`
      : 'Nouveau patient';

    const meds = medications.filter(med => med.name.trim() !== '');
    // Regroupement par catégories pour l'impression
    const groupedSections = categoryOptions
      .map(cat => {
        const catMeds = meds.filter(m => (m.category && m.category === cat) || (!m.category && cat === 'Divers utiles'));
        if (catMeds.length === 0) return '';
        const items = catMeds.map(med => {
          const durationText = med.duration > 1 ? `${med.duration} ${med.durationUnit}` : `1 ${med.durationUnit.replace('s$', '')}`;
          const note = med.instructions ? `<br/>• Note: ${med.instructions}` : '';
          return `
            <div class="medication">
              <div class="medication-name">${med.name} ${med.dosage}</div>
              <div class="medication-details">• ${med.frequency} - Durée: ${durationText}${note}</div>
            </div>
          `;
        }).join('');
        return `
          <div class="category-card">
            <div class="category-title">${cat}</div>
            ${items}
          </div>
        `;
      })
      .filter(Boolean)
      .join('');

    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Ordonnance Médicale</title>
        <style>
          @page { 
            size: A4; 
            margin: 2cm 1.5cm 2.5cm 1.5cm; /* plus d'espace en bas pour le pied de page */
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
          /* Pied de page coordonnées autonome (sans Tailwind) */
          .contact-footer {
            margin-top: 10px;
            font-family: Arial, sans-serif;
            font-size: 12px;
            color: #1f2937;
          }
          .contact-footer .box {
            background: #eaf2ff; /* bg-blue-50 */
            border: 1px solid #bfdbfe; /* border-blue-200 */
            border-radius: 8px;
            padding: 12px 16px;
          }
          .contact-footer .row { margin: 4px 0; text-align: center; }
          .contact-footer .emoji { margin-right: 6px; }
          .print-footer {
            margin-top: 24px;
            text-align: center;
            font-size: 11px;
            color: #555;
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
          .categories-grid {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 16px;
          }
          .category-card {
            border: 1px solid #e2e8f0;
            border-radius: 6px;
            padding: 10px;
            background: #fff;
            break-inside: avoid;
          }
          .category-title {
            font-weight: 600;
            color: #1a365d;
            margin-bottom: 8px;
            border-bottom: 1px solid #e2e8f0;
            padding-bottom: 4px;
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
            ${groupedSections ? `<div class="categories-grid">${groupedSections}</div>` : '<p>Aucun médicament ajouté</p>'}
          </div>
          
          ${notes ? `
          <div class="notes">
            <div class="prescription-title">INSTRUCTIONS PARTICULIÈRES</div>
            <p>${notes.replace(/\n/g, '<br/>')}</p>
          </div>
          ` : ''}
        </div>

        <div class="signature">
          <p>Fait à Agadir, le ${format(date, 'dd/MM/yyyy', { locale: fr })}</p>
          <div class="signature-line"></div>
          <p>Signature et cachet du médecin</p>
        </div>

        <!-- Pied de page: phrase + coordonnées -->
        <div class="print-footer">
          <p>Ce document est établi à la demande du patient et ne peut être utilisé qu'à des fins médicales.</p>
          <p>La reproduction ou la modification de ce document est strictement interdite.</p>
          <div class="contact-footer">
            <div class="box">
              <div class="row"><span class="emoji">📞</span>Tél : 06 58 44 43 43 / 05 28 22 22 49</div>
              <div class="row">السوَيْقة حي المحمدي فوق صالون أمواج</div>
              <div class="row"><span class="emoji">📍</span>Appartement N° 3, 1er Étage, Rue Inezgane, Hay Mohammadi - Agadir</div>
            </div>
          </div>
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

            {(!selectedPatient || showPatientSearch) ? (
              <div className="space-y-4">
                <div>
                  <Label>Patient</Label>
                  <Popover open={patientComboOpen} onOpenChange={setPatientComboOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        className={cn(
                          "mt-1 w-full justify-between h-11",
                          !selectedPatient && "text-muted-foreground"
                        )}
                      >
                        {selectedPatient ? (
                          <div className="flex flex-col items-start text-left">
                            <span className="font-medium">
                              {selectedPatient.first_name} {selectedPatient.last_name.toUpperCase()}
                            </span>
                            <span className="text-xs text-gray-500">
                              {selectedPatient.phone || 'Sans téléphone'}{selectedPatient.date_of_birth ? ` • Né(e) le ${new Date(selectedPatient.date_of_birth).toLocaleDateString('fr-FR')}` : ''}
                            </span>
                          </div>
                        ) : (
                          <span>Sélectionner un patient...</span>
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
                                  setPatientComboOpen(false);
                                }}
                              >
                                <div className="flex flex-col">
                                  <span className="font-medium">{p.first_name} {p.last_name.toUpperCase()}</span>
                                  <span className="text-xs text-gray-500">
                                    {p.phone || 'Sans téléphone'}{p.date_of_birth ? ` • Né(e) le ${new Date(p.date_of_birth).toLocaleDateString('fr-FR')}` : ''}
                                  </span>
                                </div>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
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
                      instructions: 'À prendre en cas de douleur, sans dépasser 3g par jour',
                      category: 'Antalgiques'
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
                      frequency: '1x/jour',
                      instructions: '',
                      category: ''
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
                      <Label className="text-sm font-medium text-gray-700">Choisir par catégories</Label>
                      <div className="mt-1 flex items-center gap-3">
                        <Popover open={openCatalogForMed === med.id} onOpenChange={(o) => {
                          setOpenCatalogForMed(o ? med.id : null);
                          if (!o) setCatalogSearch('');
                        }}>
                          <PopoverTrigger asChild>
                            <Button type="button" variant="outline" className="h-10 text-sm">
                              Choisir par catégories
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-[1040px] max-h-[640px] overflow-auto" align="start">
                            <div className="p-2 sticky top-0 bg-white border-b space-y-2">
                              <Input
                                placeholder="Rechercher un médicament..."
                                value={catalogSearch}
                                onChange={(e) => setCatalogSearch(e.target.value)}
                                className="h-9"
                              />
                              <div className="flex flex-wrap gap-2">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant={catalogCategoryFilter === '' ? 'default' : 'outline'}
                                  className="h-8"
                                  onClick={() => setCatalogCategoryFilter('')}
                                >
                                  Toutes
                                </Button>
                                {categoryOptions.map((c) => (
                                  <Button
                                    key={c}
                                    type="button"
                                    size="sm"
                                    variant={catalogCategoryFilter === c ? 'default' : 'outline'}
                                    className="h-8"
                                    onClick={() => setCatalogCategoryFilter(c)}
                                  >
                                    {c}
                                  </Button>
                                ))}
                              </div>
                            </div>
                            {recentPicks.length > 0 && (
                              <div className="p-2">
                                <div className="border rounded-md p-2 mb-2">
                                  <div className="font-medium text-sm mb-2 text-gray-800">Récents</div>
                                  <div className="flex flex-wrap gap-2">
                                    {recentPicks
                                      .filter(r => (catalogCategoryFilter ? r.category === catalogCategoryFilter : true))
                                      .filter(r => (catalogSearch.trim() ? normalize(r.name).includes(normalize(catalogSearch)) : true))
                                      .slice(0, 12)
                                      .map((r) => (
                                        <Button
                                          key={r.category + '::' + r.name}
                                          type="button"
                                          variant="secondary"
                                          size="sm"
                                          className="h-9"
                                          onClick={() => {
                                            const def = medicationDefaults[r.name];
                                            applyMedicationPatch(med.id, {
                                              name: r.name,
                                              category: r.category,
                                              ...(def ? {
                                                dosage: def.dosage,
                                                frequency: def.frequency,
                                                duration: def.duration,
                                                durationUnit: def.durationUnit,
                                                instructions: def.instructions
                                              } : {})
                                            });
                                            pushRecent(r.category, r.name);
                                            setOpenCatalogForMed(null);
                                            setCatalogSearch('');
                                          }}
                                        >
                                          {(() => { const d = getItemDisplay(r.name); return (
                                            <span className="flex items-center gap-2">
                                              <span className="whitespace-normal text-left">{d.label}</span>
                                              {d.form && <span className="text-[11px] px-2 py-0.5 rounded bg-gray-100 border text-gray-700">{d.form}</span>}
                                            </span>
                                          ); })()}
                                        </Button>
                                      ))}
                                  </div>
                                </div>
                              </div>
                            )}
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3 p-2">
                              {(catalogCategoryFilter ? [catalogCategoryFilter] : categoryOptions).map((cat) => {
                                const itemsAll = (medicationCatalog[cat] || []);
                                const items = catalogSearch.trim()
                                  ? itemsAll.filter((it) => normalize(it).includes(normalize(catalogSearch)))
                                  : itemsAll;
                                if (catalogSearch.trim() && items.length === 0) return null;
                                return (
                                  <div key={cat} className="border border-gray-200 rounded-md p-3 hover:shadow-sm transition-shadow">
                                    <div className="font-semibold text-[13px] mb-3 text-gray-800 flex items-center gap-2">
                                      <span>{cat}</span>
                                      <span className="text-xs text-gray-500">({items.length})</span>
                                    </div>
                                    <div className="flex flex-col gap-2">
                                      {items.map((item) => {
                                        const selected = med.name === item && med.category === cat;
                                        return (
                                          <Button
                                            key={item}
                                            type="button"
                                            variant="ghost"
                                            className={"justify-start h-10 text-[14px] items-start whitespace-normal text-left " + (selected ? "bg-green-500 text-white hover:bg-green-600" : "")}
                                            onClick={() => {
                                              const def = medicationDefaults[item];
                                              applyMedicationPatch(med.id, {
                                                name: item,
                                                category: cat,
                                                ...(def ? {
                                                  dosage: def.dosage,
                                                  frequency: def.frequency,
                                                  duration: def.duration,
                                                  durationUnit: def.durationUnit,
                                                  instructions: def.instructions
                                                } : {})
                                              });
                                              pushRecent(cat, item);
                                              setOpenCatalogForMed(null);
                                              setCatalogSearch('');
                                            }}
                                          >
                                            {(() => { const d = getItemDisplay(item); return (
                                              <span className="flex items-center gap-2">
                                                <span className="whitespace-normal text-left">{d.label}</span>
                                                {d.form && <span className="text-[11px] px-2 py-0.5 rounded bg-gray-100 border text-gray-700">{d.form}</span>}
                                              </span>
                                            ); })()}
                                          </Button>
                                        );
                                      })}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </PopoverContent>
                        </Popover>
                        <div className="text-sm text-gray-600">
                          {med.name?.trim() ? (
                            <span>
                              <span className="font-medium text-gray-800">{med.name}</span>
                              {med.category ? <span className="text-gray-500"> • {med.category}</span> : null}
                            </span>
                          ) : (
                            <span className="italic text-gray-500">Aucun médicament sélectionné</span>
                          )}
                        </div>
                        {med.name?.trim() && (
                          <Button type="button" variant="ghost" size="sm" className="h-8" onClick={() => {
                            applyMedicationPatch(med.id, { name: '', category: '' });
                          }}>
                            Effacer
                          </Button>
                        )}
                      </div>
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
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {categoryOptions.map((cat) => {
                        const catMeds = medications.filter(m => m.name.trim() !== '' && ((m.category && m.category === cat) || (!m.category && cat === 'Divers utiles')));
                        if (catMeds.length === 0) return null;
                        return (
                          <div key={cat} className="border border-gray-200 rounded p-3">
                            <div className="font-semibold text-gray-800 mb-2">{cat}</div>
                            <ul className="space-y-3">
                              {catMeds.map((med) => {
                                const durationText = med.duration > 1 
                                  ? `${med.duration} ${med.durationUnit}` 
                                  : `1 ${med.durationUnit.replace('s$', '')}`;
                                return (
                                  <li key={med.id} className="border-b border-gray-100 pb-2 last:border-0 last:pb-0">
                                    <div className="font-medium text-blue-700">{med.name}</div>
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
                          </div>
                        );
                      })}
                    </div>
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
                    Fait à Agadir, le {format(date, 'dd/MM/yyyy', { locale: fr })}
                  </p>
                  <div className="mt-10">
                    <div className="inline-block border-t border-gray-400 w-48 mt-2"></div>
                    <p className="text-sm text-gray-600">Signature et cachet du médecin</p>
                  </div>
                </div>
                
                <div className="mt-8 pt-4 text-center">
                  <p className="text-xs text-gray-500 mb-4">
                    Ordonnance valable {duration} {durationUnit} à compter de la date d'édition
                  </p>
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-gray-700">
                    <div className="font-medium text-blue-800 mb-2">Coordonnées du cabinet</div>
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
