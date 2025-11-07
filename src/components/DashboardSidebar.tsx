import { GraduationCap, LayoutDashboard, Users, Bell, FileText, LogOut, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface DashboardSidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  onLogout: () => void;
}

const DashboardSidebar = ({ activeTab, onTabChange, onLogout }: DashboardSidebarProps) => {
  const menuItems = [
    { id: "search", label: "Search", icon: Search },
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "students", label: "Students", icon: Users },
    { id: "reminders", label: "Reminders", icon: Bell },
    { id: "documents", label: "Documents", icon: FileText },
  ];

  return (
    <aside className="w-72 bg-primary min-h-screen flex flex-col">
      {/* Logo */}
      <div className="p-6 flex items-center gap-3">
        <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center">
          <GraduationCap className="h-7 w-7 text-primary" />
        </div>
        <div className="text-sidebar-foreground">
          <h1 className="text-xl font-bold">School Portal</h1>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-2">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors text-left",
                isActive
                  ? "bg-white/20 text-sidebar-foreground font-medium"
                  : "text-sidebar-foreground/80 hover:bg-white/10"
              )}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="p-4">
        <Button
          variant="ghost"
          className="w-full justify-start text-sidebar-foreground/80 hover:bg-white/10 hover:text-sidebar-foreground"
          onClick={onLogout}
        >
          <LogOut className="h-5 w-5 mr-3" />
          Logout
        </Button>
      </div>
    </aside>
  );
};

export default DashboardSidebar;
