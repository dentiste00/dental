export interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  birthDate?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  postalCode?: string;
  gender?: 'male' | 'female' | 'other';
  bloodGroup?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}
