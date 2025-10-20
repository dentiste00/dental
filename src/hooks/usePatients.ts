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
      const response = await fetch(`/api/patients/${patientId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      // Gérer le cas où la réponse est vide (204 No Content)
      if (response.status === 204) {
        return null;
      }
      
      // Si la réponse n'est pas vide, essayer de la parser en JSON
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({
          error: `Erreur ${response.status}: ${response.statusText}`
        }));
        throw new Error(errorData.error || 'Échec de la suppression du patient');
      }
      
      return response.json().catch(() => null);
    },
    onSuccess: () => {
      // Invalider les requêtes pour rafraîchir les données
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      queryClient.invalidateQueries({ queryKey: ['todayTasks'] });
      queryClient.invalidateQueries({ queryKey: ['todaysAppointments'] });
      queryClient.invalidateQueries({ queryKey: ['recentActivities'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
    },
    onError: (error: any) => {
      console.error('[useDeletePatient] Échec de la suppression:', error);
      // Vous pouvez ajouter ici une notification à l'utilisateur
      // par exemple avec toast.error(error.message)
    },
  });
};
