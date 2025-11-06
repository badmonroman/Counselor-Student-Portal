import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Trash2, Edit } from "lucide-react";
import { toast } from "sonner";
import StudentDetailDialog from "./StudentDetailDialog";

interface Student {
  id: string;
  first_name: string;
  last_name: string;
  grade: string | null;
  student_id: string | null;
  email: string | null;
  phone: string | null;
  notes: string | null;
}

interface StudentsListProps {
  userId?: string;
  onUpdate: () => void;
}

const StudentsList = ({ userId, onUpdate }: StudentsListProps) => {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  useEffect(() => {
    if (userId) {
      loadStudents();
    }
  }, [userId]);

  const loadStudents = async () => {
    if (!userId) return;

    setLoading(true);
    const { data, error } = await supabase
      .from("students")
      .select("*")
      .eq("counselor_id", userId)
      .order("last_name", { ascending: true });

    if (error) {
      toast.error("Failed to load students");
      console.error(error);
    } else {
      setStudents(data || []);
    }
    setLoading(false);
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase
      .from("students")
      .delete()
      .eq("id", id);

    if (error) {
      toast.error("Failed to delete student");
      console.error(error);
    } else {
      toast.success("Student deleted");
      loadStudents();
      onUpdate();
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Students</CardTitle>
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
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Students
          </CardTitle>
          <CardDescription>Manage your student profiles</CardDescription>
        </CardHeader>
        <CardContent>
          {students.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No students yet. Add your first student to get started.
            </div>
          ) : (
            <div className="space-y-3">
              {students.map((student) => (
                <div
                  key={student.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex-1 cursor-pointer" onClick={() => setSelectedStudent(student)}>
                    <p className="font-medium">
                      {student.first_name} {student.last_name}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {student.grade && `Grade ${student.grade}`}
                      {student.student_id && ` • ID: ${student.student_id}`}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setSelectedStudent(student)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDelete(student.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {selectedStudent && (
        <StudentDetailDialog
          student={selectedStudent}
          open={!!selectedStudent}
          onOpenChange={(open) => !open && setSelectedStudent(null)}
          onUpdate={() => {
            loadStudents();
            onUpdate();
          }}
        />
      )}
    </>
  );
};

export default StudentsList;
