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
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Calendar, Clock, Trash2, CheckCircle2, Circle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { format, parseISO, isPast, isToday, addDays, startOfWeek, isSameDay } from "date-fns";
import { tr } from "date-fns/locale";

const WEEK_DAYS = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];

export default function StudyPlan() {
  const { data: plans, isLoading: plansLoading } = useListStudyPlans();
  const { data: subjects, isLoading: subjectsLoading } = useListSubjects();
  
  const [isAddPlanOpen, setIsAddPlanOpen] = useState(false);
  const [isAddTaskOpen, setIsAddTaskOpen] = useState<{open: boolean, planId: number | null}>({open: false, planId: null});
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  
  const [planTitle, setPlanTitle] = useState("");
  const [planDesc, setPlanDesc] = useState("");
  const [startDate, setStartDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(addDays(new Date(), 7), 'yyyy-MM-dd'));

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
        <h1 className="text-3xl font-bold tracking-tight">Çalışma Planı</h1>
        <Skeleton className="h-[200px] w-full rounded-xl" />
        <Skeleton className="h-[400px] w-full rounded-xl" />
      </div>
    );
  }

  const activePlan = plans?.[0];

  // Build the current week days (Monday-based)
  const today = new Date();
  const weekStart = startOfWeek(today, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  // Map tasks to their days
  const tasksByDay = (day: Date) =>
    activePlan?.tasks?.filter(t => isSameDay(parseISO(t.scheduledDate), day)) ?? [];

  // Filter tasks for the selected day (or all tasks if none selected)
  const filteredTasks = selectedDay
    ? activePlan?.tasks?.filter(t => isSameDay(parseISO(t.scheduledDate), selectedDay)) ?? []
    : activePlan?.tasks ?? [];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Çalışma Planı</h1>
          <p className="text-muted-foreground">Günlük görevlerini organize et ve hedeflerine ulaş.</p>
        </div>
        <Dialog open={isAddPlanOpen} onOpenChange={setIsAddPlanOpen}>
          <DialogTrigger asChild>
            <Button className="shrink-0"><Plus className="h-4 w-4 mr-2" /> Yeni Plan</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Çalışma Planı Oluştur</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreatePlan} className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="title">Plan Adı</Label>
                <Input id="title" value={planTitle} onChange={e => setPlanTitle(e.target.value)} placeholder="ör. Kasım Süreci" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="desc">Açıklama (İsteğe Bağlı)</Label>
                <Input id="desc" value={planDesc} onChange={e => setPlanDesc(e.target.value)} placeholder="Zayıf konulara odaklan" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="start">Başlangıç</Label>
                  <Input id="start" type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="end">Bitiş</Label>
                  <Input id="end" type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={!planTitle.trim() || createPlan.isPending}>
                Plan Oluştur
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {!activePlan ? (
        <Card className="flex flex-col items-center justify-center p-12 text-center border-dashed">
          <Calendar className="h-12 w-12 text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-semibold">Henüz aktif plan yok</h3>
          <p className="text-muted-foreground mt-1 mb-4">Görevlerini organize etmek için bir plan oluştur.</p>
          <Button onClick={() => setIsAddPlanOpen(true)} variant="outline">Plan Oluştur</Button>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Plan header */}
          <Card className="border-primary/20 shadow-sm overflow-hidden">
            <div className="bg-primary/5 px-6 py-4 border-b border-primary/10 flex justify-between items-center">
              <div>
                <h2 className="text-xl font-bold text-primary">{activePlan.title}</h2>
                <div className="text-sm text-muted-foreground mt-1 flex items-center gap-2">
                  <Calendar className="h-3 w-3" />
                  {format(parseISO(activePlan.startDate), 'd MMM yyyy', { locale: tr })} - {format(parseISO(activePlan.endDate), 'd MMM yyyy', { locale: tr })}
                </div>
              </div>
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-destructive hover:bg-destructive/10"
                onClick={() => deletePlan.mutate({ id: activePlan.id }, { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListStudyPlansQueryKey() }) })}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>

            {/* Weekly calendar strip */}
            <div className="px-6 pt-4 pb-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Bu Hafta</p>
              <div className="grid grid-cols-7 gap-1.5">
                {weekDays.map((day, i) => {
                  const dayTasks = tasksByDay(day);
                  const isSelected = selectedDay ? isSameDay(day, selectedDay) : false;
                  const isCurrentDay = isToday(day);
                  const completedCount = dayTasks.filter(t => t.isCompleted).length;
                  const allDone = dayTasks.length > 0 && completedCount === dayTasks.length;

                  return (
                    <button
                      key={i}
                      onClick={() => setSelectedDay(isSelected ? null : day)}
                      className={`flex flex-col items-center gap-1 py-2 px-1 rounded-xl border transition-all text-sm font-medium ${
                        isSelected
                          ? "bg-primary text-primary-foreground border-primary shadow-sm"
                          : isCurrentDay
                          ? "bg-primary/10 border-primary/40 text-primary"
                          : "bg-card border-border hover:border-primary/40 hover:bg-muted/50"
                      }`}
                    >
                      <span className="text-[10px] font-normal opacity-70">{WEEK_DAYS[i]}</span>
                      <span className="text-base font-bold leading-none">{format(day, 'd')}</span>
                      {dayTasks.length > 0 && (
                        <div className={`flex gap-0.5 mt-0.5 ${isSelected ? "opacity-100" : ""}`}>
                          {dayTasks.slice(0, 3).map((t, ti) => (
                            <div
                              key={ti}
                              className={`w-1.5 h-1.5 rounded-full ${
                                t.isCompleted
                                  ? isSelected ? "bg-primary-foreground/60" : "bg-green-500"
                                  : isSelected ? "bg-primary-foreground/30" : "bg-primary/50"
                              }`}
                            />
                          ))}
                          {dayTasks.length > 3 && (
                            <div className={`w-1.5 h-1.5 rounded-full ${isSelected ? "bg-primary-foreground/20" : "bg-muted-foreground/30"}`} />
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
              {selectedDay && (
                <div className="mt-2 flex items-center justify-between">
                  <p className="text-xs text-primary font-medium">
                    {format(selectedDay, 'd MMMM', { locale: tr })} görevleri
                  </p>
                  <button onClick={() => setSelectedDay(null)} className="text-xs text-muted-foreground hover:text-foreground">
                    Tümünü göster
                  </button>
                </div>
              )}
            </div>

            {/* Tasks */}
            <div className="p-6 pt-4">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-base font-semibold">
                  {selectedDay ? format(selectedDay, 'd MMMM EEEE', { locale: tr }) : "Tüm Görevler"}
                  <span className="ml-2 text-sm font-normal text-muted-foreground">
                    ({filteredTasks.filter(t => t.isCompleted).length}/{filteredTasks.length} tamamlandı)
                  </span>
                </h3>
                <Dialog
                  open={isAddTaskOpen.open}
                  onOpenChange={(open) => setIsAddTaskOpen({open, planId: open ? activePlan.id : null})}
                >
                  <DialogTrigger asChild>
                    <Button size="sm"><Plus className="h-4 w-4 mr-2" /> Görev Ekle</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Plana Görev Ekle</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleCreateTask} className="space-y-4 pt-4">
                      <div className="space-y-2">
                        <Label>Görev Adı</Label>
                        <Input value={taskTitle} onChange={e => setTaskTitle(e.target.value)} placeholder="ör. Matematik Testi 3 Çöz" />
                      </div>
                      <div className="space-y-2">
                        <Label>Ders</Label>
                        <Select value={taskSubjectId} onValueChange={setTaskSubjectId}>
                          <SelectTrigger>
                            <SelectValue placeholder="Ders seç" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">Genel / Ders Yok</SelectItem>
                            {subjects?.map(s => (
                              <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Tarih</Label>
                          <Input type="date" value={taskDate} onChange={e => setTaskDate(e.target.value)} />
                        </div>
                        <div className="space-y-2">
                          <Label>Süre (dk)</Label>
                          <Input type="number" value={taskDuration} onChange={e => setTaskDuration(e.target.value)} min="5" step="5" />
                        </div>
                      </div>
                      <Button type="submit" className="w-full" disabled={!taskTitle.trim() || createTask.isPending}>
                        Görevi Ekle
                      </Button>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>

              {filteredTasks.length > 0 ? (
                <div className="space-y-3">
                  {filteredTasks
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
                          className={`flex items-center justify-between p-4 rounded-xl border transition-colors group ${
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
                                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: subject.color }} />
                                    {subject.name}
                                  </span>
                                )}
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" /> {task.durationMinutes} dk
                                </span>
                                <span className={`flex items-center gap-1 ${
                                  isOverdue ? 'text-destructive font-medium' : isDueToday ? 'text-primary font-medium' : ''
                                }`}>
                                  <Calendar className="h-3 w-3" />
                                  {isOverdue ? 'Gecikmiş' : isDueToday ? 'Bugün' : format(parseISO(task.scheduledDate), 'd MMM', { locale: tr })}
                                </span>
                              </div>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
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
                  <p>{selectedDay ? "Bu gün için görev yok." : "Henüz görev eklenmemiş."}</p>
                </div>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
