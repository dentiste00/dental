import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DentalPlanSelector } from "@/components/dental/DentalPlanSelector";
import { useToast } from "@/hooks/use-toast";
import { fetchJson } from "@/lib/api";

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
      try {
        const data = await fetchJson<PatientOption[]>(`/api/patients`);
        const list = (data || []).map(p => ({ id: p.id, first_name: p.first_name, last_name: p.last_name }));
        list.sort((a, b) => a.first_name.localeCompare(b.first_name));
        setPatients(list);
      } catch (e) {
        toast({ variant: "destructive", title: "Erreur", description: "Impossible de charger les patients" });
      }
    })();
  }, []);

  const loadPlanned = async (patientId: string) => {
    try {
      const data = await fetchJson<any[]>(`/api/treatments?patientId=${encodeURIComponent(patientId)}`);
      const filtered = (data || [])
        .map(t => ({
          id: t.id,
          tooth_number: t.tooth_number,
          treatment_type: t.treatment_type,
          treatment_date: t.treatment_date,
          notes: t.notes,
        }))
        .filter((t) => (t.notes || "").startsWith("[PLAN]"));
      filtered.sort((a, b) => (b.treatment_date || '').localeCompare(a.treatment_date || ''));
      setPlanned(filtered as PlanItem[]);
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
