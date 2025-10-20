import { useState, useRef, useEffect } from 'react';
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
import { ChevronDown, Printer, ArrowLeft, User, Calendar as CalendarIcon, Pill, Plus, X, Pencil, Copy, FileText, Info, UserPlus, Trash2 } from 'lucide-react';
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
  // Paramètres document
  const [place, setPlace] = useState<string>('Agadir');
  const [includeSignature, setIncludeSignature] = useState<boolean>(true);
  const [showRxNumber, setShowRxNumber] = useState<boolean>(false);
  const [rxNumber, setRxNumber] = useState<string>('');
  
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
  const printScaleRef = useRef<{ innerZoom?: string }>({});
  const printPortalRef = useRef<HTMLDivElement | null>(null);
  const printHeadStyleRef = useRef<HTMLStyleElement | null>(null);

  // Préparer le portail d'impression et mettre à l'échelle le contenu pour tenir en 1 page
  const setupPrintPortal = () => {
    const source = printRef.current;
    if (!source) return;
    // Éviter de dupliquer
    if (!printPortalRef.current) {
      const portal = document.createElement('div');
      portal.id = 'print-portal';
      document.body.appendChild(portal);
      const clone = source.cloneNode(true) as HTMLElement;
      portal.appendChild(clone);
      printPortalRef.current = portal;
    }
    const portal = printPortalRef.current!;

    // Injecter un style d'impression dédié dans <head> (robuste même si la page est masquée)
    if (!printHeadStyleRef.current) {
      const style = document.createElement('style');
      style.id = 'print-portal-styles';
      style.textContent = `
        @page { size: A4; margin: 0; }
        @media print {
          body > *:not(#print-portal) { display: none !important; }
          #print-portal { display: block !important; }
          #print-portal .print-area {
            width: 210mm !important;
            height: 297mm !important;
            margin: 0 !important;
            padding: 0 !important;
            box-sizing: border-box !important;
            background: #ffffff !important;
            overflow: hidden !important;
          }
          #print-portal .print-area .min-h-\\[800px\\] { min-height: auto !important; }
          #print-portal .print-area .overflow-auto { overflow: visible !important; }
        }
      `;
      document.head.appendChild(style);
      printHeadStyleRef.current = style;
    }

    // Mesure px/mm dans le portail
    const probe = document.createElement('div');
    probe.style.width = '100mm';
    probe.style.position = 'absolute';
    probe.style.visibility = 'hidden';
    portal.appendChild(probe);
    const pxPerMm = probe.getBoundingClientRect().width / 100;
    probe.remove();

    // Zone imprimable A4 pleine page
    const safeHeightMm = 297;
    const safeWidthMm = 210;
    const padTopMm = 0, padBottomMm = 0, padLeftMm = 0, padRightMm = 0;
    const usableHeightPx = (safeHeightMm - padTopMm - padBottomMm) * pxPerMm;
    const usableWidthPx  = (safeWidthMm  - padLeftMm - padRightMm) * pxPerMm;

    const inner = (portal.querySelector('.print-content') as HTMLElement | null) || (portal.querySelector('.print-inner') as HTMLElement | null);
    const target = inner || portal;
    const contentHeight = target.scrollHeight;
    const contentWidth  = target.scrollWidth;
    const scaleH = usableHeightPx / contentHeight;
    const scaleW = usableWidthPx  / contentWidth;
    const scale = Math.min(scaleW, scaleH) * 0.995; // remplir quasiment toute la zone imprimable

    // Appliquer zoom pour réduire, transform pour augmenter
    printScaleRef.current.innerZoom = (target.style as any).zoom;
    if (scale <= 1) {
      (target.style as any).zoom = String(scale);
      (target.style as any).transform = '';
      (target.style as any).transformOrigin = '';
      (target.style as any).width = '';
    } else {
      (target.style as any).zoom = '1';
      (target.style as any).transformOrigin = 'top left';
      (target.style as any).transform = `scale(${scale})`;
      (target.style as any).width = `calc(100% / ${scale})`;
    }
  };

  const filteredPatients = patients.filter(patient => 
    `${patient.first_name} ${patient.last_name}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
    patient.phone?.includes(searchTerm)
  );

  const handlePatientSelect = (patient: Patient) => {
    setSelectedPatient(patient);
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
    if (!selectedPatient || medications.every(m => !m.name.trim())) {
      alert('Veuillez sélectionner un patient et ajouter au moins un médicament');
      return;
    }
    const clone = printRef.current?.cloneNode(true) as HTMLElement | null;
    if (!clone) return;
    // Assurer la classe de pied de page AVANT d'extraire le HTML
    const tempFooter = clone.querySelector('.print-footer') || clone.querySelector('.mt-8.pt-4.text-center');
    if (tempFooter) tempFooter.classList.add('print-footer');
    const innerNode = clone.querySelector('.print-content') as HTMLElement | null;
    const printableHTML = innerNode ? innerNode.innerHTML : clone.innerHTML;
    const inlineStyles = Array.from(clone.querySelectorAll('style'))
      .map(s => s.textContent || '')
      .join('\n');

    // S'assurer que le pied de page est visible comme sur le certificat
    const footer = clone.querySelector('.print-footer') || clone.querySelector('.mt-8.pt-4.text-center');
    if (footer) footer.classList.add('print-footer');

    const printWindow = window.open('', 'printWindow');
    if (!printWindow) return;

    // Copier les styles globaux en filtrant les règles du portail (#print-portal)
    const safeGlobalCss = Array.from(document.styleSheets).map(sheet => {
      try {
        const rules = Array.from((sheet as CSSStyleSheet).cssRules || []);
        return rules
          .map(r => r.cssText)
          .filter(txt => txt.indexOf('#print-portal') === -1 && txt.indexOf('body > *:not(#print-portal)') === -1)
          .join('\n');
      } catch (e) {
        return '';
      }
    }).join('\n');

    // Copier aussi les <link rel="stylesheet"> pour charger Tailwind et styles globaux packagés
    const headLinks = Array.from(document.querySelectorAll('link[rel="stylesheet"]'))
      .map((l) => `<link rel="stylesheet" href="${(l as HTMLLinkElement).href}">`)
      .join('\n');

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Ordonnance Médicale</title>
          <base href="${window.location.origin}" />
          ${headLinks}
          <style>
            ${inlineStyles}
            @page { 
              size: A4; 
              margin: 12mm 12mm 15mm 12mm;
              @top-center { content: ""; }
              @bottom-center { content: ""; }
            }
            body {
              margin: 0; padding: 0; font-family: 'Arial', sans-serif; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; line-height: 1.3; color: #1a1a1a;
            }
            .print-content { width: 100%; max-width: 210mm; min-height: 100vh; margin: 0 auto; padding: 10mm; box-sizing: border-box; position: relative; background: white; box-shadow: 0 0 10px rgba(0,0,0,0.1); display: flex; flex-direction: column; }
            .print-footer { position: absolute; bottom: 20px; left: 0; right: 0; padding: 0 15mm; margin-top: 30px; }
            .no-print { display: none !important; }
            /* Reset d'aperçu: retirer les ombres/bords de la carte d'aperçu */
            *, *:before, *:after { box-shadow: none !important; }
            .shadow, .shadow-sm, .shadow-md, .shadow-lg { box-shadow: none !important; }
            .print-area { border: 0 !important; padding: 0 !important; }
            .certificate-header { text-align: center; margin-bottom: 15px; padding-bottom: 8px; border-bottom: 2px solid rgb(75, 111, 184); }
            .certificate-header h1 { color: rgb(4, 45, 128); font-size: 20px; margin: 0 0 4px 0; font-weight: 700; }
            .certificate-header p { margin: 3px 0; color: #333; font-size: 13px; }
            .certificate-body { margin: 20px 0; line-height: 1.4; }
            .certificate-footer { margin-top: 50px; padding-top: 20px; border-top: 1px solid rgb(75, 111, 184); font-size: 11px; color: rgb(4, 45, 128); text-align: center; }
            .medical-info { margin: 15px 0; }
            .medical-section { margin-bottom: 15px; }
            .medical-item { background-color: #f8f9fa; padding: 10px; border-radius: 4px; border-left: 3px solid rgb(75, 111, 184); }
            .medical-dates { display: flex; justify-content: space-between; margin: 10px 0; }
            .date-range { flex: 1; }
            .date-label { font-weight: 600; color: #1e40af; }
            .signature-section { margin-top: 60px; display: flex; justify-content: space-between; }
            .signature-box { width: 48%; text-align: center; }
            .signature-line { height: 1px; background-color: #000; margin: 30px 0 5px; position: relative; }
            .signature-line:after { content: ""; position: absolute; bottom: -10px; left: 0; right: 0; height: 1px; background-color: #000; }
            .signature-label { font-size: 11px; color: #124dc2; margin-top: 15px; font-weight: 500; }
            /* Copié du certificat: blocs d'info patient, meta, observations, etc. */
            .meta-row { font-size: 13px; }
            .meta-label { font-weight: 600; margin-right: 5px; color: #4b5563; }
            .meta-value { color: #1f2937; font-weight: 500; }
            .certificate-content { font-size: 14px; line-height: 1.6; }
            .patient-info { margin: 12px 0; padding: 10px; background-color: #f9fafb; border-radius: 5px; border-left: 3px solid #1e40af; }
            .info-row { margin-bottom: 6px; display: flex; }
            .info-label { font-weight: 600; min-width: 110px; color: #4b5563; font-size: 13px; }
            .info-value { flex: 1; border-bottom: 1px solid #e5e7eb; padding-bottom: 2px; font-size: 13px; }
            .observations { margin: 30px 0; padding-top: 20px; border-top: 1px solid #e5e7eb; }
            .observations h3 { color: #1e40af; font-size: 15px; margin-bottom: 15px; }
            .contact-footer { margin-top: 10px; font-family: Arial, sans-serif; font-size: 12px; color: #1f2937; }
            .contact-footer .box { background: #eaf2ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 12px 16px; }
            .contact-footer .row { margin: 4px 0; text-align: center; }
            .contact-footer .emoji { margin-right: 6px; }
            @media print {
              body { background: white !important; }
              .print-content { margin: 0; padding: 10mm; box-shadow: none; width: 100%; height: 100%; }
              .no-print { display: none !important; }
              @page { size: A4; margin: 12mm 12mm 18mm 12mm; }
            }
            ${safeGlobalCss}
          </style>
        </head>
        <body>
          <div class="print-content">
            ${printableHTML}
          </div>
          <script>
            window.onload = function() {
              if (document.fonts && document.fonts.ready) {
                document.fonts.ready.then(function(){ setTimeout(function(){ window.focus(); window.print(); }, 350); });
              } else {
                setTimeout(function(){ window.focus(); window.print(); }, 350);
              }
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Adapter automatiquement l'échelle pour tenir sur une seule page A4 (via un portail de print dédié)
  useEffect(() => {
    const onBeforePrint = () => {
      const source = printRef.current;
      if (!source) return;
      let portal = printPortalRef.current;
      if (!portal) {
        // Créer le portail si non présent
        portal = document.createElement('div');
        portal.id = 'print-portal';
        document.body.appendChild(portal);
        const clone = source.cloneNode(true) as HTMLElement;
        portal.appendChild(clone);
        printPortalRef.current = portal;
      }
      // s'assurer que le style d'impression est présent
      if (!printHeadStyleRef.current) {
        const style = document.createElement('style');
        style.id = 'print-portal-styles';
        style.textContent = `
          @page { size: A4; margin: 0; }
          @media print {
            body > *:not(#print-portal) { display: none !important; }
            #print-portal { display: block !important; }
            #print-portal .print-area {
              width: 210mm !important;
              height: 297mm !important;
              margin: 0 !important;
              padding: 0 !important;
              box-sizing: border-box !important;
              background: #ffffff !important;
              overflow: hidden !important;
            }
            #print-portal .print-area .min-h-\\[800px\\] { min-height: auto !important; }
            #print-portal .print-area .overflow-auto { overflow: visible !important; }
          }
        `;
        document.head.appendChild(style);
        printHeadStyleRef.current = style;
      }

      // Mesurer précisément le ratio px/mm du navigateur dans le portail
      const probe = document.createElement('div');
      probe.style.width = '100mm';
      probe.style.position = 'absolute';
      probe.style.visibility = 'hidden';
      portal!.appendChild(probe);
      const pxPerMm = probe.getBoundingClientRect().width / 100;
      probe.remove();

      // Zone imprimable A4 pleine page
      const safeHeightMm = 297; // hauteur totale A4
      const safeWidthMm = 210;  // largeur totale A4
      const padTopMm = 0, padBottomMm = 0, padLeftMm = 0, padRightMm = 0;
      const usableHeightPx = (safeHeightMm - padTopMm - padBottomMm) * pxPerMm;
      const usableWidthPx  = (safeWidthMm  - padLeftMm - padRightMm) * pxPerMm;

      // Cibler uniquement le contenu interne
      const inner = (portal!.querySelector('.print-content') as HTMLElement | null) || (portal!.querySelector('.print-inner') as HTMLElement | null);
      const target = inner || portal!;
      const contentHeight = target.scrollHeight;
      const contentWidth  = target.scrollWidth;
      const scaleH = usableHeightPx / contentHeight;
      const scaleW = usableWidthPx  / contentWidth;
      const scale = Math.min(scaleW, scaleH) * 0.995; // remplir quasiment toute la zone imprimable

      // Appliquer zoom pour réduire, transform pour augmenter
      printScaleRef.current.innerZoom = (target.style as any).zoom;
      if (scale <= 1) {
        (target.style as any).zoom = String(scale);
        (target.style as any).transform = '';
        (target.style as any).transformOrigin = '';
        (target.style as any).width = '';
      } else {
        (target.style as any).zoom = '1';
        (target.style as any).transformOrigin = 'top left';
        (target.style as any).transform = `scale(${scale})`;
        (target.style as any).width = `calc(100% / ${scale})`;
      }
    };
    const onAfterPrint = () => {
      // Nettoyer le portail et restaurer styles
      if (printPortalRef.current) {
        printPortalRef.current.remove();
        printPortalRef.current = null;
      }
      printScaleRef.current.innerZoom = '';
      // Nettoyage éventuel transform
      const target = document.querySelector('#print-portal .print-inner') as HTMLElement | null;
      if (target) {
        (target.style as any).transform = '';
        (target.style as any).transformOrigin = '';
        (target.style as any).width = '';
        (target.style as any).zoom = '';
      }
      if (printHeadStyleRef.current) {
        printHeadStyleRef.current.remove();
        printHeadStyleRef.current = null;
      }
    };
    window.addEventListener('beforeprint', onBeforePrint);
    window.addEventListener('afterprint', onAfterPrint);
    return () => {
      window.removeEventListener('beforeprint', onBeforePrint);
      window.removeEventListener('afterprint', onAfterPrint);
    };
  }, []);

  if (isLoading) {
    return <div>Chargement des données...</div>;
  }

  return (
    <div className="p-4 max-w-6xl mx-auto">
      {/* CSS impression ciblant uniquement l'aperçu */}
      <style>
        {`
        @page { size: A4; margin: 10mm; }
        @media print {
          html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; }
          /* Cacher tous les enfants directs sauf le portail */
          body > *:not(#print-portal) { display: none !important; }
          #print-portal { display: block !important; }
          #print-portal .print-area {
            position: static !important;
            box-shadow: none !important;
            border: none !important;
            overflow: visible !important;
            box-sizing: border-box !important;
            background: #ffffff !important;
            width: 190mm !important;
            margin-left: auto !important;
            margin-right: auto !important;
            padding: 8mm 8mm 10mm 8mm !important;
          }
          /* Empêcher la carte d'aperçu d'imposer une hauteur minimale en impression */
          #print-portal .print-area .min-h-\\[800px\\] { min-height: auto !important; }
          /* Autoriser tout le contenu à s'afficher sans scroll */
          #print-portal .print-area .overflow-auto { overflow: visible !important; }
          /* Laisser le navigateur gérer les sauts internes si nécessaire */
          #print-portal .print-area *, #print-portal .print-area *:before, #print-portal .print-area *:after { page-break-inside: auto !important; }
          .no-print { display: none !important; }
          .sticky { position: static !important; top: auto !important; }
        }
        `}
      </style>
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
                
                <Popover open={patientComboOpen} onOpenChange={setPatientComboOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      className={cn(
                        "w-full justify-between h-11",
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
                                setPatientComboOpen(false);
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

          {/* Paramètres du document */}
          <div className="bg-white p-6 rounded-lg shadow-md border border-gray-100">
            <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
              <FileText className="h-5 w-5 mr-2 text-blue-600" />
              Paramètres du document
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Lieu (Fait à)</Label>
                <Input value={place} onChange={(e) => setPlace(e.currentTarget.value)} placeholder="Ex: Agadir" />
              </div>
              <div className="space-y-2">
                <Label>Numéro d'ordonnance (optionnel)</Label>
                <div className="flex gap-2">
                  <Input value={rxNumber} onChange={(e) => setRxNumber(e.currentTarget.value)} placeholder="Ex: RX-2025-001" disabled={!showRxNumber} />
                  <Button type="button" variant={showRxNumber ? 'default' : 'outline'} onClick={() => setShowRxNumber(v => !v)}>
                    {showRxNumber ? 'Masquer' : 'Activer'}
                  </Button>
                </div>
              </div>
              <div className="flex items-end gap-2">
                <input id="sig_toggle_rx" type="checkbox" checked={includeSignature} onChange={(e) => setIncludeSignature(e.currentTarget.checked)} className="h-4 w-4" />
                <Label htmlFor="sig_toggle_rx" className="cursor-pointer">Inclure la signature</Label>
              </div>
            </div>
          </div>

          {/* Carte Médicaments - Design amélioré */}
          <div className="bg-gradient-to-br from-white to-blue-50/30 p-6 rounded-xl shadow-lg border border-blue-100/50 backdrop-blur-sm">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-3">
                <div className="bg-gradient-to-r from-green-500 to-emerald-600 p-2.5 rounded-full shadow-lg">
                  <Pill className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-800">Traitement prescrit</h2>
                  <p className="text-sm text-gray-600">Sélectionnez et configurez les médicaments</p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="text-sm border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:border-emerald-300 transition-all duration-200"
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
                  ✨ Exemple
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-sm border-gray-300 text-gray-600 hover:bg-gray-50 hover:border-gray-400 transition-all duration-200"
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
                  🔄 Réinitialiser
                </Button>
              </div>
            </div>
            
            <div className="space-y-5">
              {medications.map((med, index) => (
                <div key={med.id} className="bg-white border-2 border-gray-100 rounded-xl p-5 hover:border-blue-200 hover:shadow-md transition-all duration-300 relative group">
                  {/* Header avec numéro et bouton supprimer */}
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shadow-md">
                        {index + 1}
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900 text-lg">💊 Médicament #{index + 1}</h3>
                        <p className="text-xs text-gray-500">Configurez les détails du traitement</p>
                      </div>
                    </div>
                    {medications.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-red-500 hover:bg-red-50 hover:text-red-700 rounded-full transition-all duration-200 opacity-0 group-hover:opacity-100"
                        onClick={() => handleRemoveMedication(med.id)}
                      >
                        <X className="h-5 w-5" />
                      </Button>
                    )}
                  </div>
                  
                  <div className="space-y-5">
                    <div>
                      <Label className="text-sm font-semibold text-gray-700 flex items-center space-x-2 mb-3">
                        <span>🔍 Sélectionner un médicament</span>
                      </Label>
                      
                      {/* Barre de recherche directe */}
                      <div className="mb-4">
                        <div className="relative">
                          <Input
                            placeholder="🔍 Tapez le nom du médicament (ex: Paracétamol, Amoxicilline...)"
                            value={med.name || ''}
                            onChange={(e) => {
                              handleMedicationChange(med.id, 'name', e.target.value);
                              // Effacer la catégorie si on tape manuellement
                              if (e.target.value !== med.name) {
                                handleMedicationChange(med.id, 'category', '');
                              }
                            }}
                            className="h-14 pl-4 pr-12 border-3 border-emerald-300 focus:border-emerald-500 rounded-xl bg-white shadow-lg font-medium text-lg placeholder:text-emerald-600/70"
                          />
                          <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                            {med.name?.trim() ? (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-full"
                                onClick={() => {
                                  handleMedicationChange(med.id, 'name', '');
                                  handleMedicationChange(med.id, 'category', '');
                                }}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            ) : (
                              <span className="text-emerald-500 text-2xl">💊</span>
                            )}
                          </div>
                        </div>
                        <div className="mt-2 text-xs text-emerald-700 flex items-center space-x-1">
                          <span>💡</span>
                          <span>Saisissez directement le nom ou utilisez le catalogue ci-dessous</span>
                        </div>
                      </div>
                      
                      {/* Séparateur OU */}
                      <div className="relative mb-4">
                        <div className="absolute inset-0 flex items-center">
                          <div className="w-full border-t border-gray-300"></div>
                        </div>
                        <div className="relative flex justify-center text-sm">
                          <span className="px-3 bg-white text-gray-500 font-medium">OU</span>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-3">
                        <Popover open={openCatalogForMed === med.id} onOpenChange={(o) => {
                          setOpenCatalogForMed(o ? med.id : null);
                          if (!o) setCatalogSearch('');
                        }}>
                          <PopoverTrigger asChild>
                            <Button 
                              type="button" 
                              variant="outline" 
                              className="h-12 px-4 bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200 hover:border-blue-300 hover:shadow-md transition-all duration-200 rounded-lg"
                            >
                              <div className="flex items-center space-x-2">
                                <Pill className="h-5 w-5 text-blue-600" />
                                <span className="font-medium text-blue-700">Parcourir le catalogue</span>
                              </div>
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-[1100px] max-h-[700px] overflow-auto shadow-2xl border-2 border-blue-100" align="start">
                            {/* Header du catalogue amélioré */}
                            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 sticky top-0 border-b-2 border-blue-100 space-y-3">
                              <div className="flex items-center space-x-2 mb-2">
                                <div className="bg-blue-600 p-2 rounded-full">
                                  <Pill className="h-5 w-5 text-white" />
                                </div>
                                <h3 className="font-bold text-lg text-gray-800">Catalogue des médicaments</h3>
                              </div>
                              <Input
                                placeholder="🔍 Rechercher un médicament..."
                                value={catalogSearch}
                                onChange={(e) => setCatalogSearch(e.target.value)}
                                className="h-11 border-2 border-blue-200 focus:border-blue-400 rounded-lg shadow-sm"
                              />
                              <div className="flex flex-wrap gap-2">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant={catalogCategoryFilter === '' ? 'default' : 'outline'}
                                  className={"h-9 px-4 font-medium transition-all duration-200 " + (catalogCategoryFilter === '' ? 'bg-blue-600 hover:bg-blue-700 shadow-md' : 'border-2 border-blue-200 hover:border-blue-300')}
                                  onClick={() => setCatalogCategoryFilter('')}
                                >
                                  🏷️ Toutes
                                </Button>
                                {categoryOptions.map((c) => (
                                  <Button
                                    key={c}
                                    type="button"
                                    size="sm"
                                    variant={catalogCategoryFilter === c ? 'default' : 'outline'}
                                    className={"h-9 px-3 font-medium transition-all duration-200 " + (catalogCategoryFilter === c ? 'bg-blue-600 hover:bg-blue-700 shadow-md' : 'border-2 border-blue-200 hover:border-blue-300')}
                                    onClick={() => setCatalogCategoryFilter(c)}
                                  >
                                    {c}
                                  </Button>
                                ))}
                              </div>
                            </div>
                            {recentPicks.length > 0 && (
                              <div className="p-4">
                                <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-200 rounded-xl p-4 mb-4">
                                  <div className="flex items-center space-x-2 mb-3">
                                    <span className="text-2xl">⭐</span>
                                    <div className="font-bold text-amber-800">Médicaments récents</div>
                                    <span className="text-xs bg-amber-200 text-amber-800 px-2 py-1 rounded-full">{recentPicks.length}</span>
                                  </div>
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
                                          className="h-11 bg-gradient-to-r from-amber-100 to-orange-100 border-2 border-amber-300 hover:border-amber-400 hover:shadow-md transition-all duration-200 rounded-lg"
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
                                              <span className="whitespace-normal text-left font-medium text-amber-900">{d.label}</span>
                                              {d.form && <span className="text-[11px] px-2 py-1 rounded-full bg-amber-200 border text-amber-800 font-medium">{d.form}</span>}
                                            </span>
                                          ); })()}
                                        </Button>
                                      ))}
                                  </div>
                                </div>
                              </div>
                            )}
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 p-4">
                              {(catalogCategoryFilter ? [catalogCategoryFilter] : categoryOptions).map((cat) => {
                                const itemsAll = (medicationCatalog[cat] || []);
                                const items = catalogSearch.trim()
                                  ? itemsAll.filter((it) => normalize(it).includes(normalize(catalogSearch)))
                                  : itemsAll;
                                if (catalogSearch.trim() && items.length === 0) return null;
                                
                                // Couleurs par catégorie
                                const categoryColors = {
                                  'Antalgiques': 'from-red-50 to-pink-50 border-red-200',
                                  'Antibiotiques': 'from-blue-50 to-cyan-50 border-blue-200',
                                  'Antiseptiques / anti-infectieux locaux': 'from-green-50 to-emerald-50 border-green-200',
                                  'Antifongiques': 'from-purple-50 to-violet-50 border-purple-200',
                                  'Antiviraux': 'from-indigo-50 to-blue-50 border-indigo-200',
                                  'Anesthésiques locaux': 'from-gray-50 to-slate-50 border-gray-200',
                                  'Corticoïdes': 'from-yellow-50 to-amber-50 border-yellow-200',
                                  'Hémostatiques / soins anticoagulés': 'from-rose-50 to-pink-50 border-rose-200',
                                  'Troubles TMD / bruxisme / anxiété': 'from-teal-50 to-cyan-50 border-teal-200',
                                  'Fluor et prévention': 'from-lime-50 to-green-50 border-lime-200',
                                  'Divers utiles': 'from-orange-50 to-red-50 border-orange-200',
                                  'Situations particulières': 'from-fuchsia-50 to-purple-50 border-fuchsia-200'
                                };
                                
                                return (
                                  <div key={cat} className={`bg-gradient-to-br ${categoryColors[cat] || 'from-gray-50 to-gray-100 border-gray-200'} border-2 rounded-xl p-4 hover:shadow-lg transition-all duration-300 hover:scale-105`}>
                                    <div className="font-bold text-sm mb-4 text-gray-800 flex items-center gap-2">
                                      <span className="text-lg">💊</span>
                                      <span className="flex-1">{cat}</span>
                                      <span className="text-xs bg-white/70 text-gray-600 px-2 py-1 rounded-full font-medium">{items.length}</span>
                                    </div>
                                    <div className="flex flex-col gap-2 max-h-80 overflow-y-auto">
                                      {items.map((item) => {
                                        const selected = med.name === item && med.category === cat;
                                        return (
                                          <Button
                                            key={item}
                                            type="button"
                                            variant="ghost"
                                            className={`justify-start h-12 text-sm items-center whitespace-normal text-left rounded-lg transition-all duration-200 ${selected 
                                              ? "bg-gradient-to-r from-green-500 to-emerald-600 text-white hover:from-green-600 hover:to-emerald-700 shadow-md" 
                                              : "hover:bg-blue-500 hover:text-white hover:shadow-md border-2 border-transparent hover:border-blue-600"}`}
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
                                              <span className="flex items-center gap-2 w-full">
                                                <span className="whitespace-normal text-left flex-1 font-medium">{d.label}</span>
                                                {d.form && <span className={`text-[10px] px-2 py-1 rounded-full font-medium ${selected ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-700'}`}>{d.form}</span>}
                                                {selected && <span className="text-lg">✅</span>}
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
                        {med.name?.trim() && (
                          <div className="mt-3 p-4 rounded-xl border-2 border-emerald-200 bg-gradient-to-r from-emerald-50 to-green-50">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-3">
                                <div className="bg-emerald-500 p-3 rounded-full shadow-lg">
                                  <span className="text-white text-lg">✓</span>
                                </div>
                                <div>
                                  <div className="font-bold text-emerald-900 text-lg">{med.name}</div>
                                  {med.category && <div className="text-sm text-emerald-700 flex items-center space-x-1 mt-1">
                                    <span>🏷️</span>
                                    <span className="bg-emerald-200 px-2 py-1 rounded-full font-medium">{med.category}</span>
                                  </div>}
                                  {!med.category && <div className="text-xs text-emerald-600 mt-1">
                                    <span>📝 Saisi manuellement</span>
                                  </div>}
                                </div>
                              </div>
                              <Button 
                                type="button" 
                                variant="ghost" 
                                size="sm" 
                                className="h-10 px-3 text-red-600 hover:bg-red-50 hover:text-red-700 rounded-full border-2 border-red-200 hover:border-red-300 transition-all duration-200" 
                                onClick={() => {
                                  handleMedicationChange(med.id, 'name', '');
                                  handleMedicationChange(med.id, 'category', '');
                                }}
                              >
                                <X className="h-4 w-4 mr-1" />
                                Effacer
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    {/* Section Configuration - Design affiné */}
                    <div className="bg-gradient-to-r from-gray-50 to-blue-50 p-4 rounded-xl border-2 border-gray-200">
                      <div className="flex items-center space-x-2 mb-4">
                        <span className="text-xl">⚙️</span>
                        <h4 className="font-bold text-gray-800">Configuration du traitement</h4>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div className="space-y-2">
                          <Label className="text-sm font-bold text-gray-800 flex items-center space-x-2">
                            <span>💊</span>
                            <span>Posologie *</span>
                          </Label>
                          <Input
                            placeholder="Ex: 1 comprimé, 5ml..."
                            value={med.dosage}
                            onChange={(e) => handleMedicationChange(med.id, 'dosage', e.target.value)}
                            className="h-12 border-2 border-blue-200 focus:border-blue-400 rounded-lg bg-white shadow-sm font-medium"
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <Label className="text-sm font-bold text-gray-800 flex items-center space-x-2">
                            <span>⏰</span>
                            <span>Fréquence *</span>
                          </Label>
                          <select
                            className="flex h-12 w-full rounded-lg border-2 border-blue-200 focus:border-blue-400 bg-white px-4 py-3 text-sm font-medium shadow-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 transition-all duration-200"
                            value={med.frequency}
                            onChange={(e) => handleMedicationChange(med.id, 'frequency', e.target.value)}
                          >
                            {frequencyOptions.map(option => (
                              <option key={option} value={option}>{option}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                    
                    {/* Section Durée et Actions - Design affiné */}
                    <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-4 rounded-xl border-2 border-purple-200">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div className="space-y-2">
                          <Label className="text-sm font-bold text-gray-800 flex items-center space-x-2">
                            <span>📅</span>
                            <span>Durée du traitement *</span>
                          </Label>
                          <div className="flex space-x-2">
                            <Input
                              type="number"
                              min="1"
                              value={med.duration}
                              onChange={(e) => handleMedicationChange(med.id, 'duration', parseInt(e.target.value) || 1)}
                              className="h-12 w-24 border-2 border-purple-200 focus:border-purple-400 rounded-lg bg-white shadow-sm font-bold text-center text-lg"
                              placeholder="7"
                            />
                            <select
                              className="flex h-12 flex-1 rounded-lg border-2 border-purple-200 focus:border-purple-400 bg-white px-4 py-3 text-sm font-medium shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2 transition-all duration-200"
                              value={med.durationUnit}
                              onChange={(e) => handleMedicationChange(med.id, 'durationUnit', e.target.value as 'jours' | 'semaines' | 'mois')}
                            >
                              <option value="jours">📅 Jours</option>
                              <option value="semaines">🗓️ Semaines</option>
                              <option value="mois">📆 Mois</option>
                            </select>
                          </div>
                        </div>
                        
                        <div className="flex items-end">
                          <Button
                            type="button"
                            variant="outline"
                            className="w-full h-12 text-sm bg-gradient-to-r from-indigo-50 to-blue-50 border-2 border-indigo-200 hover:border-indigo-300 hover:shadow-md transition-all duration-200 rounded-lg font-medium"
                            onClick={() => {
                              // Dupliquer ce médicament
                              const newMed = { ...med, id: Date.now().toString() };
                              setMedications([...medications, newMed]);
                            }}
                          >
                            <Copy className="h-5 w-5 mr-2 text-indigo-600" />
                            <span className="text-indigo-700">🔄 Dupliquer ce traitement</span>
                          </Button>
                        </div>
                      </div>
                    </div>
                    
                    {/* Section Instructions - Design affiné */}
                    <div className="bg-gradient-to-r from-amber-50 to-yellow-50 p-4 rounded-xl border-2 border-amber-200">
                      <Label className="text-sm font-bold text-gray-800 flex items-center space-x-2 mb-3">
                        <span>📝</span>
                        <span>Instructions particulières</span>
                        <span className="text-xs bg-amber-200 text-amber-800 px-2 py-1 rounded-full font-medium">Optionnel</span>
                      </Label>
                      <Input
                        placeholder="💡 Ex: À prendre au cours des repas, éviter l'alcool..."
                        value={med.instructions || ''}
                        onChange={(e) => handleMedicationChange(med.id, 'instructions', e.target.value)}
                        className="h-12 border-2 border-amber-200 focus:border-amber-400 rounded-lg bg-white shadow-sm font-medium placeholder:text-amber-600/70"
                      />
                      <div className="mt-2 text-xs text-amber-700 flex items-center space-x-1">
                        <span>💡</span>
                        <span>Conseils: moment de prise, interactions, précautions...</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              
              <Button
                type="button"
                variant="outline"
                className="w-full mt-6 h-14 border-dashed border-3 border-blue-300 hover:border-blue-500 bg-gradient-to-r from-blue-50 to-indigo-50 hover:from-blue-100 hover:to-indigo-100 transition-all duration-300 rounded-xl group"
                onClick={handleAddMedication}
              >
                <div className="flex items-center space-x-3">
                  <div className="bg-blue-600 p-2 rounded-full group-hover:bg-blue-700 transition-colors duration-200">
                    <Plus className="h-6 w-6 text-white" />
                  </div>
                  <div className="text-left">
                    <div className="text-blue-800 font-bold text-lg">Ajouter un médicament</div>
                    <div className="text-blue-600 text-sm">Prescrire un nouveau traitement</div>
                  </div>
                </div>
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
            <div ref={printRef} className="bg-white p-6 rounded-lg shadow-lg border border-gray-200 print-area">
              <style>
                {`
                  .certificate-header {
                    text-align: center;
                    margin-bottom: 15px;
                    padding-bottom: 10px;
                    border-bottom: 2px solid #1e40af;
                  }
                  .certificate-title {
                    font-size: 16px;
                    font-weight: 700;
                    color: #1e40af;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                  }
                  .certificate-meta {
                    display: flex;
                    justify-content: space-between;
                    margin-bottom: 15px;
                    padding-bottom: 10px;
                    border-bottom: 1px solid #e5e7eb;
                  }
                  .medical-info h3 {
                    color: #1e40af;
                    font-size: 14px;
                    margin-bottom: 10px;
                    padding-bottom: 4px;
                    border-bottom: 1px solid #e5e7eb;
                  }
                  /* Copie des styles du certificat */
                  .header-content { margin-bottom: 10px; }
                  .doctor-name {
                    font-size: 14px; font-weight: 600; color: #1e40af; margin-bottom: 3px; text-transform: uppercase; letter-spacing: 0.5px;
                  }
                  .meta-row { font-size: 12px; }
                  .meta-label { font-weight: 600; margin-right: 5px; color: #4b5563; }
                  .meta-value { color: #1f2937; font-weight: 500; }
                  .ordonnance-title { text-align: center; font-size: 16px; font-weight: 700; color: #1e40af !important; text-transform: uppercase; letter-spacing: 0.5px; width: 100%; display: block; }
                  .certificate-content { font-size: 13px; line-height: 1.4; }
                  .patient-info { margin: 12px 0; padding: 10px; background-color: #f9fafb; border-radius: 5px; border-left: 3px solid #1e40af; }
                  .info-row { margin-bottom: 6px; display: flex; }
                  .info-label { font-weight: 600; min-width: 110px; color: #4b5563; font-size: 12px; }
                  .info-value { flex: 1; border-bottom: 1px solid #e5e7eb; padding-bottom: 2px; font-size: 12px; }
                  .observations { margin: 20px 0; padding-top: 15px; border-top: 1px solid #e5e7eb; }
                  .observations h3 { color: #1e40af; font-size: 13px; margin-bottom: 10px; }
                  /* Pied de page coordonnées autonome (sans Tailwind) */
                  .contact-footer { margin-top: 10px; font-family: Arial, sans-serif; font-size: 12px; color: #1f2937; }
                  .contact-footer .box { background: #eaf2ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 12px 16px; }
                  .contact-footer .row { margin: 4px 0; text-align: center; }
                  .contact-footer .emoji { margin-right: 6px; }
                `}
              </style>
              <div className="flex justify-between items-center mb-4 no-print">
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
              
              <div className="print-content border-2 border-gray-100 rounded bg-white p-3 min-h-[800px] overflow-auto">
                <div className="certificate-header flex items-center justify-between mb-4">
                  <div className="w-16 h-16">
                    <img 
                      src="/images/logo.png" 
                      alt="Logo du cabinet" 
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="text-center flex-1">
                    <h1 className="certificate-title">CENTRE DE MÉDECINE DENTAIRE SPÉCIALISÉE</h1>
                    <p className="doctor-name">Dr. IKRAM JADDI</p>
                    <p className="text-xs text-gray-700">Médecin dentiste attachée</p>
                    <p className="text-xs text-gray-700">à l'hôpital Ibn Rochd Casablanca</p>
                    {showRxNumber && rxNumber ? (
                      <p className="text-xs text-gray-600 mt-1">Ordonnance n°: <span className="font-medium">{rxNumber}</span></p>
                    ) : null}
                  </div>
                </div>
                
                <div className="certificate-meta">
                  <div className="meta-row">
                    <span className="meta-label">Date :</span>
                    <span className="meta-value">{format(date, 'dd/MM/yyyy', { locale: fr })}</span>
                  </div>
                  <div className="meta-row">
                    <span className="ordonnance-title">ORDONNANCE{showRxNumber && rxNumber ? ` N° ${rxNumber}` : ''}</span>
                  </div>
                </div>
                <div className="certificate-content" style={{fontSize: '13px'}}>
                  <div className="patient-info">
                    <div className="info-row">
                      <span className="info-label">Nom et prénom :</span>
                      <span className="info-value">
                        {selectedPatient ? `${selectedPatient.last_name.toUpperCase()} ${selectedPatient.first_name}` : '_________________________________'}
                      </span>
                    </div>
                    {selectedPatient?.date_of_birth && (
                      <div className="info-row">
                        <span className="info-label">Né(e) le :</span>
                        <span className="info-value">{new Date(selectedPatient.date_of_birth).toLocaleDateString('fr-FR')}</span>
                      </div>
                    )}
                    {selectedPatient?.address && (
                      <div className="info-row">
                        <span className="info-label">Demeurant :</span>
                        <span className="info-value">{selectedPatient.address}</span>
                      </div>
                    )}
                  </div>

                  <div className="medical-info mb-4">
                    <h3 className="text-sm font-semibold text-gray-800 border-b border-gray-200 pb-1 mb-2">
                      TRAITEMENT PRESCRIT
                    </h3>
                    {medications.filter(m => m.name.trim() !== '').length > 0 ? (
                      <div className="space-y-2">
                        {categoryOptions.map((cat) => {
                          const catMeds = medications.filter(m => m.name.trim() !== '' && ((m.category && m.category === cat) || (!m.category && cat === 'Divers utiles')));
                          if (catMeds.length === 0) return null;
                          return (
                            <div key={cat} className="border border-gray-200 rounded p-2">
                              <div className="font-semibold text-gray-800 text-sm mb-1">{cat}</div>
                              <ul className="space-y-1.5">
                                {catMeds.map((med) => {
                                  const durationText = med.duration > 1 ? `${med.duration} ${med.durationUnit}` : `1 ${med.durationUnit.replace('s$', '')}`;
                                  return (
                                    <li key={med.id} className="border-b border-gray-100 pb-1.5 last:border-0 last:pb-0">
                                      <div className="font-medium text-blue-700 text-sm">{med.name}</div>
                                      <div className="ml-3 text-gray-800 text-xs leading-tight">
                                        <p>• {med.dosage} - {med.frequency} - Durée: {durationText}</p>
                                        {med.instructions && (
                                          <p className="mt-0.5 text-xs text-gray-600"><span className="font-medium">Note:</span> {med.instructions}</p>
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
                      <p className="text-gray-500 italic text-sm">Aucun médicament ajouté</p>
                    )}
                  </div>

                  {notes && (
                    <div className="observations mt-4">
                      <h3 className="text-sm font-semibold">INSTRUCTIONS PARTICULIÈRES</h3>
                      <p className="whitespace-pre-line text-gray-800 text-xs leading-tight">{notes}</p>
                    </div>
                  )}

                  <div className="certificate-footer mt-6 pt-2 text-right">
                    <p className="text-xs text-gray-600">Fait à {place || 'Agadir'}, le {format(date, 'dd/MM/yyyy', { locale: fr })}</p>
                    {includeSignature && (
                      <div className="mt-6">
                        <div className="inline-block border-t border-gray-400 w-40 mt-1"></div>
                        <p className="text-xs text-gray-600">Signature et cachet du médecin</p>
                      </div>
                    )}
                  </div>

                  <div className="print-footer">
                    <p className="text-[10px] text-gray-500 mb-1 text-center">Ce document est établi à la demande du patient et ne peut être utilisé qu'à des fins médicales.</p>
                    <div className="contact-footer">
                      <div className="box" style={{padding: '8px 12px'}}>
                        <div className="row" style={{fontSize: '10px'}}><span className="emoji">📞</span>Tél : 06 58 44 43 43 / 05 28 22 22 49</div>
                        <div className="row" style={{fontSize: '10px'}}>السُوَيْقَة حي المحمدي فوق صالون أمواج</div>
                        <div className="row" style={{fontSize: '10px'}}><span className="emoji">📍</span>Appartement N° 3, 1er Étage, Rue Inezgane, Hay Mohammadi - Agadir</div>
                      </div>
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
