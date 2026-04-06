import { useState } from "react";
import { useListSubjects, useCreateSubject, useCreateTopic, useUpdateTopic, useDeleteTopic, getListSubjectsQueryKey } from "@workspace/api-client-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, BookOpen, Trash2, CheckCircle2, Circle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const MASTERY_COLORS = {
  0: "bg-muted text-muted-foreground",
  1: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  2: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  3: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
};

const MASTERY_LABELS = {
  0: "Not Started",
  1: "Weak",
  2: "Medium",
  3: "Mastered",
};

export default function Subjects() {
  const { data: subjects, isLoading } = useListSubjects();
  const [isAddSubjectOpen, setIsAddSubjectOpen] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState("");
  const [newSubjectColor, setNewSubjectColor] = useState("#f97316");
  
  const queryClient = useQueryClient();
  const createSubject = useCreateSubject();
  const createTopic = useCreateTopic();
  const updateTopic = useUpdateTopic();
  const deleteTopic = useDeleteTopic();

  const handleCreateSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubjectName.trim()) return;
    createSubject.mutate(
      { data: { name: newSubjectName, color: newSubjectColor } },
      {
        onSuccess: () => {
          setIsAddSubjectOpen(false);
          setNewSubjectName("");
          queryClient.invalidateQueries({ queryKey: getListSubjectsQueryKey() });
        }
      }
    );
  };

  const handleCreateTopic = (subjectId: number, name: string) => {
    if (!name.trim()) return;
    createTopic.mutate(
      { id: subjectId, data: { name, masteryLevel: 0 } },
      { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListSubjectsQueryKey() }) }
    );
  };

  const handleUpdateTopicMastery = (topicId: number, level: number) => {
    updateTopic.mutate(
      { id: topicId, data: { masteryLevel: level } },
      { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListSubjectsQueryKey() }) }
    );
  };

  const handleDeleteTopic = (topicId: number) => {
    deleteTopic.mutate(
      { id: topicId },
      { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListSubjectsQueryKey() }) }
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Subjects & Topics</h1>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-[200px] w-full rounded-xl" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Subjects & Topics</h1>
          <p className="text-muted-foreground">Manage your curriculum and track mastery.</p>
        </div>
        <Dialog open={isAddSubjectOpen} onOpenChange={setIsAddSubjectOpen}>
          <DialogTrigger asChild>
            <Button className="shrink-0"><Plus className="h-4 w-4 mr-2" /> Add Subject</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Subject</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateSubject} className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="name">Subject Name</Label>
                <Input 
                  id="name" 
                  value={newSubjectName} 
                  onChange={(e) => setNewSubjectName(e.target.value)} 
                  placeholder="e.g. Mathematics" 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="color">Color</Label>
                <div className="flex gap-2">
                  <Input 
                    id="color" 
                    type="color" 
                    value={newSubjectColor} 
                    onChange={(e) => setNewSubjectColor(e.target.value)} 
                    className="w-16 h-10 p-1"
                  />
                  <Input 
                    value={newSubjectColor} 
                    onChange={(e) => setNewSubjectColor(e.target.value)} 
                    placeholder="#HexCode" 
                  />
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={!newSubjectName.trim() || createSubject.isPending}>
                {createSubject.isPending ? "Creating..." : "Create Subject"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {!subjects || subjects.length === 0 ? (
        <Card className="flex flex-col items-center justify-center p-12 text-center border-dashed">
          <BookOpen className="h-12 w-12 text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-semibold">No subjects yet</h3>
          <p className="text-muted-foreground mt-1 mb-4">Start by adding a subject to your curriculum.</p>
          <Button onClick={() => setIsAddSubjectOpen(true)} variant="outline">Add First Subject</Button>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3 items-start">
          {subjects.map((subject) => (
            <Card key={subject.id} className="overflow-hidden border-t-4 shadow-sm" style={{ borderTopColor: subject.color || 'var(--primary)' }}>
              <CardHeader className="pb-3 bg-muted/20">
                <CardTitle className="text-xl flex items-center justify-between">
                  {subject.name}
                  <span className="text-xs font-normal text-muted-foreground bg-muted px-2 py-1 rounded-full">
                    {subject.topics.length} topics
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Accordion type="multiple" className="w-full">
                  <AccordionItem value="topics" className="border-none">
                    <AccordionTrigger className="px-4 py-3 hover:no-underline hover:bg-muted/50 transition-colors">
                      <span className="text-sm font-medium">View Topics</span>
                    </AccordionTrigger>
                    <AccordionContent className="pb-0">
                      <div className="divide-y">
                        {subject.topics.map(topic => (
                          <div key={topic.id} className="p-4 flex flex-col gap-3">
                            <div className="flex items-start justify-between gap-2">
                              <span className="font-medium text-sm leading-tight">{topic.name}</span>
                              <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-destructive shrink-0" onClick={() => handleDeleteTopic(topic.id)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                            <div className="flex items-center gap-2">
                              <Select 
                                value={topic.masteryLevel.toString()} 
                                onValueChange={(val) => handleUpdateTopicMastery(topic.id, parseInt(val))}
                              >
                                <SelectTrigger className={`h-8 text-xs ${MASTERY_COLORS[topic.masteryLevel as keyof typeof MASTERY_COLORS]}`}>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="0">Not Started</SelectItem>
                                  <SelectItem value="1">Weak</SelectItem>
                                  <SelectItem value="2">Medium</SelectItem>
                                  <SelectItem value="3">Mastered</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="p-4 bg-muted/20 border-t">
                        <form 
                          className="flex gap-2"
                          onSubmit={(e) => {
                            e.preventDefault();
                            const input = e.currentTarget.elements.namedItem("topicName") as HTMLInputElement;
                            handleCreateTopic(subject.id, input.value);
                            input.value = "";
                          }}
                        >
                          <Input name="topicName" placeholder="New topic name..." className="h-8 text-sm" />
                          <Button type="submit" size="sm" className="h-8 shrink-0">Add</Button>
                        </form>
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
