import { useState, useEffect, useRef, useMemo } from "react";
import { NavLink } from "react-router-dom";
import { 
  Users, 
  Calendar, 
  Menu,
  X,
  Home,
  CreditCard,
  FileText,
  DollarSign,
  Settings
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";
import { fetchJson } from "@/lib/api";

type Role = 'doctor' | 'assistant' | null;

type NavigationItem = {
  name: string;
  href: string;
  icon: typeof Users;
  subItems?: { name: string; href: string }[];
  roles?: Array<'doctor' | 'assistant'>;
};

const navigationItems: NavigationItem[] = [
  { name: "Tableau de bord", href: "/", icon: Home },
  { name: "Patients", href: "/patients", icon: Users },
  { name: "Rendez-vous", href: "/appointments", icon: Calendar },
  { 
    name: "Paiements", 
    href: "/payments", 
    icon: DollarSign,
    roles: ["doctor"],
    subItems: [
      { name: "Aperçu", href: "/payments/overview" },
      { name: "Transactions", href: "/payments/transactions" }
    ]
  },
  { 
    name: "Papeterie", 
    href: "/stationery", 
    icon: FileText,
    roles: ["doctor"],
    subItems: [
      { name: "Modèles", href: "/stationery/templates" }
    ]
  },
  { name: "Paramètres", href: "/settings", icon: Settings, roles: ["doctor"] },
];

export function Sidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [role, setRole] = useState<Role>(null);
  const sidebarRef = useRef<HTMLDivElement>(null);

  const toggleSidebar = () => {
    setIsCollapsed(!isCollapsed);
  };

  useEffect(() => {
    let mounted = true;
    fetchJson<{ role?: 'doctor' | 'assistant' }>("/api/auth/me", { headers: { "X-Skip-Auth-Redirect": "1" } })
      .then((u) => { if (mounted) setRole((u?.role as Role) || null); })
      .catch(() => { if (mounted) setRole(null); });
    return () => { mounted = false; };
  }, []);

  const navigation = useMemo(() => {
    if (role === 'doctor') return navigationItems;
    // Assistante: masquer éléments réservés au docteur
    return navigationItems.filter(item => !item.roles);
  }, [role]);

  // Fermer le sidebar quand on clique en dehors
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (sidebarRef.current && !sidebarRef.current.contains(event.target as Node) && !isCollapsed) {
        setIsCollapsed(true);
      }
    };

    if (!isCollapsed) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [isCollapsed]);

  const handleSidebarClick = (e: React.MouseEvent) => {
    // Empêcher la propagation si c'est un NavLink ou Button
    if ((e.target as HTMLElement).closest('a, button')) {
      return;
    }
    toggleSidebar();
  };

  return (
    <div
      ref={sidebarRef}
      className={cn(
        "bg-card border-r transition-all duration-300 ease-in-out flex flex-col cursor-pointer select-none",
        "hover:shadow-lg hover:border-primary/20",
        isCollapsed ? "w-16" : "w-64"
      )}
      onClick={handleSidebarClick}
    >
      {/* Header */}
      <div className="p-4 border-b flex items-center justify-between">
        {isCollapsed ? (
          <div className="flex items-center justify-center w-full">
            <div className="w-8 h-8 bg-gradient-to-br from-primary to-accent rounded-lg flex items-center justify-center hover:scale-110 transition-transform duration-200 cursor-pointer">
              <span className="text-primary-foreground font-bold text-sm">🦷</span>
            </div>
          
          </div>
        ) : (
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
          onClick={(e) => {
            e.stopPropagation();
            setIsCollapsed(!isCollapsed);
          }}
          className="h-8 w-8 hover:bg-primary/10"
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
                  "flex items-center rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                  "hover:bg-primary hover:text-primary-foreground hover:shadow-md hover:scale-105",
                  "active:scale-95 cursor-pointer",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-sm scale-105"
                    : "text-muted-foreground hover:text-primary-foreground"
                )
              }
              onClick={(e) => e.stopPropagation()}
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
                        "flex items-center rounded-lg px-3 py-2 text-xs font-medium transition-all duration-200",
                        "hover:bg-primary/20 hover:text-primary hover:shadow-sm hover:scale-105",
                        "active:scale-95 cursor-pointer",
                        isActive
                          ? "bg-primary/20 text-primary scale-105"
                          : "text-muted-foreground hover:text-primary"
                      )
                    }
                    onClick={(e) => e.stopPropagation()}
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
      <div className="p-4 border-t hover:bg-accent/50 transition-colors duration-200 cursor-pointer">
        <div className={cn(
          "flex items-center",
          isCollapsed ? "justify-center" : "space-x-3"
        )}>
          <div className="w-8 h-8 bg-accent rounded-full flex items-center justify-center hover:scale-110 transition-transform duration-200">
            <span className="text-accent-foreground font-medium text-sm">❤️</span>
          </div>
          {!isCollapsed && (
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground hover:text-primary transition-colors">🌸Dr IKRAM 🌸</p>
              <p className="text-xs text-muted-foreground hover:text-muted-foreground/80 transition-colors">la Meilleure ❤️ </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}