import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle, Bell, Clock, DollarSign } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";

interface Alert {
  id: string;
  type: 'payment' | 'appointment' | 'urgent' | 'reminder';
  title: string;
  description: string;
  link?: string;
  severity: 'low' | 'medium' | 'high';
}

export function AlertsSection() {
  const navigate = useNavigate();

  const { data: alerts = [], isLoading } = useQuery<Alert[]>({
    queryKey: ['dashboardAlerts'],
    queryFn: async () => {
      const alertsList: Alert[] = [];
      const today = new Date().toISOString().split('T')[0];

      try {
        // 1. Paiements en retard ou impayés
        const { data: overduePayments } = await supabase
          .from('payments')
          .select('id, patient_id, total_amount, remaining_amount, patients(first_name, last_name)')
          .or('status.eq.pending,status.eq.partially_paid')
          .gt('remaining_amount', 0)
          .limit(5);

        if (overduePayments && overduePayments.length > 0) {
          overduePayments.forEach((payment: any) => {
            alertsList.push({
              id: `payment-${payment.id}`,
              type: 'payment',
              title: 'Paiement en attente',
              description: `${payment.patients?.first_name} ${payment.patients?.last_name} - ${payment.remaining_amount} DH restant`,
              link: `/payments`,
              severity: payment.remaining_amount > 1000 ? 'high' : 'medium'
            });
          });
        }

        // 2. Rendez-vous non confirmés pour aujourd'hui
        const { data: unconfirmedAppointments } = await supabase
          .from('appointments')
          .select('id, date, time, patient_id, patients(first_name, last_name)')
          .eq('date', today)
          .eq('status', 'pending')
          .limit(5);

        if (unconfirmedAppointments && unconfirmedAppointments.length > 0) {
          unconfirmedAppointments.forEach((appt: any) => {
            alertsList.push({
              id: `appointment-${appt.id}`,
              type: 'appointment',
              title: 'Rendez-vous non confirmé',
              description: `${appt.patients?.first_name} ${appt.patients?.last_name} à ${appt.time}`,
              link: `/appointments`,
              severity: 'high'
            });
          });
        }

        // 3. Rendez-vous d'aujourd'hui qui approchent (dans moins de 2h)
        const now = new Date();
        const twoHoursLater = new Date(now.getTime() + 2 * 60 * 60 * 1000);
        
        const { data: upcomingAppointments } = await supabase
          .from('appointments')
          .select('id, date, time, patient_id, patients(first_name, last_name)')
          .eq('date', today)
          .eq('status', 'confirmed')
          .limit(3);

        if (upcomingAppointments && upcomingAppointments.length > 0) {
          upcomingAppointments.forEach((appt: any) => {
            const [hours, minutes] = appt.time.split(':');
            const apptTime = new Date();
            apptTime.setHours(parseInt(hours), parseInt(minutes), 0);
            
            if (apptTime <= twoHoursLater && apptTime > now) {
              alertsList.push({
                id: `upcoming-${appt.id}`,
                type: 'reminder',
                title: 'Rendez-vous imminent',
                description: `${appt.patients?.first_name} ${appt.patients?.last_name} dans moins de 2h`,
                link: `/appointments`,
                severity: 'medium'
              });
            }
          });
        }

        return alertsList.slice(0, 5); // Limiter à 5 alertes
      } catch (error) {
        console.error('Erreur lors du chargement des alertes:', error);
        return [];
      }
    },
    staleTime: 2 * 60 * 1000, // 2 minutes
    refetchInterval: 5 * 60 * 1000 // Rafraîchir toutes les 5 minutes
  });

  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'payment':
        return <DollarSign className="h-4 w-4" />;
      case 'appointment':
        return <Clock className="h-4 w-4" />;
      case 'urgent':
        return <AlertTriangle className="h-4 w-4" />;
      case 'reminder':
        return <Bell className="h-4 w-4" />;
      default:
        return <Bell className="h-4 w-4" />;
    }
  };

  const getAlertColor = (severity: string) => {
    switch (severity) {
      case 'high':
        return 'bg-red-100 text-red-600 border-red-200';
      case 'medium':
        return 'bg-amber-100 text-amber-600 border-amber-200';
      case 'low':
        return 'bg-blue-100 text-blue-600 border-blue-200';
      default:
        return 'bg-gray-100 text-gray-600 border-gray-200';
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            Alertes importantes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-start p-3 rounded-lg border">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="ml-3 flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (alerts.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-green-500" />
            Alertes importantes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-green-100 mb-3">
              <AlertTriangle className="h-6 w-6 text-green-600" />
            </div>
            <p className="text-sm text-muted-foreground">
              Aucune alerte pour le moment. Tout est en ordre ! ✓
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-amber-500" />
          Alertes importantes
          <span className="ml-auto text-xs font-normal bg-amber-100 text-amber-700 px-2 py-1 rounded-full">
            {alerts.length}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className={`flex items-start p-3 rounded-lg border cursor-pointer hover:shadow-sm transition-all ${getAlertColor(alert.severity)}`}
              onClick={() => alert.link && navigate(alert.link)}
            >
              <div className="p-2 rounded-full bg-white/50">
                {getAlertIcon(alert.type)}
              </div>
              <div className="ml-3 flex-1">
                <h4 className="text-sm font-medium">{alert.title}</h4>
                <p className="text-xs opacity-80">{alert.description}</p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
