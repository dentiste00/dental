import { supabase } from '@/integrations/supabase/client';
import type { Patient } from './patientService';

export type PaymentStatus = 'paid' | 'pending' | 'cancelled' | 'partially_paid';
export type PaymentType = 'consultation' | 'treatment' | 'other';

export interface PaymentBase {
  id: string;
  patient_id: string;
  total_amount: number;
  paid_amount: number;
  remaining_amount: number;
  date: string;
  type: string;
  status: string;
  notes: string;
  method: string;
  created_at: string;
  updated_at: string;
}

export interface Payment {
  id: string;
  patientId: string;
  amount: number; // total_amount in database
  paidAmount: number; // paid_amount in database
  remainingAmount?: number; // remaining_amount in database (généré)
  date: string; // Format: YYYY-MM-DD
  type: PaymentType;
  status: PaymentStatus;
  notes: string;
  method: string;
  patient?: Patient; // Jointure avec les données du patient
  created_at?: string;
  updated_at?: string;
}

export type TimeRange = 'today' | 'yesterday' | 'week' | 'month' | 'year' | 'all';

// Fonction utilitaire pour obtenir les dates de début et de fin d'une période
export const getDateRange = (range: TimeRange) => {
  const now = new Date();
  const start = new Date(now);
  const end = new Date(now);
  
  switch (range) {
    case 'today':
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      break;
    case 'yesterday':
      start.setDate(start.getDate() - 1);
      start.setHours(0, 0, 0, 0);
      end.setDate(end.getDate() - 1);
      end.setHours(23, 59, 59, 999);
      break;
    case 'week':
      start.setDate(now.getDate() - now.getDay()); // Dimanche dernier
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      break;
    case 'month':
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      end.setMonth(end.getMonth() + 1, 0); // Dernier jour du mois
      end.setHours(23, 59, 59, 999);
      break;
    case 'year':
      start.setMonth(0, 1); // 1er janvier
      start.setHours(0, 0, 0, 0);
      end.setMonth(11, 31); // 31 décembre
      end.setHours(23, 59, 59, 999);
      break;
    case 'all':
    default:
      // Par défaut, pas de filtre de date
      start.setFullYear(2000);
      end.setFullYear(2100);
  }
  
  return { start, end };
};

// Tableau pour stocker les paiements (sera remplacé par l'appel à Supabase)
let payments: Payment[] = [];

// Simuler un délai de chargement
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Interface pour la réponse paginée
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const paymentService = {
  // Récupérer les paiements avec pagination
  async getPayments(
    limit: number = 10,
    page: number = 1,
    range: TimeRange = 'all',
    patientId?: string
  ): Promise<PaginatedResponse<Payment>> {
    try {
      const { start, end } = getDateRange(range);
      
      // Récupérer les paiements depuis Supabase
      let query = supabase
        .from('payments')
        .select('*', { count: 'exact' })
        .gte('date', start.toISOString())
        .lte('date', end.toISOString());
      
      // Filtrer par patient si spécifié
      if (patientId) {
        query = query.eq('patient_id', patientId);
      }
      
      // Appliquer la pagination
      const startIndex = (page - 1) * limit;
      const { data, error, count } = await query
        .range(startIndex, startIndex + limit - 1)
        .order('date', { ascending: false });
      
      if (error) throw error;
      
      // Récupérer les IDs des patients
      const patientIds = [...new Set((data || []).map((p: any) => p.patient_id))];
      
      // Récupérer les données des patients
      const { data: patientsData, error: patientsError } = patientIds.length > 0
        ? await supabase
            .from('patients')
            .select('*')
            .in('id', patientIds)
        : { data: [], error: null };
      
      if (patientsError) throw patientsError;
      
      // Convertir les données au format attendu
      const formattedPayments: Payment[] = (data || []).map((payment: any) => {
        const patient = patientsData?.find((p: any) => p.id === payment.patient_id);
        
        return {
          id: payment.id,
          patientId: payment.patient_id,
          amount: payment.total_amount,
          paidAmount: payment.paid_amount,
          remainingAmount: payment.remaining_amount,
          date: payment.date,
          type: payment.type as PaymentType,
          status: payment.status as PaymentStatus,
          notes: payment.notes || '',
          method: payment.method || 'cash',
          createdAt: payment.created_at,
          updatedAt: payment.updated_at,
          patient: patient ? {
            id: patient.id,
            first_name: patient.first_name,
            last_name: patient.last_name,
            phone: patient.phone,
            created_at: patient.created_at
          } : undefined
        };
      });
      
      return {
        data: formattedPayments,
        total: count || 0,
        page,
        limit,
        totalPages: Math.ceil((count || 0) / limit)
      };
    } catch (error) {
      console.error('Erreur lors de la récupération des paiements:', error);
      return {
        data: [],
        total: 0,
        page,
        limit,
        totalPages: 0
      };
    }
  },
  
  // Récupérer tous les paiements sans pagination (pour la rétrocompatibilité)
  async getAllPayments(patients: Patient[], range: TimeRange = 'all'): Promise<Payment[]> {
    try {
      const { start, end } = getDateRange(range);
      
      // Récupérer tous les paiements depuis Supabase
      const { data, error } = await supabase
        .from('payments')
        .select('*')
        .gte('date', start.toISOString())
        .lte('date', end.toISOString())
        .order('date', { ascending: false });
      
      if (error) throw error;
      
      // Convertir les données au format attendu et joindre les données des patients
      return (data || []).map(payment => {
        const patient = patients.find(p => p.id === payment.patient_id);
        return {
          id: payment.id,
          patientId: payment.patient_id,
          amount: payment.total_amount,
          paidAmount: payment.paid_amount,
          remainingAmount: payment.remaining_amount,
          date: payment.date,
          type: payment.type as 'consultation' | 'treatment' | 'other',
          status: payment.status as PaymentStatus,
          notes: payment.notes || '',
          method: payment.method || 'cash',
          created_at: payment.created_at,
          updated_at: payment.updated_at,
          patient: patient ? {
            ...patient,
            // Ensure all required Patient fields are included
            created_at: patient.created_at || new Date().toISOString()
          } : undefined
        };
      });
    } catch (error) {
      console.error('Erreur lors de la récupération de tous les paiements:', error);
      return [];
    }
  },
  
  // Ajouter un nouveau paiement
  async addPayment(payment: Omit<Payment, 'id' | 'status'>): Promise<Payment> {
    try {
      const paymentData = {
        patient_id: payment.patientId,
        total_amount: payment.amount,
        paid_amount: payment.paidAmount || 0,
        // remaining_amount est une colonne générée, on ne l'inclut pas
        date: payment.date,
        type: payment.type,
        status: 'paid',
        notes: payment.notes || '',
        method: 'cash',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const { data, error } = await supabase
        .from('payments')
        .insert([paymentData])
        .select()
        .single();
      
      if (error) throw error;
      
      // Récupérer les informations du patient
      const { data: patientData } = await supabase
        .from('patients')
        .select('*')
        .eq('id', payment.patientId)
        .single();
      
      const newPayment: Payment = {
        id: data.id,
        patientId: data.patient_id,
        amount: data.total_amount,
        paidAmount: data.paid_amount,
        remainingAmount: data.remaining_amount,
        date: data.date,
        type: data.type as 'consultation' | 'treatment' | 'other',
        status: data.status as PaymentStatus,
        notes: data.notes,
        method: data.method,
        patient: patientData ? {
          id: patientData.id,
          first_name: patientData.first_name,
          last_name: patientData.last_name,
          phone: patientData.phone,
          created_at: patientData.created_at
        } : undefined
      };
      
      return newPayment;
    } catch (error) {
      console.error('Erreur lors de l\'ajout du paiement:', error);
      throw error;
    }
  },
  
  // Récupérer les paiements d'un patient spécifique
  async getPaymentsByPatientId(patientId: string, range: TimeRange = 'all'): Promise<Payment[]> {
    try {
      const { start, end } = getDateRange(range);
      
      // Récupérer les paiements du patient depuis Supabase
      const { data, error } = await supabase
        .from('payments')
        .select('*')
        .eq('patient_id', patientId)
        .gte('date', start.toISOString())
        .lte('date', end.toISOString())
        .order('date', { ascending: false });
      
      if (error) throw error;
      
      // Récupérer les informations du patient
      const { data: patientData } = await supabase
        .from('patients')
        .select('*')
        .eq('id', patientId)
        .single();
      
      // Formater les paiements
      return (data || []).map((payment: any) => ({
        id: payment.id,
        patientId: payment.patient_id,
        amount: payment.total_amount,
        paidAmount: payment.paid_amount,
        remainingAmount: payment.remaining_amount,
        date: payment.date,
        type: payment.type as 'consultation' | 'treatment' | 'other',
        status: payment.status as PaymentStatus,
        notes: payment.notes || '',
        method: payment.method || 'cash',
        created_at: payment.created_at,
        updated_at: payment.updated_at,
        patient: patientData ? {
          id: patientData.id,
          first_name: patientData.first_name,
          last_name: patientData.last_name,
          phone: patientData.phone,
          created_at: patientData.created_at
        } : undefined
      }));
    } catch (error) {
      console.error(`Erreur lors de la récupération des paiements du patient ${patientId}:`, error);
      return [];
    }
  },
  
  // Obtenir les statistiques de paiement
  async getPaymentStats(patientId?: string, range: TimeRange = 'all') {
    try {
      const { start, end } = getDateRange(range);
      
      // Construire la requête de base
      let query = supabase
        .from('payments')
        .select('*', { count: 'exact' })
        .gte('date', start.toISOString())
        .lte('date', end.toISOString());
      
      // Filtrer par patient si spécifié
      if (patientId) {
        query = query.eq('patient_id', patientId);
      }
      
      // Exécuter la requête
      const { data, error } = await query;
      
      if (error) throw error;
      
      const payments = (data || []) as Array<{
        id: string;
        total_amount: number;
        paid_amount: number;
        remaining_amount: number;
        status: string;
        date: string;
      }>;
      
      // Calculer les statistiques
      const totalPaid = payments
        .filter(p => p.status === 'paid')
        .reduce((sum, p) => sum + p.paid_amount, 0);
        
      const pendingAmount = payments
        .filter(p => p.status === 'pending' || p.status === 'partially_paid')
        .reduce((sum, p) => sum + p.remaining_amount, 0);
        
      const totalTransactions = payments.length;
      
      // Calculer la variation par rapport à la période précédente
      const previousRange = await this.getPreviousRangeStats(patientId, range);
      const paidChange = previousRange.totalPaid > 0 
        ? ((totalPaid - previousRange.totalPaid) / previousRange.totalPaid) * 100
        : 0;
        
      const pendingChange = previousRange.pendingAmount > 0 
        ? ((pendingAmount - previousRange.pendingAmount) / previousRange.pendingAmount) * 100
        : 0;
        
      const transactionsChange = previousRange.totalTransactions > 0
        ? ((totalTransactions - previousRange.totalTransactions) / previousRange.totalTransactions) * 100
        : 0;
      
      return {
        totalPaid,
        pendingAmount,
        totalTransactions,
        changes: {
          paid: Math.round(paidChange * 100) / 100, // Arrondir à 2 décimales
          pending: Math.round(pendingChange * 100) / 100,
          transactions: Math.round(transactionsChange * 100) / 100
        },
        lastPayment: payments.length > 0 ? new Date(payments[0].date) : null
      };
    } catch (error) {
      console.error('Erreur lors du calcul des statistiques de paiement:', error);
      return {
        totalPaid: 0,
        pendingAmount: 0,
        totalTransactions: 0,
        changes: {
          paid: 0,
          pending: 0,
          transactions: 0
        },
        lastPayment: null
      };
    }
  },
  
  // Méthode utilitaire pour obtenir les statistiques de la période précédente
  async getPreviousRangeStats(patientId: string | undefined, range: TimeRange) {
    let previousStart: Date;
    let previousEnd: Date;
    const now = new Date();
    
    switch (range) {
      case 'today':
        previousStart = new Date(now);
        previousStart.setDate(now.getDate() - 1);
        previousStart.setHours(0, 0, 0, 0);
        previousEnd = new Date(previousStart);
        previousEnd.setHours(23, 59, 59, 999);
        break;
      case 'yesterday':
        previousStart = new Date(now);
        previousStart.setDate(now.getDate() - 2); // Avant-hier
        previousStart.setHours(0, 0, 0, 0);
        previousEnd = new Date(previousStart);
        previousEnd.setHours(23, 59, 59, 999);
        break;
      case 'week':
        previousStart = new Date(now);
        previousStart.setDate(now.getDate() - 7 - now.getDay() - 6); // Lundi de la semaine dernière
        previousStart.setHours(0, 0, 0, 0);
        previousEnd = new Date(previousStart);
        previousEnd.setDate(previousStart.getDate() + 6);
        previousEnd.setHours(23, 59, 59, 999);
        break;
      case 'month':
        previousStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        previousEnd = new Date(now.getFullYear(), now.getMonth(), 0);
        break;
      case 'year':
        previousStart = new Date(now.getFullYear() - 1, 0, 1);
        previousEnd = new Date(now.getFullYear() - 1, 11, 31);
        break;
      default:
        return { totalPaid: 0, pendingAmount: 0, totalTransactions: 0 };
    }
    
    // Récupérer les paiements de la période précédente depuis Supabase
    let query = supabase
      .from('payments')
      .select('*')
      .gte('date', previousStart.toISOString())
      .lte('date', previousEnd.toISOString());
    
    if (patientId) {
      query = query.eq('patient_id', patientId);
    }
    
    const { data, error } = await query;
    
    if (error) {
      console.error('Erreur lors de la récupération des statistiques de la période précédente:', error);
      return { totalPaid: 0, pendingAmount: 0, totalTransactions: 0 };
    }
    
    const payments = data || [];
    
    return {
      totalPaid: payments
        .filter((p: any) => p.status === 'paid')
        .reduce((sum: number, p: any) => sum + (p.paid_amount || p.amount), 0),
      pendingAmount: payments
        .filter((p: any) => p.status === 'pending' || p.status === 'partially_paid')
        .reduce((sum: number, p: any) => sum + (p.amount - (p.paid_amount || 0)), 0),
      totalTransactions: payments.length
    };
  }
};

// Les types sont déjà exportés individuellement plus haut dans le fichier
