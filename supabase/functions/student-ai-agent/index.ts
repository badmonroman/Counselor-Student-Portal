import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.80.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { studentId, action, data } = await req.json();
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get authorization header
    const authHeader = req.headers.get('authorization');
    if (!authHeader) {
      throw new Error('No authorization header');
    }

    // Verify user
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    if (userError || !user) {
      throw new Error('Unauthorized');
    }

    let student = null;
    let documents = null;
    let reminders = null;

    // Only fetch student data if studentId is provided
    if (studentId) {
      // Fetch student data
      const { data: studentData, error: studentError } = await supabase
        .from('students')
        .select('*')
        .eq('id', studentId)
        .eq('counselor_id', user.id)
        .single();

      if (studentError || !studentData) {
        throw new Error('Student not found');
      }
      student = studentData;

      // Fetch documents
      const { data: docsData } = await supabase
        .from('student_documents')
        .select('*')
        .eq('student_id', studentId);
      documents = docsData;

      // Fetch reminders
      const { data: remindersData } = await supabase
        .from('reminders')
        .select('*')
        .eq('student_id', studentId);
      reminders = remindersData;
    }

    let systemPrompt = '';
    let userPrompt = '';

    switch (action) {
      case 'analyze':
        if (!student) throw new Error('Student ID required for analysis');
        systemPrompt = `You are an AI counseling assistant. Analyze the student's profile, notes, and documents to provide insights and recommendations. Be specific, actionable, and empathetic.`;
        userPrompt = `Analyze this student profile:
Name: ${student.first_name} ${student.last_name}
Grade: ${student.grade || 'Not specified'}
Email: ${student.email || 'Not specified'}
Phone: ${student.phone || 'Not specified'}
Student ID: ${student.student_id || 'Not specified'}
Notes: ${student.notes || 'No notes available'}

Documents: ${documents?.length || 0} documents uploaded
Recent reminders: ${reminders?.slice(0, 5).map(r => `- ${r.title} (${r.reminder_date})`).join('\n') || 'No reminders'}

Provide:
1. Key insights about the student
2. Areas that need attention
3. Specific recommendations for the counselor
4. Suggested next steps or tasks`;
        break;

      case 'generate_profile':
        if (!student) throw new Error('Student ID required for profile generation');
        systemPrompt = `You are an AI assistant helping to create comprehensive student profiles. Based on available information, create a detailed and professional profile summary.`;
        userPrompt = `Create a comprehensive profile summary for:
Name: ${student.first_name} ${student.last_name}
Grade: ${student.grade || 'Not specified'}
Current Notes: ${student.notes || 'None'}

Generate a well-structured profile that includes:
1. Academic background and current status
2. Key characteristics and strengths
3. Areas for development
4. Recommended focus areas for counseling`;
        break;

      case 'suggest_tasks':
        if (!student) throw new Error('Student ID required for task suggestions');
        systemPrompt = `You are an AI counseling assistant. Based on the student's information, suggest specific, actionable tasks for the counselor to complete.`;
        userPrompt = `Based on this student's profile:
Name: ${student.first_name} ${student.last_name}
Grade: ${student.grade || 'Not specified'}
Notes: ${student.notes || 'No notes'}
Documents: ${documents?.length || 0} documents
Recent reminders: ${reminders?.length || 0} reminders

Suggest 3-5 specific tasks the counselor should complete. Each task should be:
- Actionable and specific
- Include a suggested priority (high/medium/low)
- Include a recommended due date (relative, e.g., "within 1 week")
Format as a JSON array of objects with: title, description, priority, suggested_date`;
        break;

      case 'custom':
        systemPrompt = `You are an AI counseling assistant helping with student management and counseling tasks.`;
        userPrompt = data.prompt || 'Provide general guidance.';
        break;

      default:
        throw new Error('Invalid action');
    }

    console.log('Calling Lovable AI with action:', action);

    // Call Lovable AI
    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${lovableApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.7,
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('AI API error:', aiResponse.status, errorText);
      throw new Error(`AI API error: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    const result = aiData.choices[0].message.content;

    console.log('AI response received successfully');

    return new Response(
      JSON.stringify({ result }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in student-ai-agent:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
