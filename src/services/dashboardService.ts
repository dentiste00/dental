import { supabase } from "@/integrations/supabase/client";

export interface DashboardStats {
  totalPatients: number;
  monthlyPatients: number;
  confirmedAppointments: number;
  todayRevenue: number;
  pendingPayments: number;
  monthlyRevenue: number;
}

export const fetchDashboardStats = async (): Promise<DashboardStats> => {
  try {
    // Récupérer le nombre total de patients
    const { count: totalPatients } = await supabase
      .from('patients')
      .select('*', { count: 'exact', head: true });

    // Récupérer le nombre de patients du mois en cours
    const currentDate = new Date();
    const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).toISOString();
    
    const { count: monthlyPatients } = await supabase
      .from('patients')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', firstDayOfMonth);

    // Récupérer les rendez-vous confirmés d'aujourd'hui
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const { count: confirmedAppointments } = await supabase
      .from('appointments')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'confirmed')
      .eq('date', today.toISOString().split('T')[0]);

    // Récupérer les statistiques financières
    const { data: todayPayments } = await supabase
      .from('payments')
      .select('total_amount')
      .gte('date', today.toISOString().split('T')[0])
      .lt('date', tomorrow.toISOString().split('T')[0]);

    const { data: monthlyPayments } = await supabase
      .from('payments')
      .select('total_amount')
      .gte('date', firstDayOfMonth.split('T')[0]);

    const { data: pendingPayments } = await supabase
      .from('payments')
      .select('total_amount, paid_amount')
      .or('status.eq.pending,status.eq.partially_paid');

    // Fonction utilitaire pour convertir en nombre
    const toNumber = (value: any): number => {
      if (typeof value === 'number') return value;
      if (typeof value === 'string') return parseFloat(value) || 0;
      return 0;
    };

    // Calculer les totaux
    const todayRevenue = todayPayments?.reduce((sum, payment) => sum + toNumber(payment.total_amount), 0) || 0;
    const monthlyRevenue = monthlyPayments?.reduce((sum, payment) => sum + toNumber(payment.total_amount), 0) || 0;
    const pendingAmount = pendingPayments?.reduce((sum, payment) => {
      const total = toNumber(payment.total_amount);
      const paid = toNumber(payment.paid_amount);
      const remaining = total - paid;
      return sum + (remaining > 0 ? remaining : 0);
    }, 0) || 0;

    return {
      totalPatients: totalPatients || 0,
      monthlyPatients: monthlyPatients || 0,
      confirmedAppointments: confirmedAppointments || 0,
      todayRevenue,
      pendingPayments: pendingAmount,
      monthlyRevenue
    };
  } catch (error) {
    console.error('Erreur lors de la récupération des statistiques du tableau de bord:', error);
    throw error;
  }
};

// Fonction utilitaire pour formater les montants en MAD
export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('fr-MA', {
    style: 'currency',
    currency: 'MAD',
    minimumFractionDigits: 2
  }).format(amount);
};
