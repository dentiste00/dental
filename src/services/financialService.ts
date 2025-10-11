import { supabase } from "@/integrations/supabase/client";

export interface FinancialStats {
  totalRevenue: number;
  monthlyRevenue: number;
  pendingPayments: number;
  paidAmount: number;
  monthlyPaid: number;
  monthlyPending: number;
}

export const fetchFinancialStats = async (): Promise<FinancialStats> => {
  try {
    const today = new Date();
    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
    const lastDayOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().split('T')[0];

    // Récupérer les paiements du mois en cours
    const { data: monthlyPayments, error: monthlyError } = await supabase
      .from('payments')
      .select('total_amount, paid_amount, date, status')
      .gte('date', firstDayOfMonth)
      .lte('date', lastDayOfMonth);

    if (monthlyError) {
      console.error('Erreur lors de la récupération des paiements mensuels:', monthlyError);
      throw monthlyError;
    }

    // Initialiser les statistiques
    const stats = {
      totalRevenue: 0,
      monthlyRevenue: 0,
      pendingPayments: 0,
      paidAmount: 0,
      monthlyPaid: 0,
      monthlyPending: 0,
    };

    // Calculer les totaux pour le mois en cours
    monthlyPayments?.forEach(payment => {
      const total = typeof payment.total_amount === 'number' ? payment.total_amount : parseFloat(payment.total_amount) || 0;
      const paid = typeof payment.paid_amount === 'number' ? payment.paid_amount : parseFloat(payment.paid_amount) || 0;
      const pending = Math.max(0, total - paid);
      
      stats.monthlyRevenue += total;
      
      if (payment.status === 'paid') {
        stats.monthlyPaid += paid;
      } else if (payment.status === 'partially_paid') {
        stats.monthlyPaid += paid;
        stats.monthlyPending += pending;
      } else if (payment.status === 'pending') {
        stats.monthlyPending += pending;
      }
    });

    // Récupérer le total des paiements (toutes périodes confondues)
    const { data: allPayments, error: allPaymentsError } = await supabase
      .from('payments')
      .select('total_amount, paid_amount, status');

    if (allPaymentsError) {
      console.error('Erreur lors de la récupération de tous les paiements:', allPaymentsError);
    } else if (allPayments) {
      allPayments.forEach(payment => {
        const total = typeof payment.total_amount === 'number' ? payment.total_amount : parseFloat(payment.total_amount) || 0;
        const paid = typeof payment.paid_amount === 'number' ? payment.paid_amount : parseFloat(payment.paid_amount) || 0;
        const pending = Math.max(0, total - paid);
        
        stats.totalRevenue += total;
        stats.paidAmount += paid;
        
        if (payment.status === 'pending' || payment.status === 'partially_paid') {
          stats.pendingPayments += pending;
        }
      });
    }

    return stats;
  } catch (error) {
    console.error('Erreur lors de la récupération des statistiques financières:', error);
    // Retourner des valeurs par défaut en cas d'erreur
    return {
      totalRevenue: 0,
      monthlyRevenue: 0,
      pendingPayments: 0,
      paidAmount: 0,
      monthlyPaid: 0,
      monthlyPending: 0,
    };
  }
};

// Fonction pour formater les montants en MAD
export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('fr-MA', { 
    style: 'currency', 
    currency: 'MAD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
};
