import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Users, Bell, Plus, Upload, FileText, TrendingUp } from "lucide-react";
import { User, Session } from "@supabase/supabase-js";
import StudentsList from "@/components/StudentsList";
import RemindersList from "@/components/RemindersList";
import AddStudentDialog from "@/components/AddStudentDialog";
import BulkUploadStudentsDialog from "@/components/BulkUploadStudentsDialog";
import DashboardSidebar from "@/components/DashboardSidebar";
import StatsCard from "@/components/StatsCard";
import SearchPanel from "@/components/SearchPanel";

const Dashboard = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("search");
  const [stats, setStats] = useState({
    totalStudents: 0,
    upcomingReminders: 0,
    totalDocuments: 0,
    completedReminders: 0,
  });
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [showBulkUpload, setShowBulkUpload] = useState(false);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        if (!session) {
          navigate("/auth");
        }
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (!session) {
        navigate("/auth");
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  useEffect(() => {
    if (user) {
      loadStats();
    }
  }, [user]);

  const loadStats = async () => {
    if (!user) return;

    const { count: studentsCount } = await supabase
      .from("students")
      .select("*", { count: "exact", head: true })
      .eq("counselor_id", user.id);

    const { count: upcomingRemindersCount } = await supabase
      .from("reminders")
      .select("*", { count: "exact", head: true })
      .eq("counselor_id", user.id)
      .eq("is_completed", false)
      .gte("reminder_date", new Date().toISOString());

    const { count: completedRemindersCount } = await supabase
      .from("reminders")
      .select("*", { count: "exact", head: true })
      .eq("counselor_id", user.id)
      .eq("is_completed", true);

    const { count: documentsCount } = await supabase
      .from("student_documents")
      .select("*", { count: "exact", head: true })
      .eq("counselor_id", user.id);

    setStats({
      totalStudents: studentsCount || 0,
      upcomingReminders: upcomingRemindersCount || 0,
      totalDocuments: documentsCount || 0,
      completedReminders: completedRemindersCount || 0,
    });
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/auth");
    toast.success("Logged out successfully");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    );
  }

  const totalReminders = stats.upcomingReminders + stats.completedReminders;
  const reminderCompletionRate = totalReminders > 0 
    ? Math.round((stats.completedReminders / totalReminders) * 100) 
    : 0;

  return (
    <div className="min-h-screen flex bg-gradient-vibrant">
      <DashboardSidebar 
        activeTab={activeTab} 
        onTabChange={setActiveTab}
        onLogout={handleLogout}
      />

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <div className="container mx-auto px-8 py-8">
          {/* Header */}
          {activeTab !== "search" && (
            <div className="mb-8">
              <h2 className="text-3xl font-bold mb-2">
                {activeTab === "dashboard" && "Dashboard Overview"}
                {activeTab === "students" && "Student Management"}
                {activeTab === "reminders" && "Reminders"}
                {activeTab === "documents" && "Documents"}
              </h2>
              <p className="text-muted-foreground">Welcome back to your portal</p>
            </div>
          )}

          {activeTab === "search" && (
            <SearchPanel userId={user?.id} />
          )}

          {activeTab === "dashboard" && (
            <>
              {/* Stats Cards */}
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <StatsCard
                  title="TOTAL STUDENTS"
                  value={stats.totalStudents}
                  icon={Users}
                  progress={100}
                  progressLabel="All registered students"
                />
                <StatsCard
                  title="UPCOMING REMINDERS"
                  value={stats.upcomingReminders}
                  icon={Bell}
                  progress={stats.upcomingReminders > 0 ? 75 : 0}
                  progressLabel={`${stats.upcomingReminders} pending`}
                />
                <StatsCard
                  title="TOTAL DOCUMENTS"
                  value={stats.totalDocuments}
                  icon={FileText}
                  progress={stats.totalDocuments > 0 ? 60 : 0}
                  progressLabel="Uploaded files"
                />
                <StatsCard
                  title="COMPLETION RATE"
                  value={reminderCompletionRate}
                  icon={TrendingUp}
                  progress={reminderCompletionRate}
                  progressLabel={`${stats.completedReminders} completed reminders`}
                />
              </div>

              {/* Action Buttons */}
              <div className="mb-8 flex gap-3">
                <Button onClick={() => setShowAddStudent(true)} size="lg" className="shadow-lg">
                  <Plus className="h-4 w-4 mr-2" />
                  Add New Student
                </Button>
                <Button onClick={() => setShowBulkUpload(true)} size="lg" variant="outline" className="shadow-lg bg-white">
                  <Upload className="h-4 w-4 mr-2" />
                  Bulk Upload CSV
                </Button>
              </div>

              {/* Students and Reminders */}
              <div className="grid lg:grid-cols-2 gap-6">
                <StudentsList userId={user?.id} onUpdate={loadStats} />
                <RemindersList userId={user?.id} onUpdate={loadStats} />
              </div>
            </>
          )}

          {activeTab === "students" && (
            <>
              <div className="mb-6 flex gap-3">
                <Button onClick={() => setShowAddStudent(true)} size="lg" className="shadow-lg">
                  <Plus className="h-4 w-4 mr-2" />
                  Add New Student
                </Button>
                <Button onClick={() => setShowBulkUpload(true)} size="lg" variant="outline" className="shadow-lg bg-white">
                  <Upload className="h-4 w-4 mr-2" />
                  Bulk Upload CSV
                </Button>
              </div>
              <StudentsList userId={user?.id} onUpdate={loadStats} />
            </>
          )}

          {activeTab === "reminders" && (
            <RemindersList userId={user?.id} onUpdate={loadStats} />
          )}

          {activeTab === "documents" && (
            <div className="bg-white rounded-xl shadow-lg p-8">
              <div className="text-center text-muted-foreground">
                <FileText className="h-16 w-16 mx-auto mb-4 text-primary" />
                <p className="text-lg font-medium mb-2">Documents are managed per student</p>
                <p className="text-sm">Click on any student to view and manage their documents</p>
              </div>
            </div>
          )}
        </div>
      </main>

      <AddStudentDialog
        open={showAddStudent}
        onOpenChange={setShowAddStudent}
        userId={user?.id}
        onSuccess={loadStats}
      />
      
      <BulkUploadStudentsDialog
        open={showBulkUpload}
        onOpenChange={setShowBulkUpload}
        userId={user?.id}
        onSuccess={loadStats}
      />
    </div>
  );
};

export default Dashboard;
