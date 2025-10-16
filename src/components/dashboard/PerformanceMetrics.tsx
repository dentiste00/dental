import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { TrendingUp, TrendingDown, Users, Calendar, DollarSign, Activity } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/format";

interface MonthlyMetrics {
  currentMonth: {
    revenue: number;
    patients: number;
    appointments: number;
    completionRate: number;
  };
  lastMonth: {
    revenue: number;
    patients: number;
    appointments: number;
    completionRate: number;
  };
  changes: {
    revenue: number;
    patients: number;
    appointments: number;
    completionRate: number;
  };
}

export function PerformanceMetrics() {
  const { data: metrics, isLoading } = useQuery<MonthlyMetrics>({
    queryKey: ['monthlyPerformance'],
    queryFn: async () => {
      const now = new Date();
      const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
      const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().split('T')[0];
      const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0).toISOString().split('T')[0];

      try {
        // Revenus du mois actuel
        const { data: currentRevenue } = await supabase
          .from('payments')
          .select('paid_amount')
          .gte('date', currentMonthStart)
          .eq('status', 'paid');

        const currentMonthRevenue = (currentRevenue || []).reduce((sum, p) => sum + (Number(p.paid_amount) || 0), 0);

        // Revenus du mois dernier
        const { data: lastRevenue } = await supabase
          .from('payments')
          .select('paid_amount')
          .gte('date', lastMonthStart)
          .lte('date', lastMonthEnd)
          .eq('status', 'paid');

        const lastMonthRevenue = (lastRevenue || []).reduce((sum, p) => sum + (Number(p.paid_amount) || 0), 0);

        // Patients du mois actuel
        const { data: currentPatients } = await supabase
          .from('patients')
          .select('id')
          .gte('created_at', currentMonthStart);

        // Patients du mois dernier
        const { data: lastPatients } = await supabase
          .from('patients')
          .select('id')
          .gte('created_at', lastMonthStart)
          .lte('created_at', lastMonthEnd);

        // Rendez-vous du mois actuel
        const { data: currentAppointments } = await supabase
          .from('appointments')
          .select('id, status')
          .gte('date', currentMonthStart);

        const currentMonthAppointments = currentAppointments?.length || 0;
        const currentMonthCompleted = currentAppointments?.filter(a => a.status === 'completed').length || 0;

        // Rendez-vous du mois dernier
        const { data: lastAppointments } = await supabase
          .from('appointments')
          .select('id, status')
          .gte('date', lastMonthStart)
          .lte('date', lastMonthEnd);

        const lastMonthAppointments = lastAppointments?.length || 0;
        const lastMonthCompleted = lastAppointments?.filter(a => a.status === 'completed').length || 0;

        const currentCompletionRate = currentMonthAppointments > 0 
          ? (currentMonthCompleted / currentMonthAppointments) * 100 
          : 0;

        const lastCompletionRate = lastMonthAppointments > 0 
          ? (lastMonthCompleted / lastMonthAppointments) * 100 
          : 0;

        // Calculer les changements en pourcentage
        const calculateChange = (current: number, last: number) => {
          if (last === 0) return current > 0 ? 100 : 0;
          return ((current - last) / last) * 100;
        };

        return {
          currentMonth: {
            revenue: currentMonthRevenue,
            patients: currentPatients?.length || 0,
            appointments: currentMonthAppointments,
            completionRate: currentCompletionRate
          },
          lastMonth: {
            revenue: lastMonthRevenue,
            patients: lastPatients?.length || 0,
            appointments: lastMonthAppointments,
            completionRate: lastCompletionRate
          },
          changes: {
            revenue: calculateChange(currentMonthRevenue, lastMonthRevenue),
            patients: calculateChange(currentPatients?.length || 0, lastPatients?.length || 0),
            appointments: calculateChange(currentMonthAppointments, lastMonthAppointments),
            completionRate: currentCompletionRate - lastCompletionRate
          }
        };
      } catch (error) {
        console.error('Erreur lors du chargement des métriques:', error);
        return {
          currentMonth: { revenue: 0, patients: 0, appointments: 0, completionRate: 0 },
          lastMonth: { revenue: 0, patients: 0, appointments: 0, completionRate: 0 },
          changes: { revenue: 0, patients: 0, appointments: 0, completionRate: 0 }
        };
      }
    },
    staleTime: 5 * 60 * 1000
  });

  const MetricCard = ({ 
    title, 
    value, 
    change, 
    icon: Icon,
    format = 'number'
  }: { 
    title: string; 
    value: number; 
    change: number; 
    icon: any;
    format?: 'number' | 'currency' | 'percentage';
  }) => {
    const isPositive = change >= 0;
    const formattedValue = format === 'currency' 
      ? formatCurrency(value)
      : format === 'percentage'
      ? `${value.toFixed(1)}%`
      : value;

    return (
      <div className="p-4 rounded-lg border bg-card">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-muted-foreground">{title}</span>
          <div className="p-2 rounded-lg bg-accent">
            <Icon className="h-4 w-4 text-primary" />
          </div>
        </div>
        <div className="text-2xl font-bold mb-1">{formattedValue}</div>
        <div className={`flex items-center gap-1 text-xs ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
          {isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
          <span>{Math.abs(change).toFixed(1)}% vs mois dernier</span>
        </div>
      </div>
    );
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Performance mensuelle</CardTitle>
          <CardDescription>Comparaison avec le mois précédent</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-28 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!metrics) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-blue-500" />
          Performance mensuelle
        </CardTitle>
        <CardDescription>Comparaison avec le mois précédent</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            title="Revenus"
            value={metrics.currentMonth.revenue}
            change={metrics.changes.revenue}
            icon={DollarSign}
            format="currency"
          />
          <MetricCard
            title="Nouveaux patients"
            value={metrics.currentMonth.patients}
            change={metrics.changes.patients}
            icon={Users}
            format="number"
          />
          <MetricCard
            title="Rendez-vous"
            value={metrics.currentMonth.appointments}
            change={metrics.changes.appointments}
            icon={Calendar}
            format="number"
          />
          <MetricCard
            title="Taux de réalisation"
            value={metrics.currentMonth.completionRate}
            change={metrics.changes.completionRate}
            icon={TrendingUp}
            format="percentage"
          />
        </div>
      </CardContent>
    </Card>
  );
}
