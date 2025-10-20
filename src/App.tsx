import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Layout } from "./components/layout/Layout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import { Patients } from "./pages/Patients";
import { PatientProfile } from "./pages/PatientProfile";
import { Appointments } from "./pages/Appointments";
import DentalPlan from "./pages/DentalPlan";
import Dashboard from "./pages/Dashboard";
import { PaymentsPage } from "./pages/payments/PaymentsPage";
import { PaymentsOverview } from "./pages/payments/PaymentsOverview";
import { TransactionsPage } from "./pages/payments/TransactionsPage";
import { NewTransactionPage } from "./pages/payments/NewTransactionPage";
import { StationeryPage } from "./pages/stationery/StationeryPage";
import { TemplatesPage } from "./pages/stationery/TemplatesPage";
import { CertificatePage } from "./pages/stationery/certificate";
import { MedicalCertificateV2 } from "./pages/stationery/certificate/MedicalCertificateV2";
import { PrescriptionV1 } from "./pages/stationery/prescription/PrescriptionV1";
import NotFound from "./pages/NotFound";

// Configuration optimisée pour la synchronisation en temps réel
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      gcTime: 1000 * 60 * 30, // 30 minutes (anciennement cacheTime)
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
      retry: (failureCount, error: any) => {
        // Ne pas retry les erreurs 4xx (sauf 429)
        if (error?.status >= 400 && error?.status < 500 && error?.status !== 429) {
          return false;
        }
        return failureCount < 3;
      },
    },
    mutations: {
      retry: 1,
    },
  },
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter
        future={{
          v7_startTransition: true,
          v7_relativeSplatPath: true,
        }}
      >
        <Routes>
          <Route path="/auth" element={<Auth />} />
          {/* Redirections automatiques des anciennes routes */}
          <Route path="/dashboard" element={<Navigate to="/" replace />} />
          <Route path="/insurance" element={<Navigate to="/appointments" replace />} />
          <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route index element={<Dashboard />} />
            <Route path="/patients" element={<Patients />} />
            <Route path="/patients/:id" element={<PatientProfile />} />
            <Route path="/appointments" element={<Appointments />} />
            <Route path="/dental-plan" element={<DentalPlan />} />
            
            {/* Routes pour les paiements */}
            <Route path="/payments" element={<PaymentsPage />}>
              <Route index element={<Navigate to="overview" replace />} />
              <Route path="overview" element={<PaymentsOverview />} />
              <Route path="transactions" element={<TransactionsPage />} />
              <Route path="transactions/new" element={<NewTransactionPage />} />
              <Route path="transactions/:id" element={<TransactionsPage />} />
            </Route>
            
            {/* Routes pour la papeterie */}
            <Route path="/stationery" element={<StationeryPage />}>
              <Route index element={<TemplatesPage />} />
              <Route path="certificate" element={<CertificatePage />} />
              <Route path="certificate/medical" element={<MedicalCertificateV2 />} />
              <Route path="prescription" element={<PrescriptionV1 />} />
              <Route path="templates" element={<TemplatesPage />} />
            </Route>
          </Route>
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
