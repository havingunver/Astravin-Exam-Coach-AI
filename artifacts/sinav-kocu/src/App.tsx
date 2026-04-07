import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/layout";
import { QuickChat } from "@/components/quick-chat";
import { ErrorBoundary } from "@/components/error-boundary";
import { Onboarding } from "@/components/onboarding";
import { useState, useEffect } from "react";

import Dashboard from "@/pages/dashboard";
import Subjects from "@/pages/subjects";
import StudyPlan from "@/pages/study-plan";
import Sessions from "@/pages/sessions";
import Coach from "@/pages/coach";
import Settings from "@/pages/settings";
import NotFound from "@/pages/not-found";

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";
const ONBOARDING_KEY = "sinav-kocu-onboarding-done";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false },
  },
});

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/subjects" component={Subjects} />
        <Route path="/study-plan" component={StudyPlan} />
        <Route path="/sessions" component={Sessions} />
        <Route path="/coach" component={Coach} />
        <Route path="/settings" component={Settings} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function AppContent() {
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    const done = localStorage.getItem(ONBOARDING_KEY);
    if (!done) {
      // Check if student already has a name set
      fetch(`${BASE}/api/students/me`)
        .then(r => r.json())
        .then(student => {
          if (!student?.name || student.name === "Öğrenci" || student.name === "Ali Yıldız") {
            setShowOnboarding(true);
          } else {
            localStorage.setItem(ONBOARDING_KEY, "1");
          }
        })
        .catch(() => {});
    }
  }, []);

  const handleOnboardingComplete = async (data: {
    name: string;
    examName: string;
    examDate: string;
    targetUniversity: string;
    targetDepartment: string;
    dailyGoalMinutes: number;
    studentLevel: string;
    studyHoursAvailable: number;
  }) => {
    await fetch(`${BASE}/api/students/me`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: data.name,
        examName: data.examName,
        examDate: data.examDate || null,
        targetUniversity: data.targetUniversity || null,
        targetDepartment: data.targetDepartment || null,
        dailyGoalMinutes: data.dailyGoalMinutes,
      }),
    });
    localStorage.setItem(ONBOARDING_KEY, "1");
    setShowOnboarding(false);
    queryClient.invalidateQueries();
  };

  return (
    <>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
        <Router />
      </WouterRouter>
      <QuickChat />
      <Toaster />
      {showOnboarding && (
        <Onboarding onComplete={handleOnboardingComplete} />
      )}
    </>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <AppContent />
        </TooltipProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
