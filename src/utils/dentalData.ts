import { PatientType } from '@/types/dental';

// Dents permanentes (11-48) - ordre commençant par 18, 17, 16...
export const ADULT_TEETH = [
  // Mâchoire supérieure droite - de l'arrière vers la ligne médiane
  '18', '17', '16', '15', '14', '13', '12', '11',
  // Mâchoire supérieure gauche - de la ligne médiane vers l'arrière
  '21', '22', '23', '24', '25', '26', '27', '28',
  // Mâchoire inférieure gauche - de l'arrière vers la ligne médiane
  '38', '37', '36', '35', '34', '33', '32', '31',
  // Mâchoire inférieure droite - de la ligne médiane vers l'arrière
  '41', '42', '43', '44', '45', '46', '47', '48'
];

export const CHILD_TEETH = [
  // Mâchoire supérieure droite - de l'arrière vers la ligne médiane
  '55', '54', '53', '52', '51',
  // Mâchoire supérieure gauche - de la ligne médiane vers l'arrière
  '61', '62', '63', '64', '65',
  // Mâchoire inférieure gauche - de l'arrière vers la ligne médiane
  '75', '74', '73', '72', '71',
  // Mâchoire inférieure droite - de la ligne médiane vers l'arrière
  '81', '82', '83', '84', '85'
];

// Options de diagnostic
export const DIAGNOSIS_OPTIONS = [
  'Sain',
  'Carie',
  'Caries profondes',
  'Nécrose pulpaire',
  'Pulpite',
  'Parodontite',
  'Gingivite',
  'Déchaussement',
  'Fracture coronaire',
  'Fracture radiculaire',
  'Dent incluse',
  'Dent surnuméraire',
  'Autre lésion'
];

// Options de traitement
export const TREATMENT_OPTIONS: {
  name: string;
  price: number;
  duration: number;
  category: string;
}[] = [
  // Soins conservateurs
  { name: 'Détartrage', price: 60, duration: 30, category: 'Soins conservateurs' },
  { name: 'Détartrage complet', price: 90, duration: 45, category: 'Soins conservateurs' },
  { name: 'Détartrage + Polissage', price: 80, duration: 40, category: 'Soins conservateurs' },
  { name: 'Fluorure', price: 30, duration: 10, category: 'Soins conservateurs' },
  
  // Traitements carieux
  { name: 'Composite 1 face', price: 70, duration: 30, category: 'Traitements carieux' },
  { name: 'Composite 2 faces', price: 100, duration: 45, category: 'Traitements carieux' },
  { name: 'Composite 3+ faces', price: 140, duration: 60, category: 'Traitements carieux' },
  { name: 'Inlay/Onlay', price: 350, duration: 90, category: 'Traitements carieux' },
  
  // Endodontie
  { name: 'Dévitalisation incisive/canive', price: 200, duration: 60, category: 'Endodontie' },
  { name: 'Dévitalisation prémolaire', price: 250, duration: 75, category: 'Endodontie' },
  { name: 'Dévitalisation molaire', price: 300, duration: 90, category: 'Endodontie' },
  { name: 'Traitement canalaire', price: 400, duration: 120, category: 'Endodontie' },
  { name: 'Pulpotomie', price: 180, duration: 45, category: 'Endodontie' },
  
  // Prothèses
  { name: 'Couronne métallique', price: 350, duration: 90, category: 'Prothèses' },
  { name: 'Couronne céramo-métallique', price: 550, duration: 90, category: 'Prothèses' },
  { name: 'Couronne céramique', price: 750, duration: 90, category: 'Prothèses' },
  { name: 'Bridge 3 éléments', price: 1500, duration: 120, category: 'Prothèses' },
  { name: 'Bridge zircone', price: 2000, duration: 120, category: 'Prothèses' },
  { name: 'Bridge CCM', price: 1800, duration: 120, category: 'Prothèses' },
  { name: 'Stellite', price: 1800, duration: 120, category: 'Prothèses' },
  { name: 'Attachement', price: 450, duration: 60, category: 'Prothèses' },
  { name: 'Prothèse amovible partielle', price: 800, duration: 60, category: 'Prothèses' },
  { name: 'Prothèse amovible complète', price: 1200, duration: 90, category: 'Prothèses' },
  
  // Chirurgie
  { name: 'Extraction simple', price: 100, duration: 30, category: 'Chirurgie' },
  { name: 'Extraction chirurgicale', price: 200, duration: 60, category: 'Chirurgie' },
  { name: 'Extraction dent de sagesse', price: 300, duration: 90, category: 'Chirurgie' },
  { name: 'Greffe osseuse', price: 500, duration: 120, category: 'Chirurgie' },
  { name: 'Gingivectomie par secteur', price: 350, duration: 60, category: 'Chirurgie' },
  { name: 'Coiffage', price: 200, duration: 45, category: 'Chirurgie' },
  
  // Implantologie
  { name: 'Implant dentaire', price: 1500, duration: 120, category: 'Implantologie' },
  { name: 'Greffe osseuse pour implant', price: 800, duration: 90, category: 'Implantologie' },
  { name: 'Sinus lift', price: 1000, duration: 120, category: 'Implantologie' },
  
  // Parodontologie
  { name: 'Surfaçage (1/2 mâchoire)', price: 300, duration: 60, category: 'Parodontologie' },
  { name: 'Greffe gingivale', price: 600, duration: 90, category: 'Parodontologie' },
  
  // Esthétique
  { name: 'Blanchiment ambulatoire', price: 400, duration: 60, category: 'Esthétique' },
  { name: 'Facette céramique', price: 800, duration: 90, category: 'Esthétique' },
  { name: 'Facette composite', price: 300, duration: 60, category: 'Esthétique' },
  
  // Orthodontie
  { name: 'Traitement orthodontique', price: 1200, duration: 0, category: 'Orthodontie' },
  
  // Autres
  { name: 'Consultation', price: 50, duration: 30, category: 'Autres' },
  { name: 'Radio panoramique', price: 80, duration: 20, category: 'Autres' },
  { name: 'Radio rétro-alvéolaire', price: 30, duration: 15, category: 'Autres' },
  { name: 'Radio 3D', price: 150, duration: 30, category: 'Autres' },
  { name: 'TCS', price: 250, duration: 30, category: 'Autres' },
];

// Fonction pour obtenir le type de dent
export const getToothType = (toothNumber: string, patientType: PatientType): string => {
  if (patientType === 'child') {
    return getChildToothType(toothNumber);
  }
  return getAdultToothType(toothNumber);
};

const getAdultToothType = (toothNumber: string): string => {
  const num = parseInt(toothNumber);
  const lastDigit = num % 10;
  
  if (lastDigit === 1 || lastDigit === 2) {
    return 'Incisive';
  } else if (lastDigit === 3) {
    return 'Canine';
  } else if (lastDigit === 4 || lastDigit === 5) {
    return 'Prémolaire';
  } else if (lastDigit === 6 || lastDigit === 7) {
    return 'Molaire';
  } else if (lastDigit === 8) {
    return 'Dent de sagesse';
  }
  
  return 'Dent';
};

const getChildToothType = (toothNumber: string): string => {
  const num = parseInt(toothNumber);
  const lastDigit = num % 10;
  
  if (lastDigit === 1 || lastDigit === 2) {
    return 'Incisive temporaire';
  } else if (lastDigit === 3) {
    return 'Canine temporaire';
  } else if (lastDigit === 4 || lastDigit === 5) {
    return 'Molaire temporaire';
  }
  
  return 'Dent temporaire';
};

// Fonction pour obtenir la position de la dent
export const getToothPosition = (toothNumber: string): string => {
  const firstDigit = parseInt(toothNumber[0]);
  
  switch (firstDigit) {
    case 1: return 'Haut - Droite';
    case 2: return 'Haut - Gauche';
    case 3: return 'Bas - Gauche';
    case 4: return 'Bas - Droite';
    case 5: return 'Haut - Droite (temporaire)';
    case 6: return 'Haut - Gauche (temporaire)';
    case 7: return 'Bas - Gauche (temporaire)';
    case 8: return 'Bas - Droite (temporaire)';
    default: return 'Inconnue';
  }
};
