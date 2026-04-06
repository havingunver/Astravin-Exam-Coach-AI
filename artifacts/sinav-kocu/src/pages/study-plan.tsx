import { useState } from "react";
import { 
  useListStudyPlans, 
  useCreateStudyPlan, 
  useDeleteStudyPlan,
  useCreateStudyTask,
  useUpdateStudyTask,
  useDeleteStudyTask,
  useListSubjects,
  getListStudyPlansQueryKey
} from "@workspace/api-client-react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Calendar, Clock, Trash2, CheckCircle2, Circle, AlertCircle, ArrowRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { format, parseISO, isPast, isToday, addDays } from "date-fns";

export default function StudyPlan() {
  const { data: plans, isLoading: plansLoading } = useListStudyPlans();
  const { data: subjects, isLoading: subjectsLoading } = useListSubjects();
  
  const [isAddPlanOpen, setIsAddPlanOpen] = useState(false);
  const [isAddTaskOpen, setIsAddTaskOpen] = useState<{open: boolean, planId: number | null}>({open: false, planId: null});
  
  // Plan form state
  const [planTitle, setPlanTitle] = useState("");
  const [planDesc, setPlanDesc] = useState("");
  const [startDate, setStartDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(addDays(new Date(), 7), 'yyyy-MM-dd'));

  // Task form state
  const [taskTitle, setTaskTitle] = useState("");
  const [taskSubjectId, setTaskSubjectId] = useState<string>("none");
  const [taskDate, setTaskDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [taskDuration, setTaskDuration] = useState("60");

  const queryClient = useQueryClient();
  const createPlan = useCreateStudyPlan();
  const deletePlan = useDeleteStudyPlan();
  const createTask = useCreateStudyTask();
  const updateTask = useUpdateStudyTask();
  const deleteTask = useDeleteStudyTask();

  const handleCreatePlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!planTitle.trim()) return;
    
    createPlan.mutate(
      { data: { title: planTitle, description: planDesc, startDate, endDate } },
      {
        onSuccess: () => {
          setIsAddPlanOpen(false);
          setPlanTitle("");
          setPlanDesc("");
          queryClient.invalidateQueries({ queryKey: getListStudyPlansQueryKey() });
        }
      }
    );
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim() || !isAddTaskOpen.planId) return;
    
    createTask.mutate(
      { 
        data: { 
          planId: isAddTaskOpen.planId,
          title: taskTitle,
          subjectId: taskSubjectId === "none" ? null : parseInt(taskSubjectId),
          scheduledDate: taskDate,
          durationMinutes: parseInt(taskDuration) || 60
        } 
      },
      {
        onSuccess: () => {
          setIsAddTaskOpen({open: false, planId: null});
          setTaskTitle("");
          setTaskSubjectId("none");
          queryClient.invalidateQueries({ queryKey: getListStudyPlansQueryKey() });
        }
      }
    );
  };

  const toggleTaskCompletion = (taskId: number, isCompleted: boolean) => {
    updateTask.mutate(
      { id: taskId, data: { isCompleted: !isCompleted } },
      { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListStudyPlansQueryKey() }) }
    );
  };

  if (plansLoading || subjectsLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Study Plan</h1>
        <Skeleton className="h-[400px] w-full rounded-xl" />
      </div>
    );
  }

  const activePlan = plans?.[0]; // Assuming the API returns the active plan first, or we just show the first one

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Study Plan</h1>
          <p className="text-muted-foreground">Organize your daily tasks and hit your goals.</p>
        </div>
        <Dialog open={isAddPlanOpen} onOpenChange={setIsAddPlanOpen}>
          <DialogTrigger asChild>
            <Button className="shrink-0"><Plus className="h-4 w-4 mr-2" /> New Plan</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Study Plan</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreatePlan} className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input id="title" value={planTitle} onChange={e => setPlanTitle(e.target.value)} placeholder="e.g. November Sprint" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="desc">Description (Optional)</Label>
                <Input id="desc" value={planDesc} onChange={e => setPlanDesc(e.target.value)} placeholder="Focus on weak areas" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="start">Start Date</Label>
                  <Input id="start" type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="end">End Date</Label>
                  <Input id="end" type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={!planTitle.trim() || createPlan.isPending}>
                Create Plan
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {!activePlan ? (
        <Card className="flex flex-col items-center justify-center p-12 text-center border-dashed">
          <Calendar className="h-12 w-12 text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-semibold">No active study plan</h3>
          <p className="text-muted-foreground mt-1 mb-4">Create a plan to organize your study tasks.</p>
          <Button onClick={() => setIsAddPlanOpen(true)} variant="outline">Create Plan</Button>
        </Card>
      ) : (
        <div className="space-y-6">
          <Card className="border-primary/20 shadow-sm overflow-hidden">
            <div className="bg-primary/5 px-6 py-4 border-b border-primary/10 flex justify-between items-center">
              <div>
                <h2 className="text-xl font-bold text-primary">{activePlan.title}</h2>
                <div className="text-sm text-muted-foreground mt-1 flex items-center gap-2">
                  <Calendar className="h-3 w-3" />
                  {format(parseISO(activePlan.startDate), 'MMM d, yyyy')} - {format(parseISO(activePlan.endDate), 'MMM d, yyyy')}
                </div>
              </div>
              <Button variant="destructive" size="sm" variant="ghost" className="text-destructive hover:bg-destructive/10" onClick={() => deletePlan.mutate({ id: activePlan.id }, { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListStudyPlansQueryKey() }) })}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-semibold">Tasks</h3>
                <Dialog 
                  open={isAddTaskOpen.open} 
                  onOpenChange={(open) => setIsAddTaskOpen({open, planId: open ? activePlan.id : null})}
                >
                  <DialogTrigger asChild>
                    <Button size="sm"><Plus className="h-4 w-4 mr-2" /> Add Task</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add Task to Plan</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleCreateTask} className="space-y-4 pt-4">
                      <div className="space-y-2">
                        <Label>Task Title</Label>
                        <Input value={taskTitle} onChange={e => setTaskTitle(e.target.value)} placeholder="e.g. Solve Math Test 3" />
                      </div>
                      <div className="space-y-2">
                        <Label>Subject</Label>
                        <Select value={taskSubjectId} onValueChange={setTaskSubjectId}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select subject" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">None / General</SelectItem>
                            {subjects?.map(s => (
                              <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Date</Label>
                          <Input type="date" value={taskDate} onChange={e => setTaskDate(e.target.value)} />
                        </div>
                        <div className="space-y-2">
                          <Label>Duration (min)</Label>
                          <Input type="number" value={taskDuration} onChange={e => setTaskDuration(e.target.value)} min="5" step="5" />
                        </div>
                      </div>
                      <Button type="submit" className="w-full" disabled={!taskTitle.trim() || createTask.isPending}>
                        Add Task
                      </Button>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>

              {activePlan.tasks && activePlan.tasks.length > 0 ? (
                <div className="space-y-3">
                  {/* Sort tasks: incomplete first, then by date */}
                  {activePlan.tasks
                    .sort((a, b) => {
                      if (a.isCompleted !== b.isCompleted) return a.isCompleted ? 1 : -1;
                      return new Date(a.scheduledDate).getTime() - new Date(b.scheduledDate).getTime();
                    })
                    .map(task => {
                      const subject = subjects?.find(s => s.id === task.subjectId);
                      const isOverdue = !task.isCompleted && isPast(parseISO(task.scheduledDate)) && !isToday(parseISO(task.scheduledDate));
                      const isDueToday = !task.isCompleted && isToday(parseISO(task.scheduledDate));

                      return (
                        <div 
                          key={task.id} 
                          className={`flex items-center justify-between p-4 rounded-xl border transition-colors ${
                            task.isCompleted ? 'bg-muted/30 border-muted opacity-60' : 'bg-card hover:border-primary/50'
                          }`}
                        >
                          <div className="flex items-start gap-4">
                            <button 
                              onClick={() => toggleTaskCompletion(task.id, task.isCompleted)}
                              className="mt-0.5 shrink-0 text-muted-foreground hover:text-primary transition-colors focus:outline-none"
                            >
                              {task.isCompleted ? (
                                <CheckCircle2 className="h-6 w-6 text-green-500" />
                              ) : (
                                <Circle className="h-6 w-6" />
                              )}
                            </button>
                            <div>
                              <p className={`font-medium ${task.isCompleted ? 'line-through text-muted-foreground' : ''}`}>
                                {task.title}
                              </p>
                              <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                                {subject && (
                                  <span className="flex items-center gap-1">
                                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: subject.color }}></div>
                                    {subject.name}
                                  </span>
                                )}
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" /> {task.durationMinutes} min
                                </span>
                                <span className={`flex items-center gap-1 ${
                                  isOverdue ? 'text-destructive font-medium' : isDueToday ? 'text-primary font-medium' : ''
                                }`}>
                                  <Calendar className="h-3 w-3" /> 
                                  {isOverdue ? 'Overdue' : isDueToday ? 'Today' : format(parseISO(task.scheduledDate), 'MMM d')}
                                </span>
                              </div>
                            </div>
                          </div>
                          
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 lg:opacity-100"
                            onClick={() => deleteTask.mutate({ id: task.id }, { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListStudyPlansQueryKey() }) })}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      );
                    })}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground bg-muted/20 rounded-xl border border-dashed">
                  <p>No tasks in this plan yet.</p>
                </div>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
