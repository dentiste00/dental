import { Outlet } from "react-router-dom";

export function StationeryPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Gestion de la Papeterie</h1>
      </div>
      
      <div className="p-4 border rounded-lg">
        <Outlet />
      </div>
    </div>
  );
}
