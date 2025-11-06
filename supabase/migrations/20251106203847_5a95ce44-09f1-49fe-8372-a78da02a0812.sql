-- Create profiles table for counselors
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- Create students table
CREATE TABLE public.students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  counselor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  grade TEXT,
  student_id TEXT,
  email TEXT,
  phone TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS on students
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;

-- Students policies
CREATE POLICY "Counselors can view their own students"
  ON public.students FOR SELECT
  USING (auth.uid() = counselor_id);

CREATE POLICY "Counselors can create students"
  ON public.students FOR INSERT
  WITH CHECK (auth.uid() = counselor_id);

CREATE POLICY "Counselors can update their own students"
  ON public.students FOR UPDATE
  USING (auth.uid() = counselor_id);

CREATE POLICY "Counselors can delete their own students"
  ON public.students FOR DELETE
  USING (auth.uid() = counselor_id);

-- Create reminders table
CREATE TABLE public.reminders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  counselor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  reminder_date TIMESTAMPTZ NOT NULL,
  is_completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS on reminders
ALTER TABLE public.reminders ENABLE ROW LEVEL SECURITY;

-- Reminders policies
CREATE POLICY "Counselors can view their own reminders"
  ON public.reminders FOR SELECT
  USING (auth.uid() = counselor_id);

CREATE POLICY "Counselors can create reminders"
  ON public.reminders FOR INSERT
  WITH CHECK (auth.uid() = counselor_id);

CREATE POLICY "Counselors can update their own reminders"
  ON public.reminders FOR UPDATE
  USING (auth.uid() = counselor_id);

CREATE POLICY "Counselors can delete their own reminders"
  ON public.reminders FOR DELETE
  USING (auth.uid() = counselor_id);

-- Create student_documents table for file uploads
CREATE TABLE public.student_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  counselor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_size INTEGER,
  file_type TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS on student_documents
ALTER TABLE public.student_documents ENABLE ROW LEVEL SECURITY;

-- Student documents policies
CREATE POLICY "Counselors can view their students' documents"
  ON public.student_documents FOR SELECT
  USING (auth.uid() = counselor_id);

CREATE POLICY "Counselors can upload documents"
  ON public.student_documents FOR INSERT
  WITH CHECK (auth.uid() = counselor_id);

CREATE POLICY "Counselors can delete documents"
  ON public.student_documents FOR DELETE
  USING (auth.uid() = counselor_id);

-- Create storage bucket for student documents
INSERT INTO storage.buckets (id, name, public)
VALUES ('student-documents', 'student-documents', false);

-- Storage policies for student documents
CREATE POLICY "Counselors can upload student documents"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'student-documents' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Counselors can view student documents"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'student-documents' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Counselors can delete student documents"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'student-documents' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- Function to handle new user profile creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'Counselor'),
    NEW.email
  );
  RETURN NEW;
END;
$$;

-- Trigger to create profile on user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Triggers for updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER update_students_updated_at
  BEFORE UPDATE ON public.students
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER update_reminders_updated_at
  BEFORE UPDATE ON public.reminders
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();