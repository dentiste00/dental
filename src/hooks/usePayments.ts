import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { paymentService, Payment } from "@/services/paymentService";
import type { TimeRange } from "@/services/paymentService";
import type { Patient } from "@/services/patientService";
import { fetchJson } from "@/lib/api";

interface PaymentStats {
  totalPaid: number;
  pendingAmount: number;
  totalTransactions: number;
  lastPayment: Date | null;
  changes: {
    paid: number;
    pending: number;
    transactions: number;
  };
}

export const usePayments = (patientId?: string, range: TimeRange = 'all') => {
  const queryClient = useQueryClient();
  
  // Récupérer la liste des patients depuis le cache ou l'API
  const { data: patients = [] } = useQuery({
    queryKey: ['patients'],
    queryFn: async () => {
      try {
        const data = await fetchJson<any[]>('/api/patients');
        return data.map(p => ({
          id: p.id,
          first_name: p.first_name,
          last_name: p.last_name,
          phone: p.phone || '',
          created_at: p.created_at || new Date().toISOString()
        }));
      } catch (error) {
        console.error('Erreur lors du chargement des patients:', error);
        return [];
      }
    },
    staleTime: 5 * 60 * 1000, // Cache pendant 5 minutes
  });

  // Récupérer les paiements (via traitements) avec filtrage par période
  const { 
    data: payments = [], 
    isLoading, 
    error,
    refetch: refetchPayments
  } = useQuery<Payment[]>({
    queryKey: ['payments', patientId, range],
    queryFn: async () => {
      console.log('Début de la récupération des paiements via traitements...');
      try {
        if (patientId) {
          // Récupérer les traitements pour un patient spécifique
          console.log(`Récupération des traitements pour le patient ${patientId}...`);
          const treatmentsData = await fetchJson<any[]>(`/api/treatments?patientId=${patientId}`);
          const treatmentsWithPrice = (treatmentsData || []).filter(t => t.price && Number(t.price) > 0);
          
          // Convertir en format Payment
          const treatmentPayments: Payment[] = treatmentsWithPrice.map(t => ({
            id: t.id,
            patientId: patientId,
            amount: Number(t.price) || 0,
            paidAmount: Number(t.amount_paid) || 0,
            remainingAmount: (Number(t.price) || 0) - (Number(t.amount_paid) || 0),
            status: (Number(t.amount_paid) || 0) >= (Number(t.price) || 0) ? 'paid' : 
                   (Number(t.amount_paid) || 0) > 0 ? 'pending' : 'pending',
            date: t.treatment_date || t.created_at || new Date().toISOString(),
            notes: `Dent ${t.tooth_number} • ${t.treatment_type}${t.notes ? ` • ${t.notes}` : ''}`,
            method: 'cash',
            type: 'treatment',
            patient: (patients as any[]).find(p => p.id === patientId)
          }));
          
          console.log('Paiements via traitements récupérés:', treatmentPayments);
          return treatmentPayments;
        } else {
          // Récupérer tous les traitements de tous les patients
          console.log('Récupération de tous les traitements via tous les patients...');
          
          // Récupérer les traitements pour chaque patient
          const allPayments: Payment[] = [];
          
          for (const patient of patients as any[]) {
            try {
              const treatmentsData = await fetchJson<any[]>(`/api/treatments?patientId=${patient.id}`);
              const treatmentsWithPrice = (treatmentsData || []).filter(t => t.price && Number(t.price) > 0);
              
              const patientPayments: Payment[] = treatmentsWithPrice.map(t => ({
                id: t.id,
                patientId: patient.id,
                amount: Number(t.price) || 0,
                paidAmount: Number(t.amount_paid) || 0,
                remainingAmount: (Number(t.price) || 0) - (Number(t.amount_paid) || 0),
                status: (Number(t.amount_paid) || 0) >= (Number(t.price) || 0) ? 'paid' : 
                       (Number(t.amount_paid) || 0) > 0 ? 'pending' : 'pending',
                date: t.treatment_date || t.created_at || new Date().toISOString(),
                notes: `Dent ${t.tooth_number} • ${t.treatment_type}${t.notes ? ` • ${t.notes}` : ''}`,
                method: 'cash',
                type: 'treatment',
                patient: patient
              }));
              
              allPayments.push(...patientPayments);
            } catch (error) {
              console.log(`Pas de traitements pour le patient ${patient.id}`);
            }
          }
          
          // Essayer aussi de récupérer les paiements manuels
          try {
            const manualPayments = await paymentService.getPayments(1000, 1, range);
            console.log('Paiements manuels récupérés:', manualPayments);
            return [...allPayments, ...manualPayments.data];
          } catch (e) {
            console.log('Pas de paiements manuels, utilisation des traitements uniquement');
            return allPayments;
          }
        }
      } catch (error) {
        console.error('Erreur lors de la récupération des paiements:', error);
        return [];
      }
    },
    enabled: patientId ? true : (patients as any[]).length > 0 // Attendre que les patients soient chargés si pas de patientId spécifique
  });

  // Log du statut des paiements
  useEffect(() => {
    console.log('Statut du chargement des paiements:', { payments, error, isLoading });
  }, [payments, error, isLoading]);

  // Calculer les statistiques basées sur les paiements (traitements)
  const stats: PaymentStats = {
    totalPaid: payments.reduce((sum, p) => sum + (p.paidAmount || 0), 0),
    pendingAmount: payments.reduce((sum, p) => sum + (p.remainingAmount || 0), 0),
    totalTransactions: payments.length,
    lastPayment: payments.length > 0 ? new Date(payments[0].date) : null,
    changes: {
      paid: 0, // TODO: Calculer la différence avec période précédente
      pending: 0,
      transactions: 0
    }
  };

  // Log des statistiques
  useEffect(() => {
    console.log('Statistiques calculées:', stats);
  }, [payments]);

  const refetchStats = () => {
    // Les stats sont calculées automatiquement depuis les payments
    refetchPayments();
  };

  // Fonction pour recharger les données
  const refetch = () => {
    refetchPayments();
    refetchStats();
  };

  // Ajouter un paiement
  const addPayment = useMutation({
    mutationFn: (payment: Omit<Payment, 'id' | 'status'>) => 
      paymentService.addPayment(payment),
    onSuccess: (newPayment) => {
      console.log('Paiement ajouté avec succès:', newPayment);
      
      // Mettre à jour le cache localement
      queryClient.setQueryData<Payment[]>(['payments', patientId, range], (oldData = []) => {
        return [newPayment, ...oldData];
      });
      
      // Invalider et rafraîchir les requêtes
      const queriesToInvalidate = [
        ['payments'],
        ['payments', patientId],
        ['paymentStats'],
        ['financialStats'],
        ['recentPayments']
      ];
      
      // Invalider toutes les requêtes nécessaires
      const invalidationPromises = queriesToInvalidate.map(queryKey => 
        queryClient.invalidateQueries({ 
          queryKey,
          refetchType: 'active'
        })
      );
      
      // Mettre à jour le cache du patient avec le nouveau solde
      if (patientId) {
        invalidationPromises.push(
          queryClient.invalidateQueries({ 
            queryKey: ['patient', patientId],
            refetchType: 'active'
          })
        );
      }
      
      // Attendre que toutes les invalidations soient terminées
      Promise.all(invalidationPromises).then(() => {
        // Forcer un rechargement des données après l'invalidation
        refetchPayments();
        refetchStats();
        console.log('Cache invalidé avec succès');
      }).catch(error => {
        console.error('Erreur lors de l\'invalidation du cache:', error);
      });
    },
    onError: (error) => {
      console.error('Erreur lors de l\'ajout du paiement:', error);
    }
  });

  return {
    payments,
    stats,
    isLoading: isLoading,
    error,
    addPayment,
    refetch,
    range
  };
};

// Réexporter les types pour une utilisation externe
export type { Payment, TimeRange };
