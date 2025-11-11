import React, { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { TodaysAppointments } from "@/components/dashboard/TodaysAppointments";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { FileText, Calendar, DollarSign, Users, Clock, Plus } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { fetchDashboardStats } from "@/services/dashboardService";
import { fetchJson } from "@/lib/api";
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
  const [role, setRole] = React.useState<string | null>(null);
  const [loadingRole, setLoadingRole] = React.useState(true);
  React.useEffect(() => {
    (async () => {
      try {
        const me = await fetchJson<{ role?: string }>(`/api/auth/me`);
        setRole(me?.role || null);
      } catch {}
      setLoadingRole(false);
    })();
  }, []);
  const isAssistant = role === 'assistant';
  const shouldLoadActivities = !!role && role !== 'assistant';
  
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
        // Date locale du jour
        const todayStr = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
          .toISOString()
          .split('T')[0];

        // Charger les patients pour construire une map id -> nom
        let patients: Array<{ id: string; first_name?: string; last_name?: string }> = [];
        try {
          patients = await fetchJson<Array<{ id: string; first_name?: string; last_name?: string }>>(`/api/patients`) || [];
        } catch (error) {
          console.log('Erreur lors du chargement des patients pour les activités récentes:', error);
          patients = [];
        }
        const pMap = new Map<string, { first_name?: string; last_name?: string }>();
        for (const p of patients) pMap.set(p.id, { first_name: p.first_name, last_name: p.last_name });

        // 1) Paiements récents
        let payments: any[] = [];
        try {
          payments = await fetchJson<any[]>(`/api/payments`) || [];
        } catch (error) {
          console.log('Erreur lors du chargement des paiements pour les activités récentes:', error);
          payments = [];
        }
        const paymentActivities = payments
          .slice(0, 20) // sécurité
          .map((payment) => {
            const name = pMap.get(payment.patient_id);
            const full = name ? `${name.first_name || ''} ${name.last_name || ''}`.trim() : 'Patient';
            const ts = new Date(payment.date).getTime();
            return {
              id: `payment-${payment.id}`,
              title: payment.status === 'paid' ? 'Paiement reçu' : 'Paiement en attente',
              description: `${full} - ${(Number(payment.paid_amount ?? 0)).toFixed(2)} DH`,
              time: ts,
              type: 'payment' as const,
              link: `/payments`,
            };
          });

        // 2) Prochains rendez-vous (>= aujourd'hui)
        const allAppointments = await fetchJson<any[]>(`/api/appointments`);
        const upcoming = (allAppointments || [])
          .filter((a) => (a.date || '') >= todayStr)
          .sort((a, b) => (a.date || '').localeCompare(b.date || ''))
          .slice(0, 3)
          .map((appointment) => {
            const name = pMap.get(appointment.patient_id);
            const full = name ? `${name.first_name || ''} ${name.last_name || ''}`.trim() : 'Patient';
            const ts = new Date(appointment.date).getTime();
            return {
              id: `appointment-${appointment.id}`,
              title: `Rendez-vous ${appointment.status === 'confirmed' ? 'confirmé' : 'planifié'}`,
              description: full,
              time: ts,
              type: 'appointment' as const,
              link: `/appointments`,
            };
          });

        // 3) Nouveaux patients
        const newPatients = (patients || []).slice(0, 3).map((patient: any) => ({
          id: `patient-${patient.id}`,
          title: 'Nouveau patient enregistré',
          description: `${patient.first_name || ''} ${patient.last_name || ''}`.trim(),
          time: patient.created_at ? new Date(patient.created_at).getTime() : 0,
          type: 'patient' as const,
          link: `/patients/${patient.id}`,
        }));

        const items = [...paymentActivities, ...upcoming, ...newPatients]
          .sort((a, b) => (b.time as number) - (a.time as number))
          .slice(0, 5)
          .map((item) => ({
            ...item,
            time: item.time ? formatDistanceToNow(new Date(item.time as number), { addSuffix: true, locale: fr }) : '',
          })) as RecentActivity[];

        return items;
      } catch (error) {
        console.error('Erreur lors de la récupération des activités récentes:', error);
        return []; // Retourner un tableau vide au lieu de planter
      }
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 1, // Réduire le nombre de tentatives
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    refetchInterval: 15000,
    enabled: shouldLoadActivities,
  });

  // Gestion des erreurs
  useEffect(() => {
    if (statsError) {
      console.error('Erreur lors du chargement des statistiques:', statsError);
    }
  }, [statsError]);

  // Gérer les états de chargement
  const isLoading = isStatsLoading || isLoadingActivities;

  // Afficher un message d'erreur seulement si l'erreur est critique ET qu'on n'a pas de stats du tout
  if (statsError && !stats) {
    return (
      <div className="flex flex-col items-center justify-center p-8">
        <div className="bg-gradient-to-br from-red-50 to-blue-50 p-6 rounded-lg max-w-md w-full text-center border border-red-200">
          <div className="flex items-center justify-center mb-3">
            <div className="w-12 h-12 rounded-full bg-gradient-to-r from-red-500 to-blue-500 flex items-center justify-center">
              <span className="text-white text-xl font-bold">!</span>
            </div>
          </div>
          <h2 className="text-lg font-medium text-red-700 mb-2">Erreur de chargement</h2>
          <p className="text-sm text-blue-700 mb-4">
            Une erreur est survenue lors du chargement des données du tableau de bord.
          </p>
          <Button 
            variant="outline" 
            className="mt-2 border-red-300 text-red-700 hover:bg-red-50 hover:border-red-400"
            onClick={() => window.location.reload()}
          >
            🔄 Réessayer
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
              
              <div className={isAssistant ? "grid gap-4 md:grid-cols-1 lg:grid-cols-1" : "grid gap-4 md:grid-cols-2 lg:grid-cols-3"}>
                <div className={isAssistant ? "md:col-span-1 lg:col-span-1" : undefined}>
                  <TodaysAppointments />
                </div>

                {!isAssistant && (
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
                )}
              </div>

              {/* Conteneurs: Ordonnance & Certificat médical */}
              {!loadingRole && role !== 'assistant' && (
              <div className="grid gap-4 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle>Ordonnance</CardTitle>
                    <CardDescription>Créer et imprimer une ordonnance personnalisée</CardDescription>
                  </CardHeader>
                  <CardContent className="flex items-center justify-between">
                    <div className="text-sm text-muted-foreground">
                      Accédez au générateur d'ordonnances ou aux modèles.
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" onClick={() => navigate('/stationery/templates')}>
                        Modèles
                      </Button>
                      <Button onClick={() => navigate('/stationery/prescription')}>
                        Nouvelle ordonnance
                      </Button>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>Certificat médical</CardTitle>
                    <CardDescription>Éditer rapidement un certificat médical</CardDescription>
                  </CardHeader>
                  <CardContent className="flex items-center justify-between">
                    <div className="text-sm text-muted-foreground">
                      Choisissez un modèle ou créez un certificat.
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" onClick={() => navigate('/stationery/certificate')}>
                        Modèles
                      </Button>
                      <Button onClick={() => navigate('/stationery/certificate/medical')}>
                        Nouveau certificat
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
              )}
            </>
          )}
          
          {!loadingRole && role !== 'assistant' && (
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
          )}
        </div>
      </div>
    </div>
  );
}
