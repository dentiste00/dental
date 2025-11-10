import { fetchJson } from "@/lib/api";

export interface Patient {
  id: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  email?: string;
  cin?: string | null;
  date_of_birth?: string;
  address?: string;
  allergies?: string;
  medical_history?: string;
  created_at: string;
  insurance?: Array<{ provider: string }>;
}

export const patientService = {
  // Récupérer tous les patients
  async getPatients(): Promise<Patient[]> {
    try {
      const data = await fetchJson<Patient[]>(`/api/patients`);
      return Array.isArray(data) ? data : [];
    } catch (e) {
      console.error('Erreur lors de la récupération des patients:', e);
      return [];
    }
  },

  // Récupérer un patient par son ID
  async getPatientById(id: string): Promise<Patient | null> {
    try {
      const data = await fetchJson<Patient>(`/api/patients/${id}`);
      return data || null;
    } catch (e) {
      console.error(`Erreur lors de la récupération du patient ${id}:`, e);
      return null;
    }
  },

  // Récupérer les statistiques de paiement d'un patient
  async getPatientPaymentStats(patientId: string) {
    // Récupérer les paiements du patient
    const payments = await fetchJson<any[]>(`/api/payments?patientId=${encodeURIComponent(patientId)}`);

    // Calculer les statistiques
    const totalAmount = payments.reduce((sum, payment) => sum + (payment.total_amount || 0), 0);
    const totalPaid = payments.reduce((sum, payment) => sum + (payment.paid_amount || 0), 0);
    const pendingAmount = totalAmount - totalPaid;
    const lastPayment = payments.length > 0 
      ? new Date(Math.max(...payments.map(p => new Date(p.created_at).getTime())))
      : null;

    return {
      totalAmount,
      totalPaid,
      pendingAmount,
      totalTransactions: payments.length,
      lastPayment,
      payments: payments.map(p => ({
        id: p.id,
        date: p.date,
        amount: p.total_amount,
        paidAmount: p.paid_amount,
        status: p.status,
        type: p.type,
        notes: p.notes || ''
      }))
    };
  }
};
