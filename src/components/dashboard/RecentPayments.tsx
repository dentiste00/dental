import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CreditCard, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface Payment {
  id: string;
  patient: string;
  amount: number;
  type: string;
  status: "paid" | "pending" | "overdue";
  date: string;
}

const payments: Payment[] = [
  { id: "1", patient: "Mme. Sarah Bennani", amount: 850, type: "Couronne", status: "pending", date: "2024-01-15" },
  { id: "2", patient: "M. Ahmed Alami", amount: 320, type: "Extraction", status: "overdue", date: "2024-01-10" },
  { id: "3", patient: "Mlle. Fatima Idrissi", amount: 180, type: "Nettoyage", status: "paid", date: "2024-01-20" },
  { id: "4", patient: "M. Youssef El Amrani", amount: 1200, type: "Implant", status: "pending", date: "2024-01-18" },
];

const statusConfig = {
  paid: { label: "Payé", className: "bg-success text-success-foreground" },
  pending: { label: "En attente", className: "bg-warning text-warning-foreground" },
  overdue: { label: "En retard", className: "bg-destructive text-destructive-foreground" },
};

export function RecentPayments() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <CreditCard className="h-5 w-5 text-primary" />
          <span>Paiements récents</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {payments.map((payment) => (
          <div
            key={payment.id}
            className="flex items-center justify-between p-4 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
          >
            <div className="flex items-center space-x-4">
              {payment.status === "overdue" && (
                <AlertCircle className="h-4 w-4 text-destructive" />
              )}
              <div>
                <p className="font-medium text-foreground">{payment.patient}</p>
                <p className="text-sm text-muted-foreground">
                  {payment.type} - {new Date(payment.date).toLocaleDateString('fr-FR')}
                </p>
              </div>
            </div>
            <div className="text-right space-y-1">
              <p className="font-bold text-foreground">{payment.amount} DH</p>
              <Badge className={cn(statusConfig[payment.status].className, "text-xs")}>
                {statusConfig[payment.status].label}
              </Badge>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}