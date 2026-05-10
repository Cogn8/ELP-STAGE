import React from "react";
import { Link, useLocation } from "react-router-dom";
import { 
  LayoutDashboard, 
  Megaphone, 
  Trophy, 
  Users, 
  UserCircle,
  UserCog,
  FileText, 
  Settings, 
  ShieldCheck, 
  CreditCard,
  Building2,
  LogOut,
  Menu,
  X
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface SidebarProps {
  className?: string;
}

const Sidebar = ({ className }: SidebarProps) => {
  const { user, userRole, logout } = useAuth();
  const location = useLocation();

  const navigation = [
    { name: "Dashboard", href: "/", icon: LayoutDashboard, roles: ["super_admin", "tenant_service_admin", "tenant_admin", "tenant_compliance_officer", "tenant_account_admin", "customer"] },
    { name: "Tenants", href: "/tenants", icon: Building2, roles: ["super_admin", "tenant_service_admin"] },
    { name: "Team Management", href: "/users", icon: UserCog, roles: ["super_admin", "tenant_admin"] },
    { name: "Campaigns", href: "/campaigns", icon: Megaphone, roles: ["super_admin", "tenant_admin", "tenant_compliance_officer"] },
    { name: "Draws", href: "/draws", icon: Trophy, roles: ["super_admin", "tenant_admin", "tenant_compliance_officer"] },
    { name: "Participants", href: "/participants", icon: Users, roles: ["super_admin", "tenant_admin", "tenant_compliance_officer"] },
    { name: "Payments", href: "/payments", icon: CreditCard, roles: ["super_admin", "tenant_admin", "tenant_account_admin"] },
    { name: "Audit Logs", href: "/audit", icon: ShieldCheck, roles: ["super_admin", "tenant_service_admin", "tenant_compliance_officer", "tenant_account_admin"] },
    { name: "Reports", href: "/reports", icon: FileText, roles: ["super_admin", "tenant_admin", "tenant_compliance_officer", "tenant_account_admin"] },
    { name: "Profile", href: "/profile", icon: UserCircle, roles: ["super_admin", "tenant_service_admin", "tenant_admin", "tenant_compliance_officer", "tenant_account_admin", "customer"] },
    { name: "Settings", href: "/settings", icon: Settings, roles: ["super_admin", "tenant_admin"] },
  ];

  const filteredNavigation = navigation.filter(item => item.roles.includes(userRole || ""));

  return (
    <div className={cn("pb-12 h-full flex flex-col border-r bg-sidebar", className)}>
      <div className="space-y-4 py-4 flex-1">
        <div className="px-6 py-2">
          <h2 className="mb-2 px-4 text-2xl font-bold tracking-tight text-primary flex items-center gap-2">
            <Trophy className="w-6 h-6" />
            PromosPro
          </h2>
        </div>
        <div className="px-3 py-2">
          <div className="space-y-1">
            {filteredNavigation.map((item) => (
              <Link key={item.name} to={item.href}>
                <Button
                  variant={location.pathname === item.href ? "secondary" : "ghost"}
                  className="w-full justify-start gap-2"
                >
                  <item.icon className="h-4 w-4" />
                  {item.name}
                </Button>
              </Link>
            ))}
          </div>
        </div>
      </div>
      <div className="px-6 py-4 border-t space-y-4">
        {user && (
          <Link to="/profile" className="flex items-center gap-3 p-2 rounded-lg hover:bg-sidebar-accent transition-colors cursor-pointer group">
            <Avatar className="h-9 w-9 border-2 border-transparent group-hover:border-primary/30 transition-colors">
              <AvatarImage src={user.avatarUrl} />
              <AvatarFallback>{user.displayName?.charAt(0)}</AvatarFallback>
            </Avatar>
            <div className="flex flex-col overflow-hidden">
              <span className="text-sm font-medium truncate">{user.displayName}</span>
              <span className="text-xs text-muted-foreground capitalize">{userRole?.replace("_", " ")}</span>
            </div>
          </Link>
        )}
        <Button variant="ghost" className="w-full justify-start gap-2 text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30" onClick={logout}>
          <LogOut className="h-4 w-4" />
          Logout
        </Button>
      </div>
    </div>
  );
};

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Desktop Sidebar */}
      <Sidebar className="hidden lg:flex w-64" />

      {/* Mobile Menu Overlay */}
      <div className={cn(
        "fixed inset-0 z-40 lg:hidden bg-background/80 backdrop-blur-sm transition-opacity",
        isMobileMenuOpen ? "opacity-100" : "opacity-0 pointer-events-none"
      )} onClick={() => setIsMobileMenuOpen(false)} />

      {/* Mobile Sidebar */}
      <div className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 bg-background transition-transform lg:hidden",
        isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <Sidebar className="w-full h-full" />
      </div>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b flex items-center justify-between px-6 bg-background shrink-0 lg:hidden">
          <h2 className="text-xl font-bold text-primary">PromosPro</h2>
          <Button variant="ghost" size="icon" onClick={() => setIsMobileMenuOpen(true)}>
            <Menu className="h-6 w-6" />
          </Button>
        </header>

        <main className="flex-1 overflow-y-auto bg-background p-6">
          {children}
        </main>
      </div>
    </div>
  );
};
