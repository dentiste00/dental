import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, TrendingUp, Clock, User, Plus, Calendar as CalendarIcon } from "lucide-react";
import { usePayments } from "@/hooks/usePayments";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useMemo, useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Skeleton } from "@/components/ui/skeleton";
import type { DateRange } from "react-day-picker";

// Composant pour afficher la variation avec une flèche
const TrendIndicator = ({ value, isPositive }: { value: number; isPositive: boolean }) => (
  <span className={`inline-flex items-center ${isPositive ? 'text-green-500' : 'text-red-500'}`}>
    {isPositive ? '↑' : '↓'} {Math.abs(value)}%
  </span>
);

export function PaymentsOverview() {
  const navigate = useNavigate();
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const hasCustomRange = Boolean(dateRange?.from || dateRange?.to);
  const { payments, stats, isLoading, refetch } = usePayments(
    undefined,
    'all',
    { start: dateRange?.from, end: dateRange?.to }
  );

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

  // En-tête texte de période / calendrier
  const headerRangeText = useMemo(() => {
    if (hasCustomRange) {
      if (dateRange?.from && dateRange?.to) {
        return `Du ${format(dateRange.from, 'd MMM yyyy', { locale: fr })} au ${format(dateRange.to, 'd MMM yyyy', { locale: fr })}`;
      }
      if (dateRange?.from) return `Depuis le ${format(dateRange.from, 'd MMM yyyy', { locale: fr })}`;
      if (dateRange?.to) return `Jusqu'au ${format(dateRange.to, 'd MMM yyyy', { locale: fr })}`;
    }
    return 'Toutes les périodes';
  }, [dateRange, hasCustomRange]);

  // Appliquer filtre calendrier côté client pour l'affichage
  const displayedPayments = useMemo(() => {
    if (!hasCustomRange) return payments;
    return payments.filter((p) => {
      const d = new Date(p.date).getTime();
      const fromOk = dateRange?.from ? d >= new Date(dateRange.from).setHours(0,0,0,0) : true;
      const toOk = dateRange?.to ? d <= new Date(dateRange.to).setHours(23,59,59,999) : true;
      return fromOk && toOk;
    });
  }, [payments, hasCustomRange, dateRange]);

  // Calculer le total des montants restants à payer
  const totalRemaining = displayedPayments.reduce((sum, payment) => {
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
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <Skeleton className="h-6 w-64" />
            <Skeleton className="h-4 w-96" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-10 w-40" />
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent className="space-y-2">
                <Skeleton className="h-8 w-28" />
                <Skeleton className="h-3 w-40" />
                <Skeleton className="h-3 w-32" />
              </CardContent>
            </Card>
          ))}
        </div>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <Skeleton className="h-5 w-40" />
            <div className="flex gap-2">
              <Skeleton className="h-8 w-24" />
              <Skeleton className="h-8 w-24" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="grid grid-cols-6 gap-4 items-center py-2">
                  <div className="col-span-2 flex items-center gap-3">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-48" />
                      <Skeleton className="h-3 w-40" />
                    </div>
                  </div>
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-6 w-24 rounded-full" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col space-y-4 md:flex-row md:items-center md:justify-between md:space-y-0">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Tableau de bord des paiements</h2>
          <p className="text-sm text-muted-foreground">
            {headerRangeText} • Paiements automatiquement liés aux traitements effectués
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="h-10 px-4">
                <CalendarIcon className="mr-2 h-4 w-4 text-muted-foreground" />
                {hasCustomRange
                  ? (dateRange?.from && dateRange?.to
                      ? `${format(dateRange.from, 'dd/MM/yyyy')} - ${format(dateRange.to, 'dd/MM/yyyy')}`
                      : dateRange?.from
                        ? format(dateRange.from, 'dd/MM/yyyy')
                        : dateRange?.to
                          ? format(dateRange.to, 'dd/MM/yyyy')
                          : 'Toutes les périodes')
                  : 'Filtrer par dates'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end">
              <Calendar
                mode="range"
                selected={dateRange}
                onSelect={(range) => setDateRange(range ?? undefined)}
                numberOfMonths={2}
                locale={fr}
              />
              {(dateRange?.from || dateRange?.to) && (
                <div className="flex items-center justify-between px-4 py-2 border-t">
                  <span className="text-sm text-muted-foreground">
                    {dateRange?.from && dateRange?.to
                      ? `Du ${format(dateRange.from, 'dd MMM yyyy', { locale: fr })} au ${format(dateRange.to, 'dd MMM yyyy', { locale: fr })}`
                      : dateRange?.from
                        ? `Depuis le ${format(dateRange.from, 'dd MMM yyyy', { locale: fr })}`
                        : `Jusqu'au ${format(dateRange?.to!, 'dd MMM yyyy', { locale: fr })}`}
                  </span>
                  <Button variant="ghost" size="sm" onClick={() => setDateRange(undefined)}>
                    Réinitialiser
                  </Button>
                </div>
              )}
            </PopoverContent>
          </Popover>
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
                  {displayedPayments.slice(0, 5).map((payment) => (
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
