import { useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Upload, Download, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import Papa from "papaparse";

interface BulkUploadStudentsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string | undefined;
  onSuccess: () => void;
}

interface CSVRow {
  first_name: string;
  last_name: string;
  grade?: string;
  student_id?: string;
  email?: string;
  phone?: string;
  notes?: string;
}

const BulkUploadStudentsDialog = ({ open, onOpenChange, userId, onSuccess }: BulkUploadStudentsDialogProps) => {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const downloadTemplate = () => {
    const csvContent = "first_name,last_name,grade,student_id,email,phone,notes\nJohn,Doe,12,S12345,john.doe@example.com,555-0123,Sample note\nJane,Smith,11,S12346,jane.smith@example.com,555-0124,";
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "students_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const validateRow = (row: CSVRow, index: number): string | null => {
    if (!row.first_name?.trim()) {
      return `Row ${index + 2}: First name is required`;
    }
    if (!row.last_name?.trim()) {
      return `Row ${index + 2}: Last name is required`;
    }
    if (row.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email)) {
      return `Row ${index + 2}: Invalid email format`;
    }
    return null;
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !userId) return;

    setUploading(true);
    setErrors([]);
    setProgress(0);

    Papa.parse<CSVRow>(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        const validationErrors: string[] = [];
        const validRows: CSVRow[] = [];

        results.data.forEach((row, index) => {
          const error = validateRow(row, index);
          if (error) {
            validationErrors.push(error);
          } else {
            validRows.push(row);
          }
        });

        if (validationErrors.length > 0) {
          setErrors(validationErrors);
          setUploading(false);
          return;
        }

        if (validRows.length === 0) {
          toast.error("No valid rows found in CSV file");
          setUploading(false);
          return;
        }

        // Insert students in batches
        const batchSize = 50;
        let successCount = 0;

        for (let i = 0; i < validRows.length; i += batchSize) {
          const batch = validRows.slice(i, i + batchSize);
          const studentsToInsert = batch.map(row => ({
            counselor_id: userId,
            first_name: row.first_name.trim(),
            last_name: row.last_name.trim(),
            grade: row.grade?.trim() || null,
            student_id: row.student_id?.trim() || null,
            email: row.email?.trim() || null,
            phone: row.phone?.trim() || null,
            notes: row.notes?.trim() || null,
          }));

          const { error } = await supabase
            .from("students")
            .insert(studentsToInsert);

          if (error) {
            validationErrors.push(`Batch ${Math.floor(i / batchSize) + 1}: ${error.message}`);
          } else {
            successCount += batch.length;
          }

          setProgress(Math.round(((i + batch.length) / validRows.length) * 100));
        }

        if (validationErrors.length > 0) {
          setErrors(validationErrors);
        }

        if (successCount > 0) {
          toast.success(`Successfully uploaded ${successCount} student(s)`);
          onSuccess();
          if (validationErrors.length === 0) {
            onOpenChange(false);
          }
        } else {
          toast.error("Failed to upload students");
        }

        setUploading(false);
      },
      error: (error) => {
        toast.error("Failed to parse CSV file");
        console.error(error);
        setUploading(false);
      }
    });

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Bulk Upload Students</DialogTitle>
          <DialogDescription>
            Upload a CSV file to add multiple students at once
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
              <div>
                <p className="font-medium">Download CSV Template</p>
                <p className="text-sm text-muted-foreground">
                  Use this template to format your student data
                </p>
              </div>
              <Button variant="outline" onClick={downloadTemplate}>
                <Download className="h-4 w-4 mr-2" />
                Download
              </Button>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">CSV Format Requirements:</p>
              <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                <li>Required columns: first_name, last_name</li>
                <li>Optional columns: grade, student_id, email, phone, notes</li>
                <li>Email must be in valid format if provided</li>
              </ul>
            </div>
          </div>

          <div className="space-y-4">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={handleFileUpload}
              disabled={uploading}
            />
            <Button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="w-full"
              size="lg"
            >
              <Upload className="h-4 w-4 mr-2" />
              {uploading ? "Uploading..." : "Upload CSV File"}
            </Button>

            {uploading && (
              <div className="space-y-2">
                <Progress value={progress} />
                <p className="text-sm text-center text-muted-foreground">
                  {progress}% complete
                </p>
              </div>
            )}

            {errors.length > 0 && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  <p className="font-medium mb-2">Errors found:</p>
                  <ul className="space-y-1 text-sm max-h-40 overflow-y-auto">
                    {errors.map((error, index) => (
                      <li key={index}>{error}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}
          </div>

          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={uploading}>
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default BulkUploadStudentsDialog;
