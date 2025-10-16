import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Plus, User, Phone, Calendar, Eye, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { fetchJson, API_BASE } from "@/lib/api";

interface Patient {
  id: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  created_at: string;
  insurance?: Array<{ provider: string }>;
}

const insuranceColors: { [key: string]: string } = {
  CNSS: "bg-primary text-primary-foreground",
  CNOPS: "bg-accent text-accent-foreground",
  Privé: "bg-muted text-muted-foreground",
};

export function Patients() {
  const [searchTerm, setSearchTerm] = useState("");
  const [open, setOpen] = useState(false);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const navigate = useNavigate();
  const [hoveredPatient, setHoveredPatient] = useState<string | null>(null);
  const [patientToDelete, setPatientToDelete] = useState<{ id: string; name: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchPatients = async () => {
    try {
      // Fetch from backend API
      const data = await fetchJson<any[]>(`/api/patients`);
      // If needed, enrich with insurance: fetch /api/insurance per patient (skipped for perf)
      setPatients(data || []);
    } catch (error) {
      console.error("Erreur:", error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible de charger les patients",
      });
    } finally {
      setLoading(false);
    }
  };

  const filteredPatients = patients.filter(patient => {
    const fullName = `${patient.first_name} ${patient.last_name}`.toLowerCase();
    const search = searchTerm.toLowerCase();
    return fullName.includes(search) || patient.phone?.includes(searchTerm);
  });

  const handleDeleteClick = (e: React.MouseEvent, patient: Patient) => {
    e.stopPropagation();
    setPatientToDelete({
      id: patient.id,
      name: `${patient.first_name} ${patient.last_name}`
    });
  };

  const handleConfirmDelete = async () => {
    if (!patientToDelete) return;
    
    setIsDeleting(true);
    
    try {
      const response = await fetch(`${API_BASE}/api/patients/${patientToDelete.id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
      });

      if (!response.ok) {
        const error = await response.text().catch(() => 'Erreur inconnue');
        throw new Error(error);
      }
      
      toast({
        title: "✅ Suppression réussie",
        description: `Le patient ${patientToDelete.name} a été supprimé avec succès.`,
      });
      
      // Mettre à jour la liste des patients
      fetchPatients();
    } catch (error: any) {
      console.error("Erreur:", error);
      toast({
        variant: "destructive",
        title: "❌ Erreur lors de la suppression",
        description: error?.message || "Une erreur est survenue lors de la suppression du patient.",
      });
    } finally {
      setIsDeleting(false);
      setPatientToDelete(null);
    }
  };

  const handleCancelDelete = () => {
    setPatientToDelete(null);
  };
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    try {
      // Create patient via backend API
      const patientPayload = {
        first_name: formData.get("firstName"),
        last_name: formData.get("lastName"),
        phone: formData.get("phone"),
        email: formData.get("email") || null,
        cin: (formData.get("cin") as string) || null,
        date_of_birth: formData.get("birthDate") || null,
        address: formData.get("address") || null,
        allergies: formData.get("allergies") || null,
        medical_history: formData.get("medicalHistory") || null,
      } as any;

      const patientData = await fetchJson<any>(`/api/patients`, {
        method: 'POST',
        body: JSON.stringify(patientPayload)
      });

      const insurance = formData.get("insurance") as string;
      if (insurance && insurance !== "none" && patientData) {
        await fetchJson(`/api/insurance`, {
          method: 'POST',
          body: JSON.stringify({
            patient_id: patientData.id,
            provider: insurance,
            policy_number: formData.get("insuranceNumber") || null,
          })
        });
      }

      toast({
        title: "Patient ajouté",
        description: "Le nouveau patient a été ajouté avec succès.",
      });
      setOpen(false);
      fetchPatients();
    } catch (error: any) {
      console.error("Erreur:", error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: error?.message || "Impossible d'ajouter le patient",
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Patients</h1>
          <p className="text-muted-foreground">Gérez vos patients et leurs dossiers</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary hover:bg-primary-hover">
              <Plus className="h-4 w-4 mr-2" />
              Nouveau Patient
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Ajouter un nouveau patient</DialogTitle>
              {/* Accessibilité: description minimale */}
              <p className="sr-only">Formulaire de création d'un patient</p>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName">Prénom</Label>
                  <Input id="firstName" name="firstName" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Nom</Label>
                  <Input id="lastName" name="lastName" required />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="phone">Téléphone</Label>
                  <Input id="phone" name="phone" type="tel" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" name="email" type="email" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="birthDate">Date de naissance</Label>
                  <Input id="birthDate" name="birthDate" type="date" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cin">CIN</Label>
                  <Input 
                    id="cin" 
                    name="cin" 
                    placeholder="Numéro de CIN" 
                    maxLength={8}
                    pattern="[A-Za-z]{1,2}[0-9]{6}"
                    title="Le CIN doit commencer par 1 ou 2 lettres suivies de 6 chiffres"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Adresse</Label>
                <Input id="address" name="address" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="insurance">Assurance</Label>
                  <Select name="insurance">
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Aucune</SelectItem>
                      <SelectItem value="CNSS">CNSS</SelectItem>
                      <SelectItem value="CNOPS">CNOPS</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="insuranceNumber">N° d'assurance</Label>
                  <Input id="insuranceNumber" name="insuranceNumber" />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="allergies">Allergies</Label>
                <Textarea id="allergies" name="allergies" placeholder="Liste des allergies connues" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="medicalHistory">Antécédents médicaux</Label>
                <Textarea id="medicalHistory" name="medicalHistory" placeholder="Historique médical pertinent" />
              </div>

              <div className="flex justify-end space-x-3">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Annuler
                </Button>
                <Button type="submit">Enregistrer</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="p-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Rechercher par nom ou téléphone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Patients List */}
      <div className="grid gap-4">
        {loading ? (
          <Card>
            <CardContent className="p-12 text-center">
              <p className="text-muted-foreground">Chargement...</p>
            </CardContent>
          </Card>
        ) : filteredPatients.map((patient) => {
          const insuranceProvider = patient.insurance && patient.insurance.length > 0 
            ? patient.insurance[0].provider 
            : null;
          
          return (
            <Card 
              key={patient.id} 
              className="hover:shadow-lg transition-shadow cursor-pointer hover:border-primary relative group"
              onClick={() => navigate(`/patients/${patient.id}`)}
              onMouseEnter={() => setHoveredPatient(patient.id)}
              onMouseLeave={() => setHoveredPatient(null)}
            >
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="h-12 w-12 bg-primary-light rounded-full flex items-center justify-center">
                      <User className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground">
                        {patient.first_name} {patient.last_name}
                      </h3>
                      <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                        <div className="flex items-center space-x-1">
                          <Phone className="h-3 w-3" />
                          <span>{patient.phone || "N/A"}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Calendar className="h-3 w-3" />
                          <span>Ajouté: {new Date(patient.created_at).toLocaleDateString('fr-FR')}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="flex items-center space-x-3">
                      {insuranceProvider && (
                        <Badge className={insuranceColors[insuranceProvider] || "bg-muted text-muted-foreground"}>
                          {insuranceProvider}
                        </Badge>
                      )}
                      <button 
                        className={`p-2 rounded-full hover:bg-destructive/10 hover:text-destructive transition-all duration-200 ${hoveredPatient === patient.id ? 'opacity-100' : 'opacity-0'}`}
                        onClick={(e) => handleDeleteClick(e, patient)}
                        title={`Supprimer ${patient.first_name} ${patient.last_name}`}
                        onMouseEnter={(e) => e.stopPropagation()}
                        disabled={isDeleting}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {filteredPatients.length === 0 && (
        <Card>
          <CardContent className="p-12 text-center">
            <p className="text-muted-foreground">Chargement...</p>
          </CardContent>
        </Card>
      ) : filteredPatients.map((patient) => {
        const insuranceProvider = patient.insurance && patient.insurance.length > 0 
          ? patient.insurance[0].provider 
          : null;
        
        return (
          <Card 
            key={patient.id} 
            className="hover:shadow-lg transition-shadow cursor-pointer hover:border-primary relative group"
            onClick={() => navigate(`/patients/${patient.id}`)}
            onMouseEnter={() => setHoveredPatient(patient.id)}
            onMouseLeave={() => setHoveredPatient(null)}
          >
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="h-12 w-12 bg-primary-light rounded-full flex items-center justify-center">
                    <User className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">
                      {patient.first_name} {patient.last_name}
                    </h3>
                    <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                      <div className="flex items-center space-x-1">
                        <Phone className="h-3 w-3" />
                        <span>{patient.phone || "N/A"}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Calendar className="h-3 w-3" />
                        <span>Ajouté: {new Date(patient.created_at).toLocaleDateString('fr-FR')}</span>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="flex items-center space-x-3">
                    {insuranceProvider && (
                      <Badge className={insuranceColors[insuranceProvider] || "bg-muted text-muted-foreground"}>
                        {insuranceProvider}
                      </Badge>
                    )}
                    <button 
                      className={`p-2 rounded-full hover:bg-destructive/10 hover:text-destructive transition-all duration-200 ${hoveredPatient === patient.id ? 'opacity-100' : 'opacity-0'}`}
                      onClick={(e) => handleDeleteClick(e, patient)}
                      title={`Supprimer ${patient.first_name} ${patient.last_name}`}
                      onMouseEnter={(e) => e.stopPropagation()}
                      disabled={isDeleting}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>

    {filteredPatients.length === 0 && (
      <Card>
        <CardContent className="p-12 text-center">
          <User className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-2">Aucun patient trouvé</h3>
          <p className="text-muted-foreground">Essayez de modifier vos critères de recherche</p>
        </CardContent>
      </Card>
    )}
  </div>

  {/* Dialogue de confirmation de suppression */}
  <AlertDialog open={!!patientToDelete} onOpenChange={(open) => !open && setPatientToDelete(null)}>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Confirmer la suppression</AlertDialogTitle>
        <AlertDialogDescription className="space-y-4">
          <p>Êtes-vous sûr de vouloir supprimer le patient <span className="font-semibold text-foreground">{patientToDelete?.name}</span> ?</p>
          <div className="bg-destructive/10 border-l-4 border-destructive p-4 text-destructive-foreground">
            <p className="font-medium">⚠️ Attention : Cette action est irréversible</p>
            <p className="text-sm mt-1">Toutes les données associées à ce patient seront définitivement supprimées.</p>
          </div>
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel onClick={handleCancelDelete} disabled={isDeleting}>
          Annuler
        </AlertDialogCancel>
        <AlertDialogAction 
          onClick={handleConfirmDelete} 
          className="bg-destructive hover:bg-destructive/90"
          disabled={isDeleting}
        >
          {isDeleting ? (
            <>
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Suppression...
            </>
          ) : (
            'Confirmer la suppression'
          )}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);