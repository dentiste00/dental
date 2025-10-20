import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchJson } from '@/lib/api';

export interface Patient {
  id: string;
  first_name: string;
  last_name: string;
  date_of_birth?: string;
  address?: string;
  phone?: string;
  email?: string;
  created_at: string;
  updated_at: string;
}

export const usePatient = (patientId?: string) => {
  return useQuery<Patient | null, Error>({
    queryKey: ['patient', patientId],
    queryFn: async () => {
      if (!patientId) return null;
      
      const data = await fetchJson<Patient>(`/api/patients/${patientId}`);
      return data;
    },
    enabled: !!patientId,
  });
};

export const usePatients = () => {
  return useQuery<Patient[], Error>({
    queryKey: ['patients'],
    queryFn: async () => {
      const data = await fetchJson<Patient[]>('/api/patients');
      return data || [];
    }
  });
};

// Hook pour ajouter un patient
export const useAddPatient = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (newPatient: Omit<Patient, 'id' | 'created_at' | 'updated_at'>) => {
      // Nettoyer les données : convertir les chaînes vides en null pour les champs optionnels
      const cleanedPatient = {
        ...newPatient,
        date_of_birth: newPatient.date_of_birth && newPatient.date_of_birth.trim() !== '' ? newPatient.date_of_birth : null,
        address: newPatient.address && newPatient.address.trim() !== '' ? newPatient.address : null,
        phone: newPatient.phone && newPatient.phone.trim() !== '' ? newPatient.phone : null,
        email: newPatient.email && newPatient.email.trim() !== '' ? newPatient.email : null,
      };
      
      const data = await fetchJson<Patient>('/api/patients', {
        method: 'POST',
        body: JSON.stringify(cleanedPatient)
      });
      
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      // Invalidation du cache du tableau de bord pour synchroniser toutes les vues
      queryClient.invalidateQueries({ queryKey: ['todayTasks'] });
      queryClient.invalidateQueries({ queryKey: ['todaysAppointments'] });
      queryClient.invalidateQueries({ queryKey: ['recentActivities'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
    },
  });
};

// Hook pour supprimer un patient
export const useDeletePatient = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (patientId: string) => {
      await fetchJson(`/api/patients/${patientId}`, {
        method: 'DELETE'
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      // Invalidation du cache du tableau de bord pour synchroniser toutes les vues
      queryClient.invalidateQueries({ queryKey: ['todayTasks'] });
      queryClient.invalidateQueries({ queryKey: ['todaysAppointments'] });
      queryClient.invalidateQueries({ queryKey: ['recentActivities'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
    },
  });
};
