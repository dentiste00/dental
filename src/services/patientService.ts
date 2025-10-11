import { supabase } from "@/integrations/supabase/client";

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
    const { data, error } = await supabase
      .from('patients')
      .select(`
        id,
        first_name,
        last_name,
        phone,
        email,
        cin,
        date_of_birth,
        address,
        allergies,
        medical_history,
        created_at,
        insurance:insurance(provider)
      `)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Erreur lors de la récupération des patients:', error);
      // Retourner un tableau vide en cas d'erreur au lieu de throw
      return [];
    }

    // S'assurer que les données correspondent au type Patient
    return (data as unknown as Patient[]) || [];
  },

  // Récupérer un patient par son ID
  async getPatientById(id: string): Promise<Patient | null> {
    const { data, error } = await supabase
      .from('patients')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      console.error(`Erreur lors de la récupération du patient ${id}:`, error);
      return null;
    }

    return data;
  },

  // Récupérer les statistiques de paiement d'un patient
  async getPatientPaymentStats(patientId: string) {
    // Récupérer les paiements du patient
    const { data: payments, error: paymentsError } = await supabase
      .from('payments')
      .select('*')
      .eq('patient_id', patientId);

    if (paymentsError) {
      console.error('Erreur lors de la récupération des paiements:', paymentsError);
      throw paymentsError;
    }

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
