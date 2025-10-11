import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { paymentService, Payment } from "@/services/paymentService";
import type { TimeRange } from "@/services/paymentService";
import type { Patient } from "@/services/patientService";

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
  
  // Récupérer la liste des patients depuis le cache
  const patients = queryClient.getQueryData<Patient[]>(['patients']) || [];

  // Récupérer les paiements avec filtrage par période
  const { 
    data: payments = [], 
    isLoading, 
    error,
    refetch: refetchPayments
  } = useQuery<Payment[]>({
    queryKey: ['payments', patientId, range],
    queryFn: async () => {
      console.log('Début de la récupération des paiements...');
      try {
        if (patientId) {
          console.log(`Récupération des paiements pour le patient ${patientId}...`);
          const payments = await paymentService.getPaymentsByPatientId(patientId, range);
          console.log('Paiements récupérés:', payments);
          return payments;
        }
        // Pour récupérer tous les paiements sans filtre par patient
        console.log('Récupération de tous les paiements...');
        const result = await paymentService.getPayments(1000, 1, range);
        console.log('Résultat de la requête des paiements:', result);
        return result.data;
      } catch (error) {
        console.error('Erreur lors de la récupération des paiements:', error);
        return [];
      }
    },
    enabled: true
  });

  // Log du statut des paiements
  useEffect(() => {
    console.log('Statut du chargement des paiements:', { payments, error, isLoading });
  }, [payments, error, isLoading]);

  // Récupérer les statistiques avec filtrage par période
  const { 
    data: stats,
    isLoading: isLoadingStats,
    refetch: refetchStats
  } = useQuery<PaymentStats>({
    queryKey: ['paymentStats', patientId, range],
    queryFn: async () => {
      console.log('Début de la récupération des statistiques...');
      try {
        const stats = await paymentService.getPaymentStats(patientId, range);
        console.log('Statistiques récupérées:', stats);
        return stats;
      } catch (error) {
        console.error('Erreur lors de la récupération des statistiques:', error);
        return {
          totalPaid: 0,
          pendingAmount: 0,
          totalTransactions: 0,
          lastPayment: null,
          changes: {
            paid: 0,
            pending: 0,
            transactions: 0
          }
        };
      }
    },
    enabled: true, // Forcer le chargement même sans patients
    initialData: {
      totalPaid: 0,
      pendingAmount: 0,
      totalTransactions: 0,
      lastPayment: null,
      changes: {
        paid: 0,
        pending: 0,
        transactions: 0
      }
    }
  });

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
    stats: stats || {
      totalPaid: 0,
      pendingAmount: 0,
      totalTransactions: 0,
      lastPayment: null,
      changes: {
        paid: 0,
        pending: 0,
        transactions: 0
      }
    },
    isLoading: isLoading || isLoadingStats,
    error,
    addPayment,
    refetch,
    range
  };
};

// Réexporter les types pour une utilisation externe
export type { Payment, TimeRange };
