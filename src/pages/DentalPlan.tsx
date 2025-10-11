import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DentalPlanSelector } from "@/components/dental/DentalPlanSelector";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface PatientOption {
  id: string;
  first_name: string;
  last_name: string;
}

interface PlanItem {
  id: string;
  tooth_number: number;
  treatment_type: string;
  treatment_date: string;
  notes?: string | null;
}

export default function DentalPlan() {
  const [patients, setPatients] = useState<PatientOption[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<string | undefined>(undefined);
  const [planned, setPlanned] = useState<PlanItem[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from("patients")
        .select("id, first_name, last_name")
        .order("first_name");
      if (error) {
        toast({ variant: "destructive", title: "Erreur", description: "Impossible de charger les patients" });
      } else {
        setPatients(data || []);
      }
    })();
  }, []);

  const loadPlanned = async (patientId: string) => {
    try {
      const { data, error } = await supabase
        .from("dental_treatments")
        .select("id, tooth_number, treatment_type, treatment_date, notes")
        .eq("patient_id", patientId)
        .order("treatment_date", { ascending: false });
      if (error) throw error;
      setPlanned((data || []).filter((t) => (t.notes || "").startsWith("[PLAN]")) as PlanItem[]);
    } catch (err) {
      console.error(err);
      toast({ variant: "destructive", title: "Erreur", description: "Impossible de charger le plan" });
    }
  };

  const handlePatientChange = (val: string) => {
    setSelectedPatient(val);
    loadPlanned(val);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Plan dentaire</CardTitle>
          <CardDescription>Sélectionnez un patient et définissez/visualisez son plan de traitement dentaire</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="max-w-sm">
            <Select value={selectedPatient} onValueChange={handlePatientChange}>
              <SelectTrigger>
                <SelectValue placeholder="Choisir un patient" />
              </SelectTrigger>
              <SelectContent>
                {patients.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.first_name} {p.last_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {selectedPatient && (
        <DentalPlanSelector
          patientId={selectedPatient}
          planned={planned}
          onChanged={() => loadPlanned(selectedPatient)}
        />
      )}
    </div>
  );
}
