import React, { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { TodaysAppointments } from "@/components/dashboard/TodaysAppointments";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { FileText, Calendar, DollarSign, Users, Clock, Plus } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { fetchDashboardStats } from "@/services/dashboardService";
import { supabase } from "@/integrations/supabase/client";
import { format, formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';

export interface DashboardStats {
  totalPatients: number;
  monthlyPatients: number;
  confirmedAppointments: number;
  todayRevenue: number;
  pendingPayments: number;
  monthlyRevenue: number;
}

interface FinancialStats {
  totalPaid: number;
  pendingAmount: number;
  totalTransactions: number;
  monthlyRevenue: number;
  monthlyPaid: number;
  monthlyPending: number;
  remainingToPay: number;
  changes: {
    paid: number;
    pending: number;
    transactions: number;
  };
  lastPayment: Date | null;
  paidAmount?: number; // Rendre cette propriété optionnelle
}

// Définition du type pour les activités récentes
interface RecentActivity {
  id: string | number;
  title: string;
  description: string;
  time: string;
  type: 'appointment' | 'payment' | 'patient' | 'invoice' | 'reminder';
  link?: string;
}

export default function Dashboard() {
  // Tous les hooks doivent être appelés au début du composant
  const navigate = useNavigate();
  
  // Récupérer les statistiques du tableau de bord
  const { 
    data: stats, 
    isLoading: isStatsLoading, 
    error: statsError 
  } = useQuery<DashboardStats>({
    queryKey: ['dashboardStats'],
    queryFn: fetchDashboardStats,
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 2,
    refetchOnWindowFocus: true
  });

  // Note: Statistiques financières désactivées pour simplifier le dashboard
  // Décommenter si nécessaire pour l'onglet Paiements

  // Récupérer les activités récentes (paiements, rendez-vous, nouveaux patients)
  const { data: recentActivities = [], isLoading: isLoadingActivities } = useQuery<RecentActivity[]>({
    queryKey: ['recentActivities'],
    queryFn: async () => {
      try {
        // 1. Récupérer les derniers paiements
        const { data: payments, error: paymentsError } = await supabase
          .from('payments')
          .select(`
            id,
            total_amount,
            paid_amount,
            date,
            status,
            patients (id, first_name, last_name)
          `)
          .order('created_at', { ascending: false })
          .limit(3);

        if (paymentsError) throw paymentsError;

        // 2. Récupérer les prochains rendez-vous
        const today = new Date().toISOString().split('T')[0];
        
        // D'abord, récupérer les rendez-vous
        const { data: appointmentsData, error: appointmentsError } = await supabase
          .from('appointments')
          .select('id, date, status, patient_id')
          .gte('date', today)
          .order('date', { ascending: true })
          .limit(3);

        if (appointmentsError) {
          console.error('Erreur lors de la récupération des rendez-vous:', appointmentsError);
          throw appointmentsError;
        }

        // Ensuite, récupérer les informations des patients pour ces rendez-vous
        const patientIds = [...new Set(appointmentsData?.map(a => a.patient_id).filter(Boolean) || [])];
        let patientsMap = new Map();
        
        if (patientIds.length > 0) {
          const { data: patientsData, error: patientsError } = await supabase
            .from('patients')
            .select('id, first_name, last_name')
            .in('id', patientIds);
          
          if (patientsError) {
            console.error('Erreur lors de la récupération des patients:', patientsError);
          } else {
            patientsMap = new Map(patientsData?.map(p => [p.id, p]) || []);
          }
        }

        // Combiner les données
        const appointments = appointmentsData?.map(appt => ({
          ...appt,
          patient: patientsMap.get(appt.patient_id)
        })) || [];

        // 3. Récupérer les derniers patients enregistrés
        const { data: newPatients, error: patientsError } = await supabase
          .from('patients')
          .select('id, first_name, last_name, created_at')
          .order('created_at', { ascending: false })
          .limit(3);

        if (patientsError) throw patientsError;

        // Formater les activités
        const paymentActivities = (payments || []).map(payment => ({
          id: `payment-${payment.id}`,
          title: payment.status === 'paid' ? 'Paiement reçu' : 'Paiement en attente',
          description: `${payment.patients?.first_name || ''} ${payment.patients?.last_name || ''} - ${(payment.paid_amount || 0).toFixed(2)} DH`,
          time: formatDistanceToNow(new Date(payment.date), { addSuffix: true, locale: fr }),
          type: 'payment' as const,
          link: `/payments`
        }));

        const appointmentActivities = appointments.map(appointment => {
          const appointmentDate = appointment.date;
          const patient = appointment.patient;
          
          return {
            id: `appointment-${appointment.id}`,
            title: `Rendez-vous ${appointment.status === 'confirmed' ? 'confirmé' : 'planifié'}`,
            description: patient ? `${patient.first_name} ${patient.last_name}` : 'Patient inconnu',
            time: formatDistanceToNow(new Date(appointmentDate), { addSuffix: true, locale: fr }),
            type: 'appointment' as const,
            link: `/appointments`
          };
        });

        const patientActivities = (newPatients || []).map(patient => ({
          id: `patient-${patient.id}`,
          title: 'Nouveau patient enregistré',
          description: `${patient.first_name} ${patient.last_name}`,
          time: formatDistanceToNow(new Date(patient.created_at), { addSuffix: true, locale: fr }),
          type: 'patient' as const,
          link: `/patients/${patient.id}`
        }));

        // Combiner et trier toutes les activités par date
        return [...paymentActivities, ...appointmentActivities, ...patientActivities]
          .sort((a, b) => {
            // Trier par date (les plus récentes en premier)
            return new Date(b.time).getTime() - new Date(a.time).getTime();
          })
          .slice(0, 5); // Limiter à 5 activités

      } catch (error) {
        console.error('Erreur lors du chargement des activités récentes:', error);
        return [];
      }
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 2
  });

  // Gestion des erreurs
  useEffect(() => {
    if (statsError) {
      console.error('Erreur lors du chargement des statistiques:', statsError);
    }
  }, [statsError]);

  // Gérer les états de chargement
  const isLoading = isStatsLoading || isLoadingActivities;

  // Afficher un message d'erreur si nécessaire
  if (statsError || !stats) {
    return (
      <div className="flex flex-col items-center justify-center p-8">
        <div className="bg-red-50 p-4 rounded-lg max-w-md w-full text-center">
          <h2 className="text-lg font-medium text-red-800">Erreur de chargement</h2>
          <p className="text-sm text-red-600 mt-2">
            Une erreur est survenue lors du chargement des données du tableau de bord.
          </p>
          <Button 
            variant="outline" 
            className="mt-4"
            onClick={() => window.location.reload()}
          >
            Réessayer
          </Button>
        </div>
      </div>
    );
  }

  // Obtenir l'icône correspondant au type d'activité
  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'appointment':
        return <Calendar className="h-4 w-4" />;
      case 'payment':
        return <DollarSign className="h-4 w-4" />;
      case 'patient':
        return <Users className="h-4 w-4" />;
      case 'invoice':
        return <FileText className="h-4 w-4" />;
      case 'reminder':
        return <Clock className="h-4 w-4" />;
      default:
        return <FileText className="h-4 w-4" />;
    }
  };

  // Obtenir la couleur de fond de l'icône
  const getActivityIconColor = (type: string) => {
    switch (type) {
      case 'appointment':
        return 'bg-blue-100 text-blue-600';
      case 'payment':
        return 'bg-green-100 text-green-600';
      case 'patient':
        return 'bg-purple-100 text-purple-600';
      case 'invoice':
        return 'bg-amber-100 text-amber-600';
      case 'reminder':
        return 'bg-cyan-100 text-cyan-600';
      default:
        return 'bg-gray-100 text-gray-600';
    }
  };

  // Gérer le clic sur une activité
  const handleActivityClick = (activity: RecentActivity) => {
    if (activity.link) {
      navigate(activity.link);
      
      // Rafraîchir les données si nécessaire
      if (activity.type === 'appointment') {
        // Rafraîchir les rendez-vous
      } else if (activity.type === 'payment') {
        // Rafraîchir les paiements
      } else if (activity.type === 'patient') {
        // Rafraîchir les patients
      }
    }
  };



  // La gestion des erreurs est déjà effectuée plus haut dans le composant avec hasError

  // Fonction pour afficher le contenu en cours de chargement
  const renderLoadingSkeleton = () => (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-6 w-32 mb-2" />
              <Skeleton className="h-4 w-48" />
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
  
  // Fonction pour afficher le squelette des activités récentes
  const renderActivitySkeleton = () => (
    <div className="space-y-3">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="flex items-start p-3 rounded-lg border">
          <Skeleton className="h-10 w-10 rounded-full" />
          <div className="ml-3 flex-1 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="h-4 w-8" />
        </div>
      ))}
    </div>
  );

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Tableau de bord</h2>
      </div>

      <div className="space-y-4">

        <div className="space-y-6">
          {isLoading ? (
            renderLoadingSkeleton()
          ) : (
            <>
              {/* Titre de bienvenue */}
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight">Bienvenue</h2>
                  <p className="text-muted-foreground">
                    Voici un aperçu de votre activité aujourd'hui
                  </p>
                </div>
              </div>
              
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <TodaysAppointments />
                
                <Card className="md:col-span-1 lg:col-span-2">
                  <CardHeader>
                    <CardTitle>Activité récente</CardTitle>
                    <CardDescription>Les 5 dernières activités</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {recentActivities.length > 0 ? (
                        recentActivities.map((activity) => (
                          <div 
                            key={activity.id}
                            className="flex items-start p-3 rounded-lg hover:bg-accent/50 transition-colors cursor-pointer"
                            onClick={() => handleActivityClick(activity)}
                          >
                            <div className={`p-2 rounded-full ${getActivityIconColor(activity.type)}`}>
                              {getActivityIcon(activity.type)}
                            </div>
                            <div className="ml-3 flex-1">
                              <h4 className="text-sm font-medium">{activity.title}</h4>
                              <p className="text-xs text-muted-foreground">{activity.description}</p>
                            </div>
                            <span className="text-xs text-muted-foreground">{activity.time}</span>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-4 text-sm text-muted-foreground">
                          Aucune activité récente
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </>
          )}
          
          <div className="grid gap-4 md:grid-cols-1">
            <Card>
              <CardHeader>
                <CardTitle>Actions rapides</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <Button 
                    variant="outline" 
                    className="w-full justify-start" 
                    onClick={() => navigate('/patients')}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Nouveau patient
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full justify-start" 
                    onClick={() => navigate('/appointments')}
                  >
                    <Calendar className="mr-2 h-4 w-4" />
                    Voir les rendez-vous
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full justify-start" 
                    onClick={() => navigate('/payments/transactions/new')}
                  >
                    <DollarSign className="mr-2 h-4 w-4" />
                    Enregistrer un paiement
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full justify-start" 
                    onClick={() => navigate('/stationery/templates')}
                  >
                    <FileText className="mr-2 h-4 w-4" />
                    Modèles de documents
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
