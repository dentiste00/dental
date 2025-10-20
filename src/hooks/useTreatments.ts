import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchJson } from '@/lib/api';

export interface Treatment {
  id: string;
  patient_id: string;
  tooth_number?: number;
  treatment_name: string;
  treatment_date?: string;
  price?: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}

// Hook pour récupérer les traitements d'un patient
export const useTreatments = (patientId?: string) => {
  return useQuery<Treatment[], Error>({
    queryKey: ['treatments', patientId],
    queryFn: async () => {
      if (!patientId) return [];
      
      const data = await fetchJson<Treatment[]>(`/api/treatments?patientId=${patientId}`);
      return data || [];
    },
    enabled: !!patientId,
  });
};

// Hook pour supprimer un traitement avec contexte patient
export const useDeleteTreatment = (patientId?: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (treatmentId: string) => {
      // Vérifier si c'est un traitement global (créé côté client pour l'affichage)
      if (treatmentId.startsWith('global-')) {
        // Pour les traitements globaux, on doit supprimer tous les traitements individuels du même type
        // Extraire le nom du traitement du format "global-NomTraitement-id"
        const parts = treatmentId.split('-');
        if (parts.length >= 3) {
          const treatmentType = parts.slice(1, -1).join(' '); // Reconstituer le nom du traitement

          // Récupérer les traitements du patient actuel
          if (patientId) {
            const treatmentsResponse = await fetchJson<any[]>(`/api/treatments?patientId=${patientId}`);
            const treatmentsToDelete = treatmentsResponse.filter(t =>
              t.treatment_type === treatmentType ||
              (treatmentType === 'Blanchiment par gouttières' && t.treatment_type === 'Blanchiment par gouttières') ||
              (treatmentType === 'Bridge zircone' && t.treatment_type === 'Bridge zircone') ||
              (treatmentType === 'Bridge' && t.treatment_type === 'Bridge')
            );

            // Supprimer tous les traitements correspondants
            await Promise.all(
              treatmentsToDelete.map(treatment =>
                fetchJson(`/api/treatments/${treatment.id}`, { method: 'DELETE' })
              )
            );

            return Promise.resolve();
          } else {
            throw new Error('Patient ID requis pour supprimer un traitement global');
          }
        } else {
          throw new Error('Format d\'ID de traitement global invalide');
        }
      }

      // Pour les traitements individuels normaux
      await fetchJson(`/api/treatments/${treatmentId}`, {
        method: 'DELETE'
      });
    },
    onSuccess: (_, treatmentId) => {
      // Invalider tous les caches liés aux traitements
      queryClient.invalidateQueries({ queryKey: ['treatments'] });
      queryClient.invalidateQueries({ queryKey: ['treatments', patientId] });
      // Invalider le cache des patients pour mettre à jour les compteurs
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      queryClient.invalidateQueries({ queryKey: ['patient'] });
      queryClient.invalidateQueries({ queryKey: ['patient', patientId] });
      // Invalider le cache du dashboard
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
      queryClient.invalidateQueries({ queryKey: ['recentActivities'] });
    },
  });
};

// Hook pour ajouter un traitement
export const useAddTreatment = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (newTreatment: Omit<Treatment, 'id' | 'created_at' | 'updated_at'>) => {
      const data = await fetchJson<Treatment>('/api/treatments', {
        method: 'POST',
        body: JSON.stringify(newTreatment)
      });
      
      return data;
    },
    onSuccess: (_, variables) => {
      // Invalider le cache des traitements pour ce patient
      queryClient.invalidateQueries({ queryKey: ['treatments', variables.patient_id] });
      queryClient.invalidateQueries({ queryKey: ['treatments'] });
      // Invalider le cache du patient
      queryClient.invalidateQueries({ queryKey: ['patient', variables.patient_id] });
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      // Invalider le cache du dashboard
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
      queryClient.invalidateQueries({ queryKey: ['recentActivities'] });
    },
  });
};

// Hook pour mettre à jour un traitement
export const useUpdateTreatment = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Treatment> }) => {
      const result = await fetchJson<Treatment>(`/api/treatments/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data)
      });
      
      return result;
    },
    onSuccess: (result) => {
      // Invalider le cache des traitements pour ce patient
      queryClient.invalidateQueries({ queryKey: ['treatments', result.patient_id] });
      queryClient.invalidateQueries({ queryKey: ['treatments'] });
      // Invalider le cache du patient
      queryClient.invalidateQueries({ queryKey: ['patient', result.patient_id] });
    },
  });
};
