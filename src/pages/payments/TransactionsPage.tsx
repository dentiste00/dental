import React, { useEffect, useMemo, useState } from "react";
import type { DateRange } from "react-day-picker";
import { format, parseISO, startOfDay, endOfDay } from "date-fns";
import { fr } from "date-fns/locale";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Search, Filter, Download, ChevronDown, ChevronRight, FileText, Calendar as CalendarIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { usePayments } from "@/hooks/usePayments";
import type { Payment } from "@/services/paymentService";

// Composant pour afficher le badge de statut
const StatusBadge = ({ status }: { status: string }) => {
  const statusMap = {
    paid: { label: 'Payé', variant: 'default' as const },
    pending: { label: 'En attente', variant: 'outline' as const },
    cancelled: { label: 'Annulé', variant: 'destructive' as const },
    partially_paid: { label: 'Partiellement payé', variant: 'secondary' as const },
  };

  const { label, variant } = statusMap[status as keyof typeof statusMap] || { label: status, variant: 'default' as const };

  return <Badge variant={variant}>{label}</Badge>;
};

// Interface pour les données de transaction groupées par patient
interface PatientTransaction {
  patientId: string;
  patientName: string;
  totalAmount: number;
  totalPaid: number;
  status: 'paid' | 'pending' | 'cancelled' | 'partially_paid';
  payments: Payment[];
  isOpen?: boolean;
}

export function TransactionsPage() {
  const navigate = useNavigate();
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const hasCustomRange = Boolean(dateRange?.from || dateRange?.to);

  // Récupérer toutes les transactions via le hook connecté aux traitements
  const { payments: allPayments, isLoading } = usePayments(undefined, 'all', { start: dateRange?.from, end: dateRange?.to });

  // Grouper les transactions par patient
  const filteredPayments = useMemo(() => {
    if (!hasCustomRange) {
      return allPayments;
    }

    return allPayments.filter(payment => {
      const date = parseISO(payment.date);
      const from = dateRange?.from ? startOfDay(dateRange.from) : undefined;
      const to = dateRange?.to ? endOfDay(dateRange.to) : undefined;

      const afterStart = from ? date >= from : true;
      const beforeEnd = to ? date <= to : true;
      return afterStart && beforeEnd;
    });
  }, [allPayments, hasCustomRange, dateRange]);

  const groupedTransactions = filteredPayments?.reduce<PatientTransaction[]>((acc, payment) => {
    const existingPatient = acc.find(p => p.patientId === payment.patientId);
    
    if (existingPatient) {
      existingPatient.totalAmount += payment.amount;
      existingPatient.totalPaid += payment.paidAmount || 0;
      existingPatient.payments.push(payment);
      
      // Déterminer le statut global basé sur tous les paiements
      const hasPending = existingPatient.payments.some(p => p.status === 'pending');
      const hasCancelled = existingPatient.payments.some(p => p.status === 'cancelled');
      const hasPartiallyPaid = existingPatient.payments.some(p => p.status === 'partially_paid');
      const allPaid = existingPatient.payments.every(p => p.status === 'paid');
      
      if (hasCancelled) {
        existingPatient.status = 'cancelled';
      } else if (hasPending) {
        existingPatient.status = 'pending';
      } else if (hasPartiallyPaid) {
        existingPatient.status = 'partially_paid';
      } else if (allPaid) {
        existingPatient.status = 'paid';
      }
    } else {
      acc.push({
        patientId: payment.patientId,
        patientName: payment.patient 
          ? `${payment.patient.first_name} ${payment.patient.last_name}` 
          : `Patient ${payment.patientId}`,
        totalAmount: payment.amount,
        totalPaid: payment.paidAmount || 0,
        status: payment.status,
        payments: [payment],
        isOpen: false
      });
    }
    
    return acc;
  }, [] as PatientTransaction[]) || [];

  const patientTransactions = useMemo(
    () => groupedTransactions.filter(tx => tx.payments.length > 0),
    [groupedTransactions]
  );

  useEffect(() => {
    setExpandedRows({});
  }, [dateRange?.from, dateRange?.to]);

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
    const date = parseISO(dateString);
    return format(date, 'PPP', { locale: fr });
  };
  
  // Basculer l'expansion d'une ligne
  const toggleRow = (patientId: string) => {
    setExpandedRows(prev => ({
      ...prev,
      [patientId]: !prev[patientId]
    }));
  };

  const getStatusLabel = (status: string) => {
    const statusLabels = {
      paid: 'Payé',
      pending: 'En attente',
      cancelled: 'Annulé',
      partially_paid: 'Partiellement payé'
    } as const;

    return statusLabels[status as keyof typeof statusLabels] || status;
  };

  const dateRangeLabel = useMemo(() => {
    if (dateRange?.from && dateRange?.to) {
      return `${format(dateRange.from, 'dd MMM yyyy', { locale: fr })} — ${format(dateRange.to, 'dd MMM yyyy', { locale: fr })}`;
    }
    if (dateRange?.from) {
      return `Depuis le ${format(dateRange.from, 'dd MMM yyyy', { locale: fr })}`;
    }
    if (dateRange?.to) {
      return `Jusqu'au ${format(dateRange.to, 'dd MMM yyyy', { locale: fr })}`;
    }
    return 'Toutes les dates';
  }, [dateRange]);

  const isWithinSelectedRange = (dateString: string) => {
    if (!dateRange?.from && !dateRange?.to) {
      return true;
    }

    const date = parseISO(dateString);
    const from = dateRange?.from ? startOfDay(dateRange.from) : startOfDay(date);
    const to = dateRange?.to ? endOfDay(dateRange.to) : endOfDay(dateRange?.from ?? date);

    return date >= from && date <= to;
  };

  const handleExport = () => {
    if (patientTransactions.length === 0) {
      return;
    }

    const headers = [
      'Patient',
      'Date',
      'Montant total',
      'Payé',
      'Restant',
      'Statut',
      'Notes'
    ];

    const rows = patientTransactions.flatMap(patientTx => {
      const filteredPayments = patientTx.payments.filter(payment => isWithinSelectedRange(payment.date));

      if (filteredPayments.length === 0) {
        return [];
      }

      return filteredPayments.map(payment => [
        patientTx.patientName,
        formatDate(payment.date),
        formatAmount(payment.amount),
        formatAmount(payment.paidAmount || 0),
        formatAmount(
          payment.remainingAmount !== undefined
            ? payment.remainingAmount
            : payment.amount - (payment.paidAmount || 0)
        ),
        getStatusLabel(payment.status),
        payment.notes
      ]);
    });

    if (rows.length === 0) {
      return;
    }

    const csvContent = [headers, ...rows]
      .map(row => row.map(value => {
        const stringValue = value === undefined || value === null ? '' : String(value);
        return `"${stringValue.replace(/"/g, '""')}"`;
      }).join(';'))
      .join('\r\n');

    const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `transactions-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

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
          <h2 className="text-2xl font-bold tracking-tight">Transactions</h2>
          <p className="text-sm text-muted-foreground">
            Liste des paiements groupés par patient • Paiements automatiquement liés aux traitements effectués
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="h-10 px-4">
                <CalendarIcon className="mr-2 h-4 w-4 text-muted-foreground" />
                {dateRangeLabel}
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
                    {dateRangeLabel}
                  </span>
                  <Button variant="ghost" size="sm" onClick={() => setDateRange(undefined)}>
                    Réinitialiser
                  </Button>
                </div>
              )}
            </PopoverContent>
          </Popover>
          <Button variant="outline" size="sm" className="h-10" onClick={handleExport} disabled={patientTransactions.length === 0}>
            <Download className="mr-2 h-4 w-4" />
            Exporter
          </Button>
          <Button onClick={() => navigate('/patients')}>
            <Plus className="mr-2 h-4 w-4" />
            Voir les patients
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col space-y-4 md:flex-row md:items-center md:justify-between md:space-y-0">
            <CardTitle className="text-lg">Paiements par patient</CardTitle>
            <div className="flex space-x-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Rechercher un patient..."
                  className="pl-8 w-[200px] md:w-[300px]"
                />
              </div>
              <Button variant="outline" size="sm" className="h-10">
                <Filter className="mr-2 h-4 w-4" />
                Filtres
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Patient</TableHead>
                  <TableHead>Montant total</TableHead>
                  <TableHead>Montant payé</TableHead>
                  <TableHead>Reste à payer</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {patientTransactions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      Aucun paiement trouvé pour la période sélectionnée.
                    </TableCell>
                  </TableRow>
                ) : (
                  patientTransactions.map((patientTx) => (
                    <React.Fragment key={`patient-${patientTx.patientId}`}>
                      <TableRow className="bg-muted/50">
                        <TableCell className="font-medium">
                          <div className="flex items-center space-x-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 p-0"
                              onClick={() => toggleRow(patientTx.patientId)}
                            >
                              {expandedRows[patientTx.patientId] ? (
                                <ChevronDown className="h-4 w-4" />
                              ) : (
                                <ChevronRight className="h-4 w-4" />
                              )}
                            </Button>
                            <span>{patientTx.patientName}</span>
                          </div>
                        </TableCell>
                        <TableCell className="font-medium">
                          {formatAmount(patientTx.totalAmount)}
                        </TableCell>
                        <TableCell>{formatAmount(patientTx.totalPaid)}</TableCell>
                        <TableCell className={patientTx.totalAmount > patientTx.totalPaid ? 'text-red-500 font-medium' : ''}>
                          {formatAmount(patientTx.totalAmount - patientTx.totalPaid)}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={patientTx.status} />
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => navigate(`/patients/${patientTx.patientId}`)}
                          >
                            Profil
                          </Button>
                        </TableCell>
                      </TableRow>

                      {/* Détails des paiements */}
                      <TableRow key={`details-${patientTx.patientId}`} className={expandedRows[patientTx.patientId] ? '' : 'hidden'}>
                        <TableCell colSpan={6} className="p-0">
                          <div className="border-t bg-white dark:bg-gray-900">
                            <div className="p-4">
                              <h4 className="font-medium mb-3 flex items-center">
                                <FileText className="h-4 w-4 mr-2" />
                                Détails des paiements
                              </h4>
                              <div className="space-y-3">
                                {patientTx.payments.map((payment) => (
                                  <div key={`payment-${payment.id}`} className="border rounded-lg p-3">
                                    <div className="flex justify-between items-start">
                                      <div>
                                        <p className="font-medium capitalize">
                                          {payment.type === 'treatment' ? 'Traitement dentaire' : payment.type}
                                        </p>
                                        <p className="text-sm text-muted-foreground">
                                          {formatDate(payment.date)}
                                        </p>
                                        {payment.notes && (
                                          <p className="text-sm mt-1 text-blue-600 font-medium">
                                            {payment.notes}
                                          </p>
                                        )}
                                      </div>
                                      <div className="text-right">
                                        <p className="font-medium">{formatAmount(payment.amount)}</p>
                                        {payment.paidAmount !== undefined && payment.paidAmount > 0 && (
                                          <p className="text-sm text-green-600">
                                            Payé: {formatAmount(payment.paidAmount)}
                                          </p>
                                        )}
                                        {payment.remainingAmount > 0 && (
                                          <p className="text-sm text-orange-600">
                                            Reste: {formatAmount(payment.remainingAmount)}
                                          </p>
                                        )}
                                        <StatusBadge status={payment.status} />
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                      </TableRow>
                    </React.Fragment>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
