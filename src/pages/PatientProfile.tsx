import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { DentalChart3D } from "@/components/dental/DentalChart3D";
import { FdiTreatment } from "@/components/fdi/FdiTreatment";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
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
  method: string | null;
  type: string;
  status: string;
}

interface PatientDocument {
  id: string;
  document_name: string;
  date: string;
  document_type: string | null;
}

export function PatientProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  console.log("PatientProfile - ID récupéré:", id);

  // États principaux
  const [loading, setLoading] = useState(true);
  const [patientData, setPatientData] = useState<PatientData | null>(null);
  const [dentalTreatments, setDentalTreatments] = useState<any[]>([]);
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
    
    // Map French status values to English database values
    const statusMapping: { [key: string]: string } = {
      "payé": "paid",
      "partiellement payé": "paid",
      "impayé": "pending"
    };
    
    const frenchStatus = formData.get("pstatus") as string;
    const dbStatus = statusMapping[frenchStatus] || "pending";
    
    try {
      const { error } = await supabase
        .from("payments")
        .update({
          total_amount: total,
          paid_amount: paid,
          type: "Traitement", // Valeur par défaut
          method: (formData.get("method") as string) || null,
          status: dbStatus,
          notes: "",
          date: formData.get("date") as string,
        })
        .eq("id", editingPayment.id)
        .eq("patient_id", id);
      if (error) throw error;
      toast({ title: "Paiement mis à jour", description: "Les informations ont été enregistrées." });
      setOpenEditPay(false);
      setEditingPayment(null);
      fetchPatientPayments();
      fetchMetrics();
    } catch (error) {
      console.error("Erreur lors de la mise à jour du paiement:", error);
      toast({ variant: "destructive", title: "Erreur", description: "Impossible de mettre à jour le paiement" });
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

  const handleDeleteTreatment = async (treatmentId: string) => {
    try {
      const { error } = await supabase
        .from("dental_treatments")
        .delete()
        .eq("id", treatmentId);
      if (error) throw error;
      toast({ title: "Traitement supprimé", description: "Le traitement a été retiré du dossier." });
      fetchDentalTreatments();
      fetchMetrics();
    } catch (error) {
      console.error(error);
      toast({ variant: "destructive", title: "Erreur", description: "Impossible de supprimer le traitement" });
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

  const fetchDentalTreatments = async () => {
    try {
      const { data, error } = await supabase
        .from("dental_treatments")
        .select("*")
        .eq("patient_id", id)
        .order("treatment_date", { ascending: false });

      if (error) throw error;
      setDentalTreatments(data || []);
    } catch (error) {
      console.error("Erreur:", error);
    }
  };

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

  const handleSubmitTreatment = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    const formData = new FormData(form);
    const date = formData.get("treatment_date") as string;
    const type = formData.get("treatment_type") as string;
    const tooth = Number((formData.get("tooth_number") as string) || 0);
    const session = (formData.get("session_number") as string) || "";
    const notesExtra = (formData.get("treatment_notes") as string) || "";
    const notes = session ? `Séance ${session}${notesExtra ? ` - ${notesExtra}` : ""}` : notesExtra;

    try {
      const { error } = await supabase.from("dental_treatments").insert({
        patient_id: id as string,
        treatment_type: type,
        tooth_number: isNaN(tooth) ? 0 : tooth,
        treatment_date: date || new Date().toISOString().split('T')[0],
        notes,
      });
      if (error) throw error;
      toast({ title: "Traitement ajouté", description: "Le traitement a été enregistré avec succès." });
      form.reset();
      fetchDentalTreatments();
      fetchMetrics();
    } catch (error) {
      console.error(error);
      toast({ variant: "destructive", title: "Erreur", description: "Impossible d'ajouter le traitement" });
    }
  };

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
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="medical">Médical</TabsTrigger>
          <TabsTrigger value="dental">Plan Dentaire</TabsTrigger>
          <TabsTrigger value="plan2d">Plan FDI</TabsTrigger>
          <TabsTrigger value="appointments">Rendez-vous</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="radiology">Imagerie</TabsTrigger>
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
                          <Badge
                            className={
                              payment.status === "paid" ? "bg-green-500" :
                              payment.status === "overdue" ? "bg-red-500" : "bg-blue-500"
                            }
                          >
                            {payment.status === "paid" ? "Payé" : payment.status === "overdue" ? "En retard" : "En attente"}
                          </Badge>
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
                            <Select name="pstatus" defaultValue={payment.status === "paid" ? "payé" : payment.status === "overdue" ? "impayé" : "impayé"} required>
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

        {/* Onglet Plan Dentaire */}
        <TabsContent value="dental" className="space-y-4">
          <DentalChart3D
            patientId={id!}
            treatments={dentalTreatments}
            onTreatmentAdded={fetchDentalTreatments}
          />
        </TabsContent>

        {/* Onglet Plan Dentaire FDI */}
        <TabsContent value="plan2d" className="space-y-4">
          <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
            <div className="container mx-auto py-8 px-4">
             

              {/* Le plan de traitement FDI est maintenant géré par le composant FdiTreatment */}
              <FdiTreatment 
                patientId={id!}
                onDiagnosisUpdate={() => {
                  fetchDentalTreatments();
                  fetchMetrics();
                }}
              />
            </div>
          </div>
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
          <Card>
            <CardHeader>
              <CardTitle>Fonctionnalité supprimée</CardTitle>
              <CardDescription>La gestion des paiements a été supprimée de cette application.</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">Cette fonctionnalité n'est plus disponible.</p>
            </CardContent>
          </Card>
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
                  <DialogContent className="max-w-lg">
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
        <TabsContent value="radiology" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Images radiologiques</CardTitle>
                <CardDescription>Radiographies, IRM, scanners</CardDescription>
              </div>
              <Dialog open={openUpload} onOpenChange={setOpenUpload}>
                <DialogTrigger asChild>
                  <Button>
                    <Upload className="h-4 w-4 mr-2" />
                    Télécharger
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Télécharger une image</DialogTitle>
                  </DialogHeader>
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
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {radioImages.map((image, index) => (
                  <div key={index} className="relative group">
                    <img
                      src={image}
                      alt={`Radiographie ${index + 1}`}
                      className="w-full h-64 object-cover rounded-lg border"
                    />
                    <Button
                      variant="destructive"
                      size="icon"
                      className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => handleRemoveImage(index)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
              {radioImages.length === 0 && (
                <div className="text-center py-12 text-muted-foreground">
                  <p>Aucune image radiologique disponible</p>
                </div>
              )}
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
