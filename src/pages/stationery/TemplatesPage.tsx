import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, Plus, Stethoscope } from "lucide-react";
import { useNavigate } from 'react-router-dom';

export function TemplatesPage() {
  const navigate = useNavigate();
  
  const templates = [
    {
      id: 'medical-certificate',
      name: "Certificat médical",
      description: "Générez un certificat médical personnalisé pour vos patients",
      lastModified: "Modifié le 09/10/2023",
      icon: <Stethoscope className="h-6 w-6 text-primary" />,
      color: 'bg-blue-100',
      action: (id: string) => {
        // Rediriger directement vers le formulaire de certificat
        navigate('/stationery/certificate/medical');
      }
    },
    {
      id: 'treatment-quote',
      name: "Devis de traitement",
      description: "Créez des devis détaillés pour les traitements dentaires",
      lastModified: "Modifié le 05/10/2023",
      icon: <FileText className="h-6 w-6 text-amber-500" />,
      color: 'bg-amber-100',
      action: (id: string) => {
        // À implémenter
      }
    },
    {
      id: 'prescription',
      name: "Ordonnance",
      description: "Créez des ordonnances pour vos patients",
      lastModified: "Modifié le 09/10/2023",
      icon: <FileText className="h-6 w-6 text-purple-500" />,
      color: 'bg-purple-100',
      action: (id: string) => {
        navigate('/stationery/prescription');
      }
    }
  ];

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Modèles de documents</h2>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Nouveau modèle
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {templates.map((template) => (
          <Card 
            key={template.id} 
            className="hover:shadow-md transition-shadow cursor-pointer hover:border-primary/50"
            onClick={() => template.action(template.id)}
          >
            <CardHeader>
              <div className="flex items-center space-x-4">
                <div className={`p-3 ${template.color} rounded-lg`}>
                  {template.icon}
                </div>
                <div>
                  <CardTitle className="text-lg">{template.name}</CardTitle>
                  <p className="text-sm text-muted-foreground">{template.lastModified}</p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">{template.description}</p>
            </CardContent>
            <CardFooter className="flex justify-end">
              <Button 
                variant="outline" 
                size="sm" 
                className="text-primary hover:bg-primary/10"
                onClick={(e) => {
                  e.stopPropagation();
                  template.action(template.id);
                }}
              >
                Utiliser ce modèle
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
