import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { GraduationCap, Users, Bell, LogOut, Plus, Upload } from "lucide-react";
import { User, Session } from "@supabase/supabase-js";
import StudentsList from "@/components/StudentsList";
import RemindersList from "@/components/RemindersList";
import AddStudentDialog from "@/components/AddStudentDialog";
import BulkUploadStudentsDialog from "@/components/BulkUploadStudentsDialog";

const Dashboard = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalStudents: 0,
    upcomingReminders: 0,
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

    const { count: remindersCount } = await supabase
      .from("reminders")
      .select("*", { count: "exact", head: true })
      .eq("counselor_id", user.id)
      .eq("is_completed", false)
      .gte("reminder_date", new Date().toISOString());

    setStats({
      totalStudents: studentsCount || 0,
      upcomingReminders: remindersCount || 0,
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-background">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <GraduationCap className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold">School Counselor Portal</h1>
              <p className="text-sm text-muted-foreground">Student Management Dashboard</p>
            </div>
          </div>
          <Button variant="outline" onClick={handleLogout}>
            <LogOut className="h-4 w-4 mr-2" />
            Logout
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Stats Cards */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <Card className="border-l-4 border-l-primary">
            <CardHeader className="pb-3">
              <CardDescription>Total Students</CardDescription>
              <CardTitle className="text-3xl flex items-center gap-2">
                <Users className="h-8 w-8 text-primary" />
                {stats.totalStudents}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card className="border-l-4 border-l-accent">
            <CardHeader className="pb-3">
              <CardDescription>Upcoming Reminders</CardDescription>
              <CardTitle className="text-3xl flex items-center gap-2">
                <Bell className="h-8 w-8 text-accent" />
                {stats.upcomingReminders}
              </CardTitle>
            </CardHeader>
          </Card>
        </div>

        {/* Action Buttons */}
        <div className="mb-6 flex gap-3">
          <Button onClick={() => setShowAddStudent(true)} size="lg">
            <Plus className="h-4 w-4 mr-2" />
            Add New Student
          </Button>
          <Button onClick={() => setShowBulkUpload(true)} size="lg" variant="outline">
            <Upload className="h-4 w-4 mr-2" />
            Bulk Upload CSV
          </Button>
        </div>

        {/* Students and Reminders */}
        <div className="grid lg:grid-cols-2 gap-6">
          <StudentsList userId={user?.id} onUpdate={loadStats} />
          <RemindersList userId={user?.id} onUpdate={loadStats} />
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
