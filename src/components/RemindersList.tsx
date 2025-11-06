import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Bell, Plus, Trash2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import AddReminderDialog from "./AddReminderDialog";

interface Reminder {
  id: string;
  title: string;
  description: string | null;
  reminder_date: string;
  is_completed: boolean;
  students: {
    first_name: string;
    last_name: string;
  };
}

interface RemindersListProps {
  userId?: string;
  onUpdate: () => void;
}

const RemindersList = ({ userId, onUpdate }: RemindersListProps) => {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddReminder, setShowAddReminder] = useState(false);

  useEffect(() => {
    if (userId) {
      loadReminders();
    }
  }, [userId]);

  const loadReminders = async () => {
    if (!userId) return;

    setLoading(true);
    const { data, error } = await supabase
      .from("reminders")
      .select(`
        *,
        students (
          first_name,
          last_name
        )
      `)
      .eq("counselor_id", userId)
      .order("reminder_date", { ascending: true });

    if (error) {
      toast.error("Failed to load reminders");
      console.error(error);
    } else {
      setReminders(data || []);
    }
    setLoading(false);
  };

  const handleToggleComplete = async (id: string, isCompleted: boolean) => {
    const { error } = await supabase
      .from("reminders")
      .update({ is_completed: !isCompleted })
      .eq("id", id);

    if (error) {
      toast.error("Failed to update reminder");
      console.error(error);
    } else {
      toast.success(isCompleted ? "Reminder marked as incomplete" : "Reminder completed!");
      loadReminders();
      onUpdate();
    }
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase
      .from("reminders")
      .delete()
      .eq("id", id);

    if (error) {
      toast.error("Failed to delete reminder");
      console.error(error);
    } else {
      toast.success("Reminder deleted");
      loadReminders();
      onUpdate();
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Reminders</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-muted-foreground">Loading...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                Reminders
              </CardTitle>
              <CardDescription>Track important student events</CardDescription>
            </div>
            <Button size="sm" onClick={() => setShowAddReminder(true)}>
              <Plus className="h-4 w-4 mr-1" />
              Add
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {reminders.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No reminders yet. Add your first reminder to get started.
            </div>
          ) : (
            <div className="space-y-3">
              {reminders.map((reminder) => (
                <div
                  key={reminder.id}
                  className={`p-4 border rounded-lg transition-colors ${
                    reminder.is_completed ? "bg-muted/50 opacity-60" : "hover:bg-muted/50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      <p className={`font-medium ${reminder.is_completed ? "line-through" : ""}`}>
                        {reminder.title}
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">
                        {reminder.students.first_name} {reminder.students.last_name}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {format(new Date(reminder.reminder_date), "PPP")}
                      </p>
                      {reminder.description && (
                        <p className="text-sm mt-2">{reminder.description}</p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant={reminder.is_completed ? "outline" : "default"}
                        onClick={() => handleToggleComplete(reminder.id, reminder.is_completed)}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDelete(reminder.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <AddReminderDialog
        open={showAddReminder}
        onOpenChange={setShowAddReminder}
        userId={userId}
        onSuccess={() => {
          loadReminders();
          onUpdate();
        }}
      />
    </>
  );
};

export default RemindersList;
