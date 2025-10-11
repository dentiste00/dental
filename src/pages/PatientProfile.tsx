import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { FdiTreatment } from "@/components/fdi/FdiTreatment";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PatientPayments } from "@/components/patient/PatientPayments";
import { DentalChartWithTable } from "@/components/dental/DentalChartWithTable";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  ArrowLeft,
  Calendar,
  CreditCard,
  Download,
  Edit,
  Eye,
  FileText,
  Mail,
  MapPin,
  Phone,
  Plus,
  Trash2,
  Upload,
  User,
  X,
  Save
} from "lucide-react";

interface PatientData {
  id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  cin: string | null;
  date_of_birth: string | null;
  address: string | null;
  blood_type: string | null;
  allergies: string | null;
  medical_history: string | null;
  emergency_contact: string | null;
  emergency_phone: string | null;
  insurance?: Array<{
    provider: string;
    policy_number: string;
    coverage_percentage: number | null;
  }>;
}

// Interfaces for patient-related items
interface PatientAppointment {
  id: string;
  date: string;
  time: string;
  type: string;
  status: string;
  notes: string | null;
}

interface PatientPayment {
  id: string;
  date: string;
  total_amount: number;
  paid_amount: number;
  remaining_amount: number;
  method: string;
  type: 'consultation' | 'treatment' | 'other';
  status: 'paid' | 'pending' | 'cancelled' | 'overdue';
  notes?: string;
  created_at: string;
  updated_at: string;
}

interface PatientDocument {
  id: string;
  document_name: string;
  date: string;
  document_type: string | null;
}

interface DentalTreatment {
  id: string;
  patient_id: string;
  tooth_number: number;
  treatment_type: string;
  treatment_date: string | null;
  notes: string | null;
  price?: number;
  amount_paid?: number;
  remaining_amount?: number;
  status?: 'pending' | 'completed' | 'paid';
  created_at: string;
  updated_at?: string;
}

export function PatientProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  console.log("PatientProfile - ID récupéré:", id);

  // États principaux
  const [loading, setLoading] = useState(true);
  const [patientData, setPatientData] = useState<PatientData | null>(null);
  const [dentalTreatments, setDentalTreatments] = useState<DentalTreatment[]>([]);
  const [showAddTreatment, setShowAddTreatment] = useState(false);
  const [editingTreatment, setEditingTreatment] = useState<DentalTreatment | null>(null);
  const [selectedTeeth, setSelectedTeeth] = useState<number[]>([]);
  const [amountPaid, setAmountPaid] = useState<number>(0);
  const [isMultiSelect, setIsMultiSelect] = useState(false);
  
  // Traitements prédéfinis avec codes couleurs
  const predefinedTreatments = [
    { name: 'Détartrage', color: 'bg-blue-100 text-blue-800 border-blue-200', multiTooth: true },
    { name: 'Blanchiment par gouttières', color: 'bg-indigo-100 text-indigo-800 border-indigo-200', multiTooth: true },
    { name: 'Blanchiment', color: 'bg-purple-100 text-purple-800 border-purple-200', multiTooth: true },
    { name: 'Surfaçage', color: 'bg-green-100 text-green-800 border-green-200', multiTooth: true },
    { name: 'Bridge Céramo-Métallique', color: 'bg-yellow-100 text-yellow-800 border-yellow-200', multiTooth: true },
    { name: 'Bridge Zircone', color: 'bg-orange-100 text-orange-800 border-orange-200', multiTooth: true },
    { name: 'Bague', color: 'bg-pink-100 text-pink-800 border-pink-200', multiTooth: true },
    { name: 'Soin carie', color: 'bg-red-100 text-red-800 border-red-200', multiTooth: false },
    { name: 'Dévitalisation', color: 'bg-gray-100 text-gray-800 border-gray-200', multiTooth: false },
    { name: 'Extraction', color: 'bg-rose-100 text-rose-800 border-rose-200', multiTooth: false },
  ];

  const handleDeleteTreatment = async (id: string) => {
    try {
      const { error } = await supabase
        .from('dental_treatments')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
      
      setDentalTreatments(dentalTreatments.filter(t => t.id !== id));
      toast({
        title: 'Traitement supprimé',
        description: 'Le traitement a été supprimé avec succès',
      });
    } catch (error) {
      console.error('Erreur lors de la suppression du traitement :', error);
      toast({
        variant: 'destructive',
        title: 'Erreur',
        description: 'Impossible de supprimer le traitement',
      });
    }
  };

  const handleEditTreatment = (treatment: DentalTreatment) => {
    setEditingTreatment(treatment);
    setSelectedTeeth([treatment.tooth_number]);
    setAmountPaid(treatment.amount_paid || 0);
    setShowAddTreatment(true);
  };

  const handleAddTreatment = () => {
    setEditingTreatment(null);
    setSelectedTeeth([]);
    setAmountPaid(0);
    setShowAddTreatment(true);
  };

  const handleToothSelect = (toothNumber: number) => {
    if (isMultiSelect) {
      setSelectedTeeth(prev => 
        prev.includes(toothNumber)
          ? prev.filter(num => num !== toothNumber)
          : [...prev, toothNumber]
      );
    } else {
      setSelectedTeeth(prev => 
        prev.includes(toothNumber) ? [] : [toothNumber]
      );
    }
  };

  const handleSubmitTreatment = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!id || selectedTeeth.length === 0) {
      toast({
        variant: 'destructive',
        title: 'Erreur',
        description: 'Veuillez sélectionner au moins une dent',
      });
      return;
    }
    
    try {
      const formData = new FormData(e.target as HTMLFormElement);
      const price = Number(formData.get('price')) || 0;
      const paid = Number(formData.get('amount_paid')) || 0;
      const treatmentType = formData.get('treatment_type') as string;
      const treatmentDate = formData.get('treatment_date') as string;
      const notes = formData.get('notes') as string;
      
      // Créer un traitement pour chaque dent sélectionnée
      const treatmentsData: DentalTreatment[] = selectedTeeth.map(toothNumber => ({
        id: editingTreatment?.id || crypto.randomUUID(),
        patient_id: id,
        tooth_number: toothNumber,
        treatment_type: treatmentType,
        treatment_date: treatmentDate,
        notes: notes,
        price: price / selectedTeeth.length, // Diviser le prix total par le nombre de dents
        amount_paid: paid / selectedTeeth.length, // Diviser le montant payé par le nombre de dents
        remaining_amount: calculateRemaining(price, paid) / selectedTeeth.length,
        status: (paid >= price) ? 'paid' : (paid > 0 ? 'pending' : 'pending') as 'paid' | 'pending' | 'completed',
        created_at: editingTreatment?.created_at || new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }));
      
      if (editingTreatment) {
        // Mise à jour d'un traitement existant (mode édition simple - une seule dent)
        const treatmentData = treatmentsData[0];
        
        const { error } = await supabase
          .from('dental_treatments')
          .update(treatmentData)
          .eq('id', editingTreatment.id);
          
        if (error) throw error;
        
        setDentalTreatments(dentalTreatments.map(t => 
          t.id === editingTreatment.id ? { ...t, ...treatmentData } : t
        ));
        
        toast({
          title: 'Traitement mis à jour',
          description: 'Le traitement a été mis à jour avec succès',
        });
      } else {
        // Création de plusieurs traitements (une entrée par dent)
        const { data, error } = await supabase
          .from('dental_treatments')
          .insert(treatmentsData)
          .select();
          
        if (error) throw error;
        
        setDentalTreatments([...dentalTreatments, ...(data || [])]);
        
        toast({
          title: 'Traitements ajoutés',
          description: `Le traitement a été enregistré pour ${selectedTeeth.length} dent(s)`,
        });
      }
      
      setShowAddTreatment(false);
      setEditingTreatment(null);
    } catch (error) {
      console.error('Erreur lors de la sauvegarde du traitement :', error);
      toast({
        variant: 'destructive',
        title: 'Erreur',
        description: 'Impossible de sauvegarder le traitement',
      });
    }
  };

  // Fonction pour charger les traitements dentaires
  const fetchDentalTreatments = async () => {
    if (!id) return;
    
    try {
      const { data, error } = await supabase
        .from('dental_treatments')
        .select('*')
        .eq('patient_id', id)
        .order('treatment_date', { ascending: false });
      
      if (error) throw error;
      
      setDentalTreatments(data || []);
    } catch (error) {
      console.error('Erreur lors du chargement des traitements :', error);
      toast({
        variant: 'destructive',
        title: 'Erreur',
        description: 'Impossible de charger les traitements',
      });
    }
  };
  const [patientAppointments, setPatientAppointments] = useState<PatientAppointment[]>([]);
  const [patientPayments, setPatientPayments] = useState<PatientPayment[]>([]);
  const [patientDocuments, setPatientDocuments] = useState<PatientDocument[]>([]);
  const [radioImages, setRadioImages] = useState<string[]>([]);
  const [metrics, setMetrics] = useState({
    totalAppointments: 0,
    completedAppointments: 0,
    totalSessions: 0,
    paidInvoices: 0,
    totalInvoices: 0,
    totalPaid: 0,
    totalDue: 0,
    totalRemaining: 0,
  });

  // États pour les dialogs
  const [openNewApt, setOpenNewApt] = useState(false);
  const [openNewPayment, setOpenNewPayment] = useState(false);
  const [openEditProfile, setOpenEditProfile] = useState(false);
  const [openEditApt, setOpenEditApt] = useState(false);
  const [openEditPay, setOpenEditPay] = useState(false);
  const [openDeletePayment, setOpenDeletePayment] = useState(false);
  const [deletingPaymentId, setDeletingPaymentId] = useState<string | null>(null);
  const [openNewDoc, setOpenNewDoc] = useState(false);
  const [openUpload, setOpenUpload] = useState(false);

  // États pour les éditions
  const [editingAppointment, setEditingAppointment] = useState<PatientAppointment | null>(null);
  const [editingPayment, setEditingPayment] = useState<PatientPayment | null>(null);

  // Les états liés au plan FDI sont maintenant gérés par le composant FdiTreatment

  // Fonction utilitaire pour obtenir le libellé lisible d'un statut
  const getStatusLabel = (status: string): string => {
    switch (status) {
      case 'paid':
        return 'Payé';
      case 'pending':
        return 'En attente';
      case 'overdue':
        return 'En retard';
      case 'cancelled':
        return 'Annulé';
      default:
        return status;
    }
  };

  // Fonction pour formater le nombre avec 2 décimales
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'decimal',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value);
  };

  // Calcul du montant restant
  const calculateRemaining = (price: number, paid: number) => {
    return Math.max(0, price - paid);
  };

  // Fonction pour charger les traitements dentaires du patient

  // Effet pour charger les données du patient
  useEffect(() => {
    console.log("useEffect - ID changé:", id);
    if (id) {
      setLoading(true);
      fetchPatientData();
      fetchDentalTreatments();
      fetchPatientAppointments();
      fetchPatientPayments();
      fetchPatientDocuments();
      fetchMetrics();
    }
  }, [id]);

  const fetchPatientData = async () => {
    try {
      console.log("fetchPatientData - Début de la requête pour l'ID:", id);
      const { data, error } = await supabase
        .from("patients")
        .select(`
          *,
          insurance:insurance(provider, policy_number, coverage_percentage)
        `)
        .eq("id", id)
        .single();

      console.log("fetchPatientData - Réponse reçue:", { data, error });

      if (error) throw error;
      
      // Créer un nouvel objet avec la structure PatientData
      // Utilisation d'une assertion de type pour indiquer que data peut contenir cin
      const typedData = data as { cin?: string } & typeof data;
      
      const patientData: PatientData = {
        id: data.id,
        first_name: data.first_name || '',
        last_name: data.last_name || '',
        email: data.email || null,
        phone: data.phone || null,
        cin: typedData.cin || null,  // Utilisation de la donnée typée
        date_of_birth: data.date_of_birth || null,
        address: data.address || null,
        blood_type: data.blood_type || null,
        allergies: data.allergies || null,
        medical_history: data.medical_history || null,
        emergency_contact: data.emergency_contact || null,
        emergency_phone: data.emergency_phone || null,
        insurance: Array.isArray(data.insurance) ? data.insurance : []
      };
      
      setPatientData(patientData);
      console.log("fetchPatientData - Patient data défini:", patientData);
    } catch (error) {
      console.error("Erreur lors de la récupération du patient:", error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible de charger le profil du patient",
      });
    } finally {
      setLoading(false);
    }
  };

  const extractStoragePath = (publicUrl: string): string | null => {
    // Supabase public URL pattern: .../object/public/patient-documents/<path>
    const marker = '/object/public/patient-documents/';
    const idx = publicUrl.indexOf(marker);
    if (idx === -1) return null;
    return publicUrl.substring(idx + marker.length);
  };

  const handleDeleteDocument = async (doc: { id: string; document_name: string; date: string; document_type: string | null; document_url?: string }) => {
    try {
      // Fetch the row to get document_url if not provided
      let documentUrl = (doc as any).document_url as string | undefined;
      if (!documentUrl) {
        const { data, error } = await supabase.from('documents').select('document_url').eq('id', doc.id).single();
        if (error) throw error;
        documentUrl = data?.document_url;
      }

      if (documentUrl) {
        const path = extractStoragePath(documentUrl);
        if (path) {
          await supabase.storage.from('patient-documents').remove([path]);
        }
      }

      const { error: delError } = await supabase.from('documents').delete().eq('id', doc.id);
      if (delError) throw delError;

      toast({ title: 'Document supprimé', description: 'Le document a été retiré du dossier.' });
      fetchPatientDocuments();
    } catch (error) {
      console.error(error);
      toast({ variant: 'destructive', title: 'Erreur', description: "Impossible de supprimer le document" });
    }
  };

  const handleUpdateAppointment = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingAppointment) return;
    const form = e.currentTarget as HTMLFormElement;
    const formData = new FormData(form);
    try {
      const { error } = await supabase
        .from("appointments")
        .update({
          date: formData.get("date") as string,
          time: formData.get("time") as string,
          type: formData.get("type") as string,
          status: formData.get("status") as string,
          notes: (formData.get("notes") as string) || null,
        })
        .eq("id", editingAppointment.id)
        .eq("patient_id", id);
      if (error) throw error;
      toast({ title: "Rendez-vous mis à jour", description: "Les informations ont été enregistrées." });
      setOpenEditApt(false);
      setEditingAppointment(null);
      fetchPatientAppointments();
      fetchMetrics();
    } catch (error) {
      console.error(error);
      toast({ variant: "destructive", title: "Erreur", description: "Impossible de mettre à jour le rendez-vous" });
    }
  };

  const handleUpdatePayment = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingPayment) return;
    const form = e.currentTarget as HTMLFormElement;
    const formData = new FormData(form);
    const total = parseFloat((formData.get("total") as string) || "0");
    const paid = parseFloat((formData.get("paid") as string) || "0");
    
    // Récupérer le statut directement depuis le formulaire
    const status = formData.get("pstatus") as 'paid' | 'pending' | 'overdue' | 'cancelled';
    
    // Déterminer le statut en fonction du montant payé si non spécifié
    let finalStatus = status || 'pending';
    if (!status) {
      if (paid >= total) {
        finalStatus = 'paid';
      } else if (paid > 0) {
        // Pour les paiements partiels, on utilise 'pending' car 'partially_paid' n'est pas dans les contraintes
        finalStatus = 'pending';
      } else {
        finalStatus = 'pending';
      }
    }
    
    try {
      const { error } = await supabase
        .from("payments")
        .update({
          total_amount: total,
          paid_amount: paid,
          type: "Traitement",
          method: (formData.get("method") as string) || null,
          status: finalStatus,
          notes: "",
          date: formData.get("date") as string,
          updated_at: new Date().toISOString()
        })
        .eq("id", editingPayment.id)
        .eq("patient_id", id);
        
      if (error) throw error;
      
      toast({ 
        title: "Paiement mis à jour", 
        description: `Le statut a été défini sur "${getStatusLabel(finalStatus)}"` 
      });
      
      setOpenEditPay(false);
      setEditingPayment(null);
      fetchPatientPayments();
      fetchMetrics();
    } catch (error) {
      console.error("Erreur lors de la mise à jour du paiement:", error);
      toast({ 
        variant: "destructive", 
        title: "Erreur", 
        description: "Impossible de mettre à jour le paiement" 
      });
    }
  };

  const fetchPatientAppointments = async () => {
    try {
      const { data, error } = await supabase
        .from("appointments")
        .select("id, date, time, type, status, notes")
        .eq("patient_id", id)
        .order("date", { ascending: false })
        .order("time", { ascending: false });
      if (error) throw error;
      setPatientAppointments((data || []) as PatientAppointment[]);
    } catch (error) {
      console.error("Erreur fetchPatientAppointments:", error);
    }
  };

  const fetchPatientPayments = async () => {
    try {
      const { data, error } = await supabase
        .from("payments")
        .select("id, date, total_amount, paid_amount, method, type, status")
        .eq("patient_id", id)
        .order("date", { ascending: false });
      if (error) throw error;
      setPatientPayments((data || []) as PatientPayment[]);
    } catch (error) {
      console.error("Erreur fetchPatientPayments:", error);
    }
  };

  const fetchPatientDocuments = async () => {
    try {
      const { data, error } = await supabase
        .from("documents")
        .select("id, document_name, date, document_type")
        .eq("patient_id", id)
        .order("date", { ascending: false });
      if (error) throw error;
      setPatientDocuments((data || []) as PatientDocument[]);
    } catch (error) {
      console.error("Erreur fetchPatientDocuments:", error);
    }
  };

  const handleAddDocument = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!id) return;
    const form = e.currentTarget as HTMLFormElement;
    const formData = new FormData(form);
    const file = formData.get("doc-file") as File | null;
    const name = (formData.get("doc-name") as string) || (file?.name ?? "Document");
    const type = (formData.get("doc-type") as string) || null;
    const date = (formData.get("doc-date") as string) || new Date().toISOString().split('T')[0];

    if (!file) {
      toast({ variant: "destructive", title: "Fichier manquant", description: "Veuillez sélectionner un fichier" });
      return;
    }

    try {
      const path = `${id}/${Date.now()}_${file.name}`;
      const { error: uploadError } = await supabase.storage.from('patient-documents').upload(path, file, { upsert: false });
      if (uploadError) throw uploadError;

      const { data: publicData } = supabase.storage.from('patient-documents').getPublicUrl(path);
      const document_url = publicData.publicUrl;

      const { error: insertError } = await supabase.from('documents').insert({
        patient_id: id,
        document_url,
        document_name: name,
        document_type: type,
        date,
      });
      if (insertError) throw insertError;

      toast({ title: 'Document ajouté', description: 'Le document a été enregistré avec succès.' });
      setOpenNewDoc(false);
      form.reset();
      fetchPatientDocuments();
    } catch (error) {
      console.error(error);
      toast({ variant: 'destructive', title: 'Erreur', description: "Impossible d'ajouter le document" });
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    try {
      // Mise à jour des informations de base du patient
      const updatePayload: any = {
        first_name: formData.get("first_name") as string,
        last_name: formData.get("last_name") as string,
        email: (formData.get("email") as string) || null,
        phone: (formData.get("phone") as string) || null,
        cin: (formData.get("cin") as string) || null,
        date_of_birth: (formData.get("date_of_birth") as string) || null,
        address: (formData.get("address") as string) || null,
        blood_type: (formData.get("blood_type") as string) || null,
        allergies: (formData.get("allergies") as string) || null,
        medical_history: (formData.get("medical_history") as string) || null,
        emergency_contact: (formData.get("emergency_contact") as string) || null,
        emergency_phone: (formData.get("emergency_phone") as string) || null,
      };

      // Mise à jour des informations du patient
      const { error } = await supabase
        .from("patients")
        .update(updatePayload)
        .eq("id", id);
      if (error) throw error;

      // Gestion de l'assurance
      const insuranceProvider = formData.get("insurance_provider") as string;
      
      if (insuranceProvider) {
        // Vérifier si une assurance existe déjà pour ce patient
        const { data: existingInsurance } = await supabase
          .from('insurance')
          .select('id')
          .eq('patient_id', id)
          .maybeSingle();

        const insuranceData = {
          patient_id: id,
          provider: insuranceProvider,
          updated_at: new Date().toISOString()
        };

        if (existingInsurance?.id) {
          // Mettre à jour l'assurance existante
          const { error: insuranceError } = await supabase
            .from('insurance')
            .update(insuranceData)
            .eq('id', existingInsurance.id);
          
          if (insuranceError) throw insuranceError;
        } else {
          // Créer une nouvelle entrée d'assurance avec une valeur par défaut pour policy_number
          const { error: insuranceError } = await supabase
            .from('insurance')
            .insert([{ ...insuranceData, policy_number: '' }]);
          
          if (insuranceError) throw insuranceError;
        }
      }

      toast({ title: "Profil mis à jour", description: "Les informations du patient ont été enregistrées." });
      setOpenEditProfile(false);
      fetchPatientData();
    } catch (error) {
      console.error(error);
      toast({ variant: "destructive", title: "Erreur", description: "Impossible de mettre à jour le profil" });
    }
  };

  // fetchDentalTreatments est déjà défini plus haut dans le fichier

  const fetchMetrics = async () => {
    try {
      // Appointments count
      const { count: totalAppointments } = await supabase
        .from("appointments")
        .select("*", { count: "exact", head: true })
        .eq("patient_id", id);

      const { count: completedAppointments } = await supabase
        .from("appointments")
        .select("*", { count: "exact", head: true })
        .eq("patient_id", id)
        .in("status", ["completed"]);

      // Sessions (dental treatments)
      const { count: totalSessions } = await supabase
        .from("dental_treatments")
        .select("*", { count: "exact", head: true })
        .eq("patient_id", id);

      // Payments: compute totals client-side
      // Récupérer les paiements avec le montant total dû
      const { data: paymentsData, error: paymentsError } = await supabase
        .from("payments")
        .select("total_amount, paid_amount, status")
        .eq("patient_id", id);

      if (paymentsError) throw paymentsError;

      let totalPaid = 0;
      let totalDue = 0;
      let paidInvoices = 0;
      let totalInvoices = 0;
      
      (paymentsData || []).forEach((p: any) => {
        const totalAmount = Number(p.total_amount || 0);
        const paidAmount = Number(p.paid_amount || 0);
        
        totalPaid += paidAmount;
        totalDue += totalAmount;
        totalInvoices += 1;
        
        if (paidAmount >= totalAmount || (p.status || "").toLowerCase() === "paid") {
          paidInvoices += 1;
        }
      });
      
      const totalRemaining = Math.max(0, totalDue - totalPaid); // Ne pas afficher de montant négatif

      setMetrics({
        totalAppointments: totalAppointments || 0,
        completedAppointments: completedAppointments || 0,
        totalSessions: totalSessions || 0,
        paidInvoices,
        totalInvoices,
        totalPaid,
        totalDue,
        totalRemaining,
      });
    } catch (error) {
      console.error("Erreur lors du chargement des métriques:", error);
    }
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    toast({
      title: "Note ajoutée",
      description: "La note médicale a été enregistrée avec succès.",
    });
  };

  const handleUploadImage = (e: React.FormEvent) => {
    e.preventDefault();
    toast({
      title: "Image téléchargée",
      description: "L'image radiologique a été ajoutée au dossier.",
    });
    setOpenUpload(false);
  };

  // handleSubmitTreatment est déjà défini plus haut dans le fichier

  const handleSubmitNewAppointment = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    const formData = new FormData(form);
    try {
      const { error } = await supabase.from("appointments").insert({
        patient_id: id as string,
        date: formData.get("date") as string,
        time: formData.get("time") as string,
        type: formData.get("type") as string,
        status: "scheduled",
        notes: formData.get("notes") as string,
      });
      if (error) throw error;
      toast({ title: "Rendez-vous créé", description: "Le nouveau rendez-vous a été ajouté avec succès." });
      setOpenNewApt(false);
      form.reset();
      fetchMetrics();
      fetchPatientAppointments();
    } catch (error) {
      console.error(error);
      toast({ variant: "destructive", title: "Erreur", description: "Impossible de créer le rendez-vous" });
    }
  };

  const handleSubmitNewPayment = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    const formData = new FormData(form);
    const total = parseFloat((formData.get("total") as string) || "0");
    const paid = parseFloat((formData.get("paid") as string) || "0");
    
    // Map French status values to English database values
    const statusMapping: { [key: string]: string } = {
      "payé": "paid",
      "partiellement payé": "paid", // Consider partially paid as paid for now
      "impayé": "pending"
    };
    
    const frenchStatus = formData.get("pstatus") as string;
    const dbStatus = statusMapping[frenchStatus] || "pending";
    
    try {
      const { error } = await supabase.from("payments").insert({
        patient_id: id as string,
        total_amount: total,
        paid_amount: paid,
        type: "Traitement", // Valeur par défaut
        method: formData.get("method") as string,
        status: dbStatus,
        notes: "", // Champ notes vide comme défini dans le schéma
        date: new Date().toISOString().split('T')[0],
      });
      if (error) throw error;
      toast({ title: "Paiement enregistré", description: "Le paiement a été ajouté avec succès" });
      setOpenNewPayment(false);
      form.reset();
      fetchMetrics();
      // Refresh payments list so it shows up immediately in the profile tab
      fetchPatientPayments();
    } catch (error) {
      console.error("Erreur lors de l'enregistrement du paiement:", error);
      toast({ variant: "destructive", title: "Erreur", description: "Impossible d'enregistrer le paiement" });
    }
  };

  const handleRemoveImage = (index: number) => {
    setRadioImages(radioImages.filter((_, i) => i !== index));
    toast({
      title: "Image supprimée",
      description: "L'image a été retirée du dossier.",
    });
  };

  // Les fonctions liées au plan FDI ont été déplacées dans le composant FdiTreatment

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-muted-foreground">Chargement...</p>
      </div>
    );
  }

  if (!patientData) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-muted-foreground">Patient non trouvé</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/patients")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Profil Patient</h1>
            <p className="text-muted-foreground">Dossier médical complet</p>
          </div>
        </div>
        <Dialog open={openEditProfile} onOpenChange={setOpenEditProfile}>
          <DialogTrigger asChild>
            <Button>Modifier le profil</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Modifier le profil du patient</DialogTitle>
              <DialogDescription>Mettez à jour les informations personnelles et médicales.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="first_name">Prénom</Label>
                  <Input id="first_name" name="first_name" defaultValue={patientData.first_name} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="last_name">Nom</Label>
                  <Input id="last_name" name="last_name" defaultValue={patientData.last_name} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" name="email" type="email" defaultValue={patientData.email ?? ''} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Téléphone</Label>
                  <Input id="phone" name="phone" defaultValue={patientData.phone ?? ''} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cin">CIN</Label>
                  <Input 
                    id="cin" 
                    name="cin" 
                    defaultValue={patientData.cin ?? ''} 
                    placeholder="Numéro de CIN"
                    maxLength={8}
                    pattern="[A-Za-z]{1,2}[0-9]{6}"
                    title="Le CIN doit commencer par 1 ou 2 lettres suivies de 6 chiffres"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="date_of_birth">Date de naissance</Label>
                  <Input id="date_of_birth" name="date_of_birth" type="date" defaultValue={patientData.date_of_birth ?? ''} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="address">Adresse</Label>
                  <Input id="address" name="address" defaultValue={patientData.address ?? ''} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="blood_type">Groupe sanguin</Label>
                  <select 
                    id="blood_type" 
                    name="blood_type" 
                    defaultValue={patientData.blood_type ?? ''}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="">Sélectionner un groupe sanguin</option>
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                    <option value="">Inconnu</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="allergies">Allergies</Label>
                  <Input id="allergies" name="allergies" defaultValue={patientData.allergies ?? ''} />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="medical_history">Antécédents médicaux</Label>
                  <Textarea id="medical_history" name="medical_history" defaultValue={patientData.medical_history ?? ''} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="emergency_contact">Contact d'urgence</Label>
                  <Input id="emergency_contact" name="emergency_contact" defaultValue={patientData.emergency_contact ?? ''} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="emergency_phone">Téléphone d'urgence</Label>
                  <Input id="emergency_phone" name="emergency_phone" defaultValue={patientData.emergency_phone ?? ''} />
                </div>
                
                {/* Section Assurance */}
                <div className="md:col-span-2 space-y-4 pt-4 border-t border-gray-200">
                  <h4 className="font-medium">Assurance</h4>
                  <div className="space-y-2">
                    <Label htmlFor="insurance_provider">Compagnie d'assurance</Label>
                    <select
                      id="insurance_provider"
                      name="insurance_provider"
                      defaultValue={patientData.insurance?.[0]?.provider ?? ''}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 max-w-md"
                    >
                      <option value="">Sélectionner une compagnie</option>
                      <option value="CNSS">CNSS</option>
                      <option value="CNOPS">CNOPS</option>
                      <option value="AMO">AMO</option>
                      <option value="Allianz Maroc">Allianz Maroc</option>
                      <option value="AXA Assurance Maroc">AXA Assurance Maroc</option>
                      <option value="Sanlam Maroc">Sanlam Maroc</option>
                      <option value="Atlanta Sanad">Atlanta Sanad</option>
                      <option value="Wafa Assurance">Wafa Assurance</option>
                      <option value="RMA (Royale Marocaine d'Assurance)">RMA (Royale Marocaine d'Assurance)</option>
                      <option value="MAMDA">MAMDA</option>
                      <option value="MCMA (Mutuelle Centrale Marocaine d'Assurances)">MCMA (Mutuelle Centrale Marocaine d'Assurances)</option>
                      <option value="Saham Assurance">Saham Assurance (intégrée à Sanlam)</option>
                      <option value="Axiome Assurance">Axiome Assurance</option>
                      <option value="Mutuelle de Prévoyance Sociale (MPS)">Mutuelle de Prévoyance Sociale (MPS)</option>
                      <option value="Mutuelle Générale du Personnel des Administrations Publiques (MGPAP)">Mutuelle Générale du Personnel des Administrations Publiques (MGPAP)</option>
                      <option value="FOS (Fonds d'Œuvres Sociales – secteur public)">FOS (Fonds d'Œuvres Sociales – secteur public)</option>
                      <option value="Mutuelle des Forces Armées Royales (MFAR)">Mutuelle des Forces Armées Royales (MFAR)</option>
                      <option value="Mutuelle de la Police (MGPAP branche Police)">Mutuelle de la Police (MGPAP branche Police)</option>
                      <option value="Mutuelle des Douanes">Mutuelle des Douanes</option>
                      <option value="Mutuelle des Collectivités Locales">Mutuelle des Collectivités Locales</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={() => setOpenEditProfile(false)}>Annuler</Button>
                <Button type="submit">Enregistrer</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Informations principales */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-start gap-6">
            <Avatar className="h-24 w-24">
              <AvatarFallback className="text-2xl">
                {getInitials(`${patientData.first_name} ${patientData.last_name}`)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold">
                    {patientData.first_name} {patientData.last_name}
                  </h2>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Mail className="h-4 w-4" />
                  <span>{patientData.email || "N/A"}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Phone className="h-4 w-4" />
                  <span>{patientData.phone || "N/A"}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  <span>
                    {patientData.date_of_birth 
                      ? `Né(e) le ${new Date(patientData.date_of_birth).toLocaleDateString('fr-FR')}`
                      : "Date de naissance non renseignée"
                    }
                  </span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <MapPin className="h-4 w-4" />
                  <span>{patientData.address || "Adresse non renseignée"}</span>
                </div>
                {patientData.cin && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <CreditCard className="h-4 w-4" />
                    <span>CIN: {patientData.cin}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Onglets */}
      <Tabs defaultValue="medical" className="space-y-4">
        <TabsList className="flex w-full overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          <TabsTrigger 
            value="medical" 
            className="whitespace-nowrap px-3 py-2 text-sm data-[state=active]:bg-blue-500 data-[state=active]:text-white"
          >
            Dossier médical
          </TabsTrigger>
          <TabsTrigger 
            value="dental" 
            className="whitespace-nowrap px-3 py-2 text-sm data-[state=active]:bg-blue-500 data-[state=active]:text-white"
          >
            Traitements & Facturation
          </TabsTrigger>
          <TabsTrigger 
            value="fdi" 
            className="whitespace-nowrap px-3 py-2 text-sm data-[state=active]:bg-blue-500 data-[state=active]:text-white"
          >
            Plan FDI
          </TabsTrigger>
          <TabsTrigger 
            value="appointments" 
            className="whitespace-nowrap px-3 py-2 text-sm data-[state=active]:bg-blue-500 data-[state=active]:text-white"
          >
            Rendez-vous
          </TabsTrigger>
          <TabsTrigger 
            value="payments" 
            className="whitespace-nowrap px-3 py-2 text-sm data-[state=active]:bg-blue-500 data-[state=active]:text-white"
          >
            Paiements
          </TabsTrigger>
          <TabsTrigger 
            value="documents" 
            className="whitespace-nowrap px-3 py-2 text-sm data-[state=active]:bg-blue-500 data-[state=active]:text-white"
          >
            Documents
          </TabsTrigger>
          <TabsTrigger 
            value="imaging" 
            className="whitespace-nowrap px-3 py-2 text-sm data-[state=active]:bg-blue-500 data-[state=active]:text-white"
          >
            Imagerie
          </TabsTrigger>
        </TabsList>

        {/* Onglet Médical */}
        <TabsContent value="medical" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Suivi médical</CardTitle>
              <CardDescription>Vue d'ensemble des séances, rendez-vous et paiements</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 border rounded-lg">
                  <p className="text-sm text-muted-foreground">Rendez-vous (total / terminés)</p>
                  <p className="text-2xl font-bold">{metrics.totalAppointments} / {metrics.completedAppointments}</p>
                </div>
                <div className="p-4 border rounded-lg">
                  <p className="text-sm text-muted-foreground">Séances (traitements)</p>
                  <p className="text-2xl font-bold">{metrics.totalSessions}</p>
                </div>
                <div className="p-4 border rounded-lg md:col-span-1">
                  <p className="text-sm text-muted-foreground">Paiements</p>
                  <p className="text-2xl font-bold">{metrics.totalPaid.toFixed(2)} DHS</p>
                  <div className="mt-2 space-y-1">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Total dû :</span>
                      <span className="text-sm font-medium">{metrics.totalDue.toFixed(2)} DHS</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Payé :</span>
                      <span className="text-sm font-medium text-green-500">-{metrics.totalPaid.toFixed(2)} DHS</span>
                    </div>
                    <div className="flex justify-between pt-1 border-t mt-1">
                      <span className="text-sm font-medium">Reste à payer :</span>
                      <span className={`text-sm font-medium ${metrics.totalRemaining > 0 ? 'text-red-500' : 'text-green-500'}`}>
                        {metrics.totalRemaining.toFixed(2)} DHS {metrics.totalRemaining > 0 ? '' : '(Tout est réglé)'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              {/* Quick Actions */}
              <div className="mt-6 flex flex-col sm:flex-row gap-3">
                <Dialog open={openNewApt} onOpenChange={setOpenNewApt}>
                  <DialogTrigger asChild>
                    <Button className="w-full sm:w-auto">Créer un nouveau rendez-vous</Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-lg">
                    <DialogHeader>
                      <DialogTitle>Nouveau rendez-vous</DialogTitle>
                      <DialogDescription>Planifiez un nouveau rendez-vous pour ce patient.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSubmitNewAppointment} className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="date">Date</Label>
                          <Input id="date" name="date" type="date" required />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="time">Heure</Label>
                          <Input id="time" name="time" type="time" required />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="type">Type de soin</Label>
                        <Select name="type" required>
                          <SelectTrigger>
                            <SelectValue placeholder="Sélectionner" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Consultation">Consultation</SelectItem>
                            <SelectItem value="Nettoyage">Nettoyage</SelectItem>
                            <SelectItem value="Extraction">Extraction</SelectItem>
                            <SelectItem value="Plombage">Plombage</SelectItem>
                            <SelectItem value="Couronne">Couronne</SelectItem>
                            <SelectItem value="Implant">Implant</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="notes">Notes</Label>
                        <Textarea id="notes" name="notes" placeholder="Notes additionnelles" />
                      </div>
                      <div className="flex justify-end gap-3">
                        <Button type="button" variant="outline" onClick={() => setOpenNewApt(false)}>Annuler</Button>
                        <Button type="submit">Créer</Button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>

              </div>
            </CardContent>
          </Card>

          {/* Gestion des paiements */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Historique des paiements</CardTitle>
                <CardDescription>Liste complète des paiements du patient</CardDescription>
              </div>
              <Dialog open={openNewPayment} onOpenChange={setOpenNewPayment}>
                <DialogTrigger asChild>
                  <Button>Ajouter un paiement</Button>
                </DialogTrigger>
                <DialogContent className="max-w-lg">
                  <DialogHeader>
                    <DialogTitle>Ajouter un paiement</DialogTitle>
                    <DialogDescription>Enregistrez un paiement pour ce patient.</DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleSubmitNewPayment} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="total">Montant total (€)</Label>
                        <Input id="total" name="total" type="number" step="0.01" min="0" required />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="paid">Montant payé (€)</Label>
                        <Input id="paid" name="paid" type="number" step="0.01" min="0" required />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="method">Méthode de paiement</Label>
                      <Select name="method" required>
                        <SelectTrigger>
                          <SelectValue placeholder="Sélectionner" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Espèces">Espèces</SelectItem>
                          <SelectItem value="Carte">Carte bancaire</SelectItem>
                          <SelectItem value="Chèque">Chèque</SelectItem>
                          <SelectItem value="Virement">Virement</SelectItem>
                          <SelectItem value="Autre">Autre</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="pstatus">Statut</Label>
                      <Select name="pstatus" required>
                        <SelectTrigger>
                          <SelectValue placeholder="Sélectionner" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="payé">Payé</SelectItem>
                          <SelectItem value="partiellement payé">Partiellement payé</SelectItem>
                          <SelectItem value="impayé">Impayé</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex justify-end gap-3">
                      <Button type="button" variant="outline" onClick={() => setOpenNewPayment(false)}>Annuler</Button>
                      <Button type="submit">Enregistrer</Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {patientPayments.length > 0 ? patientPayments.map((payment) => (
                  <div key={payment.id}>
                    <div
                      className="group flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
                      onClick={() => {
                        setEditingPayment(payment);
                        setOpenEditPay(true);
                      }}
                    >
                      <div className="space-y-1 flex-1">
                        <div className="flex items-center gap-2">
                          <CreditCard className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium">
                            {payment.total_amount.toFixed(2)} MAD ({payment.paid_amount.toFixed(2)} MAD payé)
                          </span>
                          {payment.status === "paid" ? (
                            <Badge className="bg-green-500">Payé</Badge>
                          ) : payment.status === "cancelled" ? (
                            <Badge className="bg-gray-500">Annulé</Badge>
                          ) : payment.status === "overdue" ? (
                            <Badge className="bg-orange-500">En retard</Badge>
                          ) : payment.paid_amount > 0 ? (
                            <Badge className="bg-blue-500">En attente (partiel)</Badge>
                          ) : (
                            <Badge className="bg-blue-500">En attente</Badge>
                          )}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {new Date(payment.date).toLocaleDateString('fr-FR')} • {payment.method} • {(payment.total_amount - payment.paid_amount).toFixed(2)} MAD restant
                        </div>
                      </div>
                      <div 
                        className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-500 hover:bg-red-50 hover:text-red-600"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeletingPaymentId(payment.id);
                            setOpenDeletePayment(true);
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    
                    <Dialog 
                      open={openEditPay && editingPayment?.id === payment.id} 
                      onOpenChange={(o) => { 
                        setOpenEditPay(o); 
                        if (!o) setEditingPayment(null); 
                      }}
                    >
                      <DialogContent className="max-w-lg">
                        <DialogHeader>
                          <DialogTitle>Modifier le paiement</DialogTitle>
                          <DialogDescription>Mettez à jour les informations du paiement.</DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleUpdatePayment} className="space-y-4">
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label htmlFor="total">Montant total (MAD)</Label>
                              <Input id="total" name="total" type="number" step="0.01" min="0" defaultValue={payment.total_amount} required />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="paid">Montant payé (MAD)</Label>
                              <Input id="paid" name="paid" type="number" step="0.01" min="0" defaultValue={payment.paid_amount} required />
                            </div>
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="method">Méthode de paiement</Label>
                            <Select name="method" defaultValue={payment.method || ""} required>
                              <SelectTrigger>
                                <SelectValue placeholder="Sélectionner" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Espèces">Espèces</SelectItem>
                                <SelectItem value="Carte">Carte bancaire</SelectItem>
                                <SelectItem value="Chèque">Chèque</SelectItem>
                                <SelectItem value="Virement">Virement</SelectItem>
                                <SelectItem value="Autre">Autre</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="pstatus">Statut</Label>
                            <Select name="pstatus" defaultValue={payment.status} required>
                              <SelectTrigger>
                                <SelectValue placeholder="Sélectionner" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="paid">Payé</SelectItem>
                                <SelectItem value="pending">En attente</SelectItem>
                                <SelectItem value="overdue">En retard</SelectItem>
                                <SelectItem value="cancelled">Annulé</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="date">Date</Label>
                            <Input id="date" name="date" type="date" defaultValue={payment.date} required />
                          </div>
                          <div className="flex justify-end gap-3">
                            <Button 
                              type="button" 
                              variant="outline" 
                              onClick={() => { 
                                setOpenEditPay(false); 
                                setEditingPayment(null); 
                              }}
                            >
                              Annuler
                            </Button>
                            <Button type="submit">Enregistrer</Button>
                          </div>
                        </form>
                      </DialogContent>
                    </Dialog>
                  </div>
                )) : (
                  <div className="text-center py-8 text-muted-foreground">Aucun paiement enregistré</div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Suivi des traitements - ajout et liste */}
          <Card>
            <CardHeader>
              <CardTitle>Suivi des traitements</CardTitle>
              <CardDescription>Ajoutez les traitements effectués (séance et date), et consultez l'historique</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <form onSubmit={handleSubmitTreatment} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="treatment_type">Type de traitement</Label>
                    <Select name="treatment_type" required>
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionner un traitement" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Consultation">Consultation</SelectItem>
                        <SelectItem value="Détartrage">Détartrage</SelectItem>
                        <SelectItem value="Extraction">Extraction</SelectItem>
                        <SelectItem value="Plombage">Plombage</SelectItem>
                        <SelectItem value="Couronne">Couronne</SelectItem>
                        <SelectItem value="Implant">Implant dentaire</SelectItem>
                        <SelectItem value="Bridge">Bridge</SelectItem>
                        <SelectItem value="Appareil dentaire">Appareil dentaire</SelectItem>
                        <SelectItem value="Blanchiment">Blanchiment</SelectItem>
                        <SelectItem value="Endodontie">Endodontie</SelectItem>
                        <SelectItem value="Parodontie">Parodontie</SelectItem>
                        <SelectItem value="Orthodontie">Orthodontie</SelectItem>
                        <SelectItem value="Chirurgie">Chirurgie</SelectItem>
                        <SelectItem value="Radiographie">Radiographie</SelectItem>
                        <SelectItem value="Autre">Autre traitement</SelectItem>
                       {/* Le plan de traitement FDI est maintenant géré par le composant FdiTreatment */}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="session_number">Séance (numéro)</Label>
                    <Input id="session_number" name="session_number" type="number" min="1" placeholder="1" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="treatment_date">Date</Label>
                    <Input id="treatment_date" name="treatment_date" type="date" />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="tooth_number">Dent (optionnel)</Label>
                    <Input id="tooth_number" name="tooth_number" type="number" min="0" placeholder="Ex: 11" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="treatment_notes">Notes</Label>
                    <Input id="treatment_notes" name="treatment_notes" placeholder="Informations complémentaires" />
                  </div>
                </div>
                <div className="flex justify-end">
                  <Button type="submit">Ajouter le traitement</Button>
                </div>
              </form>

              <div className="space-y-3">
                {dentalTreatments.length === 0 ? (
                  <p className="text-muted-foreground">Aucun traitement enregistré pour ce patient.</p>
                ) : (
                  dentalTreatments.map((t) => (
                    <div key={t.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <p className="font-medium text-foreground">{t.treatment_type}{t.tooth_number ? ` • Dent ${t.tooth_number}` : ""}</p>
                        <p className="text-sm text-muted-foreground">
                          {t.treatment_date ? new Date(t.treatment_date).toLocaleDateString('fr-FR') : "Date non renseignée"}
                          {t.notes ? ` • ${t.notes}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="destructive" size="icon">
                              <X className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Supprimer ce traitement ?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Cette action est irréversible et retirera définitivement le traitement du dossier.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Annuler</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDeleteTreatment(t.id)}>Supprimer</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Informations médicales</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <Label className="text-muted-foreground">Groupe sanguin</Label>
                  <p className="font-medium">{patientData.blood_type || "N/A"}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Allergies</Label>
                  <p className="font-medium">{patientData.allergies || "Aucune"}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Antécédents médicaux</Label>
                  <p className="font-medium">{patientData.medical_history || "Aucun"}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Contact d'urgence</Label>
                  <p className="font-medium">
                    {patientData.emergency_contact 
                      ? `${patientData.emergency_contact} - ${patientData.emergency_phone || "N/A"}`
                      : "Non renseigné"
                    }
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Assurance</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {patientData.insurance && patientData.insurance.length > 0 ? (
                  patientData.insurance.map((ins, index) => (
                    <div key={index} className="space-y-3 pb-3 border-b last:border-0">
                      <div>
                        <Label className="text-muted-foreground">Compagnie</Label>
                        <p className="font-medium">{ins.provider}</p>
                      </div>
                      {ins.coverage_percentage && (
                        <div>
                          <Label className="text-muted-foreground">Couverture</Label>
                          <p className="font-medium">{ins.coverage_percentage}%</p>
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-muted-foreground">Aucune assurance enregistrée</p>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Notes médicales</CardTitle>
              <CardDescription>Ajouter une nouvelle note</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddNote} className="space-y-4">
                <Textarea placeholder="Saisir une note médicale..." rows={4} />
                <Button type="submit">Ajouter la note</Button>
              </form>
            </CardContent>
          </Card>

        </TabsContent>

        {/* Onglet Traitements & Facturation */}
        <TabsContent value="dental" className="space-y-4">
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-medium">Plan de traitement</h3>
              <div className="flex gap-2">
                <Button 
                  type="button"
                  variant={isMultiSelect ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => {
                    setIsMultiSelect(!isMultiSelect);
                    if (!isMultiSelect) {
                      setSelectedTeeth([]);
                    }
                  }}
                >
                  {isMultiSelect ? 'Désactiver la sélection multiple' : 'Sélection multiple'}
                </Button>
                {isMultiSelect && selectedTeeth.length > 0 && (
                  <Button 
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedTeeth([])}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    Tout effacer
                  </Button>
                )}
              </div>
            </div>
            {isMultiSelect && (
              <div className="bg-blue-50 p-3 rounded-md text-sm text-blue-700">
                <p>Mode sélection multiple activé - Cliquez sur les dents pour les sélectionner</p>
                {selectedTeeth.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    <span className="font-medium">Dents sélectionnées :</span>
                    <div className="flex flex-wrap gap-1">
                      {[...selectedTeeth].sort((a, b) => a - b).map(tooth => (
                        <span key={tooth} className="px-2 py-1 bg-white rounded-full text-sm border border-blue-200">
                          {tooth}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
            <DentalChartWithTable 
              treatments={dentalTreatments.map(t => ({
                ...t,
                amount_paid: t.status === 'paid' ? (t.price || 0) : 0,
                status: t.status || 'pending',
                treatment_date: t.treatment_date || new Date().toISOString()
              }))} 
              onToothClick={handleToothSelect}
              selectedTeeth={selectedTeeth}
            />
          </div>
          
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>Historique des traitements</CardTitle>
                  <CardDescription>Liste complète des traitements effectués</CardDescription>
                </div>
                <div className="flex space-x-4">
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">Total des traitements</p>
                    <p className="text-xl font-semibold">{dentalTreatments.length}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">Montant total</p>
                    <p className="text-xl font-semibold">
                      {dentalTreatments.reduce((sum, t) => sum + (t.price || 0), 0).toFixed(2)} DH
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">Reste à payer</p>
                    <p className="text-xl font-semibold">
                      {dentalTreatments
                        .filter(t => t.status !== 'paid')
                        .reduce((sum, t) => sum + (t.price || 0), 0)
                        .toFixed(2)} DH
                    </p>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {dentalTreatments.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground mb-4">Aucun traitement enregistré pour ce patient.</p>
                  <Button onClick={() => setShowAddTreatment(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Ajouter un traitement
                  </Button>
                </div>
              ) : (
                <div className="border rounded-md">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Dent</TableHead>
                        <TableHead>Traitement</TableHead>
                        <TableHead>Prix</TableHead>
                        <TableHead>Statut</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {dentalTreatments.map((treatment) => (
                        <TableRow key={treatment.id}>
                          <TableCell>
                            {treatment.treatment_date 
                              ? new Date(treatment.treatment_date).toLocaleDateString() 
                              : 'Non spécifiée'}
                          </TableCell>
                          <TableCell>{treatment.tooth_number}</TableCell>
                          <TableCell>{treatment.treatment_type}</TableCell>
                          <TableCell>{treatment.price ? `${treatment.price.toFixed(2)} DH` : '-'}</TableCell>
                          <TableCell>
                            <Badge 
                              variant={
                                treatment.status === 'completed' ? 'default' : 
                                treatment.status === 'paid' ? 'secondary' : 'outline'
                              }
                            >
                              {treatment.status === 'completed' ? 'Terminé' : 
                               treatment.status === 'paid' ? 'Payé' : 'En attente'}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end space-x-2">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => handleEditTreatment(treatment)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-red-500 hover:text-red-600"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Confirmer la suppression</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Êtes-vous sûr de vouloir supprimer ce traitement ? Cette action est irréversible.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Annuler</AlertDialogCancel>
                                    <AlertDialogAction 
                                      className="bg-red-500 hover:bg-red-600"
                                      onClick={() => handleDeleteTreatment(treatment.id)}
                                    >
                                      Supprimer
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Formulaire d'ajout/édition de traitement */}
        <Dialog open={showAddTreatment} onOpenChange={setShowAddTreatment}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>
                {editingTreatment ? 'Modifier le traitement' : 'Ajouter un traitement'}
              </DialogTitle>
              <DialogDescription>
                {editingTreatment 
                  ? 'Modifiez les détails du traitement.' 
                  : 'Remplissez les détails du nouveau traitement.'}
              </DialogDescription>
            </DialogHeader>
            
            <form onSubmit={handleSubmitTreatment} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-4">
                  {/* Affichage des dents sélectionnées */}
                  <div className="space-y-2">
                    <Label>Dent{selectedTeeth.length !== 1 ? 's' : ''} sélectionnée{selectedTeeth.length !== 1 ? 's' : ''}</Label>
                    <div className="min-h-12 p-3 border rounded-md bg-gray-50">
                      {selectedTeeth.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {[...selectedTeeth].sort((a, b) => a - b).map(tooth => (
                            <span 
                              key={tooth} 
                              className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200"
                            >
                              {tooth}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-gray-500">Aucune dent sélectionnée</p>
                      )}
                    </div>
                  </div>

                  {/* Traitements prédéfinis */}
                  <div className="space-y-2">
                    <Label>Traitements courants</Label>
                    <div className="grid grid-cols-2 gap-2">
                      {predefinedTreatments.map((treatment) => (
                        <Button
                          key={treatment.name}
                          type="button"
                          variant="outline"
                          className={`text-xs h-8 ${treatment.color} hover:${treatment.color} border`}
                          onClick={() => {
                            // Mettre à jour le type de traitement
                            const form = document.getElementById('treatment-form') as HTMLFormElement;
                            if (form) {
                              const input = form.querySelector('input[name="treatment_type"]') as HTMLInputElement;
                              if (input) {
                                input.value = treatment.name;
                                // Si c'est un traitement multi-dents, activer le mode multi-sélection
                                if (treatment.multiTooth) {
                                  setIsMultiSelect(true);
                                }
                              }
                            }
                          }}
                        >
                          {treatment.name}
                        </Button>
                      ))}
                    </div>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="treatment_type">Type de traitement</Label>
                    <Input 
                      id="treatment_type" 
                      name="treatment_type" 
                      required 
                      defaultValue={editingTreatment?.treatment_type || ''}
                      placeholder="Ex: Détartrage, Obturation..."
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="price">Prix (DH)</Label>
                    <Input 
                      id="price" 
                      name="price" 
                      type="number" 
                      step="0.01" 
                      min="0" 
                      defaultValue={editingTreatment?.price || ''}
                      placeholder="0.00"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="amount_paid">Montant reçu (DH)</Label>
                    <Input 
                      id="amount_paid" 
                      name="amount_paid" 
                      type="number" 
                      step="0.01" 
                      min="0" 
                      defaultValue={editingTreatment?.amount_paid || ''}
                      placeholder="0.00"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="status">Statut</Label>
                    <select 
                      id="status" 
                      name="status" 
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                      defaultValue={editingTreatment?.status || 'pending'}
                    >
                      <option value="pending">En attente</option>
                      <option value="completed">Terminé</option>
                      <option value="paid">Payé</option>
                    </select>
                  </div>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea 
                  id="notes" 
                  name="notes" 
                  rows={3} 
                  defaultValue={editingTreatment?.notes || ''}
                  placeholder="Notes supplémentaires..."
                />
              </div>
              
              <div className="flex justify-end gap-3 pt-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowAddTreatment(false)}
                >
                  Annuler
                </Button>
                <Button type="submit">
                  {editingTreatment ? 'Mettre à jour' : 'Ajouter le traitement'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Onglet Plan FDI */}
        <TabsContent value="fdi" className="space-y-6">
          <Card>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <div>
                      <CardTitle>Historique des traitements</CardTitle>
                      <CardDescription>Liste complète des traitements effectués</CardDescription>
                    </div>
                    <div className="flex space-x-4">
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">Total des traitements</p>
                        <p className="text-xl font-semibold">{dentalTreatments.length}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">Montant total</p>
                        <p className="text-xl font-semibold">
                          {dentalTreatments.reduce((sum, t) => sum + (t.price || 0), 0).toFixed(2)} DH
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">Reste à payer</p>
                        <p className="text-xl font-semibold">
                          {dentalTreatments
                            .filter(t => t.status !== 'paid')
                            .reduce((sum, t) => sum + (t.price || 0), 0)
                            .toFixed(2)} DH
                        </p>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {dentalTreatments.length === 0 ? (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground mb-4">Aucun traitement enregistré pour ce patient.</p>
                      <Button onClick={() => setShowAddTreatment(true)}>
                        <Plus className="h-4 w-4 mr-2" />
                        Ajouter un traitement
                      </Button>
                    </div>
                  ) : (
                    <div className="border rounded-md">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Dent</TableHead>
                            <TableHead>Traitement</TableHead>
                            <TableHead>Prix</TableHead>
                            <TableHead>Statut</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {dentalTreatments.map((treatment) => (
                            <TableRow key={treatment.id}>
                              <TableCell>
                                {treatment.treatment_date 
                                  ? new Date(treatment.treatment_date).toLocaleDateString() 
                                  : 'Non spécifiée'}
                              </TableCell>
                              <TableCell>{treatment.tooth_number}</TableCell>
                              <TableCell>{treatment.treatment_type}</TableCell>
                              <TableCell>{treatment.price ? `${treatment.price.toFixed(2)} DH` : '-'}</TableCell>
                              <TableCell>
                                <Badge 
                                  variant={
                                    treatment.status === 'completed' ? 'default' : 
                                    treatment.status === 'paid' ? 'secondary' : 'outline'
                                  }
                                >
                                  {treatment.status === 'completed' ? 'Terminé' : 
                                   treatment.status === 'paid' ? 'Payé' : 'En attente'}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex justify-end space-x-2">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                    onClick={() => handleEditTreatment(treatment)}
                                  >
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                  <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-red-500 hover:text-red-600"
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                      <AlertDialogHeader>
                                        <AlertDialogTitle>Confirmer la suppression</AlertDialogTitle>
                                        <AlertDialogDescription>
                                          Êtes-vous sûr de vouloir supprimer ce traitement ? Cette action est irréversible.
                                        </AlertDialogDescription>
                                      </AlertDialogHeader>
                                      <AlertDialogFooter>
                                        <AlertDialogCancel>Annuler</AlertDialogCancel>
                                        <AlertDialogAction 
                                          className="bg-red-500 hover:bg-red-600"
                                          onClick={() => handleDeleteTreatment(treatment.id)}
                                        >
                                          Supprimer
                                        </AlertDialogAction>
                                      </AlertDialogFooter>
                                    </AlertDialogContent>
                                  </AlertDialog>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Formulaire d'ajout/édition de traitement */}
            <Dialog open={showAddTreatment} onOpenChange={setShowAddTreatment}>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle>
                    {editingTreatment ? 'Modifier le traitement' : 'Ajouter un traitement'}
                  </DialogTitle>
                  <DialogDescription>
                    {editingTreatment 
                      ? 'Modifiez les détails du traitement.' 
                      : 'Remplissez les détails du nouveau traitement.'}
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmitTreatment} className="space-y-4" id="treatment-form">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-4">
                      {/* Affichage des dents sélectionnées */}
                      <div className="space-y-2">
                        <Label>Dent{selectedTeeth.length !== 1 ? 's' : ''} sélectionnée{selectedTeeth.length !== 1 ? 's' : ''}</Label>
                        <div className="min-h-12 p-3 border rounded-md bg-gray-50">
                          {selectedTeeth.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                              {[...selectedTeeth].sort((a, b) => a - b).map(tooth => (
                                <div key={tooth} className="relative">
                                  <div className="flex items-center justify-center w-10 h-10 rounded-full border-2 border-blue-500 bg-white shadow-sm">
                                    <span className="text-sm font-bold text-blue-700">{tooth}</span>
                                  </div>
                                  <Button 
                                    type="button"
                                    variant="ghost" 
                                    size="icon"
                                    className="absolute -top-2 -right-2 h-5 w-5 p-0 rounded-full bg-red-500 hover:bg-red-600 text-white text-xs"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedTeeth(prev => prev.filter(t => t !== tooth));
                                    }}
                                  >
                                    ×
                                  </Button>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="flex items-center justify-center h-10 text-sm text-muted-foreground">
                              Aucune dent sélectionnée
                            </div>
                          )}
                          <input 
                            type="hidden" 
                            name="tooth_number" 
                            value={selectedTeeth.length > 0 ? selectedTeeth[0] : ''} 
                            required 
                          />
                        </div>
                      </div>

                      {/* Traitements prédéfinis */}
                      <div className="space-y-2">
                        <Label>Traitements courants</Label>
                        <div className="grid grid-cols-2 gap-2">
                          {predefinedTreatments.map((treatment) => (
                            <Button
                              key={treatment.name}
                              type="button"
                              variant="outline"
                              className={`text-left justify-start h-auto py-2 px-3 text-sm border ${treatment.color} hover:opacity-90`}
                              onClick={() => {
                                // Si c'est un traitement multi-dents, activer la sélection multiple
                                if (treatment.multiTooth) {
                                  setIsMultiSelect(true);
                                  // Si aucune dent n'est sélectionnée, on ne fait que changer le type de traitement
                                  if (selectedTeeth.length === 0) {
                                    const form = document.getElementById('treatment-form') as HTMLFormElement;
                                    if (form) {
                                      (form.elements.namedItem('treatment_type') as HTMLInputElement).value = treatment.name;
                                    }
                                  }
                                } else if (selectedTeeth.length === 0) {
                                  // Si c'est un traitement mono-dent et qu'aucune dent n'est sélectionnée
                                  toast({
                                    variant: 'default',
                                    title: 'Sélectionnez une dent',
                                    description: 'Veuillez sélectionner une dent pour ce traitement',
                                  });
                                } else {
                                  // Si des dents sont sélectionnées, on applique le traitement
                                  const form = document.getElementById('treatment-form') as HTMLFormElement;
                                  if (form) {
                                    (form.elements.namedItem('treatment_type') as HTMLInputElement).value = treatment.name;
                                  }
                                }
                              }}
                            >
                              {treatment.name}
                            </Button>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="treatment_type">Type de traitement</Label>
                      <Input 
                        id="treatment_type" 
                        name="treatment_type" 
                        defaultValue={editingTreatment?.treatment_type || ''}
                        required 
                      />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="treatment_date">Date</Label>
                      <Input 
                        id="treatment_date" 
                        name="treatment_date" 
                        type="date" 
                        defaultValue={editingTreatment?.treatment_date || new Date().toISOString().split('T')[0]}
                        required 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="price">Prix total (DH)</Label>
                      <Input 
                        id="price" 
                        name="price" 
                        type="number" 
                        step="0.01" 
                        min="0"
                        defaultValue={editingTreatment?.price || ''}
                        onChange={(e) => {
                          const price = parseFloat(e.target.value) || 0;
                          const paid = amountPaid;
                          const remaining = calculateRemaining(price, paid);
                          // Mettre à jour l'état si nécessaire
                        }}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="amount_paid">Montant payé (DH)</Label>
                      <Input 
                        id="amount_paid" 
                        name="amount_paid" 
                        type="number" 
                        step="0.01" 
                        min="0"
                        value={amountPaid}
                        onChange={(e) => {
                          const paid = parseFloat(e.target.value) || 0;
                          setAmountPaid(paid);
                        }}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Reste à payer (DH)</Label>
                      <div className="p-2 border rounded-md bg-gray-50">
                        {formatCurrency(calculateRemaining(
                          parseFloat((document.getElementById('price') as HTMLInputElement)?.value || '0') || 0,
                          amountPaid
                        ))}
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="status">Statut</Label>
                    <Select 
                      name="status" 
                      defaultValue={editingTreatment?.status || 'pending'}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionner un statut" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">En attente</SelectItem>
                        <SelectItem value="completed">Terminé</SelectItem>
                        <SelectItem value="paid">Payé</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="notes">Notes</Label>
                    <Textarea 
                      id="notes" 
                      name="notes" 
                      rows={3} 
                      defaultValue={editingTreatment?.notes || ''}
                    />
                  </div>
                  
                  <DialogFooter>
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => {
                        setShowAddTreatment(false);
                        setEditingTreatment(null);
                      }}
                    >
                      Annuler
                    </Button>
                    <Button type="submit">
                      {editingTreatment ? 'Mettre à jour' : 'Ajouter'}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>

            {/* Onglet Plan FDI */}
            <TabsContent value="fdi" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Plan de traitement FDI</CardTitle>
                  <CardDescription>Planification des soins dentaires</CardDescription>
                </CardHeader>
                <CardContent>
                  <FdiTreatment 
                    patientId={id!}
                    onDiagnosisUpdate={() => {
                      fetchDentalTreatments();
                      fetchMetrics();
                    }}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            {/* Onglet Rendez-vous */}
            <TabsContent value="appointments" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Historique des rendez-vous</CardTitle>
                  <CardDescription>Liste complète des consultations</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {patientAppointments.length > 0 ? patientAppointments.map((appointment) => (
                      <div
                        key={appointment.id}
                        className="flex items-center justify-between p-4 border rounded-lg"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium">
                              {new Date(appointment.date).toLocaleDateString('fr-FR')} à {appointment.time?.slice(0,5)}
                            </span>
                            <Badge variant="outline">{appointment.type}</Badge>
                          </div>
                          {appointment.notes && (
                            <p className="text-sm text-muted-foreground">{appointment.notes}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge
                            className={
                              ["completed"].includes(appointment.status) ? "bg-green-500" : "bg-blue-500"
                            }
                          >
                            {appointment.status}
                          </Badge>
                          <Dialog open={openEditApt && editingAppointment?.id === appointment.id} onOpenChange={(o) => { setOpenEditApt(o); if (!o) setEditingAppointment(null); }}>
                            <DialogTrigger asChild>
                              <Button variant="outline" size="sm" onClick={() => { setEditingAppointment(appointment); setOpenEditApt(true); }}>Modifier</Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-lg">
                              <DialogHeader>
                                <DialogTitle>Modifier le rendez-vous</DialogTitle>
                                <DialogDescription>Mettez à jour les informations du rendez-vous.</DialogDescription>
                              </DialogHeader>
                              <form onSubmit={handleUpdateAppointment} className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                  <div className="space-y-2">
                                    <Label htmlFor="date">Date</Label>
                                    <Input id="date" name="date" type="date" defaultValue={appointment.date} required />
                                  </div>
                                  <div className="space-y-2">
                                    <Label htmlFor="time">Heure</Label>
                                    <Input id="time" name="time" type="time" defaultValue={appointment.time?.slice(0,5)} required />
                                  </div>
                                </div>
                                <div className="space-y-2">
                                  <Label htmlFor="type">Type de soin</Label>
                                  <Input id="type" name="type" defaultValue={appointment.type} required />
                                </div>
                                <div className="space-y-2">
                                  <Label htmlFor="status">Statut</Label>
                                  <Select name="status" defaultValue={appointment.status}>
                                    <SelectTrigger>
                                      <SelectValue placeholder="Sélectionner..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="scheduled">Programmé</SelectItem>
                                      <SelectItem value="confirmed">Confirmé</SelectItem>
                                      <SelectItem value="completed">Terminé</SelectItem>
                                      <SelectItem value="cancelled">Annulé</SelectItem>
                                      <SelectItem value="no-show">Absent</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="space-y-2">
                                  <Label htmlFor="notes">Notes</Label>
                                  <Textarea id="notes" name="notes" defaultValue={appointment.notes ?? ''} />
                                </div>
                                <div className="flex justify-end gap-3">
                                  <Button type="button" variant="outline" onClick={() => { setOpenEditApt(false); setEditingAppointment(null); }}>Annuler</Button>
                                  <Button type="submit">Enregistrer</Button>
                                </div>
                              </form>
                            </DialogContent>
                          </Dialog>
                        </div>
                      </div>
                    )) : (
                      <div className="text-center py-8 text-muted-foreground">Aucun rendez-vous enregistré</div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Onglet Paiements */}
            <TabsContent value="payments" className="space-y-4">
              <PatientPayments patientId={id!} />
            </TabsContent>

            {/* Onglet Documents */}
            <TabsContent value="documents" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Documents médicaux</CardTitle>
                  <CardDescription>Ordonnances, résultats, certificats</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="mb-4">
                    <Dialog open={openNewDoc} onOpenChange={setOpenNewDoc}>
                      <DialogTrigger asChild>
                        <Button>Ajouter un document</Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Ajouter un document</DialogTitle>
                          <DialogDescription>Téléchargez un fichier et enregistrez-le dans le dossier du patient.</DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleAddDocument} className="space-y-4">
                          <div className="space-y-2">
                            <Label htmlFor="doc-file">Fichier</Label>
                            <Input id="doc-file" name="doc-file" type="file" required />
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label htmlFor="doc-name">Nom du document</Label>
                              <Input id="doc-name" name="doc-name" placeholder="Ex: Ordonnance..." />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="doc-type">Type</Label>
                              <Input id="doc-type" name="doc-type" placeholder="Ex: Ordonnance, Résultat..." />
                            </div>
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="doc-date">Date</Label>
                            <Input id="doc-date" name="doc-date" type="date" defaultValue={new Date().toISOString().split('T')[0]} />
                          </div>
                          <div className="flex justify-end gap-3">
                            <Button type="button" variant="outline" onClick={() => setOpenNewDoc(false)}>Annuler</Button>
                            <Button type="submit">Enregistrer</Button>
                          </div>
                        </form>
                      </DialogContent>
                    </Dialog>
                  </div>
                  <div className="space-y-4">
                    {patientDocuments.length > 0 ? patientDocuments.map((doc) => (
                      <div
                        key={doc.id}
                        className="flex items-center justify-between p-4 border rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <FileText className="h-5 w-5 text-muted-foreground" />
                          <div>
                            <p className="font-medium">{doc.document_name}</p>
                            <p className="text-sm text-muted-foreground">
                              {(doc.document_type || 'Document')} - {new Date(doc.date).toLocaleDateString('fr-FR')}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button variant="ghost" size="icon" title="Télécharger" onClick={() => { /* open public URL if needed - left as placeholder */ }}>
                            <Download className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" title="Supprimer" onClick={() => handleDeleteDocument(doc as any)}>
                            <X className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    )) : (
                      <div className="text-center py-8 text-muted-foreground">Aucun document enregistré</div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Onglet Imagerie */}
            <TabsContent value="imaging" className="space-y-4">
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <div>
                      <CardTitle>Traitements dentaires</CardTitle>
                      <CardDescription>Liste des traitements effectués</CardDescription>
                    </div>
                    <Button onClick={() => {
                      setEditingTreatment(null);
                      setSelectedTeeth([]);
                      setShowAddTreatment(true);
                    }}>
                      <Plus className="h-4 w-4 mr-2" />
                      Nouveau traitement
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="mb-2">
                    <h4 className="font-medium">Télécharger une image</h4>
                  </div>
                  <form onSubmit={handleUploadImage} className="space-y-4">
                    <div>
                      <Label>Type d'examen</Label>
                      <Input placeholder="Ex: Radiographie thorax" />
                    </div>
                    <div>
                      <Label>Date de l'examen</Label>
                      <Input type="date" />
                    </div>
                    <div>
                      <Label>Fichier image</Label>
                      <Input type="file" accept="image/*" />
                    </div>
                    <div>
                      <Label>Notes</Label>
                      <Textarea placeholder="Notes sur l'examen..." />
                    </div>
                    <Button type="submit" className="w-full">
                      Télécharger l'image
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>

            
          </Tabs>
            
          {/* Boîte de dialogue de confirmation de suppression */}
          <Dialog open={openDeletePayment} onOpenChange={setOpenDeletePayment}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Supprimer le paiement</DialogTitle>
                <DialogDescription>
                  Êtes-vous sûr de vouloir supprimer ce paiement ? Cette action est irréversible.
                </DialogDescription>
              </DialogHeader>
              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={() => setOpenDeletePayment(false)}>
                  Annuler
                </Button>
                <Button 
                  variant="destructive" 
                  onClick={async () => {
                    if (!deletingPaymentId) return;
                    try {
                      const { error } = await supabase
                        .from('payments')
                        .delete()
                        .eq('id', deletingPaymentId);

                      if (error) throw error;

                      // Mettre à jour la liste des paiements
                      fetchPatientPayments();
                      
                      toast({
                        title: "Succès",
                        description: "Le paiement a été supprimé avec succès",
                      });
                    } catch (error) {
                      console.error("Erreur lors de la suppression du paiement:", error);
                      toast({
                        variant: "destructive",
                        title: "Erreur",
                        description: "Une erreur est survenue lors de la suppression du paiement",
                      });
                    } finally {
                      setDeletingPaymentId(null);
                      setOpenDeletePayment(false);
                    }
                  }}
                >
                  Supprimer
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      );
    }
