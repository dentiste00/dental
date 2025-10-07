import React, { useState, useEffect, FormEvent } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Select, 
  SelectContent, 
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue 
} from "@/components/ui/select";
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { 
  Calendar, 
  Clock, 
  CreditCard, 
  Download, 
  Edit, 
  FileText, 
  Plus, 
  Trash2, 
  Upload, 
  X 
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { createClient } from '@supabase/supabase-js';
import { supabase } from "@/lib/supabase/client";
import { 
  Tooltip, 
  TooltipContent, 
  TooltipProvider, 
  TooltipTrigger 
} from "@/components/ui/tooltip";
} from "@/components/ui/tooltip";
import { 
  Info, 
  Mail, 
  Phone, 
  Calendar, 
  MapPin, 
  CreditCard, 
  Trash2, 
  X, 
  Download, 
  FileText, 
  Upload 
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { DentalChart3D } from "@/components/dental/DentalChart3D";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { createClient } from '@supabase/supabase-js';
import { supabase } from "@/lib/supabase/client";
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

interface Insurance {
  provider: string;
  policy_number: string;
  coverage_percentage: number | null;
}

interface PatientData {
  id: string;
  first_name: string;
  last_name: string;
  email?: string | null;
  phone?: string | null;
  cin?: string | null;
  date_of_birth?: string | null;
  address?: string | null;
  blood_type?: string | null;
  allergies?: string | null;
  medical_history?: string | null;
  emergency_contact?: string | null;
  emergency_phone?: string | null;
  insurance?: Insurance[];
  created_at: string;
  updated_at: string;
}

interface Payment {
  id: string;
  amount: number;
  status: string;
  payment_date: string;
  total_amount: number;
  paid_amount: number;
  method: string;
  date: string;
  notes?: string;
  // Ajoutez d'autres champs nécessaires
}

interface Appointment {
  id: string;
  date: string;
  status: string;
  time: string;
  type: string;
  notes?: string;
  // Ajoutez d'autres champs nécessaires
}

interface Treatment {
  id: string;
  type: string;
  treatment_type: string;
  treatment_date: string;
  tooth_number?: string;
  notes?: string;
  status: string;
}

export default function PatientProfile() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  // États principaux
  const [patientData, setPatientData] = useState<PatientData | null>(null);
  const [loading, setLoading] = useState(true);
  
  // États pour les dialogues
  const [openEditProfile, setOpenEditProfile] = useState(false);
  const [openNewPayment, setOpenNewPayment] = useState(false);
  const [openEditPayment, setOpenEditPayment] = useState(false);
  const [openDeletePayment, setOpenDeletePayment] = useState(false);
  
  // États pour les données
  const [patientPayments, setPatientPayments] = useState<Payment[]>([]);
  const [patientAppointments, setPatientAppointments] = useState<Appointment[]>([]);
  const [dentalTreatments, setDentalTreatments] = useState<Treatment[]>([]);
  const [metrics, setMetrics] = useState({
    totalAppointments: 0,
    completedAppointments: 0,
    totalPayments: 0,
    totalAmount: 0,
  });
  
  // États pour les formulaires
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null);
  const [deletingPaymentId, setDeletingPaymentId] = useState<string | null>(null);
      // États pour les dialogues
  const [openNewAppointment, setOpenNewAppointment] = useState(false);
  const [openEditPay, setOpenEditPay] = useState(false);
  const [openNewApt, setOpenNewApt] = useState(false);
  const [openEditApt, setOpenEditApt] = useState(false);
  const [openNewDoc, setOpenNewDoc] = useState(false);
  const [openNewDocument, setOpenNewDocument] = useState(false);
  const [openUpload, setOpenUpload] = useState(false);
  
  // États pour les formulaires
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null);
  const [deletingPaymentId, setDeletingPaymentId] = useState<string | null>(null);
  
  // État pour le formulaire de nouveau rendez-vous
  const [newAppointment, setNewAppointment] = useState({
    appointment_date: new Date().toISOString().split('T')[0],
    appointment_time: '09:00',
    type: 'consultation',
    notes: ''
  });
  
  // État pour le formulaire de nouveau paiement
  const [newPayment, setNewPayment] = useState({
    amount: 0,
    payment_date: new Date().toISOString().split('T')[0],
    status: 'completed',
    notes: ''
  });
  
  // État pour le formulaire de nouveau traitement
  const [newTreatment, setNewTreatment] = useState({
    treatment_type: '',
    treatment_date: new Date().toISOString().split('T')[0],
    notes: '',
    status: 'planifié',
  });
  
  // Gestionnaires d'événements
  const handleSubmitTreatment = async (e: FormEvent) => {
    e.preventDefault();
    // Implémentez la logique de soumission du traitement
  };
  
    const handleSubmitNewPayment = async (e: FormEvent) => {
    e.preventDefault();
    if (!id) return;
    
    try {
      const { error } = await supabase
        .from('payments')
        .insert([
          { 
            patient_id: id,
            amount: newPayment.amount,
            payment_date: newPayment.payment_date,
            status: newPayment.status,
            notes: newPayment.notes
          }
        ]);

      if (error) throw error;

      // Réinitialiser le formulaire
      setNewPayment({
        amount: 0,
        payment_date: new Date().toISOString().split('T')[0],
        status: 'completed',
        notes: ''
      });

      // Rafraîchir la liste des paiements
      fetchPatientPayments();
      
      // Fermer le dialogue
      setOpenNewPayment(false);
      
      toast({
        title: 'Succès',
        description: 'Paiement ajouté avec succès',
      });
    } catch (error) {
      console.error('Error adding payment:', error);
      toast({
        title: 'Erreur',
        description: 'Impossible d\'ajouter le paiement',
        variant: 'destructive',
      });
    }
  };

  const handleUpdatePayment = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingPayment) return;
    
    try {
      const { error } = await supabase
        .from('payments')
        .update({
          amount: editingPayment.amount,
          payment_date: editingPayment.payment_date,
          status: editingPayment.status,
          notes: editingPayment.notes
        })
        .eq('id', editingPayment.id);

      if (error) throw error;

      // Rafraîchir la liste des paiements
      fetchPatientPayments();
      
      // Fermer le dialogue
      setOpenEditPayment(false);
      setEditingPayment(null);
      
      toast({
        title: 'Succès',
        description: 'Paiement mis à jour avec succès',
      });
    } catch (error) {
      console.error('Error updating payment:', error);
      toast({
        title: 'Erreur',
        description: 'Impossible de mettre à jour le paiement',
        variant: 'destructive',
      });
    }
  };
  
    const handleDeleteTreatment = async (id: string) => {
    try {
      const { error } = await supabase
        .from('treatments')
        .delete()
        .eq('id', id);

      if (error) throw error;

      // Mettre à jour la liste des traitements
      setDentalTreatments(dentalTreatments.filter(t => t.id !== id));
      
      toast({
        title: 'Succès',
        description: 'Traitement supprimé avec succès',
      });
    } catch (error) {
      console.error('Error deleting treatment:', error);
      toast({
        title: 'Erreur',
        description: 'Impossible de supprimer le traitement',
        variant: 'destructive',
      });
    }
  };

      // Fonction utilitaire pour obtenir les initiales d'un nom
  const getInitials = (firstName?: string, lastName?: string) => {
    return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase();
  };
  
  // Fonction pour gérer la soumission d'un nouveau rendez-vous
  const handleSubmitNewAppointment = async (e: FormEvent) => {
    e.preventDefault();
    if (!id) return;
    
    try {
      const { error } = await supabase
        .from('appointments')
        .insert([
          { 
            patient_id: id,
            appointment_date: newAppointment.appointment_date,
            appointment_time: newAppointment.appointment_time,
            type: newAppointment.type,
            status: 'scheduled',
            notes: newAppointment.notes
          }
        ]);

      if (error) throw error;

      // Réinitialiser le formulaire
      setNewAppointment({
        appointment_date: new Date().toISOString().split('T')[0],
        appointment_time: '09:00',
        type: 'consultation',
        notes: ''
      });

      // Rafraîchir la liste des rendez-vous
      fetchPatientAppointments();
      
      // Fermer le dialogue
      setOpenNewApt(false);
      
      toast({
        title: 'Succès',
        description: 'Rendez-vous ajouté avec succès',
      });
    } catch (error) {
      console.error('Error adding appointment:', error);
      toast({
        title: 'Erreur',
        description: 'Impossible d\'ajouter le rendez-vous',
        variant: 'destructive',
      });
    }
  };
  
  // Fonction pour gérer la mise à jour d'un rendez-vous
  const handleUpdateAppointment = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingAppointment) return;
    
    try {
      const { error } = await supabase
        .from('appointments')
        .update({
          appointment_date: editingAppointment.appointment_date,
          appointment_time: editingAppointment.appointment_time,
          type: editingAppointment.type,
          notes: editingAppointment.notes,
          status: editingAppointment.status
        })
        .eq('id', editingAppointment.id);

      if (error) throw error;

      // Rafraîchir la liste des rendez-vous
      fetchPatientAppointments();
      
      // Fermer le dialogue
      setOpenEditApt(false);
      setEditingAppointment(null);
      
      toast({
        title: 'Succès',
        description: 'Rendez-vous mis à jour avec succès',
      });
    } catch (error) {
      console.error('Error updating appointment:', error);
      toast({
        title: 'Erreur',
        description: 'Impossible de mettre à jour le rendez-vous',
        variant: 'destructive',
      });
    }
  };

  const [newTreatment, setNewTreatment] = useState({
    treatment_type: '',
    treatment_date: new Date().toISOString().split('T')[0],
    notes: '',
    status: 'planifié',
  });
  
  const [newAppointment, setNewAppointment] = useState({
    appointment_date: new Date().toISOString().split('T')[0],
    appointment_time: '09:00',
    reason: '',
    status: 'planifié',
  });
  
  const [newPayment, setNewPayment] = useState({
    amount: 0,
    payment_date: new Date().toISOString().split('T')[0],
    payment_method: 'espèces',
    notes: '',
  });
  
  const [newDocument, setNewDocument] = useState({
    title: '',
    document_type: 'prescription',
    file: null as File | null,
  });
  
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);

  // Fonction pour formater la date en français
  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Non spécifié';
    return new Date(dateString).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  // Fonction pour calculer l'âge à partir de la date de naissance
  const calculateAge = (birthDate: string | null) => {
    if (!birthDate) return null;
    const today = new Date();
    const birthDateObj = new Date(birthDate);
    let age = today.getFullYear() - birthDateObj.getFullYear();
    const m = today.getMonth() - birthDateObj.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDateObj.getDate())) {
      age--;
    }
    return age;
  };

  // Fonction pour obtenir les initiales du patient
  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase();
  };

  // Fonction pour formater le montant en MAD
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
      minimumFractionDigits: 2
    }).format(amount);
  };

  // Fonction pour gérer la soumission du formulaire de profil
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !patientData) return;

    try {
      const formData = new FormData(e.target as HTMLFormElement);
      const updates: Partial<PatientData> = {
        first_name: formData.get('first_name') as string,
        last_name: formData.get('last_name') as string,
        email: formData.get('email') as string || null,
        phone: formData.get('phone') as string || null,
        cin: formData.get('cin') as string || null,
        date_of_birth: formData.get('date_of_birth') as string || null,
        address: formData.get('address') as string || null,
        blood_type: formData.get('blood_type') as string || null,
        allergies: formData.get('allergies') as string || null,
        medical_history: formData.get('medical_history') as string || null,
      };

      const { data, error } = await supabase
        .from('patients')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      setPatientData(data);
      setOpenEditProfile(false);
      
      toast({
        title: 'Succès',
        description: 'Profil mis à jour avec succès',
      });
    } catch (error) {
      console.error('Error updating profile:', error);
      toast({
        title: 'Erreur',
        description: 'Une erreur est survenue lors de la mise à jour du profil',
        variant: 'destructive',
      });
    }
  };

  // Fonction pour récupérer les données du patient
  const fetchPatientData = async () => {
    if (!id) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('patients')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;
      setPatientData(data);
    } catch (error) {
      console.error('Error fetching patient data:', error);
      toast({
        title: 'Erreur',
        description: 'Impossible de charger les données du patient',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  // Fonction pour récupérer les paiements du patient
  const fetchPatientPayments = async () => {
    if (!id) return;

    try {
      const { data, error } = await supabase
        .from('payments')
        .select('*')
        .eq('patient_id', id)
        .order('payment_date', { ascending: false });

      if (error) throw error;
      setPatientPayments(data || []);
    } catch (error) {
      console.error('Error fetching payments:', error);
      toast({
        title: 'Erreur',
        description: 'Impossible de charger les paiements',
        variant: 'destructive',
      });
    }
  };

  // Fonction pour récupérer les rendez-vous du patient
  const fetchPatientAppointments = async () => {
    if (!id) return;

    try {
      const { data, error } = await supabase
        .from('appointments')
        .select('*')
        .eq('patient_id', id)
        .order('appointment_date', { ascending: false });

      if (error) throw error;
      setPatientAppointments(data || []);
    } catch (error) {
      console.error('Error fetching appointments:', error);
      toast({
        title: 'Erreur',
        description: 'Impossible de charger les rendez-vous',
        variant: 'destructive',
      });
    }
  };

  // Fonction pour récupérer les traitements dentaires du patient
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
      console.error('Error fetching dental treatments:', error);
      toast({
        title: 'Erreur',
        description: 'Impossible de charger les traitements dentaires',
        variant: 'destructive',
      });
    }
  };

  // Fonction pour récupérer les métriques du patient
  const fetchMetrics = async () => {
    if (!id) return;

    try {
      // Récupérer le nombre total de rendez-vous
      const { count: totalAppointments } = await supabase
        .from('appointments')
        .select('*', { count: 'exact', head: true })
        .eq('patient_id', id);

      // Récupérer le nombre de rendez-vous terminés
      const { count: completedAppointments } = await supabase
        .from('appointments')
        .select('*', { count: 'exact', head: true })
        .eq('patient_id', id)
        .eq('status', 'completed');

      // Récupérer le total des paiements
      const { data: payments } = await supabase
        .from('payments')
        .select('amount')
        .eq('patient_id', id);

      const totalAmount = payments?.reduce((sum, payment) => sum + (payment.amount || 0), 0) || 0;

      setMetrics({
        totalAppointments: totalAppointments || 0,
        completedAppointments: completedAppointments || 0,
        totalPayments: payments?.length || 0,
        totalAmount,
      });
    } catch (error) {
      console.error('Error fetching metrics:', error);
      toast({
        title: 'Erreur',
        description: 'Impossible de charger les métriques',
        variant: 'destructive',
      });
    }
  };

  // Effet pour charger les données au montage du composant
  useEffect(() => {
    if (id) {
      fetchPatientData();
      fetchPatientPayments();
      fetchPatientAppointments();
      fetchDentalTreatments();
      fetchMetrics();
    }
  }, [id]);

  // Rendu conditionnel pendant le chargement
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Chargement des données du patient...</p>
        </div>
      </div>
    );
  }

  // Vérification si les données du patient sont chargées
  if (!patientData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-destructive">Patient non trouvé</h2>
          <p className="mt-2 text-muted-foreground">Le patient demandé n'existe pas ou vous n'avez pas les droits d'accès.</p>
          <Button 
            className="mt-4" 
            onClick={() => navigate('/patients')}
          >
            Retour à la liste des patients
          </Button>
        </div>
      </div>
    );
  }

  // ... (rest of the code remains the same)
                      <SelectValue placeholder="Sélectionner un groupe sanguin" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectLabel>Groupes sanguins</SelectLabel>
                        <SelectItem value="A+">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">A+</span>
                            <span className="text-muted-foreground text-xs">(Le plus courant au Maroc)</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="A-">A-</SelectItem>
                        <SelectItem value="B+">B+</SelectItem>
                        <SelectItem value="B-">B-</SelectItem>
                        <SelectItem value="AB+">
                          <div className="flex items-center gap-2">
                            <span>AB+</span>
                            <span className="text-muted-foreground text-xs">(Receveur universel)</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="AB-">AB-</SelectItem>
                        <SelectItem value="O+">
                          <div className="flex items-center gap-2">
                            <span>O+</span>
                            <span className="text-muted-foreground text-xs">(Donneur universel)</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="O-">
                          <div className="flex items-center gap-2">
                            <span>O-</span>
                            <span className="text-muted-foreground text-xs">(Donneur universel - rare)</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="">Inconnu</SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="allergies">Allergies</Label>
                  <Input id="allergies" name="allergies" defaultValue={patientData.allergies ?? ''} />
                </div>
{{ ... }}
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
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium">Assurance</h4>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button type="button" variant="ghost" size="icon" className="h-6 w-6">
                            <Info className="h-4 w-4 text-muted-foreground" />
                            <span className="sr-only">Information assurance</span>
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p>Si le patient est couvert par une assurance, sélectionnez la compagnie pour faciliter le suivi des remboursements.</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="insurance_provider">Compagnie d'assurance</Label>
                    <Select name="insurance_provider" defaultValue={patientData.insurance?.[0]?.provider ?? ''}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Sélectionner une compagnie" />
                      </SelectTrigger>
                      <SelectContent className="max-h-[300px] overflow-y-auto">
                        <SelectGroup>
                          <SelectLabel>Assurances marocaines</SelectLabel>
                          
                          <SelectLabel className="font-medium text-foreground">Sécurité Sociale</SelectLabel>
                          <SelectItem value="CNSS">CNSS</SelectItem>
                          <SelectItem value="CNOPS">CNOPS</SelectItem>
                          <SelectItem value="AMO">AMO (Assurance Maladie Obligatoire)</SelectItem>
                          
                          <SelectLabel className="font-medium text-foreground mt-2">Assureurs privés</SelectLabel>
                          <SelectItem value="Allianz Maroc">Allianz Maroc</SelectItem>
                          <SelectItem value="AXA Assurance Maroc">AXA Assurance Maroc</SelectItem>
                          <SelectItem value="Sanlam Maroc">Sanlam Maroc</SelectItem>
                          <SelectItem value="Atlanta Sanad">Atlanta Sanad</SelectItem>
                          <SelectItem value="Wafa Assurance">Wafa Assurance</SelectItem>
                          <SelectItem value="RMA (Royale Marocaine d'Assurance)">RMA Assurance</SelectItem>
                          <SelectItem value="Saham Assurance">Saham Assurance</SelectItem>
                          
                          <SelectLabel className="font-medium text-foreground mt-2">Mutuelles</SelectLabel>
                          <SelectItem value="MAMDA">MAMDA</SelectItem>
                          <SelectItem value="MCMA">MCMA (Mutuelle Centrale Marocaine d'Assurances)</SelectItem>
                          <SelectItem value="Mutuelle de Prévoyance Sociale">MPS - Mutuelle de Prévoyance Sociale</SelectItem>
                          <SelectItem value="MGPAP">MGPAP - Personnel des Administrations Publiques</SelectItem>
                          
                          <SelectLabel className="font-medium text-foreground mt-2">Secteur public</SelectLabel>
                          <SelectItem value="FOS">FOS - Fonds d'Œuvres Sociales</SelectItem>
                          <SelectItem value="MFAR">MFAR - Forces Armées Royales</SelectItem>
                          <SelectItem value="Police">Mutuelle de la Police</SelectItem>
                          <SelectItem value="Douanes">Mutuelle des Douanes</SelectItem>
                          <SelectItem value="Collectivités Locales">Mutuelle des Collectivités Locales</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      La sélection de l'assurance permet un meilleur suivi des dossiers de remboursement.
                    </p>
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
                if (loading) {
                  return <div>Chargement des données du patient...</div>;
                }

                if (!patientData) {
                  return <div>Patient non trouvé</div>;
                }

                const getInitials = (firstName: string, lastName: string) => {
                  return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase();
                };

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
