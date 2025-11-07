import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Search, Loader2, BookOpen, GraduationCap, Briefcase, TrendingUp, User, FileText, Bell } from "lucide-react";

interface SearchPanelProps {
  userId?: string;
}

const SearchPanel = ({ userId }: SearchPanelProps) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any>(null);

  const quickSearchOptions = [
    { label: "College Applications", query: "Tell me about college application process and deadlines", icon: GraduationCap },
    { label: "Career Guidance", query: "What career paths are available for high school students?", icon: Briefcase },
    { label: "Study Tips", query: "Give me effective study techniques for high school students", icon: BookOpen },
    { label: "Grade Improvement", query: "How can students improve their grades and GPA?", icon: TrendingUp },
  ];

  const handleSearch = async (query: string) => {
    if (!query.trim()) {
      toast.error("Please enter a search query");
      return;
    }

    setLoading(true);
    setSearchQuery(query);

    try {
      // First, search in dashboard data
      const dashboardResults: any = {
        students: [],
        reminders: [],
        documents: []
      };

      if (userId) {
        // Search students
        const { data: students } = await supabase
          .from("students")
          .select("*")
          .eq("counselor_id", userId)
          .or(`first_name.ilike.%${query}%,last_name.ilike.%${query}%,email.ilike.%${query}%,grade.ilike.%${query}%`);
        
        dashboardResults.students = students || [];

        // Search reminders
        const { data: reminders } = await supabase
          .from("reminders")
          .select("*")
          .eq("counselor_id", userId)
          .or(`title.ilike.%${query}%,description.ilike.%${query}%`);
        
        dashboardResults.reminders = reminders || [];

        // Search documents
        const { data: documents } = await supabase
          .from("student_documents")
          .select("*, students(first_name, last_name)")
          .eq("counselor_id", userId)
          .ilike("file_name", `%${query}%`);
        
        dashboardResults.documents = documents || [];
      }

      // Get AI insights about the query
      const { data: aiResponse, error: aiError } = await supabase.functions.invoke('student-ai-agent', {
        body: { 
          action: 'custom',
          data: { 
            prompt: `You are a school counselor AI assistant. Provide helpful information about: ${query}. Include practical advice, resources, and actionable steps. Format your response in a clear, organized way.`
          }
        }
      });

      if (aiError) throw aiError;

      setResults({
        dashboard: dashboardResults,
        aiInsights: aiResponse.result
      });

      toast.success("Search complete");
    } catch (error) {
      console.error('Search error:', error);
      toast.error("Failed to complete search");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search Header */}
      <div className="text-center mb-8">
        <h2 className="text-4xl font-bold mb-3 bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
          Search & Discover
        </h2>
        <p className="text-muted-foreground text-lg">
          Search your dashboard or explore school, college, career guidance
        </p>
      </div>

      {/* Search Bar */}
      <div className="flex gap-3 max-w-3xl mx-auto">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch(searchQuery)}
            placeholder="Search students, reminders, or ask about college, careers..."
            className="pl-10 h-12 text-lg"
            disabled={loading}
          />
        </div>
        <Button 
          onClick={() => handleSearch(searchQuery)} 
          disabled={loading || !searchQuery.trim()}
          size="lg"
          className="px-8"
        >
          {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Search className="h-5 w-5" />}
        </Button>
      </div>

      {/* Quick Search Options */}
      <div className="max-w-3xl mx-auto">
        <p className="text-sm font-medium mb-3 text-muted-foreground">Quick searches:</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {quickSearchOptions.map((option) => {
            const Icon = option.icon;
            return (
              <Button
                key={option.label}
                variant="outline"
                onClick={() => handleSearch(option.query)}
                disabled={loading}
                className="h-auto py-4 flex-col gap-2"
              >
                <Icon className="h-5 w-5" />
                <span className="text-xs">{option.label}</span>
              </Button>
            );
          })}
        </div>
      </div>

      {/* Results */}
      {results && (
        <div className="space-y-6 max-w-5xl mx-auto">
          {/* Dashboard Results */}
          {results.dashboard && (
            <>
              {results.dashboard.students.length > 0 && (
                <Card className="p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <User className="h-5 w-5 text-primary" />
                    <h3 className="font-semibold text-lg">Students Found ({results.dashboard.students.length})</h3>
                  </div>
                  <div className="space-y-2">
                    {results.dashboard.students.map((student: any) => (
                      <div key={student.id} className="p-3 bg-muted/50 rounded-lg">
                        <p className="font-medium">{student.first_name} {student.last_name}</p>
                        <p className="text-sm text-muted-foreground">{student.email} • Grade {student.grade}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              {results.dashboard.reminders.length > 0 && (
                <Card className="p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Bell className="h-5 w-5 text-primary" />
                    <h3 className="font-semibold text-lg">Reminders Found ({results.dashboard.reminders.length})</h3>
                  </div>
                  <div className="space-y-2">
                    {results.dashboard.reminders.map((reminder: any) => (
                      <div key={reminder.id} className="p-3 bg-muted/50 rounded-lg">
                        <p className="font-medium">{reminder.title}</p>
                        <p className="text-sm text-muted-foreground">{reminder.description}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              {results.dashboard.documents.length > 0 && (
                <Card className="p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <FileText className="h-5 w-5 text-primary" />
                    <h3 className="font-semibold text-lg">Documents Found ({results.dashboard.documents.length})</h3>
                  </div>
                  <div className="space-y-2">
                    {results.dashboard.documents.map((doc: any) => (
                      <div key={doc.id} className="p-3 bg-muted/50 rounded-lg">
                        <p className="font-medium">{doc.file_name}</p>
                        {doc.students && (
                          <p className="text-sm text-muted-foreground">
                            Student: {doc.students.first_name} {doc.students.last_name}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </>
          )}

          {/* AI Insights */}
          {results.aiInsights && (
            <Card className="p-6 bg-gradient-to-br from-purple-50 to-indigo-50 dark:from-purple-950/20 dark:to-indigo-950/20 border-purple-200">
              <div className="flex items-center gap-2 mb-4">
                <BookOpen className="h-5 w-5 text-purple-600" />
                <h3 className="font-semibold text-lg text-purple-900 dark:text-purple-100">AI Insights & Guidance</h3>
              </div>
              <div className="prose prose-sm max-w-none dark:prose-invert">
                <pre className="whitespace-pre-wrap text-sm font-sans">{results.aiInsights}</pre>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Empty State */}
      {!results && !loading && (
        <div className="text-center py-12 max-w-2xl mx-auto">
          <Search className="h-16 w-16 mx-auto mb-4 text-muted-foreground/50" />
          <p className="text-lg text-muted-foreground mb-2">Start searching to discover insights</p>
          <p className="text-sm text-muted-foreground">
            Search your dashboard data or ask questions about school, grades, college applications, and career guidance
          </p>
        </div>
      )}
    </div>
  );
};

export default SearchPanel;
