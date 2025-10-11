import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Calendar, DollarSign, TrendingUp, Loader2 } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { paymentService, type Payment, type TimeRange } from "@/services/paymentService";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

// Formatage des montants en MAD
const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('fr-MA', {
    style: 'currency',
    currency: 'MAD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
};

// Fonction pour obtenir le mois actuel et les 5 mois précédents
const getLastSixMonths = () => {
  const months = [];
  const date = new Date();
  
  for (let i = 5; i >= 0; i--) {
    const monthDate = new Date(date.getFullYear(), date.getMonth() - i, 1);
    months.push({
      month: format(monthDate, 'MMM', { locale: fr }),
      date: monthDate
    });
  }
  
  return months;
};

export function PaymentsOverview() {
  const [timeRange, setTimeRange] = useState<TimeRange>('month');
  const months = getLastSixMonths();
  
  // Récupérer les statistiques des paiements
  const { data: stats, isLoading, error } = useQuery({
    queryKey: ['paymentStats', timeRange],
    queryFn: () => paymentService.getPaymentStats(undefined, timeRange),
    select: (data) => ({
      totalPaid: data.totalPaid,
      pendingAmount: data.pendingAmount,
      totalTransactions: data.totalTransactions,
      lastPayment: data.lastPayment
    })
  });
  
  // Récupérer l'historique des paiements
  const { data: paymentHistory, isLoading: isLoadingHistory } = useQuery({
    queryKey: ['paymentHistory'],
    queryFn: () => paymentService.getPayments(100, 1, 'year')
  });
  
  // Calculer les revenus par mois pour le graphique
  const monthlyEarnings = months.map(month => {
    if (!paymentHistory?.data) return { ...month, earnings: 0 };
    
    const earnings = paymentHistory.data
      .filter(payment => {
        const paymentDate = new Date(payment.date);
        return (
          paymentDate.getFullYear() === month.date.getFullYear() &&
          paymentDate.getMonth() === month.date.getMonth()
        );
      })
      .reduce((sum, payment) => sum + (payment.paidAmount || 0), 0);
      
    return { ...month, earnings };
  });
  
  const currentMonthEarnings = monthlyEarnings[monthlyEarnings.length - 1]?.earnings || 0;
  const lastMonthEarnings = monthlyEarnings[monthlyEarnings.length - 2]?.earnings || 0;
  const earningsChange = lastMonthEarnings 
    ? ((currentMonthEarnings - lastMonthEarnings) / lastMonthEarnings) * 100 
    : 0;
    
  const totalPaid = stats?.totalPaid || 0;
  const totalPending = stats?.pendingAmount || 0;
  const totalTransactions = stats?.totalTransactions || 0;

  if (isLoading) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle>Paiements</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle>Paiements</CardTitle>
        </CardHeader>
        <CardContent className="text-center py-8">
          <p className="text-red-500">Erreur lors du chargement des données de paiement</p>
          <Button 
            variant="outline" 
            className="mt-4"
            onClick={() => window.location.reload()}
          >
            Réessayer
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Paiements</CardTitle>
        <div className="flex space-x-2">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value as TimeRange)}
            className="text-sm border rounded-md p-1 bg-background"
          >
            <option value="today">Aujourd'hui</option>
            <option value="yesterday">Hier</option>
            <option value="week">Cette semaine</option>
            <option value="month">Ce mois</option>
            <option value="year">Cette année</option>
            <option value="all">Tout</option>
          </select>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview">Aperçu</TabsTrigger>
            <TabsTrigger value="patients">Par patient</TabsTrigger>
          </TabsList>
          
          <TabsContent value="overview" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Revenus du mois
                  </CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{formatCurrency(currentMonthEarnings)}</div>
                  <p className="text-xs text-muted-foreground">
                    {earningsChange >= 0 ? '↑' : '↓'} {Math.abs(earningsChange).toFixed(1)}% par rapport au mois dernier
                  </p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Encaissé ce mois
                  </CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">{formatCurrency(totalPaid)}</div>
                  <p className="text-xs text-muted-foreground">
                    {totalPending ? formatCurrency(totalPending) : '0,00'} en attente
                  </p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    En attente
                  </CardTitle>
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-amber-600">{formatCurrency(totalPending)}</div>
                  <p className="text-xs text-muted-foreground">
                    {totalTransactions} transactions
                  </p>
                </CardContent>
              </Card>
            </div>
            
            <div className="rounded-lg border bg-card text-card-foreground shadow-sm p-4">
              <h3 className="font-medium mb-4">Historique des revenus</h3>
              <div className="h-[200px] flex items-end gap-1">
                {monthlyEarnings.map((month, index) => {
                  const maxEarnings = Math.max(...monthlyEarnings.map(m => m.earnings));
                  const height = (month.earnings / maxEarnings) * 100;
                  const isCurrentMonth = index === monthlyEarnings.length - 1;
                  
                  return (
                    <div key={month.month} className="flex-1 flex flex-col items-center">
                      <div 
                        className={cn(
                          "w-full rounded-t-sm bg-primary/50 hover:bg-primary/70 transition-colors",
                          isCurrentMonth && "bg-primary"
                        )}
                        style={{ height: `${height}%` }}
                      />
                      <span className="text-xs mt-1">{month.month}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </TabsContent>
          
          <TabsContent value="patients">
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="font-medium">Détails des paiements</h3>
                <Button size="sm" variant="outline">Exporter</Button>
              </div>
              
              <ScrollArea className="h-[300px] rounded-md border p-4">
                {isLoadingHistory ? (
                  <div className="flex items-center justify-center h-full">
                    <Loader2 className="h-6 w-6 animate-spin" />
                  </div>
                ) : (
                  <div className="space-y-4">
                    {paymentHistory?.data?.slice(0, 10).map((payment) => (
                      <div key={payment.id} className="flex items-center justify-between p-3 rounded-lg border">
                        <div>
                          <h4 className="font-medium">
                            {payment.patient?.first_name} {payment.patient?.last_name}
                          </h4>
                          <p className="text-sm text-muted-foreground">
                            {formatCurrency(payment.paidAmount)} payés · {formatCurrency(payment.remainingAmount || 0)} restants
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-muted-foreground">
                            {new Date(payment.date).toLocaleDateString('fr-FR')}
                          </p>
                          <span className={`text-xs px-2 py-1 rounded-full ${
                            payment.status === 'paid' 
                              ? 'bg-green-100 text-green-800' 
                              : payment.status === 'partially_paid'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}>
                            {payment.status === 'paid' 
                              ? 'Payé' 
                              : payment.status === 'partially_paid'
                              ? 'Partiellement payé'
                              : 'En attente'}
                          </span>
                        </div>
                      </div>
                    ))}
                    {paymentHistory?.data?.length === 0 && (
                      <div className="text-center py-8 text-muted-foreground">
                        Aucun paiement trouvé
                      </div>
                    )}
                  </div>
                )}
              </ScrollArea>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

function cn(...classes: string[]) {
  return classes.filter(Boolean).join(' ');
}
