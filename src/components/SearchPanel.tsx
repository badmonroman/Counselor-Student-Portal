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
    <div className="space-y-8 animate-fade-in">
      {/* Search Header */}
      <div className="text-center mb-10">
        <h2 className="text-5xl font-bold mb-4 bg-gradient-primary bg-clip-text text-transparent">
          Search & Discover
        </h2>
        <p className="text-muted-foreground text-xl">
          Search your dashboard or explore school, college, career guidance
        </p>
      </div>

      {/* Search Bar */}
      <div className="flex gap-4 max-w-4xl mx-auto animate-slide-up">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-6 w-6 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch(searchQuery)}
            placeholder="Search students, reminders, or ask about college, careers..."
            className="pl-12 h-14 text-lg rounded-xl shadow-lg border-2 focus:border-primary transition-all"
            disabled={loading}
          />
        </div>
        <Button
          onClick={() => handleSearch(searchQuery)}
          disabled={loading || !searchQuery.trim()}
          size="lg"
          className="px-10 h-14 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105"
        >
          {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : <Search className="h-6 w-6" />}
        </Button>
      </div>

      {/* Quick Search Options */}
      <div className="max-w-4xl mx-auto">
        <p className="text-sm font-semibold mb-4 text-muted-foreground tracking-wide uppercase">Quick searches</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {quickSearchOptions.map((option) => {
            const Icon = option.icon;
            return (
              <Button
                key={option.label}
                variant="outline"
                onClick={() => handleSearch(option.query)}
                disabled={loading}
                className="h-auto py-6 flex-col gap-3 rounded-xl shadow-md hover:shadow-xl transition-all duration-200 hover:scale-105 hover:bg-gradient-primary hover:text-white border-2"
              >
                <Icon className="h-7 w-7" />
                <span className="text-sm font-medium">{option.label}</span>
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
                <Card className="p-6 shadow-xl rounded-2xl bg-gradient-card border-2 border-primary/10 animate-scale-in">
                  <div className="flex items-center gap-3 mb-5">
                    <div className="h-10 w-10 rounded-xl bg-gradient-primary flex items-center justify-center">
                      <User className="h-5 w-5 text-white" />
                    </div>
                    <h3 className="font-bold text-xl">Students Found ({results.dashboard.students.length})</h3>
                  </div>
                  <div className="space-y-3">
                    {results.dashboard.students.map((student: any) => (
                      <div key={student.id} className="p-4 bg-muted/50 rounded-xl hover:bg-muted transition-colors">
                        <p className="font-semibold text-lg">{student.first_name} {student.last_name}</p>
                        <p className="text-sm text-muted-foreground">{student.email} • Grade {student.grade}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              {results.dashboard.reminders.length > 0 && (
                <Card className="p-6 shadow-xl rounded-2xl bg-gradient-card border-2 border-primary/10 animate-scale-in">
                  <div className="flex items-center gap-3 mb-5">
                    <div className="h-10 w-10 rounded-xl bg-gradient-primary flex items-center justify-center">
                      <Bell className="h-5 w-5 text-white" />
                    </div>
                    <h3 className="font-bold text-xl">Reminders Found ({results.dashboard.reminders.length})</h3>
                  </div>
                  <div className="space-y-3">
                    {results.dashboard.reminders.map((reminder: any) => (
                      <div key={reminder.id} className="p-4 bg-muted/50 rounded-xl hover:bg-muted transition-colors">
                        <p className="font-semibold text-lg">{reminder.title}</p>
                        <p className="text-sm text-muted-foreground">{reminder.description}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              {results.dashboard.documents.length > 0 && (
                <Card className="p-6 shadow-xl rounded-2xl bg-gradient-card border-2 border-primary/10 animate-scale-in">
                  <div className="flex items-center gap-3 mb-5">
                    <div className="h-10 w-10 rounded-xl bg-gradient-primary flex items-center justify-center">
                      <FileText className="h-5 w-5 text-white" />
                    </div>
                    <h3 className="font-bold text-xl">Documents Found ({results.dashboard.documents.length})</h3>
                  </div>
                  <div className="space-y-3">
                    {results.dashboard.documents.map((doc: any) => (
                      <div key={doc.id} className="p-4 bg-muted/50 rounded-xl hover:bg-muted transition-colors">
                        <p className="font-semibold text-lg">{doc.file_name}</p>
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
            <Card className="p-8 bg-gradient-to-br from-purple-50 via-blue-50 to-indigo-50 dark:from-purple-950/20 dark:to-indigo-950/20 border-2 border-purple-200 shadow-xl rounded-2xl animate-scale-in">
              <div className="flex items-center gap-3 mb-6">
                <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center shadow-lg">
                  <BookOpen className="h-6 w-6 text-white" />
                </div>
                <h3 className="font-bold text-2xl text-purple-900 dark:text-purple-100">AI Insights & Guidance</h3>
              </div>
              <div className="prose prose-sm max-w-none dark:prose-invert bg-white/60 dark:bg-black/20 p-6 rounded-xl">
                <pre className="whitespace-pre-wrap text-sm font-sans">{results.aiInsights}</pre>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Empty State */}
      {!results && !loading && (
        <div className="text-center py-20 max-w-2xl mx-auto animate-fade-in">
          <div className="h-24 w-24 mx-auto mb-6 rounded-2xl bg-gradient-primary flex items-center justify-center">
            <Search className="h-12 w-12 text-white" />
          </div>
          <h3 className="text-2xl font-bold mb-3 bg-gradient-primary bg-clip-text text-transparent">Start searching to discover insights</h3>
          <p className="text-lg text-muted-foreground">
            Search your dashboard data or ask questions about school, grades, college applications, and career guidance
          </p>
        </div>
      )}
    </div>
  );
};

export default SearchPanel;
