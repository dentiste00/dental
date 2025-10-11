import { useQuery } from "@tanstack/react-query";
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { format, parseISO, isToday } from "date-fns";
import { fr } from 'date-fns/locale';
import { supabase } from "@/integrations/supabase/client";

interface PatientData {
  id: string;
  first_name?: string;
  last_name?: string;
}

interface Appointment {
  id: string;
  patient_id: string;
  date: string;          // Format: YYYY-MM-DD
  time: string;          // Format: HH:MM:SS
  appointment_date: string; // Alias pour la rétrocompatibilité
  appointment_time: string; // Alias pour la rétrocompatibilité
  type: string;
  status: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  patients?: PatientData;
}

const fetchTodaysAppointments = async (): Promise<Appointment[]> => {
  try {
    // 1. Vérifier d'abord s'il y a des rendez-vous dans la base
    console.log('Vérification des rendez-vous dans la base de données...');
    
    // Récupérer tous les rendez-vous pour voir ce qu'il y a dans la base
    const { data: allAppointments, error: allError } = await supabase
      .from('appointments')
      .select('*')
      .limit(5);
      
    console.log('Tous les rendez-vous (5 premiers):', allAppointments);
    
    // Date d'aujourd'hui au format YYYY-MM-DD
    const today = new Date();
    const todayStr = format(today, 'yyyy-MM-dd');
    const now = new Date();
    
    console.log('Date du jour:', todayStr);
    console.log('Heure actuelle:', format(now, 'HH:mm'));
    
    // 2. Requête pour les rendez-vous d'aujourd'hui
    const { data: appointmentsData, error } = await supabase
      .from('appointments')
      .select(`
        id,
        patient_id,
        date,
        time,
        type,
        status,
        notes,
        created_at,
        updated_at,
        patients (
          id,
          first_name,
          last_name
        )
      `)
      .eq('date', todayStr)
      .in('status', ['scheduled', 'confirmed'])  // Inclure à la fois 'scheduled' et 'confirmed'
      .order('time', { ascending: true });
      
    console.log('Requête exécutée avec les paramètres:', {
      date: todayStr,
      status: ['scheduled', 'confirmed']
    });

    if (error) {
      console.error('Erreur lors de la récupération des rendez-vous:', error);
      throw error;
    }
    
    console.log('Rendez-vous récupérés pour aujourd\'hui:', appointmentsData);
    
    // Afficher les statuts disponibles dans les rendez-vous
    if (appointmentsData && appointmentsData.length > 0) {
      const statuses = [...new Set(appointmentsData.map(a => a.status))];
      console.log('Statuts des rendez-vous trouvés:', statuses);
    }
    
    // Si pas de rendez-vous, vérifier avec une requête plus large
    if (!appointmentsData || appointmentsData.length === 0) {
      console.log('Aucun rendez-vous trouvé pour aujourd\'hui. Vérification des rendez-vous à venir...');
      
      // Vérifier les 5 prochains jours
      const next5Days = new Date();
      next5Days.setDate(next5Days.getDate() + 5);
      const next5DaysStr = format(next5Days, 'yyyy-MM-dd');
      
      const { data: upcomingAppointments } = await supabase
        .from('appointments')
        .select(`
          *,
          patients (
            id,
            first_name,
            last_name
          )
        `)
        .gte('date', todayStr)
        .lte('date', next5DaysStr)
        .order('date', { ascending: true })
        .order('time', { ascending: true });
        
      console.log('Rendez-vous à venir (5 prochains jours):', upcomingAppointments);
      
      if (upcomingAppointments && upcomingAppointments.length > 0) {
        console.log('Prochains rendez-vous trouvés (mais pas pour aujourd\'hui):', 
          upcomingAppointments.map(a => ({
            date: a.date, 
            time: a.time,
            status: a.status,
            patient_id: a.patient_id,
            patient_name: a.patients ? `${a.patients.first_name} ${a.patients.last_name}` : 'Inconnu'
          }))
        );
      }
      
      return [];
    }

    // Mapper les données pour correspondre à l'interface Appointment
    const appointments = appointmentsData.map(appointment => {
      const timeString = appointment.time ? 
        new Date(`1970-01-01T${appointment.time}`).toLocaleTimeString('fr-FR', { 
          hour: '2-digit', 
          minute: '2-digit' 
        }) : '--:--';
      
      return {
        ...appointment,
        appointment_date: appointment.date,
        appointment_time: timeString,
      };
    });
    
    console.log('Rendez-vous formatés:', appointments);
    return appointments as Appointment[];
  } catch (error) {
    console.error('Error in fetchTodaysAppointments:', error);
    return [];
  }
};

export function TodaysAppointments() {
  const { data: appointments = [], isLoading, error, refetch } = useQuery({
    queryKey: ['todaysAppointments'],
    queryFn: fetchTodaysAppointments,
    refetchOnWindowFocus: true,
    refetchInterval: 300000, // Rafraîchir toutes les 5 minutes
    refetchIntervalInBackground: true,
  });

  // Rafraîchir les données au montage du composant
  React.useEffect(() => {
    refetch();
  }, [refetch]);

  if (isLoading) {
    return (
      <Card className="h-full flex flex-col">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">
            Rendez-vous aujourd'hui
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            {format(new Date(), "EEEE d MMMM yyyy", { locale: fr })}
          </p>
        </CardHeader>
        <CardContent className="flex-1 p-0">
          <div className="space-y-4 p-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-3 rounded-lg border">
                <div className="space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-3 bg-gray-100 rounded w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="h-full flex flex-col">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">
            Rendez-vous aujourd'hui
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            {format(new Date(), "EEEE d MMMM yyyy", { locale: fr })}
          </p>
        </CardHeader>
        <CardContent className="flex-1 flex items-center justify-center">
          <p className="text-sm text-muted-foreground text-center">
            Erreur lors du chargement des rendez-vous
          </p>
        </CardContent>
      </Card>
    );
  }

  // Vérifier les données des rendez-vous
  if (appointments && appointments.length > 0) {
    console.log('Données des rendez-vous à afficher:', {
      count: appointments.length,
      sample: appointments[0],
      patients: appointments.map(a => ({
        id: a.patient_id,
        name: a.patients ? `${a.patients.first_name} ${a.patients.last_name}` : 'Inconnu',
        time: a.appointment_time
      }))
    });
  }

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">
          Rendez-vous aujourd'hui
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          {format(new Date(), "EEEE d MMMM yyyy", { locale: fr })}
        </p>
      </CardHeader>
      <CardContent className="flex-1 p-0">
        <ScrollArea className="h-[300px] pr-4">
          <div className="space-y-4 p-4">
            {appointments.length > 0 ? (
              appointments.map((appointment) => {
                // Formater l'heure du rendez-vous
                const timeToUse = appointment.time || appointment.appointment_time || '';
                const timeString = timeToUse 
                  ? new Date(`1970-01-01T${timeToUse}`).toLocaleTimeString('fr-FR', { 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    })
                  : '--:--';
                
                // Récupérer le nom du patient
                let patientName = `Patient #${appointment.patient_id}`;
                if (appointment.patients) {
                  const firstName = appointment.patients.first_name || '';
                  const lastName = appointment.patients.last_name || '';
                  patientName = `${firstName} ${lastName}`.trim();
                }
                
                // Si le nom est vide, utiliser l'ID du patient
                if (!patientName) patientName = `Patient #${appointment.patient_id}`;
                
                return (
                  <div 
                    key={appointment.id}
                    className="flex items-start p-3 rounded-lg border hover:bg-accent/50 transition-colors"
                  >
                    <div className="flex-1">
                      <div className="flex justify-between items-start">
                        <h4 className="font-medium">{patientName || 'Patient inconnu'}</h4>
                        <span className="text-sm bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                          {timeString}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground capitalize">
                        {appointment.type?.toLowerCase() || 'Non spécifié'}
                      </p>
                    </div>
                    <span className={cn(
                      "text-xs px-2 py-1 rounded-full capitalize",
                      appointment.status === "confirmed" 
                        ? "bg-green-100 text-green-800" 
                        : appointment.status === "cancelled"
                        ? "bg-red-100 text-red-800"
                        : "bg-yellow-100 text-yellow-800"
                    )}>
                      {appointment.status === "confirmed" 
                        ? "Confirmé" 
                        : appointment.status === "cancelled"
                        ? "Annulé"
                        : "En attente"}
                    </span>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-6">
                <p className="text-sm text-muted-foreground">
                  Aucun rendez-vous prévu pour aujourd'hui
                </p>
              </div>
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}

function cn(...classes: string[]) {
  return classes.filter(Boolean).join(' ');
}
