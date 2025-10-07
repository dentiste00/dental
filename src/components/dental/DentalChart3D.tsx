import { useState, Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, PerspectiveCamera } from "@react-three/drei";
import { Tooth3D } from "./Tooth3D";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface DentalTreatment {
  id: string;
  tooth_number: number;
  treatment_type: string;
  treatment_date: string;
  notes?: string;
}

interface DentalChart3DProps {
  patientId: string;
  treatments: DentalTreatment[];
  onTreatmentAdded: () => void;
}

const treatmentTypes = [
  "Carie",
  "Plombage",
  "Couronne",
  "Extraction",
  "Canal",
  "Blanchiment",
  "Nettoyage",
  "Implant",
  "Inlay/Onlay",
  "Facette",
  "Bridge",
  "Orthodontie",
];

export function DentalChart3D({ patientId, treatments, onTreatmentAdded }: DentalChart3DProps) {
  const [selectedTooth, setSelectedTooth] = useState<number | null>(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [formData, setFormData] = useState({
    treatment_type: "",
    treatment_date: new Date().toISOString().split("T")[0],
    notes: "",
  });
  const [editingId, setEditingId] = useState<string | null>(null);
  const { toast } = useToast();

  const getToothTreatments = (toothNumber: number) => {
    return treatments.filter((t) => t.tooth_number === toothNumber);
  };

  const handleToothClick = (toothNumber: number) => {
    setSelectedTooth(toothNumber);
    setOpenDialog(true);
  };

  const handleAddTreatment = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedTooth || !formData.treatment_type) {
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Veuillez sélectionner un type de traitement",
      });
      return;
    }

    try {
      let error = null as any;
      if (editingId) {
        const res = await supabase
          .from("dental_treatments")
          .update({
            treatment_type: formData.treatment_type,
            treatment_date: formData.treatment_date,
            notes: formData.notes,
          })
          .eq("id", editingId)
          .eq("patient_id", patientId)
          .eq("tooth_number", selectedTooth);
        error = res.error;
      } else {
        const res = await supabase
          .from("dental_treatments")
          .insert({
            patient_id: patientId,
            tooth_number: selectedTooth,
            treatment_type: formData.treatment_type,
            treatment_date: formData.treatment_date,
            notes: formData.notes,
          });
        error = res.error;
      }

      if (error) throw error;

      toast({
        title: editingId ? "Traitement mis à jour" : "Traitement ajouté",
        description: `${editingId ? "Traitement mis à jour" : "Traitement ajouté"} pour la dent ${selectedTooth}`,
      });

      setOpenDialog(false);
      setFormData({
        treatment_type: "",
        treatment_date: new Date().toISOString().split("T")[0],
        notes: "",
      });
      setEditingId(null);
      onTreatmentAdded();
    } catch (error) {
      console.error("Erreur:", error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: editingId ? "Impossible de mettre à jour le traitement" : "Impossible d'ajouter le traitement",
      });
    }
  };

  const handleDeleteTreatment = async (id: string) => {
    try {
      const { error } = await supabase
        .from("dental_treatments")
        .delete()
        .eq("id", id)
        .eq("patient_id", patientId);
      if (error) throw error;
      toast({ title: "Traitement supprimé", description: "Le traitement a été retiré." });
      onTreatmentAdded();
    } catch (error) {
      console.error("Erreur:", error);
      toast({ variant: "destructive", title: "Erreur", description: "Impossible de supprimer le traitement" });
    }
  };

  const renderTeeth = () => {
    const teeth = [];
    const radius = 2.5; // Rayon de l'arc
    
    // Helper function to calculate arc position
    const getArcPosition = (index: number, total: number, isUpper: boolean): [number, number, number] => {
      const angleSpan = Math.PI * 0.85; // 85% d'un demi-cercle
      const startAngle = isUpper ? -angleSpan / 2 : angleSpan / 2;
      const angle = startAngle + (index / (total - 1)) * angleSpan * (isUpper ? 1 : -1);
      
      const x = Math.sin(angle) * radius;
      const z = Math.cos(angle) * radius * (isUpper ? 1 : -1);
      const y = 0;
      
      return [x, y, z];
    };

    // Upper jaw - Right side (1-8)
    for (let i = 1; i <= 8; i++) {
      const ts = getToothTreatments(i);
      const position = getArcPosition(8 - i, 16, true);
      teeth.push(
        <Tooth3D
          key={i}
          position={position}
          toothNumber={i}
          treatmentType={ts[0]?.treatment_type}
          treatments={ts.map(t => t.treatment_type)}
          onClick={() => handleToothClick(i)}
          isSelected={selectedTooth === i}
        />
      );
    }

    // Upper jaw - Left side (9-16)
    for (let i = 9; i <= 16; i++) {
      const ts = getToothTreatments(i);
      const position = getArcPosition(i - 1, 16, true);
      teeth.push(
        <Tooth3D
          key={i}
          position={position}
          toothNumber={i}
          treatmentType={ts[0]?.treatment_type}
          treatments={ts.map(t => t.treatment_type)}
          onClick={() => handleToothClick(i)}
          isSelected={selectedTooth === i}
        />
      );
    }

    // Lower jaw - Right side (17-24)
    for (let i = 17; i <= 24; i++) {
      const ts = getToothTreatments(i);
      const position = getArcPosition(24 - i, 16, false);
      teeth.push(
        <Tooth3D
          key={i}
          position={position}
          toothNumber={i}
          treatmentType={ts[0]?.treatment_type}
          treatments={ts.map(t => t.treatment_type)}
          onClick={() => handleToothClick(i)}
          isSelected={selectedTooth === i}
        />
      );
    }

    // Lower jaw - Left side (25-32)
    for (let i = 25; i <= 32; i++) {
      const ts = getToothTreatments(i);
      const position = getArcPosition(i - 17, 16, false);
      teeth.push(
        <Tooth3D
          key={i}
          position={position}
          toothNumber={i}
          treatmentType={ts[0]?.treatment_type}
          treatments={ts.map(t => t.treatment_type)}
          onClick={() => handleToothClick(i)}
          isSelected={selectedTooth === i}
        />
      );
    }

    return teeth;
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Plan Dentaire 3D</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[600px] bg-gradient-to-b from-background to-muted rounded-lg">
            <Canvas shadows>
              <Suspense fallback={null}>
                <PerspectiveCamera makeDefault position={[0, 8, 0]} rotation={[-Math.PI / 2, 0, 0]} />
                <ambientLight intensity={0.5} />
                <directionalLight 
                  position={[0, 10, 0]} 
                  intensity={1.5} 
                  castShadow
                  shadow-mapSize-width={2048}
                  shadow-mapSize-height={2048}
                />
                <directionalLight position={[5, 5, 5]} intensity={0.3} />
                <directionalLight position={[-5, 5, -5]} intensity={0.3} />
                <pointLight position={[0, 5, 3]} intensity={0.4} />
                <pointLight position={[0, 5, -3]} intensity={0.4} />
                
                {/* Upper gum (arc shape) */}
                <mesh position={[0, 0, 2.5]} rotation={[0, 0, 0]} receiveShadow>
                  <torusGeometry args={[2.5, 0.4, 16, 32, Math.PI * 0.9]} />
                  <meshStandardMaterial color="#f4a5ae" roughness={0.7} />
                </mesh>
                
                {/* Lower gum (arc shape) */}
                <mesh position={[0, 0, -2.5]} rotation={[0, Math.PI, 0]} receiveShadow>
                  <torusGeometry args={[2.5, 0.4, 16, 32, Math.PI * 0.9]} />
                  <meshStandardMaterial color="#f4a5ae" roughness={0.7} />
                </mesh>
                
                {/* Mouth cavity background */}
                <mesh position={[0, -0.5, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                  <planeGeometry args={[8, 8]} />
                  <meshStandardMaterial color="#d88894" roughness={0.9} />
                </mesh>
                
                {renderTeeth()}
                <OrbitControls 
                  enableZoom={true}
                  enablePan={true}
                  minDistance={5}
                  maxDistance={15}
                  target={[0, 0, 0]}
                  maxPolarAngle={Math.PI / 2}
                  minPolarAngle={0}
                />
              </Suspense>
            </Canvas>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Légende des traitements</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {treatmentTypes.map((type) => (
              <div key={type} className="flex items-center gap-2">
                <div
                  className="w-6 h-6 rounded border-2"
                  style={{
                    backgroundColor:
                      type === "Carie" ? "#ff6b6b" :
                      type === "Plombage" ? "#4dabf7" :
                      type === "Couronne" ? "#ffd43b" :
                      type === "Extraction" ? "#495057" :
                      type === "Canal" ? "#fa5252" :
                      type === "Blanchiment" ? "#e3fafc" :
                      type === "Nettoyage" ? "#51cf66" :
                      type === "Implant" ? "#748ffc" :
                      type === "Inlay/Onlay" ? "#c0eb75" :
                      type === "Facette" ? "#ffe8cc" :
                      type === "Bridge" ? "#a9e34b" :
                      type === "Orthodontie" ? "#b197fc" :
                      "#ced4da"
                  }}
                />
                <span className="text-sm">{type}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Dialog open={openDialog} onOpenChange={(o) => { setOpenDialog(o); if (!o) { setEditingId(null); setFormData({ treatment_type: "", treatment_date: new Date().toISOString().split("T")[0], notes: "" }); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Ajouter un traitement - Dent {selectedTooth}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddTreatment} className="space-y-4">
            <div>
              <Label>Type de traitement</Label>
              <Select
                value={formData.treatment_type}
                onValueChange={(value) =>
                  setFormData({ ...formData, treatment_type: value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner un traitement" />
                </SelectTrigger>
                <SelectContent>
                  {treatmentTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Date du traitement</Label>
              <Input
                type="date"
                value={formData.treatment_date}
                onChange={(e) =>
                  setFormData({ ...formData, treatment_date: e.target.value })
                }
              />
            </div>

            <div>
              <Label>Notes</Label>
              <Textarea
                placeholder="Notes sur le traitement..."
                value={formData.notes}
                onChange={(e) =>
                  setFormData({ ...formData, notes: e.target.value })
                }
              />
            </div>

            <Button type="submit" className="w-full">
              {editingId ? "Mettre à jour le traitement" : "Ajouter le traitement"}
            </Button>
          </form>
          {/* Existing treatments for this tooth */}
          <div className="mt-6 space-y-3">
            {selectedTooth && getToothTreatments(selectedTooth).length > 0 ? (
              getToothTreatments(selectedTooth).map((t) => (
                <div key={t.id} className="flex items-center justify-between p-3 border rounded-md">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{t.treatment_type}</Badge>
                    <span className="text-sm text-muted-foreground">{new Date(t.treatment_date).toLocaleDateString('fr-FR')}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => { setEditingId(t.id); setFormData({ treatment_type: t.treatment_type, treatment_date: t.treatment_date, notes: t.notes || "" }); }}>Modifier</Button>
                    <Button variant="destructive" size="sm" onClick={() => handleDeleteTreatment(t.id)}>Supprimer</Button>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">Aucun traitement enregistré pour cette dent.</p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
