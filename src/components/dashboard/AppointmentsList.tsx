import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, User } from "lucide-react";
import { cn } from "@/lib/utils";

interface Appointment {
  id: string;
  time: string;
  patient: string;
  treatment: string;
  status: "confirmed" | "pending" | "completed" | "absent";
}

const appointments: Appointment[] = [
  { id: "1", time: "09:00", patient: "Mme. Sarah Bennani", treatment: "Nettoyage", status: "confirmed" },
  { id: "2", time: "10:30", patient: "M. Ahmed Alami", treatment: "Extraction", status: "pending" },
  { id: "3", time: "14:00", patient: "Mlle. Fatima Idrissi", treatment: "Plombage", status: "confirmed" },
  { id: "4", time: "15:30", patient: "M. Youssef El Amrani", treatment: "Couronne", status: "completed" },
  { id: "5", time: "16:30", patient: "Mme. Laila Tazi", treatment: "Consultation", status: "absent" },
];

const statusConfig = {
  confirmed: { label: "Confirmé", className: "bg-primary text-primary-foreground" },
  pending: { label: "En attente", className: "bg-warning text-warning-foreground" },
  completed: { label: "Terminé", className: "bg-success text-success-foreground" },
  absent: { label: "Absent", className: "bg-destructive text-destructive-foreground" },
};

export function AppointmentsList() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Clock className="h-5 w-5 text-primary" />
          <span>Rendez-vous d'aujourd'hui</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {appointments.map((appointment) => (
          <div
            key={appointment.id}
            className="flex items-center justify-between p-4 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
          >
            <div className="flex items-center space-x-4">
              <div className="text-sm font-medium text-primary bg-primary-light px-3 py-1 rounded">
                {appointment.time}
              </div>
              <div className="flex items-center space-x-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="font-medium text-foreground">{appointment.patient}</p>
                  <p className="text-sm text-muted-foreground">{appointment.treatment}</p>
                </div>
              </div>
            </div>
            <Badge className={cn(statusConfig[appointment.status].className)}>
              {statusConfig[appointment.status].label}
            </Badge>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}