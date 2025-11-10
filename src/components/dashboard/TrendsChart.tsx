import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { TrendingUp, BarChart3 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { fetchJson } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/format";

interface MonthlyData {
  month: string;
  revenue: number;
  patients: number;
  appointments: number;
}

export function TrendsChart() {
  const { data: trendsData = [], isLoading } = useQuery<MonthlyData[]>({
    queryKey: ['monthlyTrends'],
    queryFn: async () => {
      const trends: MonthlyData[] = [];
      const now = new Date();

      // Charger toutes les données nécessaires une fois
      const [allPayments, allPatients, allAppointments] = await Promise.all([
        fetchJson<Array<{ paid_amount: number; status: string; date: string }>>('/api/payments'),
        fetchJson<Array<{ id: string; created_at: string }>>('/api/patients'),
        fetchJson<Array<{ id: string; date: string }>>('/api/appointments'),
      ]);

      // Générer les 6 derniers mois
      for (let i = 5; i >= 0; i--) {
        const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const monthStart = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
        const monthEnd = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0);
        const startISO = monthStart.toISOString().split('T')[0];
        const endISO = monthEnd.toISOString().split('T')[0];
        const monthName = monthDate.toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' });

        try {
          const monthRevenue = (allPayments || [])
            .filter(p => p.status === 'paid' && p.date >= startISO && p.date <= endISO)
            .reduce((sum, p) => sum + (Number(p.paid_amount) || 0), 0);

          const monthPatients = (allPatients || []).filter(p => (p.created_at || '').slice(0, 10) >= startISO && (p.created_at || '').slice(0, 10) <= endISO).length;
          const monthAppointments = (allAppointments || []).filter(a => a.date >= startISO && a.date <= endISO).length;

          trends.push({ month: monthName, revenue: monthRevenue, patients: monthPatients, appointments: monthAppointments });
        } catch (error) {
          console.error(`Erreur pour ${monthName}:`, error);
          trends.push({ month: monthName, revenue: 0, patients: 0, appointments: 0 });
        }
      }

      return trends;
    },
    staleTime: 10 * 60 * 1000 // 10 minutes
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Tendances sur 6 mois</CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-64 w-full" />
        </CardContent>
      </Card>
    );
  }

  const maxRevenue = Math.max(...trendsData.map(d => d.revenue), 1);
  const maxPatients = Math.max(...trendsData.map(d => d.patients), 1);
  const maxAppointments = Math.max(...trendsData.map(d => d.appointments), 1);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-blue-500" />
              Évolution sur 6 mois
            </CardTitle>
            <CardDescription>Revenus, patients et rendez-vous</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-8">
          {/* Graphique des revenus */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-muted-foreground">Revenus mensuels</span>
              <span className="text-xs text-green-600 font-medium">
                {formatCurrency(trendsData[trendsData.length - 1]?.revenue || 0)} (dernier mois)
              </span>
            </div>
            <div className="space-y-2">
              {trendsData.map((data, index) => (
                <div key={index} className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground w-16 text-right">
                    {data.month}
                  </span>
                  <div className="flex-1 bg-gray-100 rounded-full h-8 overflow-hidden relative">
                    <div
                      className="h-full bg-gradient-to-r from-green-400 to-green-600 rounded-full transition-all duration-500 flex items-center justify-end pr-2"
                      style={{ width: `${(data.revenue / maxRevenue) * 100}%` }}
                    >
                      {data.revenue > 0 && (
                        <span className="text-xs font-medium text-white">
                          {formatCurrency(data.revenue)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Graphique des patients */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-muted-foreground">Nouveaux patients</span>
              <span className="text-xs text-blue-600 font-medium">
                {trendsData[trendsData.length - 1]?.patients || 0} (dernier mois)
              </span>
            </div>
            <div className="space-y-2">
              {trendsData.map((data, index) => (
                <div key={index} className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground w-16 text-right">
                    {data.month}
                  </span>
                  <div className="flex-1 bg-gray-100 rounded-full h-8 overflow-hidden relative">
                    <div
                      className="h-full bg-gradient-to-r from-blue-400 to-blue-600 rounded-full transition-all duration-500 flex items-center justify-end pr-2"
                      style={{ width: `${(data.patients / maxPatients) * 100}%` }}
                    >
                      {data.patients > 0 && (
                        <span className="text-xs font-medium text-white">
                          {data.patients}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Graphique des rendez-vous */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-muted-foreground">Rendez-vous mensuels</span>
              <span className="text-xs text-purple-600 font-medium">
                {trendsData[trendsData.length - 1]?.appointments || 0} (dernier mois)
              </span>
            </div>
            <div className="space-y-2">
              {trendsData.map((data, index) => (
                <div key={index} className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground w-16 text-right">
                    {data.month}
                  </span>
                  <div className="flex-1 bg-gray-100 rounded-full h-8 overflow-hidden relative">
                    <div
                      className="h-full bg-gradient-to-r from-purple-400 to-purple-600 rounded-full transition-all duration-500 flex items-center justify-end pr-2"
                      style={{ width: `${(data.appointments / maxAppointments) * 100}%` }}
                    >
                      {data.appointments > 0 && (
                        <span className="text-xs font-medium text-white">
                          {data.appointments}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
