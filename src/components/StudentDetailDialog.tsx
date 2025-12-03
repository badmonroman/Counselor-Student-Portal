import { useState, useRef, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Upload, FileText, Trash2, User, FileIcon, StickyNote, Sparkles } from "lucide-react";
import { AIAgentPanel } from "./AIAgentPanel";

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

interface Document {
  id: string;
  file_name: string;
  file_path: string;
  file_size: number | null;
  created_at: string;
}

interface StudentDetailDialogProps {
  student: Student;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: () => void;
}

const StudentDetailDialog = ({ student, open, onOpenChange, onUpdate }: StudentDetailDialogProps) => {
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [formData, setFormData] = useState(student);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setFormData(student);
      loadDocuments();
    }
  }, [open, student]);

  const loadDocuments = async () => {
    const { data, error } = await supabase
      .from("student_documents")
      .select("*")
      .eq("student_id", student.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Failed to load documents:", error);
    } else {
      setDocuments(data || []);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const { error } = await supabase
      .from("students")
      .update(formData)
      .eq("id", student.id);

    if (error) {
      toast.error("Failed to update student");
      console.error(error);
    } else {
      toast.success("Student updated successfully!");
      onUpdate();
      onOpenChange(false);
    }
    setLoading(false);
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const fileExt = file.name.split(".").pop();
    const filePath = `${user.id}/${student.id}/${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from("student-documents")
      .upload(filePath, file);

    if (uploadError) {
      toast.error("Failed to upload file");
      console.error(uploadError);
      setUploading(false);
      return;
    }

    const { error: dbError } = await supabase.from("student_documents").insert([
      {
        student_id: student.id,
        counselor_id: user.id,
        file_name: file.name,
        file_path: filePath,
        file_size: file.size,
        file_type: file.type,
      },
    ]);

    if (dbError) {
      toast.error("Failed to save document record");
      console.error(dbError);
    } else {
      toast.success("Document uploaded successfully!");
      loadDocuments();
    }
    setUploading(false);
  };

  const handleDeleteDocument = async (doc: Document) => {
    const { error: storageError } = await supabase.storage
      .from("student-documents")
      .remove([doc.file_path]);

    if (storageError) {
      toast.error("Failed to delete file");
      console.error(storageError);
      return;
    }

    const { error: dbError } = await supabase
      .from("student_documents")
      .delete()
      .eq("id", doc.id);

    if (dbError) {
      toast.error("Failed to delete document record");
      console.error(dbError);
    } else {
      toast.success("Document deleted");
      loadDocuments();
    }
  };

  const handleDownloadDocument = async (doc: Document) => {
    const { data, error } = await supabase.storage
      .from("student-documents")
      .download(doc.file_path);

    if (error) {
      toast.error("Failed to download file");
      console.error(error);
      return;
    }

    const url = URL.createObjectURL(data);
    const a = document.createElement("a");
    a.href = url;
    a.download = doc.file_name;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-hidden flex flex-col bg-gradient-card border-2 border-primary/10 shadow-2xl">
        <DialogHeader className="border-b border-primary/10 pb-4">
          <DialogTitle className="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent">
            {formData.first_name} {formData.last_name}
          </DialogTitle>
          <DialogDescription className="text-base">View and edit student details</DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="info" className="flex-1 flex gap-6 overflow-hidden">
          <TabsList className="flex flex-col h-fit w-48 bg-gradient-to-b from-muted/50 to-muted/30 border border-primary/10 rounded-xl p-2 gap-2">
            <TabsTrigger value="info" className="w-full justify-start gap-3 py-3 data-[state=active]:bg-gradient-primary data-[state=active]:text-white data-[state=active]:shadow-lg rounded-lg transition-all duration-200">
              <User className="h-5 w-5" />
              <span className="font-medium">Information</span>
            </TabsTrigger>
            <TabsTrigger value="documents" className="w-full justify-start gap-3 py-3 data-[state=active]:bg-gradient-primary data-[state=active]:text-white data-[state=active]:shadow-lg rounded-lg transition-all duration-200">
              <FileIcon className="h-5 w-5" />
              <span className="font-medium">Documents</span>
            </TabsTrigger>
            <TabsTrigger value="notes" className="w-full justify-start gap-3 py-3 data-[state=active]:bg-gradient-primary data-[state=active]:text-white data-[state=active]:shadow-lg rounded-lg transition-all duration-200">
              <StickyNote className="h-5 w-5" />
              <span className="font-medium">Notes</span>
            </TabsTrigger>
            <TabsTrigger value="ai-agent" className="w-full justify-start gap-3 py-3 data-[state=active]:bg-gradient-primary data-[state=active]:text-white data-[state=active]:shadow-lg rounded-lg transition-all duration-200">
              <Sparkles className="h-5 w-5" />
              <span className="font-medium">AI Agent</span>
            </TabsTrigger>
          </TabsList>

          <div className="flex-1 overflow-y-auto pr-2">
            <TabsContent value="info" className="mt-0">
              <form onSubmit={handleUpdate} className="space-y-6">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit_first_name">First Name</Label>
                    <Input
                      id="edit_first_name"
                      value={formData.first_name}
                      onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                      required
                      disabled={loading}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit_last_name">Last Name</Label>
                    <Input
                      id="edit_last_name"
                      value={formData.last_name}
                      onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                      required
                      disabled={loading}
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit_grade">Grade</Label>
                    <Input
                      id="edit_grade"
                      value={formData.grade || ""}
                      onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                      disabled={loading}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit_student_id">Student ID</Label>
                    <Input
                      id="edit_student_id"
                      value={formData.student_id || ""}
                      onChange={(e) => setFormData({ ...formData, student_id: e.target.value })}
                      disabled={loading}
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit_email">Email</Label>
                    <Input
                      id="edit_email"
                      type="email"
                      value={formData.email || ""}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      disabled={loading}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit_phone">Phone</Label>
                    <Input
                      id="edit_phone"
                      type="tel"
                      value={formData.phone || ""}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      disabled={loading}
                    />
                  </div>
                </div>

                <div className="flex gap-2 justify-end">
                  <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={loading}>
                    {loading ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </form>
            </TabsContent>

            <TabsContent value="documents" className="mt-0">
              <Card className="border-2 border-primary/10 shadow-lg">
                <CardHeader className="bg-gradient-to-r from-muted/30 to-muted/10">
                  <CardTitle className="flex items-center justify-between">
                    <span className="flex items-center gap-3 text-xl">
                      <div className="h-10 w-10 rounded-xl bg-gradient-primary flex items-center justify-center">
                        <FileText className="h-5 w-5 text-white" />
                      </div>
                      <span className="font-bold">Documents</span>
                    </span>
                    <Button
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading}
                      className="shadow-md hover:shadow-lg transition-all"
                    >
                      <Upload className="h-4 w-4 mr-2" />
                      {uploading ? "Uploading..." : "Upload"}
                    </Button>
                  </CardTitle>
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    onChange={handleFileUpload}
                    disabled={uploading}
                  />
                </CardHeader>
                <CardContent>
                  {documents.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      No documents uploaded yet
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {documents.map((doc) => (
                        <div
                          key={doc.id}
                          className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50"
                        >
                          <button
                            type="button"
                            onClick={() => handleDownloadDocument(doc)}
                            className="flex-1 text-left hover:underline"
                          >
                            <p className="font-medium">{doc.file_name}</p>
                            <p className="text-sm text-muted-foreground">
                              {doc.file_size && `${(doc.file_size / 1024).toFixed(2)} KB`}
                            </p>
                          </button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDeleteDocument(doc)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="notes" className="mt-0">
              <Card className="border-2 border-primary/10 shadow-lg">
                <CardHeader className="bg-gradient-to-r from-muted/30 to-muted/10">
                  <CardTitle className="flex items-center gap-3 text-xl">
                    <div className="h-10 w-10 rounded-xl bg-gradient-primary flex items-center justify-center">
                      <StickyNote className="h-5 w-5 text-white" />
                    </div>
                    <span className="font-bold">Notes</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleUpdate} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="edit_notes">Student Notes</Label>
                      <Textarea
                        id="edit_notes"
                        value={formData.notes || ""}
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                        disabled={loading}
                        rows={12}
                        placeholder="Add notes about this student..."
                      />
                    </div>
                    <div className="flex gap-2 justify-end">
                      <Button type="submit" disabled={loading}>
                        {loading ? "Saving..." : "Save Notes"}
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="ai-agent" className="mt-0">
              <Card className="border-2 border-primary/10 shadow-lg">
                <CardHeader className="bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-950/20 dark:to-indigo-950/20">
                  <CardTitle className="flex items-center gap-3 text-xl">
                    <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center shadow-lg">
                      <Sparkles className="h-5 w-5 text-white" />
                    </div>
                    <span className="font-bold">AI Counseling Assistant</span>
                  </CardTitle>
                  <DialogDescription className="text-base mt-2">
                    Analyze student profile, generate insights, and get recommendations
                  </DialogDescription>
                </CardHeader>
                <CardContent>
                  <AIAgentPanel 
                    studentId={student.id}
                    onTasksGenerated={(tasks) => {
                      toast.success(`Generated ${tasks.length} task suggestions`);
                    }}
                  />
                </CardContent>
              </Card>
            </TabsContent>
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default StudentDetailDialog;
