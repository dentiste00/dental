import { useState } from "react";
import { NavLink } from "react-router-dom";
import { 
  Users, 
  Calendar, 
  Menu,
  X,
  Home,
  CreditCard,
  FileText,
  DollarSign
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";

const navigation = [
  { name: "Tableau de bord", href: "/", icon: Home },
  { name: "Patients", href: "/patients", icon: Users },
  { name: "Rendez-vous", href: "/appointments", icon: Calendar },
  { 
    name: "Paiements", 
    href: "/payments", 
    icon: DollarSign,
    subItems: [
      { name: "Aperçu", href: "/payments/overview" },
      { name: "Transactions", href: "/payments/transactions" }
    ]
  },
  { 
    name: "Papeterie", 
    href: "/stationery", 
    icon: FileText,
    subItems: [
      { name: "Modèles", href: "/stationery/templates" },
      { name: "Documents", href: "/stationery/documents" },
    ]
  },
];

export function Sidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <div className={cn(
      "bg-card border-r transition-all duration-300 ease-in-out flex flex-col",
      isCollapsed ? "w-16" : "w-64"
    )}>
      {/* Header */}
      <div className="p-4 border-b flex items-center justify-between">
        {!isCollapsed && (
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-gradient-to-br from-primary to-accent rounded-lg flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-sm">🦷</span>
            </div>
            <span className="font-semibold text-foreground">🌸DentalPro🌸</span>
          </div>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="h-8 w-8"
        >
          {isCollapsed ? <Menu className="h-4 w-4" /> : <X className="h-4 w-4" />}
        </Button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-2 space-y-1 overflow-y-auto">
        {navigation.map((item) => (
          <div key={item.name} className="space-y-1">
            <NavLink
              to={item.href}
              className={({ isActive }) =>
                cn(
                  "flex items-center rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  "hover:bg-primary-light hover:text-primary",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground"
                )
              }
            >
              <item.icon className={cn("h-5 w-5 flex-shrink-0", isCollapsed ? "" : "mr-3")} />
              {!isCollapsed && (
                <div className="flex items-center justify-between w-full">
                  <span>{item.name}</span>
                  {item.subItems && !isCollapsed && (
                    <ChevronDown className="h-4 w-4 transition-transform" />
                  )}
                </div>
              )}
            </NavLink>
            
            {item.subItems && !isCollapsed && (
              <div className="ml-8 space-y-1 mt-1">
                {item.subItems.map((subItem) => (
                  <NavLink
                    key={subItem.name}
                    to={subItem.href}
                    className={({ isActive }) =>
                      cn(
                        "flex items-center rounded-lg px-3 py-2 text-xs font-medium transition-colors",
                        "hover:bg-primary-light/50 hover:text-primary",
                        isActive
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground"
                      )
                    }
                  >
                    <span>{subItem.name}</span>
                  </NavLink>
                ))}
              </div>
            )}
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t">
        <div className={cn(
          "flex items-center",
          isCollapsed ? "justify-center" : "space-x-3"
        )}>
          <div className="w-8 h-8 bg-accent rounded-full flex items-center justify-center">
            <span className="text-accent-foreground font-medium text-sm">❤️</span>
          </div>
          {!isCollapsed && (
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">🌸Dr IKRAM 🌸</p>
              <p className="text-xs text-muted-foreground">la Meilleure Dentiste du Monde </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}