import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { ArrowLeft, Plus } from "lucide-react";
import { usePayments } from "@/hooks/usePayments";
import { paymentService } from "@/services/paymentService";
import { patientService } from "@/services/patientService";
import { zodResolver } from "@hookform/resolvers/zod";

// Composants UI
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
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
  status: z.enum(['paid', 'pending', 'partially_paid', 'cancelled']),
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

// Composant pour le sélecteur de patient
function PatientSelect({ control, patients = [] }: { 
  control: any, 
  patients: Array<{ id: string; firstName: string; lastName: string }> 
}) {
  return (
    <FormField
      control={control}
      name="patientId"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Patient</FormLabel>
          <Select onValueChange={field.onChange} defaultValue={field.value}>
            <FormControl>
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner un patient" />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {patients.map((patient) => (
                <SelectItem key={patient.id} value={patient.id}>
                  {`${patient.firstName} ${patient.lastName}`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

export function NewTransactionPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  
  // Récupérer la liste des patients depuis Supabase
  const { data: patients = [], isLoading: isLoadingPatients } = useQuery({
    queryKey: ['patients'],
    queryFn: async () => {
      try {
        const patients = await patientService.getPatients();
        // Convertir les noms de champs pour correspondre à l'interface attendue
        return patients.map(patient => ({
          id: patient.id,
          firstName: patient.first_name,
          lastName: patient.last_name,
          phone: patient.phone || '',
          email: patient.email || '',
          cin: patient.cin || '',
          dateOfBirth: patient.date_of_birth || '',
          address: patient.address || '',
          allergies: patient.allergies || '',
          medicalHistory: patient.medical_history || ''
        }));
      } catch (error) {
        console.error('Erreur lors de la récupération des patients:', error);
        throw error;
      }
    },
  });
  
  // Récupérer l'ID du patient depuis l'URL si présent
  const searchParams = new URLSearchParams(window.location.search);
  const patientIdFromUrl = searchParams.get('patientId');

  // Initialisation du formulaire
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      patientId: patientIdFromUrl || '',
      type: 'consultation',
      status: 'paid',
      date: format(new Date(), 'yyyy-MM-dd'),
      amount: 50,
      notes: ''
    },
  });

  // Utiliser le hook usePayments pour gérer les paiements
  const { addPayment } = usePayments(form.getValues('patientId'));

  // Soumission du formulaire
  const onSubmit = async (data: FormValues) => {
    try {
      const paymentData = {
        patientId: data.patientId,
        amount: Number(data.amount),
        paidAmount: data.paidAmount ? Number(data.paidAmount) : 0,
        date: data.date || format(new Date(), 'yyyy-MM-dd'),
        type: data.type as 'consultation' | 'treatment' | 'other',
        notes: data.notes || '',
        method: 'cash' as const
      };
      
      await addPayment.mutateAsync(paymentData);
      
      // Afficher un message de succès
      toast.success("Paiement enregistré avec succès");
      
      // Invalider les requêtes pour rafraîchir les données
      queryClient.invalidateQueries({ queryKey: ['payments'] });
      queryClient.invalidateQueries({ queryKey: ['paymentStats'] });
      
      // Rediriger vers la liste des transactions
      navigate("/payments/transactions");
    } catch (error) {
      console.error("Erreur lors de l'ajout du paiement:", error);
      toast.error("Une erreur est survenue lors de l'enregistrement du paiement");
    }
  };


  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-4">
        <Button 
          variant="outline" 
          size="icon" 
          onClick={() => navigate(-1)}
          className="h-8 w-8" 
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Nouvelle transaction</h2>
          <p className="text-sm text-muted-foreground">
            Ajouter une nouvelle transaction de paiement
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Détails de la transaction</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoadingPatients ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
            </div>
          ) : (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <PatientSelect control={form.control} patients={patients} />
                  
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
                        <FormLabel>Statut</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Sélectionner un statut" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="paid">Payé</SelectItem>
                            <SelectItem value="pending">En attente</SelectItem>
                            <SelectItem value="partially_paid">Partiellement payé</SelectItem>
                            <SelectItem value="cancelled">Annulé</SelectItem>
                          </SelectContent>
                        </Select>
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

                  <div className="md:col-span-2">
                    <FormField
                      control={form.control}
                      name="notes"
                      render={({ field }) => (
                        <FormItem>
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
                  </div>

                  <div className="flex justify-end space-x-4 md:col-span-2 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => navigate(-1)}
                      disabled={addPayment.isPending}
                    >
                      Annuler
                    </Button>
                    <Button type="submit" disabled={addPayment.isPending}>
                      {addPayment.isPending ? (
                        <>
                          <div className="mr-2 h-4 w-4 animate-spin" />
                          Enregistrement...
                        </>
                      ) : (
                        'Enregistrer la transaction'
                      )}
                    </Button>
                  </div>
                </div>
              </form>
            </Form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
