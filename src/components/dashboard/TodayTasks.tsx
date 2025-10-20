import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, Circle, Calendar, DollarSign, Users, Clock } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { fetchJson } from "@/lib/api";

interface Task {
  id: string;
  title: string;
  description: string;
  type: 'appointment' | 'payment' | 'follow-up' | 'admin';
  priority: 'high' | 'medium' | 'low';
  time?: string;
  completed: boolean;
  link?: string;
}

export function TodayTasks() {
  const navigate = useNavigate();
  // Utiliser la date locale (corrigée du décalage) pour éviter les décalages UTC
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .split('T')[0];

  const { data: tasks = [], isLoading } = useQuery<Task[]>({
    queryKey: ['todayTasks', today],
    queryFn: async () => {
      const tasksList: Task[] = [];

      try {
        // Précharger une map patientId -> nom pour enrichir l'affichage
        const patients = await fetchJson<any[]>(`/api/patients`);
        const patientName = new Map<string, string>();
        for (const p of patients || []) {
          const full = `${p.first_name || ''} ${p.last_name || ''}`.trim() || 'Patient';
          if (p.id) patientName.set(p.id, full);
        }

        // 1) Rendez-vous du jour via API backend
        const dayAppointments = await fetchJson<any[]>(`/api/appointments?date=${today}`);
        if (Array.isArray(dayAppointments) && dayAppointments.length > 0) {
          dayAppointments
            .sort((a, b) => (a.time || '').localeCompare(b.time || ''))
            .forEach((appt) => {
              const name = patientName.get(appt.patient_id) || 'Patient';
              tasksList.push({
                id: `appt-${appt.id}`,
                title: `Rendez-vous - ${name}`,
                description: `${appt.type || 'Consultation'} à ${appt.time || ''}`.trim(),
                type: 'appointment',
                priority: appt.status === 'pending' ? 'high' : 'medium',
                time: appt.time,
                completed: appt.status === 'completed',
                link: `/appointments`,
              });
            });
        }

        // 2) Paiements à relancer (non payés, reste > 0) via API backend
        const payments = await fetchJson<any[]>(`/api/payments`);
        if (Array.isArray(payments) && payments.length > 0) {
          const toNum = (v: any) => (typeof v === 'number' ? v : parseFloat(String(v ?? '0')));
          const pending = payments
            .map((p) => ({
              ...p,
              remaining: p.remaining_amount != null
                ? toNum(p.remaining_amount)
                : toNum(p.total_amount) - toNum(p.paid_amount),
            }))
            .filter((p) => p.status !== 'paid' && p.remaining > 0)
            .slice(0, 3);
          pending.forEach((payment) => {
            const name = patientName.get(payment.patient_id) || 'Patient';
            tasksList.push({
              id: `payment-${payment.id}`,
              title: `Relancer paiement - ${name}`,
              description: `${payment.remaining.toFixed(2)} DH restant à encaisser`,
              type: 'payment',
              priority: payment.remaining > 1000 ? 'high' : 'low',
              completed: false,
              link: `/payments`,
            });
          });
        }

        // 3) Suivi: patients dont la dernière visite > 30 jours (calcul côté client)
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        const threshold = thirtyDaysAgo.toISOString().split('T')[0];
        const allAppointments = await fetchJson<any[]>(`/api/appointments`);
        const lastByPatient = new Map<string, any>();
        for (const ap of allAppointments || []) {
          const existing = lastByPatient.get(ap.patient_id);
          if (!existing || (ap.date || '') > (existing.date || '')) {
            lastByPatient.set(ap.patient_id, ap);
          }
        }
        const follow = Array.from(lastByPatient.entries())
          .filter(([_, ap]) => (ap.date || '') < threshold)
          .slice(0, 2);
        for (const [pid, ap] of follow) {
          const name = patientName.get(pid) || 'Patient';
          tasksList.push({
            id: `follow-${pid}`,
            title: `Suivi patient - ${name}`,
            description: `Dernière visite il y a plus de 30 jours`,
            type: 'follow-up',
            priority: 'low',
            completed: false,
            link: `/patients/${pid}`,
          });
        }

        // Trier par priorité et par heure
        return tasksList.sort((a, b) => {
          // D'abord par priorité
          const priorityOrder = { high: 0, medium: 1, low: 2 };
          if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
            return priorityOrder[a.priority] - priorityOrder[b.priority];
          }
          // Ensuite par heure si disponible
          if (a.time && b.time) {
            return a.time.localeCompare(b.time);
          }
          return 0;
        });
      } catch (error) {
        console.error('Erreur lors du chargement des tâches:', error);
        return [];
      }
    },
    staleTime: 0,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });

  const getTaskIcon = (type: string) => {
    switch (type) {
      case 'appointment':
        return <Calendar className="h-4 w-4" />;
      case 'payment':
        return <DollarSign className="h-4 w-4" />;
      case 'follow-up':
        return <Users className="h-4 w-4" />;
      case 'admin':
        return <Clock className="h-4 w-4" />;
      default:
        return <Circle className="h-4 w-4" />;
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'high':
        return <Badge variant="destructive" className="text-xs">Urgent</Badge>;
      case 'medium':
        return <Badge variant="default" className="text-xs bg-amber-500">Normal</Badge>;
      case 'low':
        return <Badge variant="secondary" className="text-xs">Faible</Badge>;
      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-blue-500" />
            Tâches du jour
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const completedTasks = tasks.filter(t => t.completed).length;
  const totalTasks = tasks.length;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-blue-500" />
            Tâches du jour
          </CardTitle>
          {totalTasks > 0 && (
            <span className="text-sm text-muted-foreground">
              {completedTasks}/{totalTasks} complétées
            </span>
          )}
        </div>
        {totalTasks > 0 && (
          <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-500 h-2 rounded-full transition-all"
              style={{ width: `${(completedTasks / totalTasks) * 100}%` }}
            />
          </div>
        )}
      </CardHeader>
      <CardContent>
        {tasks.length === 0 ? (
          <div className="text-center py-8">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-green-100 mb-3">
              <CheckCircle className="h-6 w-6 text-green-600" />
            </div>
            <p className="text-sm text-muted-foreground">
              Aucune tâche pour aujourd'hui !
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {tasks.map((task) => (
              <div
                key={task.id}
                className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer hover:bg-accent/50 transition-colors ${
                  task.completed ? 'opacity-50 bg-gray-50' : ''
                }`}
                onClick={() => task.link && navigate(task.link)}
              >
                <div className="mt-0.5">
                  {task.completed ? (
                    <CheckCircle className="h-5 w-5 text-green-500" />
                  ) : (
                    <Circle className="h-5 w-5 text-gray-400" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="p-1 rounded bg-accent">
                      {getTaskIcon(task.type)}
                    </div>
                    {getPriorityBadge(task.priority)}
                    {task.time && (
                      <span className="text-xs text-muted-foreground ml-auto">
                        {task.time}
                      </span>
                    )}
                  </div>
                  <h4 className={`text-sm font-medium ${task.completed ? 'line-through' : ''}`}>
                    {task.title}
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    {task.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
