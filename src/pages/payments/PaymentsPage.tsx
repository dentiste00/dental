import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link, Outlet, useLocation } from "react-router-dom";

export function PaymentsPage() {
  const location = useLocation();
  
  // Déterminer l'onglet actif en fonction de l'URL
  const activeTab = location.pathname.split('/')[2] || 'overview';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Gestion des Paiements</h1>
      </div>
      
      <Tabs value={activeTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview" asChild>
            <Link to="/payments/overview">Aperçu</Link>
          </TabsTrigger>
          <TabsTrigger value="transactions" asChild>
            <Link to="/payments/transactions">Transactions</Link>
          </TabsTrigger>
        </TabsList>
        
        <div className="p-4 border rounded-lg">
          <Outlet />
        </div>
      </Tabs>
    </div>
  );
}
