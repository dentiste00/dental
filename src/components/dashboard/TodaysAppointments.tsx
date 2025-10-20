import { useQuery } from "@tanstack/react-query";
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { format } from "date-fns";
import { fr } from 'date-fns/locale';
import { fetchJson } from "@/lib/api";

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
  // Date locale du jour (éviter les décalages UTC)
  const todayStr = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .split('T')[0];

  // Récupérer les rendez-vous du jour via l'API backend
  const appointmentsData = await fetchJson<any[]>(`/api/appointments?date=${todayStr}`);

  if (!appointmentsData || appointmentsData.length === 0) return [];

  // Récupérer les patients pour enrichir les noms
  const patients = await fetchJson<Array<{ id: string; first_name?: string; last_name?: string }>>(`/api/patients`);
  const patientMap = new Map<string, { first_name?: string; last_name?: string }>();
  for (const p of patients || []) patientMap.set(p.id, { first_name: p.first_name, last_name: p.last_name });

  // Mapper les données pour correspondre à l'interface Appointment
  const appointments: Appointment[] = appointmentsData
    .filter((a) => ['scheduled', 'confirmed'].includes(String(a.status || ''))) // même filtre que l'ancienne version
    .sort((a, b) => (a.time || '').localeCompare(b.time || ''))
    .map((appointment) => {
      const timeString = appointment.time
        ? new Date(`1970-01-01T${appointment.time}`).toLocaleTimeString('fr-FR', {
            hour: '2-digit',
            minute: '2-digit',
          })
        : '--:--';

      const p = patientMap.get(appointment.patient_id || '');
      return {
        ...appointment,
        appointment_date: appointment.date,
        appointment_time: timeString,
        patients: p ? { id: appointment.patient_id, ...p } : undefined,
      } as Appointment;
    });

  return appointments;
};

export function TodaysAppointments() {
  const { data: appointments = [], isLoading, error, refetch } = useQuery({
    queryKey: ['todaysAppointments'],
    queryFn: fetchTodaysAppointments,
    refetchOnWindowFocus: true,
    staleTime: 0,
    refetchInterval: 15000, // 15s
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

  // Pas de logs verbeux en production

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
