import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, TrendingUp, Clock, User, Plus, Calendar } from "lucide-react";
import { usePayments, TimeRange } from "@/hooks/usePayments";
import { format, subDays, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear, isToday, isYesterday } from "date-fns";
import { fr } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// Composant pour afficher la variation avec une flèche
const TrendIndicator = ({ value, isPositive }: { value: number; isPositive: boolean }) => (
  <span className={`inline-flex items-center ${isPositive ? 'text-green-500' : 'text-red-500'}`}>
    {isPositive ? '↑' : '↓'} {Math.abs(value)}%
  </span>
);

export function PaymentsOverview() {
  const navigate = useNavigate();
  const [timeRange, setTimeRange] = useState<TimeRange>('month');
  const { payments, stats, isLoading, refetch } = usePayments(undefined, timeRange);

  // Formater le montant en MAD
  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
      minimumFractionDigits: 2
    }).format(amount);
  };

  // Formater la date en français
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return format(date, 'PPP', { locale: fr });
  };

  // Formater le statut en français
  const formatStatus = (status: string) => {
    switch (status) {
      case 'paid':
        return 'Payé';
      case 'pending':
        return 'En attente';
      case 'cancelled':
        return 'Annulé';
      case 'overdue':
        return 'En retard';
      default:
        return status;
    }
  };

  // Obtenir la classe de couleur pour le statut
  const getStatusClass = (status: string) => {
    switch (status) {
      case 'paid':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'cancelled':
        return 'bg-gray-100 text-gray-800';
      case 'overdue':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  // Mettre à jour les données quand la période change
  const handleTimeRangeChange = (value: string) => {
    setTimeRange(value as TimeRange);
    // Le hook usePayments se mettra automatiquement à jour
  };

  // Obtenir la plage de dates en texte lisible
  const getDateRangeText = (range: TimeRange) => {
    const now = new Date();
    
    switch (range) {
      case 'today':
        return `Aujourd'hui (${format(now, 'd MMMM yyyy', { locale: fr })})`;
      case 'yesterday':
        const yesterday = subDays(now, 1);
        return `Hier (${format(yesterday, 'd MMMM yyyy', { locale: fr })})`;
      case 'week': {
        const start = startOfWeek(now, { locale: fr });
        const end = endOfWeek(now, { locale: fr });
        return `Cette semaine (${format(start, 'd MMM', { locale: fr })} - ${format(end, 'd MMM yyyy', { locale: fr })})`;
      }
      case 'month':
        return `Ce mois-ci (${format(now, 'MMMM yyyy', { locale: fr })})`;
      case 'year':
        return `Cette année (${format(now, 'yyyy', { locale: fr })})`;
      default:
        return 'Toutes les périodes';
    }
  };

  // Calculer le total des montants restants à payer
  const totalRemaining = payments.reduce((sum, payment) => {
    const remaining = payment.remainingAmount || (payment.amount - (payment.paidAmount || 0));
    return sum + (remaining > 0 ? remaining : 0);
  }, 0);

  const statsData = [
    {
      title: "Total encaissé",
      value: formatAmount(stats.totalPaid),
      change: stats.changes.paid,
      isPositive: stats.changes.paid >= 0,
      icon: <DollarSign className="h-4 w-4 text-muted-foreground" />,
      description: "Montant total des paiements reçus"
    },
    {
      title: "En attente",
      value: formatAmount(totalRemaining),
      change: stats.changes.pending,
      isPositive: stats.changes.pending <= 0, // Moins c'est mieux pour les montants en attente
      icon: <Clock className="h-4 w-4 text-muted-foreground" />,
      description: "Total des montants restants à payer"
    },
    {
      title: "Transactions",
      value: stats.totalTransactions.toString(),
      change: stats.changes.transactions,
      isPositive: stats.changes.transactions >= 0,
      icon: <TrendingUp className="h-4 w-4 text-muted-foreground" />,
      description: `Nombre total de transactions (${payments.filter(p => p.status === 'paid').length} payées)`
    }
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col space-y-4 md:flex-row md:items-center md:justify-between md:space-y-0">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Tableau de bord des paiements</h2>
          <p className="text-sm text-muted-foreground">
            {getDateRangeText(timeRange)} • Paiements automatiquement liés aux traitements effectués
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Select value={timeRange} onValueChange={handleTimeRangeChange}>
            <SelectTrigger className="w-[180px]">
              <Calendar className="mr-2 h-4 w-4 text-muted-foreground" />
              <SelectValue placeholder="Sélectionner une période" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="today">Aujourd'hui</SelectItem>
              <SelectItem value="yesterday">Hier</SelectItem>
              <SelectItem value="week">Cette semaine</SelectItem>
              <SelectItem value="month">Ce mois-ci</SelectItem>
              <SelectItem value="year">Cette année</SelectItem>
              <SelectItem value="all">Toutes les périodes</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={() => navigate('/payments/transactions/new')}>
            <Plus className="mr-2 h-4 w-4" />
            Nouveau
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {statsData.map((stat, index) => (
          <Card key={index}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {stat.title}
              </CardTitle>
              {stat.icon}
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {stat.description}
              </p>
              <p className="text-xs text-muted-foreground flex items-center mt-1">
                <TrendIndicator value={stat.change} isPositive={stat.isPositive} />
                <span className="ml-1">vs période précédente</span>
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Derniers paiements</CardTitle>
          <div className="flex space-x-2">
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              Actualiser
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate('/payments/transactions')}>
              Voir tout
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {payments.length === 0 ? (
            <div className="text-center py-8">
              <User className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-2 text-sm font-semibold">Aucun traitement facturé</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Les paiements apparaîtront automatiquement après ajout de traitements avec prix.
              </p>
              <div className="mt-6">
                <Button onClick={() => navigate('/patients')}>
                  <Plus className="-ml-0.5 mr-1.5 h-4 w-4" />
                  Voir les patients
                </Button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Patient
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Montant total
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Payé
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Restant
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Statut
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {payments.slice(0, 5).map((payment) => (
                    <tr 
                      key={payment.id} 
                      className="hover:bg-gray-50 cursor-pointer"
                      onClick={() => {
                        if (payment.type === 'treatment') {
                          // Pour les traitements, rediriger vers le profil patient
                          navigate(`/patients/${payment.patientId}`);
                        } else {
                          navigate(`/payments/transactions/${payment.id}`);
                        }
                      }}
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-10 w-10 flex items-center justify-center rounded-full bg-primary/10">
                            <User className="h-5 w-5 text-primary" />
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">
                              {payment.patient 
                                ? `${payment.patient.first_name} ${payment.patient.last_name}`
                                : `Patient ${payment.patientId || 'inconnu'}`}
                            </div>
                            <div className="text-sm text-gray-500">
                              {payment.notes || 'Aucune note'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDate(payment.date)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {formatAmount(payment.amount)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600">
                        {formatAmount(payment.paidAmount || 0)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <span className={payment.remainingAmount > 0 ? 'text-orange-600 font-medium' : 'text-gray-500'}>
                          {formatAmount(payment.remainingAmount || 0)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusClass(payment.status)}`}>
                          {formatStatus(payment.status)}
                          {payment.remainingAmount > 0 && payment.remainingAmount < payment.amount && ' (partiel)'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
