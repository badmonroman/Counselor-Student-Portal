import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Sparkles, Brain, ListTodo, Loader2 } from "lucide-react";

interface AIAgentPanelProps {
  studentId: string;
  onTasksGenerated?: (tasks: any[]) => void;
}

export const AIAgentPanel = ({ studentId, onTasksGenerated }: AIAgentPanelProps) => {
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState("");
  const [customPrompt, setCustomPrompt] = useState("");

  const callAIAgent = async (action: string, data?: any) => {
    setLoading(true);
    try {
      const { data: functionData, error } = await supabase.functions.invoke('student-ai-agent', {
        body: { studentId, action, data }
      });

      if (error) throw error;

      return functionData.result;
    } catch (error) {
      console.error('AI Agent error:', error);
      toast.error('Failed to get AI response');
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyze = async () => {
    try {
      const result = await callAIAgent('analyze');
      setAnalysis(result);
      toast.success('Analysis complete');
    } catch (error) {
      // Error already handled
    }
  };

  const handleGenerateProfile = async () => {
    try {
      const result = await callAIAgent('generate_profile');
      setAnalysis(result);
      toast.success('Profile generated');
    } catch (error) {
      // Error already handled
    }
  };

  const handleSuggestTasks = async () => {
    try {
      const result = await callAIAgent('suggest_tasks');
      setAnalysis(result);
      
      // Try to parse and create reminders
      try {
        const tasks = JSON.parse(result);
        if (Array.isArray(tasks) && onTasksGenerated) {
          onTasksGenerated(tasks);
        }
      } catch (e) {
        // If not parseable, just show the result
      }
      
      toast.success('Task suggestions generated');
    } catch (error) {
      // Error already handled
    }
  };

  const handleCustomQuery = async () => {
    if (!customPrompt.trim()) {
      toast.error('Please enter a prompt');
      return;
    }

    try {
      const result = await callAIAgent('custom', { prompt: customPrompt });
      setAnalysis(result);
      setCustomPrompt("");
      toast.success('AI response received');
    } catch (error) {
      // Error already handled
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap">
        <Button 
          onClick={handleAnalyze} 
          disabled={loading}
          size="sm"
          className="gap-2"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Brain className="h-4 w-4" />}
          Analyze Student
        </Button>
        
        <Button 
          onClick={handleGenerateProfile} 
          disabled={loading}
          size="sm"
          variant="outline"
          className="gap-2"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          Generate Profile
        </Button>
        
        <Button 
          onClick={handleSuggestTasks} 
          disabled={loading}
          size="sm"
          variant="outline"
          className="gap-2"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ListTodo className="h-4 w-4" />}
          Suggest Tasks
        </Button>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium">Custom Query</label>
        <div className="flex gap-2">
          <Textarea
            value={customPrompt}
            onChange={(e) => setCustomPrompt(e.target.value)}
            placeholder="Ask anything about this student..."
            className="min-h-[80px]"
            disabled={loading}
          />
          <Button 
            onClick={handleCustomQuery} 
            disabled={loading || !customPrompt.trim()}
            size="sm"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Send"}
          </Button>
        </div>
      </div>

      {analysis && (
        <Card className="p-4 bg-gradient-to-br from-purple-50 to-indigo-50 dark:from-purple-950/20 dark:to-indigo-950/20 border-purple-200 dark:border-purple-800">
          <div className="flex items-start gap-2 mb-2">
            <Sparkles className="h-5 w-5 text-purple-600 dark:text-purple-400 mt-1" />
            <h4 className="font-semibold text-purple-900 dark:text-purple-100">AI Analysis</h4>
          </div>
          <div className="prose prose-sm max-w-none dark:prose-invert">
            <pre className="whitespace-pre-wrap text-sm font-sans">{analysis}</pre>
          </div>
        </Card>
      )}
    </div>
  );
};
