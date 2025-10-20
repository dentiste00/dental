import { fetchJson } from "@/lib/api";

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
    // Dates utiles
    const now = new Date();
    const todayStr = new Date(Date.now() - now.getTimezoneOffset() * 60000).toISOString().split('T')[0];
    const firstDayOfMonthStr = new Date(now.getFullYear(), now.getMonth(), 1)
      .toISOString()
      .split('T')[0];

    // Charger les datasets nécessaires avec gestion d'erreur individuelle
    let patients: any[] = [];
    let appointments: any[] = [];

    try {
      patients = await fetchJson<any[]>(`/api/patients`) || [];
    } catch (error) {
      console.log('Erreur lors du chargement des patients pour le dashboard:', error);
      patients = [];
    }

    try {
      appointments = await fetchJson<any[]>(`/api/appointments?date=${todayStr}`) || [];
    } catch (error) {
      console.log('Erreur lors du chargement des rendez-vous pour le dashboard:', error);
      appointments = [];
    }

    // Patients
    const totalPatients = patients.length;
    const monthlyPatients = patients.filter((p) => {
      try {
        const created = p.created_at ? String(p.created_at) : '';
        return created.split('T')[0] >= firstDayOfMonthStr;
      } catch {
        return false;
      }
    }).length;

    // Rendez-vous confirmés aujourd'hui
    const confirmedAppointments = appointments.filter((a) => {
      try {
        return a.status === 'confirmed';
      } catch {
        return false;
      }
    }).length;

    // Récupérer les paiements via les traitements de tous les patients
    let allTreatments: any[] = [];
    try {
      for (const patient of patients || []) {
        try {
          const treatmentsData = await fetchJson<any[]>(`/api/treatments?patientId=${patient.id}`);
          const treatmentsWithPrice = (treatmentsData || []).filter(t => t.price && Number(t.price) > 0);
          allTreatments.push(...treatmentsWithPrice);
        } catch (e) {
          // Ignorer les erreurs pour les patients sans traitements
        }
      }
    } catch (error) {
      console.log('Erreur lors de la récupération des traitements pour le dashboard');
    }

    // Paiements avec gestion d'erreur
    const toNumber = (v: any) => {
      try {
        return typeof v === 'number' ? v : parseFloat(String(v ?? '0')) || 0;
      } catch {
        return 0;
      }
    };

    let todayRevenue = 0;
    let monthlyRevenue = 0;
    let pendingPayments = 0;

    try {
      todayRevenue = allTreatments
        .filter((p) => {
          try {
            return String(p.treatment_date || p.date || '').split('T')[0] === todayStr;
          } catch {
            return false;
          }
        })
        .reduce((sum, p) => sum + toNumber(p.price), 0);

      monthlyRevenue = allTreatments
        .filter((p) => {
          try {
            return String(p.treatment_date || p.date || '').split('T')[0] >= firstDayOfMonthStr;
          } catch {
            return false;
          }
        })
        .reduce((sum, p) => sum + toNumber(p.price), 0);

      pendingPayments = allTreatments
        .filter((p) => {
          try {
            return p.status !== 'paid';
          } catch {
            return true;
          }
        })
        .reduce((sum, p) => {
          try {
            const total = toNumber(p.price);
            const paid = toNumber(p.amount_paid);
            const remaining = total - paid;
            return sum + (remaining > 0 ? remaining : 0);
          } catch {
            return sum;
          }
        }, 0);
    } catch (error) {
      console.log('Erreur lors du calcul des statistiques financières:', error);
    }

    return {
      totalPatients,
      monthlyPatients,
      confirmedAppointments,
      todayRevenue,
      pendingPayments,
      monthlyRevenue,
    };
  } catch (error) {
    console.error('Erreur lors de la récupération des statistiques du tableau de bord:', error);
    
    // Retourner des valeurs par défaut au lieu de planter
    return {
      totalPatients: 0,
      monthlyPatients: 0,
      confirmedAppointments: 0,
      todayRevenue: 0,
      pendingPayments: 0,
      monthlyRevenue: 0,
    };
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
