import { useState, useEffect, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Calendar as CalendarIcon, Clock, Plus, Filter, ChevronLeft, ChevronRight, UserPlus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { usePatients, useAddPatient, useDeletePatient } from "@/hooks/usePatients";
import { fetchJson } from "@/lib/api";
import { format, addDays, startOfWeek, addWeeks, formatISO, parseISO, isSameDay, isToday, isBefore, addHours } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Skeleton } from "@/components/ui/skeleton";

interface Appointment {
  id: string;
  date: string;
  time: string;
  patient_id: string;
  type: string;
  status: string;
  notes: string | null;
  patients: {
    first_name: string;
    last_name: string;
  };
  lateness_records?: Array<{ minutes: number; recorded_at: string }>;
}

interface Patient {
  id: string;
  first_name: string;
  last_name: string;
}

const statusConfig: { [key: string]: { label: string; className: string } } = {
  scheduled: { label: "Planifié", className: "bg-blue-500 text-white" },
  confirmed: { label: "Confirmé", className: "bg-primary text-primary-foreground" },
  completed: { label: "Terminé", className: "bg-success text-success-foreground" },
  cancelled: { label: "Annulé", className: "bg-destructive text-destructive-foreground" },
  'no-show': { label: "Non venu", className: "bg-gray-500 text-white" },
};

export function Appointments() {
  const queryClient = useQueryClient();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [openNew, setOpenNew] = useState(false);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<{ date: Date; time: string } | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [openEdit, setOpenEdit] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [openDelete, setOpenDelete] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Appointment | null>(null);
  const [deleting, setDeleting] = useState(false);
  
  // Utiliser les hooks partagés pour les patients
  const { data: patients = [], isLoading: patientsLoading } = usePatients();
  const addPatient = useAddPatient();
  const deletePatient = useDeletePatient();
  
  // États pour le formulaire d'ajout de patient
  const [showAddPatientForm, setShowAddPatientForm] = useState(false);
  const [newPatientForm, setNewPatientForm] = useState({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    address: '',
    phone: ''
  });
  const { toast } = useToast();

  // Ouvrir le formulaire avec une date et une heure prédéfinies
  const handleTimeSlotClick = (date: Date, time: string) => {
    setSelectedTimeSlot({ date, time });
    setSelectedDate(date);
    setOpenNew(true);
  };

  // Générer les jours de la semaine
  const weekDays = useMemo(() => {
    const start = startOfWeek(currentDate, { weekStartsOn: 1 }); // Lundi comme premier jour de la semaine
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [currentDate]);

  // Créneaux de travail (de 8h à 20h par quart d'heure)
  const timeSlots = useMemo(() => {
    const slots: string[] = [];
    for (let hour = 8; hour <= 20; hour++) {
      for (const minutes of [0, 15, 30, 45]) {
        if (hour === 20 && minutes > 0) continue; // Pas de créneau après 20h
        slots.push(`${hour.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`);
      }
    }
    return slots;
  }, []);

  // Filtrer les rendez-vous par jour
  const appointmentsByDay = useMemo(() => {
    return weekDays.map(day => ({
      date: day,
      appointments: appointments.filter(apt => {
        const aptDate = new Date(apt.date);
        return isSameDay(aptDate, day);
      })
    }));
  }, [appointments, weekDays]);

  // Aller à la semaine précédente
  const previousWeek = () => {
    setCurrentDate(prev => addWeeks(prev, -1));
  };

  // Aller à la semaine suivante
  const nextWeek = () => {
    setCurrentDate(prev => addWeeks(prev, 1));
  };

  // Aller à aujourd'hui
  const goToToday = () => {
    setCurrentDate(new Date());
    setSelectedDate(new Date());
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    try {
      console.log("Début de la récupération des rendez-vous...");
      
      // Récupérer les rendez-vous depuis l'API backend
      const appointmentsData = await fetchJson<Appointment[]>(`/api/appointments`);
      console.log("Rendez-vous récupérés:", appointmentsData);

      // Ensuite, récupérer les informations des patients séparément
      const patientIds = [...new Set(appointmentsData?.map(apt => apt.patient_id) || [])];
      let patientsData: { [key: string]: any } = {};

      if (patientIds.length > 0) {
        const patients = await fetchJson<{ id: string; first_name: string; last_name: string }[]>(`/api/patients`);
        // Filtrer sur les IDs présents si la liste est grande
        const filtered = patients.filter(p => patientIds.includes(p.id));
        patientsData = filtered.reduce((acc, patient) => {
          acc[patient.id] = patient;
          return acc;
        }, {} as { [key: string]: any });
      }

      // Fusionner les données des rendez-vous avec les données des patients
      const appointmentsWithPatients = (appointmentsData || []).map(apt => ({
        ...apt,
        patients: patientsData[apt.patient_id] || { first_name: 'Inconnu', last_name: '' }
      }));

      console.log("Rendez-vous avec données patient:", appointmentsWithPatients);
      setAppointments(appointmentsWithPatients);
    } catch (error) {
      console.error("Erreur lors de la récupération des rendez-vous:", error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible de charger les rendez-vous. Voir la console pour plus de détails.",
      });
    } finally {
      setLoading(false);
    }
  };

  // Lateness handling (5..120 min)
  const latenessOptions = useMemo(() => Array.from({ length: 24 }, (_, i) => (i + 1) * 5), []);
  const handleAddLateness = async (appointmentId: string, minutesStr: string) => {
    const minutes = Number(minutesStr);
    if (!minutes || Number.isNaN(minutes)) return;
    try {
      await fetchJson(`/api/appointments/${appointmentId}/lateness`, {
        method: 'POST',
        body: JSON.stringify({ minutes })
      });
      toast({ title: 'Retard enregistré', description: `${minutes} minutes` });
      await fetchAppointments();
      queryClient.invalidateQueries({ queryKey: ['todaysAppointments'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
    } catch (e) {
      toast({ variant: 'destructive', title: 'Erreur', description: "Impossible d'enregistrer le retard" });
    }
  };

  // Fonction pour ajouter un nouveau patient
  const handleAddNewPatient = async () => {
    if (!newPatientForm.first_name || !newPatientForm.last_name) {
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Le prénom et le nom sont obligatoires"
      });
      return;
    }

    try {
      const newPatient = await addPatient.mutateAsync(newPatientForm);
      setShowAddPatientForm(false);
      setNewPatientForm({
        first_name: '',
        last_name: '',
        date_of_birth: '',
        address: '',
        phone: ''
      });
      toast({
        title: "✅ Patient ajouté",
        description: "Le nouveau patient a été ajouté avec succès.",
      });
    } catch (error) {
      console.error('Erreur lors de l\'ajout du patient:', error);
      toast({
        variant: "destructive",
        title: "❌ Erreur",
        description: "Erreur lors de l'ajout du patient"
      });
    }
  };

  // Fonction pour supprimer un patient
  const handleDeletePatient = async (patientId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce patient ?')) {
      return;
    }

    try {
      await deletePatient.mutateAsync(patientId);
      toast({
        title: "✅ Patient supprimé",
        description: "Le patient a été supprimé avec succès.",
      });
    } catch (error) {
      console.error('Erreur lors de la suppression du patient:', error);
      toast({
        variant: "destructive",
        title: "❌ Erreur",
        description: "Erreur lors de la suppression du patient"
      });
    }
  };

  // Remplacer la ligne ci-dessus par une fonction qui filtre correctement les rendez-vous par jour
  const getAppointmentsForDay = (day: Date) => {
    return appointments.filter(apt => {
      const aptDate = new Date(apt.date);
      return isSameDay(aptDate, day);
    });
  };

  const handleSubmitNew = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    try {
      // Utiliser l'heure sélectionnée si disponible, sinon utiliser le formulaire
      const time = selectedTimeSlot 
        ? selectedTimeSlot.time
        : (formData.get("time") as string);
      
      const date = selectedTimeSlot 
        ? format(selectedTimeSlot.date, 'yyyy-MM-dd')
        : (formData.get("date") as string);

      await fetchJson(`/api/appointments`, {
        method: 'POST',
        body: JSON.stringify({
          patient_id: formData.get("patient"),
          date,
          time,
          type: formData.get("treatment"),
          status: "scheduled",
          notes: formData.get("notes"),
        })
      });

      toast({
        title: "Rendez-vous créé",
        description: "Le nouveau rendez-vous a été ajouté avec succès.",
      });
      setOpenNew(false);
      setSelectedTimeSlot(null);
      fetchAppointments();
      // Invalider le cache du tableau de bord pour voir l'action immédiatement
      queryClient.invalidateQueries({ queryKey: ['todayTasks'] });
      queryClient.invalidateQueries({ queryKey: ['todaysAppointments'] });
      queryClient.invalidateQueries({ queryKey: ['recentActivities'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
    } catch (error) {
      console.error("Erreur:", error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible de créer le rendez-vous",
      });
    }
  };


  // Edit existing appointment
  const handleSubmitEdit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingAppointment) return;
    const formData = new FormData(e.currentTarget);
    try {
      await fetchJson(`/api/appointments/${editingAppointment.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          date: formData.get('date'),
          time: (formData.get('time') as string)?.slice(0, 5),
          type: formData.get('treatment'),
          status: formData.get('status'),
          notes: formData.get('notes'),
        })
      });
      toast({ title: 'Rendez-vous mis à jour' });
      setOpenEdit(false);
      setEditingAppointment(null);
      await fetchAppointments();
      queryClient.invalidateQueries({ queryKey: ['todaysAppointments'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
    } catch (error) {
      console.error('Erreur mise à jour RDV:', error);
      toast({ variant: 'destructive', title: 'Erreur', description: 'Mise à jour échouée' });
    }
  };

  // Delete an appointment
  const handleDeleteAppointment = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await fetchJson(`/api/appointments/${deleteTarget.id}`, { method: 'DELETE' });
      toast({ title: 'Rendez-vous supprimé' });
      await fetchAppointments();
      queryClient.invalidateQueries({ queryKey: ['todaysAppointments'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
    } catch (error) {
      console.error('Erreur suppression RDV:', error);
      toast({ variant: 'destructive', title: 'Erreur', description: 'Suppression échouée' });
    }
    setDeleting(false);
    setOpenDelete(false);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col space-y-4 md:space-y-0 md:flex-row md:justify-between md:items-center">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Emploi du temps</h1>
          <p className="text-muted-foreground">Gérez votre planning et vos consultations</p>
        </div>
        <div className="flex space-x-2">
          <Button variant="outline" size="sm" onClick={goToToday}>
            Aujourd'hui
          </Button>
          <Button variant="ghost" size="icon" onClick={previousWeek}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={nextWeek}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Dialog open={openNew} onOpenChange={setOpenNew}>
            <DialogTrigger asChild>
              <Button className="bg-primary hover:bg-primary/90">
                <Plus className="h-4 w-4 mr-2" />
                Nouveau RDV
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Nouveau rendez-vous</DialogTitle>
                <DialogDescription>Planifiez un nouveau rendez-vous pour un patient.</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmitNew} className="space-y-4">
                {selectedTimeSlot && (
                  <div className="bg-blue-50 p-3 rounded-md mb-4">
                    <p className="text-sm text-blue-800">
                      Création d'un rendez-vous le {format(selectedTimeSlot.date, 'EEEE d MMMM yyyy', { locale: fr })}
                      à {selectedTimeSlot.time.replace(':', 'h')}
                    </p>
                  </div>
                )}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="patient">Patient</Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setShowAddPatientForm(!showAddPatientForm)}
                      className="h-8"
                    >
                      <UserPlus className="h-4 w-4 mr-1" />
                      Nouveau
                    </Button>
                  </div>
                  
                  {showAddPatientForm && (
                    <div className="border rounded-lg p-4 space-y-3 bg-gray-50 mb-4">
                      <h3 className="font-medium text-gray-800">Ajouter un nouveau patient</h3>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label className="text-xs">Prénom *</Label>
                          <Input
                            placeholder="Prénom"
                            value={newPatientForm.first_name}
                            onChange={(e) => setNewPatientForm({...newPatientForm, first_name: e.target.value})}
                            className="h-9"
                          />
                        </div>
                        <div>
                          <Label className="text-xs">Nom *</Label>
                          <Input
                            placeholder="Nom"
                            value={newPatientForm.last_name}
                            onChange={(e) => setNewPatientForm({...newPatientForm, last_name: e.target.value})}
                            className="h-9"
                          />
                        </div>
                        <div>
                          <Label className="text-xs">Date de naissance</Label>
                          <Input
                            type="date"
                            value={newPatientForm.date_of_birth}
                            onChange={(e) => setNewPatientForm({...newPatientForm, date_of_birth: e.target.value})}
                            className="h-9"
                          />
                        </div>
                        <div>
                          <Label className="text-xs">Téléphone</Label>
                          <Input
                            placeholder="Téléphone"
                            value={newPatientForm.phone}
                            onChange={(e) => setNewPatientForm({...newPatientForm, phone: e.target.value})}
                            className="h-9"
                          />
                        </div>
                      </div>
                      <div>
                        <Label className="text-xs">Adresse</Label>
                        <Input
                          placeholder="Adresse complète"
                          value={newPatientForm.address}
                          onChange={(e) => setNewPatientForm({...newPatientForm, address: e.target.value})}
                          className="h-9"
                        />
                      </div>
                      <div className="flex gap-2 pt-2">
                        <Button
                          type="button"
                          onClick={handleAddNewPatient}
                          disabled={addPatient.isPending}
                          className="flex-1 h-9"
                        >
                          {addPatient.isPending ? 'Ajout...' : 'Ajouter'}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setShowAddPatientForm(false)}
                          className="h-9"
                        >
                          Annuler
                        </Button>
                      </div>
                    </div>
                  )}
                  
                  <Select name="patient" required>
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner un patient" />
                    </SelectTrigger>
                    <SelectContent>
                      {patients.map((patient) => (
                        <SelectItem key={patient.id} value={patient.id}>
                          <div className="flex items-center justify-between w-full">
                            <span>{patient.first_name} {patient.last_name}</span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeletePatient(patient.id);
                              }}
                              disabled={deletePatient.isPending}
                              className="h-6 w-6 p-0 text-red-500 hover:text-red-700 hover:bg-red-50 ml-2"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="date">Date</Label>
                    <Input 
                      id="date" 
                      name="date" 
                      type="date" 
                      required 
                      defaultValue={selectedTimeSlot ? format(selectedTimeSlot.date, 'yyyy-MM-dd') : ''} 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="time">Heure</Label>
                    <Input 
                      id="time" 
                      name="time" 
                      type="time" 
                      required 
                      step={900}
                      defaultValue={selectedTimeSlot ? selectedTimeSlot.time : ''}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="treatment">Type de soin</Label>
                  <Select name="treatment" required>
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

                <div className="flex justify-end space-x-3">
                  <Button type="button" variant="outline" onClick={() => setOpenNew(false)}>
                    Annuler
                  </Button>
                  <Button type="submit">Créer</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Calendar Navigation */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center space-x-4">
            <CalendarIcon className="h-5 w-5 text-primary" />
            <div className="flex space-x-2">
              {loading ? (
                Array.from({ length: 7 }).map((_, i) => (
                  <div key={i} className="h-[68px] w-[64px]">
                    <Skeleton className="h-full w-full rounded-md" />
                  </div>
                ))
              ) : (
                weekDays.map((date) => (
                  <Button
                    key={date.toISOString()}
                    variant={isSameDay(date, selectedDate) ? "default" : "outline"}
                    onClick={() => setSelectedDate(date)}
                    className="h-auto p-3 flex flex-col items-center"
                  >
                    <span className="text-xs font-medium">
                      {format(date, 'EEE', { locale: fr })}
                    </span>
                    <span className="text-lg font-bold">
                      {format(date, 'd')}
                    </span>
                    <span className="text-xs">
                      {new Date(date).toLocaleDateString('fr-FR', { month: 'short' })}
                    </span>
                  </Button>
                ))
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Appointments Timeline */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <CalendarIcon className="h-5 w-5 text-primary" />
            <span>
              {format(selectedDate, 'EEEE d MMMM yyyy', { locale: fr })}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="grid grid-cols-8 gap-0">
                  <div className="p-2 border-r border-border">
                    <Skeleton className="h-4 w-10 ml-auto" />
                  </div>
                  {Array.from({ length: 7 }).map((__, j) => (
                    <div key={j} className="p-2 border-r border-border">
                      <Skeleton className="h-12 w-full" />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              {getAppointmentsForDay(selectedDate).length === 0 && (
                <div className="mb-3 px-3 py-2 text-sm text-muted-foreground bg-muted/40 rounded border">
                  Aucun rendez-vous pour la journée sélectionnée.
                </div>
              )}
              <div className="min-w-max">
                {/* En-têtes des jours */}
                <div className="grid grid-cols-8 border-b border-border">
                  <div className="p-2 border-r border-border">Heure</div>
                  {weekDays.map((day, index) => (
                    <div 
                      key={index}
                      className={cn(
                        "p-2 text-center border-r border-border",
                        isToday(day) && "bg-primary/10 font-medium",
                        isSameDay(day, selectedDate) && "bg-accent/50"
                      )}
                      onClick={() => setSelectedDate(day)}
                    >
                      <div className="font-medium">
                        {format(day, 'EEE', { locale: fr })}
                      </div>
                      <div className={cn(
                        "mx-auto w-8 h-8 rounded-full flex items-center justify-center",
                        isToday(day) && "bg-primary text-primary-foreground"
                      )}>
                        {format(day, 'd')}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Lignes des heures */}
                <div className="divide-y divide-border">
                  {timeSlots.map((slot) => (
                    <div key={slot} className="grid grid-cols-8">
                      <div className="p-2 border-r border-border text-sm text-muted-foreground flex items-center justify-end pr-4">
                        {slot}
                      </div>

                      {weekDays.map((day, dayIndex) => {
                        const dayAppointments = getAppointmentsForDay(day).filter(apt => {
                          const aptSlot = (apt.time || '').slice(0, 5);
                          return aptSlot === slot;
                        });

                        return (
                          <div 
                            key={`${slot}-${dayIndex}`} 
                            className={cn(
                              "p-1 border-r border-border min-h-16 cursor-pointer hover:bg-accent/10 transition-colors",
                              isToday(day) && "bg-primary/5",
                              isSameDay(day, selectedDate) && "bg-accent/20"
                            )}
                            onClick={() => handleTimeSlotClick(day, slot)}
                          >
                            {dayAppointments.map((appointment) => {
                              const statusInfo = statusConfig[appointment.status] || statusConfig['scheduled'];
                              return (
                                <div
                                  key={appointment.id}
                                  className="group mb-2 flex flex-col rounded-lg border border-border bg-card/95 p-3 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
                                  title={`${appointment.time.slice(0,5)} - ${appointment.patients?.first_name} ${appointment.patients?.last_name} - ${appointment.type}`}
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="space-y-1">
                                      <p className="text-sm font-semibold text-foreground">
                                        {appointment.patients?.first_name} {appointment.patients?.last_name?.charAt(0)}.
                                      </p>
                                      <p className="text-xs text-muted-foreground">
                                        {appointment.type}
                                      </p>
                                    </div>
                                    <Badge className={cn("px-2 py-1 text-[11px] uppercase tracking-wide", statusInfo?.className)}>
                                      {statusInfo?.label || 'Planifié'}
                                    </Badge>
                                  </div>

                                  <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
                                    <span className="font-medium text-foreground">{appointment.time.slice(0, 5)} </span>
                                    {Array.isArray(appointment.lateness_records) && appointment.lateness_records.length > 0 && (
                                      <span className="rounded-md bg-amber-100 px-2 py-0.5 text-amber-800">
                                        Retard: {appointment.lateness_records[0].minutes} min
                                      </span>
                                    )}
                                  </div>

                                  <div className="mt-2">
                                    <Select onValueChange={(v) => handleAddLateness(appointment.id, v)}>
                                      <SelectTrigger className="h-8 w-full text-xs">
                                        <SelectValue placeholder="Enregistrer un retard (min)" />
                                      </SelectTrigger>
                                      <SelectContent className="max-h-64 text-xs">
                                        {latenessOptions.map((m) => (
                                          <SelectItem key={m} value={String(m)}>{m} minutes</SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                  </div>

                                  <div className="mt-3 flex gap-2">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="flex-1 text-xs"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setEditingAppointment(appointment);
                                        setOpenEdit(true);
                                      }}
                                    >
                                      Modifier
                                    </Button>
                                    <Button
                                      variant="destructive"
                                      size="sm"
                                      className="flex-1 text-xs"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setDeleteTarget(appointment);
                                        setOpenDelete(true);
                                      }}
                                    >
                                      Supprimer
                                    </Button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
      {/* Edit Appointment Dialog */}
      <Dialog open={openEdit} onOpenChange={(o) => { setOpenEdit(o); if (!o) setEditingAppointment(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Modifier le rendez-vous</DialogTitle>
            <DialogDescription>Mettez à jour les informations du rendez-vous.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitEdit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="date">Date</Label>
                <Input id="date" name="date" type="date" defaultValue={editingAppointment?.date} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="time">Heure</Label>
                <Input id="time" name="time" type="time" defaultValue={editingAppointment?.time?.slice(0,5)} required />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="treatment">Type de soin</Label>
              <Input id="treatment" name="treatment" defaultValue={editingAppointment?.type} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">Statut</Label>
              <Select name="status" defaultValue={editingAppointment?.status}>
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
              <Textarea id="notes" name="notes" defaultValue={editingAppointment?.notes ?? ''} />
            </div>
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => { setOpenEdit(false); setEditingAppointment(null); }}>Annuler</Button>
              <Button type="submit">Enregistrer</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Appointment Confirm */}
      <AlertDialog open={openDelete} onOpenChange={setOpenDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer le rendez-vous</AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr de vouloir supprimer ce rendez-vous ? Cette action est irréversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteAppointment} disabled={deleting}>
              {deleting ? 'Suppression...' : 'Supprimer'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}