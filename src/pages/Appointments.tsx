import { useState, useEffect, useMemo } from "react";
import { Calendar as CalendarIcon, Clock, Plus, Filter, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { format, addDays, startOfWeek, addWeeks, formatISO, parseISO, isSameDay, isToday, isBefore, addHours } from 'date-fns';
import { fr } from 'date-fns/locale';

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
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [openNew, setOpenNew] = useState(false);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<{ date: Date; hour: number } | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  // Ouvrir le formulaire avec une date et une heure prédéfinies
  const handleTimeSlotClick = (date: Date, hour: number) => {
    setSelectedTimeSlot({ date, hour });
    setSelectedDate(date);
    setOpenNew(true);
  };

  // Générer les jours de la semaine
  const weekDays = useMemo(() => {
    const start = startOfWeek(currentDate, { weekStartsOn: 1 }); // Lundi comme premier jour de la semaine
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [currentDate]);

  // Heures de travail (de 8h à 20h)
  const workHours = useMemo(() => {
    return Array.from({ length: 13 }, (_, i) => 8 + i); // De 8h à 20h (13 créneaux)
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
    fetchPatients();
  }, []);

  const fetchAppointments = async () => {
    try {
      console.log("Début de la récupération des rendez-vous...");
      
      // D'abord, récupérer les rendez-vous sans la jointure
      const { data: appointmentsData, error: appointmentsError } = await supabase
        .from("appointments")
        .select('*')
        .order("date", { ascending: true });

      if (appointmentsError) {
        console.error("Erreur lors de la récupération des rendez-vous:", appointmentsError);
        throw appointmentsError;
      }

      console.log("Rendez-vous récupérés:", appointmentsData);

      // Ensuite, récupérer les informations des patients séparément
      const patientIds = [...new Set(appointmentsData?.map(apt => apt.patient_id) || [])];
      let patientsData: { [key: string]: any } = {};

      if (patientIds.length > 0) {
        const { data: patients, error: patientsError } = await supabase
          .from("patients")
          .select('id, first_name, last_name')
          .in('id', patientIds);

        if (patientsError) {
          console.error("Erreur lors de la récupération des patients:", patientsError);
          // On continue même s'il y a une erreur avec les patients
        } else if (patients) {
          // Créer un objet avec l'ID du patient comme clé pour un accès rapide
          patientsData = patients.reduce((acc, patient) => {
            acc[patient.id] = patient;
            return acc;
          }, {} as { [key: string]: any });
        }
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

  const fetchPatients = async () => {
    try {
      const { data, error } = await supabase
        .from("patients")
        .select("id, first_name, last_name")
        .order("first_name");

      if (error) throw error;
      setPatients(data || []);
    } catch (error) {
      console.error("Erreur:", error);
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
        ? `${selectedTimeSlot.hour.toString().padStart(2, '0')}:00`
        : formData.get("time") as string;
      
      const date = selectedTimeSlot 
        ? format(selectedTimeSlot.date, 'yyyy-MM-dd')
        : formData.get("date") as string;

      const { error } = await supabase.from("appointments").insert({
        patient_id: formData.get("patient") as string,
        date: date,
        time: time,
        type: formData.get("treatment") as string,
        status: "scheduled",
        notes: formData.get("notes") as string,
      });

      if (error) throw error;

      toast({
        title: "Rendez-vous créé",
        description: "Le nouveau rendez-vous a été ajouté avec succès.",
      });
      setOpenNew(false);
      setSelectedTimeSlot(null);
      fetchAppointments();
    } catch (error) {
      console.error("Erreur:", error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible de créer le rendez-vous",
      });
    }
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
              </DialogHeader>
              <form onSubmit={handleSubmitNew} className="space-y-4">
                {selectedTimeSlot && (
                  <div className="bg-blue-50 p-3 rounded-md mb-4">
                    <p className="text-sm text-blue-800">
                      Création d'un rendez-vous le {format(selectedTimeSlot.date, 'EEEE d MMMM yyyy', { locale: fr })}
                      à {selectedTimeSlot.hour}h00
                    </p>
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="patient">Patient</Label>
                  <Select name="patient" required>
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner un patient" />
                    </SelectTrigger>
                    <SelectContent>
                      {patients.map((patient) => (
                        <SelectItem key={patient.id} value={patient.id}>
                          {patient.first_name} {patient.last_name}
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
                      defaultValue={selectedTimeSlot ? `${selectedTimeSlot.hour.toString().padStart(2, '0')}:00` : ''}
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
              {weekDays.map((date) => (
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
              ))}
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
            <div className="text-center py-12">
              <p className="text-muted-foreground">Chargement...</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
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
                  {workHours.map((hour, hourIndex) => {
                    const timeSlot = `${hour.toString().padStart(2, '0')}:00`;
                    
                    return (
                      <div key={hour} className="grid grid-cols-8">
                        <div className="p-2 border-r border-border text-sm text-muted-foreground flex items-center justify-end pr-4">
                          {timeSlot}
                        </div>
                        
                        {weekDays.map((day, dayIndex) => {
                          const dayAppointments = getAppointmentsForDay(day).filter(apt => {
                            const [aptHour] = apt.time.split(':');
                            return parseInt(aptHour) === hour;
                          });

                          return (
                            <div 
                              key={dayIndex} 
                              className={cn(
                                "p-1 border-r border-border min-h-16 cursor-pointer hover:bg-accent/10 transition-colors",
                                isToday(day) && "bg-primary/5",
                                isSameDay(day, selectedDate) && "bg-accent/20"
                              )}
                              onClick={() => handleTimeSlotClick(day, hour)}
                            >
                              {dayAppointments.map((appointment) => (
                                <div
                                  key={appointment.id}
                                  className={cn(
                                    "p-2 mb-1 rounded text-xs cursor-pointer",
                                    statusConfig[appointment.status]?.className,
                                    "truncate"
                                  )}
                                  title={`${appointment.time} - ${appointment.patients?.first_name} ${appointment.patients?.last_name} - ${appointment.type}`}
                                >
                                  <div className="font-medium truncate">
                                    {appointment.patients?.first_name} {appointment.patients?.last_name?.charAt(0)}.
                                  </div>
                                  <div className="text-xs opacity-80 truncate">
                                    {appointment.type}
                                  </div>
                                </div>
                              ))}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}