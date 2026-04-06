import { useState, useEffect } from "react";
import { 
  useGetStudentProfile, 
  useUpdateStudentProfile,
  getGetStudentProfileQueryKey
} from "@workspace/api-client-react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Settings as SettingsIcon, User, Target, Book, Clock } from "lucide-react";

export default function Settings() {
  const { data: profile, isLoading } = useGetStudentProfile();
  const updateProfile = useUpdateStudentProfile();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    name: "",
    examName: "",
    examDate: "",
    targetUniversity: "",
    targetDepartment: "",
    dailyGoalMinutes: "120",
  });

  useEffect(() => {
    if (profile) {
      setFormData({
        name: profile.name || "",
        examName: profile.examName || "",
        examDate: profile.examDate ? profile.examDate.substring(0, 10) : "",
        targetUniversity: profile.targetUniversity || "",
        targetDepartment: profile.targetDepartment || "",
        dailyGoalMinutes: profile.dailyGoalMinutes.toString(),
      });
    }
  }, [profile]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    updateProfile.mutate(
      { 
        data: {
          name: formData.name,
          examName: formData.examName,
          examDate: formData.examDate || null,
          targetUniversity: formData.targetUniversity || null,
          targetDepartment: formData.targetDepartment || null,
          dailyGoalMinutes: parseInt(formData.dailyGoalMinutes) || 120,
        }
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetStudentProfileQueryKey() });
          toast({
            title: "Profil güncellendi",
            description: "Değişiklikler başarıyla kaydedildi.",
          });
        }
      }
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Profile & Settings</h1>
        <Skeleton className="h-[600px] max-w-2xl rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500 max-w-2xl">
      <div>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
          <SettingsIcon className="h-8 w-8 text-primary" /> Profile & Settings
        </h1>
        <p className="text-muted-foreground mt-1">Configure your exam goals and personal details.</p>
      </div>

      <Card className="shadow-sm border-primary/10">
        <CardHeader>
          <CardTitle>Personal Details</CardTitle>
          <CardDescription>This information helps your AI coach personalize your experience.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            
            <div className="space-y-4">
              <div className="flex items-center gap-2 font-semibold text-primary border-b pb-2">
                <User className="h-4 w-4" /> Basic Info
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name</Label>
                  <Input id="name" name="name" value={formData.name} onChange={handleChange} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="examName">Exam Type</Label>
                  <Input id="examName" name="examName" value={formData.examName} onChange={handleChange} placeholder="e.g. YKS, LGS" required />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-2 font-semibold text-primary border-b pb-2 mt-4">
                <Target className="h-4 w-4" /> Goals
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="targetUniversity">Target University</Label>
                  <Input id="targetUniversity" name="targetUniversity" value={formData.targetUniversity} onChange={handleChange} placeholder="e.g. Boğaziçi Üniversitesi" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="targetDepartment">Target Department</Label>
                  <Input id="targetDepartment" name="targetDepartment" value={formData.targetDepartment} onChange={handleChange} placeholder="e.g. Bilgisayar Mühendisliği" />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-2 font-semibold text-primary border-b pb-2 mt-4">
                <Clock className="h-4 w-4" /> Planning
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="examDate">Exam Date</Label>
                  <Input id="examDate" type="date" name="examDate" value={formData.examDate} onChange={handleChange} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dailyGoalMinutes">Daily Study Goal (Minutes)</Label>
                  <Input id="dailyGoalMinutes" type="number" name="dailyGoalMinutes" value={formData.dailyGoalMinutes} onChange={handleChange} min="10" required />
                </div>
              </div>
            </div>

            <div className="pt-4 flex justify-end">
              <Button type="submit" size="lg" disabled={updateProfile.isPending}>
                {updateProfile.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
