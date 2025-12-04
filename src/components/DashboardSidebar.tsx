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
    <aside className="w-72 bg-gradient-primary min-h-screen flex flex-col shadow-2xl">
      {/* Logo */}
      <div className="p-6 flex items-center gap-3 border-b border-white/10">
        <div className="w-14 h-14 rounded-2xl bg-white flex items-center justify-center shadow-lg">
          <GraduationCap className="h-8 w-8 text-primary" />
        </div>
        <div className="text-sidebar-foreground">
          <h1 className="text-xl font-bold tracking-tight">School Portal</h1>
          <p className="text-xs text-white/70">Educator Dashboard</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-8 space-y-2">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-200 text-left group",
                isActive
                  ? "bg-white text-primary font-semibold shadow-lg scale-105"
                  : "text-white/90 hover:bg-white/15 hover:text-white hover:scale-102"
              )}
            >
              <Icon className={cn(
                "h-5 w-5 transition-transform duration-200",
                isActive ? "scale-110" : "group-hover:scale-110"
              )} />
              <span className="text-sm">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="p-4 border-t border-white/10">
        <Button
          variant="ghost"
          className="w-full justify-start text-white/90 hover:bg-white/15 hover:text-white rounded-xl py-6 transition-all duration-200"
          onClick={onLogout}
        >
          <LogOut className="h-5 w-5 mr-3" />
          <span className="text-sm font-medium">Logout</span>
        </Button>
      </div>
    </aside>
  );
};

export default DashboardSidebar;
