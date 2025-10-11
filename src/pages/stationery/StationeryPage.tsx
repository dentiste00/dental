import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link, Outlet, useLocation } from "react-router-dom";

export function StationeryPage() {
  const location = useLocation();
  
  // Déterminer l'onglet actif en fonction de l'URL
  const activeTab = location.pathname.split('/')[2] || 'templates';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Gestion de la Papeterie</h1>
      </div>
      
      <Tabs value={activeTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="templates" asChild>
            <Link to="/stationery/templates">Modèles</Link>
          </TabsTrigger>
          <TabsTrigger value="documents" asChild>
            <Link to="/stationery/documents">Documents</Link>
          </TabsTrigger>
        </TabsList>
        
        <div className="p-4 border rounded-lg">
          <Outlet />
        </div>
      </Tabs>
    </div>
  );
}
