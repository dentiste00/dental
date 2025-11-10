import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Search, Plus, User, Phone, Calendar, Eye, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { usePatients, useAddPatient, useDeletePatient } from "@/hooks/usePatients";
import { Skeleton } from "@/components/ui/skeleton";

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
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();
  const [hoveredPatient, setHoveredPatient] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [patientToDelete, setPatientToDelete] = useState<{id: string, name: string} | null>(null);

  // Utiliser les hooks partagés
  const { data: patients = [], isLoading: loading } = usePatients();
  const addPatient = useAddPatient();
  const deletePatient = useDeletePatient();

  const filteredPatients = patients.filter(patient => {
    const fullName = `${patient.first_name} ${patient.last_name}`.toLowerCase();
    const search = searchTerm.toLowerCase();
    return fullName.includes(search) || patient.phone?.includes(searchTerm);
  });

  const handleDeleteClick = (e: React.MouseEvent, patientId: string, patientName: string) => {
    e.stopPropagation();
    setPatientToDelete({ id: patientId, name: patientName });
    setDeleteDialogOpen(true);
  };

  const handleDeletePatient = async () => {
    if (!patientToDelete) return;
    
    const patientId = patientToDelete.id;
    
    try {
      await deletePatient.mutateAsync(patientId);
      
      toast({
        title: "✅ Patient supprimé",
        description: "Le patient a été supprimé avec succès.",
      });
      
      setDeleteDialogOpen(false);
      setPatientToDelete(null);
    } catch (error: any) {
      console.error("Erreur:", error);
      toast({
        variant: "destructive",
        title: "❌ Erreur lors de la suppression",
        description: error?.message || "Une erreur est survenue lors de la suppression du patient. Veuillez réessayer.",
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    try {
      // Utiliser le hook d'ajout de patient
      const patientPayload = {
        first_name: formData.get("firstName") as string,
        last_name: formData.get("lastName") as string,
        phone: formData.get("phone") as string || '',
        email: formData.get("email") as string || '',
        date_of_birth: formData.get("birthDate") as string || '',
        address: formData.get("address") as string || '',
      };

      await addPatient.mutateAsync(patientPayload);

      toast({
        title: "✅ Patient ajouté",
        description: "Le nouveau patient a été ajouté avec succès.",
      });
      setOpen(false);
    } catch (error: any) {
      console.error("Erreur:", error);
      toast({
        variant: "destructive",
        title: "❌ Erreur",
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
              <DialogDescription>Remplissez les informations pour créer un nouveau dossier patient.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName">Prénom</Label>
                  <Input id="firstName" name="firstName" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Nom</Label>
                  <Input id="lastName" name="lastName" />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="phone">Téléphone</Label>
                  <Input id="phone" name="phone" type="tel" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" name="email" type="text" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="birthDate">Date de naissance</Label>
                  <Input id="birthDate" name="birthDate" type="date" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cin">CIN</Label>
                  <Input 
                    id="cin" 
                    name="cin" 
                    placeholder="Numéro de CIN" 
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
                      <SelectItem value="AMO">AMO</SelectItem>
                      <SelectItem value="Allianz Maroc">Allianz Maroc</SelectItem>
                      <SelectItem value="AXA Assurance Maroc">AXA Assurance Maroc</SelectItem>
                      <SelectItem value="Sanlam Maroc">Sanlam Maroc</SelectItem>
                      <SelectItem value="Atlanta Sanad">Atlanta Sanad</SelectItem>
                      <SelectItem value="Wafa Assurance">Wafa Assurance</SelectItem>
                      <SelectItem value="RMA (Royale Marocaine d'Assurance)">RMA (Royale Marocaine d'Assurance)</SelectItem>
                      <SelectItem value="MAMDA">MAMDA</SelectItem>
                      <SelectItem value="MCMA (Mutuelle Centrale Marocaine d'Assurances)">MCMA (Mutuelle Centrale Marocaine d'Assurances)</SelectItem>
                      <SelectItem value="Saham Assurance">Saham Assurance (intégrée à Sanlam)</SelectItem>
                      <SelectItem value="Axiome Assurance">Axiome Assurance</SelectItem>
                      <SelectItem value="Mutuelle de Prévoyance Sociale (MPS)">Mutuelle de Prévoyance Sociale (MPS)</SelectItem>
                      <SelectItem value="MGPAP">Mutuelle Générale du Personnel des Administrations Publiques (MGPAP)</SelectItem>
                      <SelectItem value="FOS (Fonds d'Œuvres Sociales – secteur public)">FOS (Fonds d'Œuvres Sociales – secteur public)</SelectItem>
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
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <Skeleton className="h-12 w-12 rounded-full" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-40" />
                      <div className="flex items-center space-x-4">
                        <Skeleton className="h-3 w-24" />
                        <Skeleton className="h-3 w-28" />
                      </div>
                    </div>
                  </div>
                  <Skeleton className="h-8 w-24" />
                </div>
              </CardContent>
            </Card>
          ))
        ) : filteredPatients.map((patient) => {
          // Temporairement désactivé jusqu'à ce que la propriété insurance soit ajoutée au hook
          const insuranceProvider = null;
          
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
                        onClick={(e) => handleDeleteClick(e, patient.id, `${patient.first_name} ${patient.last_name}`)}
                        title="Supprimer le patient"
                        onMouseEnter={(e) => e.stopPropagation()}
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
      
      {/* Dialogue de confirmation de suppression */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="bg-destructive/10 p-2 rounded-full">
                <Trash2 className="h-6 w-6 text-destructive" />
              </div>
              <DialogTitle>Supprimer le patient</DialogTitle>
            </div>
            <DialogDescription className="pt-4">
              Êtes-vous sûr de vouloir supprimer définitivement <span className="font-semibold text-foreground">{patientToDelete?.name}</span> ?
              <span className="mt-2 text-destructive block">Cette action est irréversible et supprimera toutes les données associées à ce patient.</span>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button 
              variant="outline" 
              onClick={() => {
                setDeleteDialogOpen(false);
                setPatientToDelete(null);
              }}
            >
              Annuler
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleDeletePatient}
              className="bg-destructive hover:bg-destructive/90"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Supprimer définitivement
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}