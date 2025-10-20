import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
// Migration: utiliser l'API backend
import { fetchJson } from "@/lib/api";
import type { Patient } from "@/services/patientService";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Plus, Download, Search, X, ArrowLeft } from "lucide-react";
import { Input } from "@/components/ui/input";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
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
// import { supabase } from "@/integrations/supabase/client"; // remplacé par l'API backend
import { toast } from "sonner";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

// Schéma de validation avec Zod
const formSchema = z.object({
  patientId: z.string().min(1, "Le patient est requis"),
  amount: z.number().min(0.01, "Le montant doit être supérieur à 0"),
  paidAmount: z.number().min(0, "Le montant payé ne peut pas être négatif").optional(),
  type: z.enum(['consultation', 'treatment', 'other']),
  status: z.enum(['paid', 'pending', 'partially_paid']),
  notes: z.string().optional(),
  date: z.string().default(() => new Date().toISOString().split('T')[0])
}).refine(data => {
  // Vérifier que le montant payé ne dépasse pas le montant total
  if (data.paidAmount !== undefined) {
    return data.paidAmount <= data.amount;
  }
  return true;
}, {
  message: "Le montant payé ne peut pas dépasser le montant total",
  path: ["paidAmount"]
});

type FormValues = z.infer<typeof formSchema>;

// Composant pour afficher le badge de statut
const StatusBadge = ({ status }: { status: string }) => {
  const statusMap = {
    paid: { label: 'Payé', variant: 'default' as const },
    pending: { label: 'En attente', variant: 'outline' as const },
    partially_paid: { label: 'Partiellement payé', variant: 'secondary' as const },
  };

  const { label, variant } = statusMap[status as keyof typeof statusMap] || { label: status, variant: 'default' as const };
  return <Badge variant={variant}>{label}</Badge>;
};

// Interface pour les données du patient depuis Supabase
interface SupabasePatient {
  id: string;
  first_name: string;
  last_name: string;
  // Autres champs si nécessaire
}

interface PatientPaymentsProps {
  patientId: string;
  patientName?: string;
}

export function PatientPayments({ patientId }: PatientPaymentsProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [patient, setPatient] = useState<Patient | null>(null);
  const [showForm, setShowForm] = useState(false);
  
  // Récupérer les informations du patient (via API backend)
  useEffect(() => {
    const fetchPatient = async () => {
      try {
        const data = await fetchJson<SupabasePatient>(`/api/patients/${patientId}`);
        setPatient({ id: data.id, first_name: data.first_name, last_name: data.last_name } as Patient);
      } catch (e) {
        // silencieux: on laisse l'UI afficher "Patient inconnu" si nécessaire
      }
    };
    
    fetchPatient();
  }, [patientId]);
  
  // Données locales de paiements via API des traitements
  type PaymentUI = {
    id: string;
    amount: number;
    paidAmount?: number;
    status: string;
    type: 'consultation' | 'treatment' | 'other' | string;
    notes?: string;
    date: string;
    treatmentType?: string;
    toothNumber?: string;
  };
  const [payments, setPayments] = useState<PaymentUI[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const refetch = async () => {
    try {
      setIsLoading(true);
      
      // Récupérer les traitements avec prix pour ce patient
      const treatmentsData = await fetchJson<any[]>(`/api/treatments?patientId=${patientId}`);
      const treatmentsWithPrice = (treatmentsData || []).filter(t => t.price && Number(t.price) > 0);
      
      // Convertir les traitements en format de paiements
      const treatmentPayments: PaymentUI[] = treatmentsWithPrice.map(t => ({
        id: t.id,
        amount: Number(t.price) || 0,
        paidAmount: Number(t.amount_paid) || 0,
        status: t.status || 'pending',
        type: 'treatment',
        notes: `Dent ${t.tooth_number} • ${t.treatment_type}${t.notes ? ` • ${t.notes}` : ''}`,
        date: t.treatment_date || t.created_at || new Date().toISOString(),
        treatmentType: t.treatment_type,
        toothNumber: t.tooth_number
      }));
      
      // Récupérer aussi les paiements manuels s'il y en a
      try {
        const paymentsData = await fetchJson<any[]>(`/api/payments?patientId=${patientId}`);
        const manualPayments: PaymentUI[] = (paymentsData || []).map(p => ({
          id: `payment-${p.id}`,
          amount: Number(p.total_amount ?? 0),
          paidAmount: Number(p.paid_amount ?? 0),
          status: p.status,
          type: p.type,
          notes: p.notes ?? '',
          date: p.date,
        }));
        
        // Combiner les deux types de paiements
        setPayments([...treatmentPayments, ...manualPayments]);
      } catch (e) {
        // Si l'API des paiements échoue, utiliser seulement les traitements
        setPayments(treatmentPayments);
      }
      
    } catch (e) {
      console.error('Erreur lors du chargement des données de paiement:', e);
      setPayments([]);
    } finally {
      setIsLoading(false);
    }
  };
  useEffect(() => { refetch(); }, [patientId]);

  // Initialisation du formulaire
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      patientId,
      amount: 50, // Valeur par défaut de 50
      paidAmount: 50, // Par défaut, le montant payé est égal au montant total
      type: 'consultation',
      status: 'paid', // Par défaut, le statut est défini sur 'paid' car le montant payé est égal au montant total
      date: format(new Date(), 'yyyy-MM-dd'),
      notes: ''
    }
  });

  // Mettre à jour le statut en fonction du montant payé
  const amount = form.watch('amount');
  const paidAmount = form.watch('paidAmount');
  
  useEffect(() => {
    if (paidAmount === amount) {
      form.setValue('status', 'paid');
    } else if (paidAmount > 0) {
      form.setValue('status', 'partially_paid');
    } else {
      form.setValue('status', 'pending');
    }
  }, [amount, paidAmount, form]);

  // Réinitialiser le formulaire quand le patient change
  useEffect(() => {
    if (patientId) {
      form.reset({
        patientId,
        type: 'consultation',
        status: 'paid',
        date: format(new Date(), 'yyyy-MM-dd'),
        amount: 50,
        paidAmount: 50,
        notes: ''
      });
    }
  }, [patientId, form]);


  // Soumission du formulaire
  const onSubmit = async (data: FormValues) => {
    try {
      const amount = Number(data.amount);
      const paidAmount = data.paidAmount ? Number(data.paidAmount) : 0;
      
      const paymentData = {
        patient_id: patientId,
        total_amount: amount,
        paid_amount: paidAmount,
        date: data.date || format(new Date(), 'yyyy-MM-dd'),
        type: data.type as 'consultation' | 'treatment' | 'other',
        notes: data.notes || '',
        method: 'cash',
        status: ((): 'paid' | 'pending' | 'partially_paid' => {
          if (paidAmount >= amount) return 'paid';
          if (paidAmount > 0) return 'partially_paid';
          return 'pending';
        })()
      };
      
      await fetchJson(`/api/payments`, { method: 'POST', body: JSON.stringify(paymentData) });
      
      // Réinitialiser le formulaire et fermer le modal
      toast.success("Paiement enregistré avec succès");
      setShowForm(false);
      form.reset();
      
      // Rafraîchir les données (incluant traitements + paiements manuels)
      refetch();
      
      // Invalider le cache du tableau de bord pour refléter immédiatement l'action
      queryClient.invalidateQueries({ queryKey: ['todayTasks'] });
      queryClient.invalidateQueries({ queryKey: ['todaysAppointments'] });
      queryClient.invalidateQueries({ queryKey: ['recentActivities'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
    } catch (error) {
      console.error("Erreur lors de l'ajout du paiement:", error);
      toast.error("Une erreur est survenue lors de l'enregistrement du paiement");
    }
  };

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

  // Calculer le reste à payer pour chaque paiement
  const calculateRemainingAmount = (payment: PaymentUI) => {
    return payment.amount - (payment.paidAmount || 0);
  };

  // Calculer le statut basé sur les montants
  const calculateStatus = (payment: PaymentUI) => {
    const remainingAmount = calculateRemainingAmount(payment);
    if (remainingAmount <= 0) return 'paid';
    if (payment.paidAmount && payment.paidAmount > 0) return 'partially_paid';
    return 'pending';
  };

  // Filtrer les paiements par terme de recherche
  const filteredPayments = payments.filter(payment => {
    const remainingAmount = calculateRemainingAmount(payment);
    return (
      payment.notes?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      formatAmount(payment.amount).includes(searchTerm) ||
      formatAmount(payment.paidAmount || 0).includes(searchTerm) ||
      formatAmount(remainingAmount).includes(searchTerm)
    );
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (showForm) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowForm(false)}
            className="h-8 w-8 p-0"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Retour</span>
          </Button>
          <h3 className="text-lg font-medium">Nouveau paiement</h3>
          <div className="w-8"></div> {/* Pour l'alignement */}
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Montant total (MAD)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        {...field}
                        onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="paidAmount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Montant payé (MAD)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        {...field}
                        value={field.value || ''}
                        onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type de paiement</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Sélectionner un type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="consultation">Consultation</SelectItem>
                        <SelectItem value="treatment">Traitement</SelectItem>
                        <SelectItem value="other">Autre</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Statut du paiement</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Sélectionner un statut" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="paid">Payé</SelectItem>
                        <SelectItem value="partially_paid">Partiellement payé</SelectItem>
                        <SelectItem value="pending">En attente</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem className="md:col-span-2">
                    <FormLabel>Notes (optionnel)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Ajouter des notes ou détails supplémentaires"
                        className="resize-none"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="flex justify-end space-x-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowForm(false)}
              >
                Annuler
              </Button>
              <Button 
                type="submit" 
                className="w-full md:w-auto"
              >
                Enregistrer le paiement
              </Button>
            </div>
          </form>
        </Form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête avec titre et actions */}
      <div className="flex flex-col space-y-4 md:flex-row md:items-center md:justify-between md:space-y-0">
        <div>
          <h3 className="text-lg font-medium">Historique des paiements</h3>
          <p className="text-sm text-muted-foreground">
            {payments.length} paiements au total • Paiements automatiquement liés aux traitements effectués
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Rechercher un paiement..."
              className="pl-8 w-[200px] md:w-[300px]"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Button 
            size="sm" 
            onClick={() => setShowForm(true)}
            disabled={!patient}
            title={!patient ? "Chargement des informations du patient..." : "Ajouter un nouveau paiement"}
          >
            <Plus className="mr-2 h-4 w-4" />
            Nouveau paiement
          </Button>
        </div>
      </div>

      {/* Statistiques des paiements */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border bg-card p-6">
          <div className="text-sm font-medium text-muted-foreground">Total payé</div>
          <div className="mt-1 text-2xl font-bold">
            {formatAmount(
              payments.reduce((sum, p) => sum + (p.paidAmount || 0), 0)
            )}
          </div>
        </div>
        <div className="rounded-lg border bg-card p-6">
          <div className="text-sm font-medium text-muted-foreground">Reste à payer</div>
          <div className="mt-1 text-2xl font-bold">
            {formatAmount(
              payments.reduce((sum, p) => sum + (p.amount - (p.paidAmount || 0)), 0)
            )}
          </div>
        </div>
        <div className="rounded-lg border bg-card p-6">
          <div className="text-sm font-medium text-muted-foreground">Total facturé</div>
          <div className="mt-1 text-2xl font-bold">
            {formatAmount(
              payments.reduce((sum, p) => sum + p.amount, 0)
            )}
          </div>
        </div>
      </div>

      {/* Tableau des paiements */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Patient</TableHead>
              <TableHead>Montant total</TableHead>
              <TableHead>Montant payé</TableHead>
              <TableHead>Reste à payer</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead>Notes</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredPayments.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                  {searchTerm ? 
                    "Aucun paiement ne correspond à votre recherche" : 
                    "Aucun traitement facturé trouvé pour ce patient"}
                </TableCell>
              </TableRow>
            ) : (
              filteredPayments.map((payment) => {
                const remainingAmount = calculateRemainingAmount(payment);
                const status = calculateStatus(payment);
                
                return (
                  <TableRow key={payment.id}>
                    <TableCell>{formatDate(payment.date)}</TableCell>
                    <TableCell>
                      {patient ? `${patient.first_name} ${patient.last_name}` : 'Patient inconnu'}
                    </TableCell>
                    <TableCell className="font-medium">{formatAmount(payment.amount)}</TableCell>
                    <TableCell className={payment.paidAmount ? "font-medium" : ""}>
                      {payment.paidAmount ? formatAmount(payment.paidAmount) : '-'}
                    </TableCell>
                    <TableCell className={remainingAmount > 0 ? "font-medium text-amber-500" : ""}>
                      {remainingAmount > 0 ? formatAmount(remainingAmount) : '-'}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={status} />
                    </TableCell>
                    <TableCell className="text-muted-foreground max-w-[200px] truncate">
                      {payment.notes || 'Aucune note'}
                    </TableCell>
                    <TableCell className="text-right">
                      {payment.type === 'treatment' ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            toast.info('Modification disponible dans l\'onglet Traitements & Facturation');
                          }}
                        >
                          Voir traitement
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => navigate(`/payments/transactions/${payment.id}`)}
                        >
                          Détails
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
