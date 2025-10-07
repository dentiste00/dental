export type Priority = 'high' | 'medium' | 'low';

export type PatientType = 'adult' | 'child';

export interface Treatment {
  id: string;
  name: string;
  price: number;
  duration: number;
  category: string;
}

export interface ToothDiagnosis {
  id: string;
  toothNumber: string;
  toothType: string;
  position: string;
  diagnosis: string;
  treatments: string[];
  duration: number;
  priority: Priority;
  cost: number;
  notes?: string;
  date?: string;
}

export interface TreatmentOption {
  id?: string;  // ID optionnel pour faciliter la gestion des traitements
  name: string;
  price: number;
  duration: number;
  category: string;
}
