"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Video, Image as ImageIcon, FileText, Layout, Save, Sparkles, Plus, Trash2, Loader2, Clock, Type, AlertCircle, GripVertical, ArrowLeft, CheckCircle2 } from "lucide-react"
import { draftLessonPlan } from "@/ai/flows/draft-lesson-plan-flow"
import { useToast } from "@/hooks/use-toast"
import { useRouter } from "next/navigation"
import { useUser, useFirestore, useCollection, useMemoFirebase } from "@/firebase"
import { doc, collection, query, orderBy } from "firebase/firestore"
import { setDocumentNonBlocking } from "@/firebase/non-blocking-updates"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core'
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

type ContentBlockType = 'text' | 'image' | 'video'

interface EnhancedContentBlock {
  id: string;
  type: ContentBlockType;
  name: string;
  durationMinutes: number;
  description: string;
  content: string;
}

interface AssessmentQuestion {
  question: string;
  answer: string;
}

function SortableActivity({ 
  act, 
  idx, 
  onRemove, 
  onChange 
}: { 
  act: EnhancedContentBlock; 
  idx: number; 
  onRemove: (index: number) => void;
  onChange: (index: number, field: keyof EnhancedContentBlock, value: any) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: act.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : 'auto',
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="p-4 border rounded-lg space-y-3 bg-muted/30 relative group">
      <div className="flex items-center gap-2 absolute top-2 right-2">
        <div {...attributes} {...listeners} className="cursor-grab hover:text-primary p-1 text-muted-foreground">
          <GripVertical className="size-4" />
        </div>
        <Button 
          variant="ghost" 
          size="icon" 
          className="h-8 w-8 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={() => onRemove(idx)}
        >
          <Trash2 className="size-4" />
        </Button>
      </div>
      
      <div className="flex gap-4 pr-16">
        <div className="flex-none flex items-center justify-center size-8 rounded bg-primary/10 text-primary">
          {act.type === 'text' && <Type className="size-4" />}
          {act.type === 'image' && <ImageIcon className="size-4" />}
          {act.type === 'video' && <Video className="size-4" />}
        </div>
        <Input 
          placeholder="Label (e.g. Main Task)" 
          value={act.name} 
          className="flex-1 bg-background" 
          onChange={(e) => onChange(idx, 'name', e.target.value)}
        />
        <div className="flex items-center gap-2 shrink-0">
          <Input 
            type="number" 
            value={act.durationMinutes} 
            className="w-14 bg-background px-1 text-center" 
            onChange={(e) => onChange(idx, 'durationMinutes', parseInt(e.target.value) || 0)}
          />
          <span className="text-[10px] text-muted-foreground">min</span>
        </div>
      </div>
      
      {act.type === 'text' ? (
        <Textarea 
          placeholder="Write your teaching points or instructions..." 
          className="bg-background min-h-[100px]"
          value={act.content} 
          onChange={(e) => onChange(idx, 'content', e.target.value)}
        />
      ) : (
        <div className="space-y-2">
          <Input 
            placeholder={act.type === 'image' ? "Image URL (https://...)" : "Video URL (https://...)"} 
            value={act.content} 
            className="bg-background"
            onChange={(e) => onChange(idx, 'content', e.target.value)}
          />
          <Textarea 
            placeholder="Caption or context..." 
            className="bg-background h-16"
            value={act.description} 
            onChange={(e) => onChange(idx, 'description', e.target.value)}
          />
        </div>
      )}
    </div>
  );
}

export default function NewLessonPage() {
  const { user, isUserLoading } = useUser()
  const db = useFirestore()
  const router = useRouter()
  const { toast } = useToast()

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("")
  const [selectedTopicId, setSelectedTopicId] = useState<string>("")
  const [selectedSubtopicId, setSelectedSubtopicId] = useState<string>("")
  
  const [duration, setDuration] = useState(45)
  const [isDrafting, setIsDrafting] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  
  const [planData, setPlanData] = useState<{
    title: string;
    learningObjectives: string[];
    activities: EnhancedContentBlock[];
    assessmentIdeas: string[];
    assessmentQuestions: AssessmentQuestion[];
  }>({
    title: "",
    learningObjectives: [],
    activities: [{ id: 'init-1', type: 'text', name: 'Introduction', durationMinutes: 10, description: 'Class opening', content: '' }],
    assessmentIdeas: [],
    assessmentQuestions: []
  })

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const subjectsQuery = useMemoFirebase(() => {
    if (!db || !user) return null
    return query(collection(db, 'users', user.uid, 'schemesOfWork', 'default-scheme', 'subjects'), orderBy('createdAt', 'asc'))
  }, [db, user])
  const { data: subjects } = useCollection(subjectsQuery)

  const topicsQuery = useMemoFirebase(() => {
    if (!db || !user || !selectedSubjectId) return null
    return query(collection(db, 'users', user.uid, 'schemesOfWork', 'default-scheme', 'subjects', selectedSubjectId, 'topics'), orderBy('createdAt', 'asc'))
  }, [db, user, selectedSubjectId])
  const { data: topics } = useCollection(topicsQuery)

  const subtopicsQuery = useMemoFirebase(() => {
    if (!db || !user || !selectedSubjectId || !selectedTopicId) return null
    return query(collection(db, 'users', user.uid, 'schemesOfWork', 'default-scheme', 'subjects', selectedSubjectId, 'topics', selectedTopicId, 'subtopics'), orderBy('createdAt', 'asc'))
  }, [db, user, selectedSubjectId, selectedTopicId])
  const { data: subtopics } = useCollection(subtopicsQuery)

  useEffect(() => {
    if (selectedSubtopicId && subtopics) {
      const sub = subtopics.find(s => s.id === selectedSubtopicId)
      if (sub && !planData.title) {
        setPlanData(prev => ({ ...prev, title: sub.name }))
      }
    }
  }, [selectedSubtopicId, subtopics, planData.title])

  const handleAIDraft = async () => {
    const topicToUse = planData.title || (subtopics?.find(s => s.id === selectedSubtopicId)?.name)
    if (!topicToUse) {
      toast({ title: "Topic Required", description: "Please enter a title or select a subtopic for the AI to draft." })
      return
    }
    setIsDrafting(true)
    try {
      const data = await draftLessonPlan({ topic: topicToUse, durationMinutes: duration })
      setPlanData({
        title: data.title,
        learningObjectives: data.learningObjectives,
        activities: data.activities.map((a, idx) => ({
          id: `ai-${idx}-${Date.now()}`,
          type: 'text',
          name: a.name,
          durationMinutes: a.durationMinutes,
          description: 'AI Generated Step',
          content: a.description
        })),
        assessmentIdeas: data.assessmentIdeas,
        assessmentQuestions: data.assessmentQuestions || []
      })
      toast({ title: "Draft Created", description: "AI has structured your lesson plan and assessment." })
    } catch (err) {
      toast({ title: "Draft Failed", description: "AI could not generate the plan.", variant: "destructive" })
    } finally {
      setIsDrafting(false)
    }
  }

  const handleSavePlan = () => {
    if (!user || !db || !selectedSubjectId || !selectedTopicId || !selectedSubtopicId) {
      toast({ 
        title: "Missing Selections", 
        description: "Please select a Subject, Topic, and Subtopic from your scheme.", 
        variant: "destructive" 
      })
      return
    }

    setIsSaving(true)
    const lessonPlanId = doc(collection(db, "temp")).id
    
    const lessonPlanRef = doc(
      db, 
      'users', user.uid, 
      'schemesOfWork', 'default-scheme', 
      'subjects', selectedSubjectId, 
      'topics', selectedTopicId, 
      'subtopics', selectedSubtopicId, 
      'lessonPlans', lessonPlanId
    )

    const lessonData = {
      id: lessonPlanId,
      title: planData.title || "Untitled Lesson",
      subtopicId: selectedSubtopicId,
      userId: user.uid,
      durationMinutes: duration,
      status: 'Draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      schemeOfWorkId: 'default-scheme',
      subjectId: selectedSubjectId,
      topicId: selectedTopicId,
      learningObjectives: planData.learningObjectives,
      assessmentIdeas: planData.assessmentIdeas,
      assessmentQuestions: planData.assessmentQuestions
    }

    setDocumentNonBlocking(lessonPlanRef, lessonData, { merge: true })

    planData.activities.forEach((act, idx) => {
      const blockId = doc(collection(db, "temp")).id
      const blockRef = doc(lessonPlanRef, 'contentBlocks', blockId)
      const blockData = {
        id: blockId,
        lessonPlanId: lessonPlanId,
        type: act.type,
        content: act.content || act.description,
        orderIndex: idx,
        description: act.name,
        durationMinutes: act.durationMinutes,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        userId: user.uid,
        schemeOfWorkId: 'default-scheme',
        subjectId: selectedSubjectId,
        topicId: selectedTopicId,
        subtopicId: selectedSubtopicId
      }
      setDocumentNonBlocking(blockRef, blockData, { merge: true })
    })

    toast({ title: "Plan Saved", description: "Your lesson has been added to the scheme." })
    router.push('/lessons')
  }

  const addActivity = (type: ContentBlockType = 'text') => {
    setPlanData(prev => ({
      ...prev,
      activities: [...prev.activities, { 
        id: `block-${Date.now()}`,
        type, 
        name: type.charAt(0).toUpperCase() + type.slice(1) + ' Block', 
        durationMinutes: 5, 
        description: '', 
        content: '' 
      }]
    }))
  }

  const removeActivity = (index: number) => {
    if (planData.activities.length <= 1) return
    const newActivities = planData.activities.filter((_, i) => i !== index)
    setPlanData(prev => ({ ...prev, activities: newActivities }))
  }

  const handleActivityChange = (index: number, field: keyof EnhancedContentBlock, value: any) => {
    const newActivities = [...planData.activities]
    newActivities[index] = { ...newActivities[index], [field]: value }
    setPlanData(prev => ({ ...prev, activities: newActivities }))
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setPlanData((prev) => {
        const oldIndex = prev.activities.findIndex((a) => a.id === active.id);
        const newIndex = prev.activities.findIndex((a) => a.id === over.id);
        return {
          ...prev,
          activities: arrayMove(prev.activities, oldIndex, newIndex),
        };
      });
    }
  }

  if (isUserLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-40 gap-4">
        <Loader2 className="size-10 animate-spin text-primary" />
        <p className="text-muted-foreground">Initializing...</p>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in zoom-in-95 duration-500 pb-12">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push('/lessons')}>
            <ArrowLeft className="size-5" />
          </Button>
          <div>
            <h1 className="font-headline text-3xl font-bold text-primary">New Lesson Plan</h1>
            <p className="text-muted-foreground">Select from your Scheme of Work to get started.</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => router.back()}>Discard</Button>
          <Button 
            className="bg-primary flex items-center gap-2" 
            onClick={handleSavePlan}
            disabled={isSaving || !selectedSubtopicId}
          >
            {isSaving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            Save Lesson
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1 space-y-6">
          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle className="font-headline text-lg text-primary">Curriculum Mapping</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Subject Area</Label>
                <Select value={selectedSubjectId} onValueChange={(val) => {
                  setSelectedSubjectId(val)
                  setSelectedTopicId("")
                  setSelectedSubtopicId("")
                }}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Subject" />
                  </SelectTrigger>
                  <SelectContent>
                    {subjects?.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                    {(!subjects || subjects.length === 0) && <div className="p-2 text-xs text-center text-muted-foreground italic">No subjects found.</div>}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Topic</Label>
                <Select 
                  value={selectedTopicId} 
                  onValueChange={(val) => {
                    setSelectedTopicId(val)
                    setSelectedSubtopicId("")
                  }}
                  disabled={!selectedSubjectId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select Topic" />
                  </SelectTrigger>
                  <SelectContent>
                    {topics?.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                    {topics?.length === 0 && <div className="p-2 text-xs text-center text-muted-foreground italic">No topics found.</div>}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Subtopic</Label>
                <Select 
                  value={selectedSubtopicId} 
                  onValueChange={setSelectedSubtopicId}
                  disabled={!selectedTopicId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select Subtopic" />
                  </SelectTrigger>
                  <SelectContent>
                    {subtopics?.map(st => <SelectItem key={st.id} value={st.id}>{st.name}</SelectItem>)}
                    {subtopics?.length === 0 && <div className="p-2 text-xs text-center text-muted-foreground italic">No subtopics found.</div>}
                  </SelectContent>
                </Select>
              </div>

              {!selectedSubtopicId && (
                <Alert variant="default" className="bg-amber-50 border-amber-200">
                  <AlertCircle className="size-4 text-amber-600" />
                  <AlertTitle className="text-amber-800 text-xs font-bold">Incomplete Mapping</AlertTitle>
                  <AlertDescription className="text-amber-700 text-[10px]">
                    You must select a subtopic from your Scheme of Work to save this lesson.
                  </AlertDescription>
                </Alert>
              )}

              <div className="pt-4 border-t space-y-4">
                <div className="space-y-2">
                  <Label>Lesson Duration (min)</Label>
                  <Input 
                    type="number" 
                    value={duration}
                    onChange={(e) => setDuration(parseInt(e.target.value) || 0)}
                  />
                </div>
                <Button 
                  variant="outline" 
                  className="w-full border-accent text-accent hover:bg-accent/5"
                  onClick={handleAIDraft}
                  disabled={isDrafting}
                >
                  {isDrafting ? <Loader2 className="size-4 animate-spin mr-2" /> : <Sparkles className="size-4 mr-2" />}
                  AI Magic Draft
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <Tabs defaultValue="content" className="w-full">
            <TabsList className="w-full grid grid-cols-2 h-12">
              <TabsTrigger value="content" className="flex items-center gap-2">
                <Layout className="size-4" /> Builder
              </TabsTrigger>
              <TabsTrigger value="preview" className="flex items-center gap-2">
                <FileText className="size-4" /> Preview
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="content" className="mt-6 space-y-6">
              <Card className="border-none shadow-sm">
                <CardHeader>
                  <div className="space-y-2">
                    <Label>Lesson Title</Label>
                    <Input 
                      placeholder="e.g. Introduction to Derivatives" 
                      value={planData.title}
                      onChange={(e) => setPlanData(prev => ({ ...prev, title: e.target.value }))}
                      className="text-lg font-bold"
                    />
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-2">
                    <Label>Learning Objectives</Label>
                    <Textarea 
                      placeholder="Students will be able to..." 
                      className="min-h-[100px]"
                      value={planData.learningObjectives.join('\n')}
                      onChange={(e) => setPlanData(prev => ({ ...prev, learningObjectives: e.target.value.split('\n') }))}
                    />
                  </div>
                  
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label className="text-primary font-bold">Lesson Sequence</Label>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm" className="h-8 text-[10px]" onClick={() => addActivity('text')}>
                          <Plus className="size-3 mr-1" /> Text
                        </Button>
                        <Button variant="ghost" size="sm" className="h-8 text-[10px]" onClick={() => addActivity('image')}>
                          <Plus className="size-3 mr-1" /> Image
                        </Button>
                        <Button variant="ghost" size="sm" className="h-8 text-[10px]" onClick={() => addActivity('video')}>
                          <Plus className="size-3 mr-1" /> Video
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <DndContext 
                        sensors={sensors}
                        collisionDetection={closestCenter}
                        onDragEnd={handleDragEnd}
                      >
                        <SortableContext 
                          items={planData.activities.map(a => a.id)}
                          strategy={verticalListSortingStrategy}
                        >
                          <div className="space-y-4">
                            {planData.activities.map((act, idx) => (
                              <SortableActivity 
                                key={act.id} 
                                act={act} 
                                idx={idx} 
                                onRemove={removeActivity} 
                                onChange={handleActivityChange} 
                              />
                            ))}
                          </div>
                        </SortableContext>
                      </DndContext>
                    </div>
                  </div>

                  {planData.assessmentQuestions.length > 0 && (
                    <div className="pt-6 border-t space-y-4">
                      <Label className="text-primary font-bold">Assessment Questions</Label>
                      <div className="space-y-4">
                        {planData.assessmentQuestions.map((q, i) => (
                          <div key={i} className="grid gap-2 p-3 border rounded-md bg-muted/20 relative group">
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="absolute -top-2 -right-2 size-6 bg-background border rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={() => {
                                const newQ = planData.assessmentQuestions.filter((_, idx) => idx !== i);
                                setPlanData(prev => ({ ...prev, assessmentQuestions: newQ }));
                              }}
                            >
                              <Trash2 className="size-3" />
                            </Button>
                            <Input 
                              placeholder="Question" 
                              value={q.question} 
                              onChange={(e) => {
                                const newQ = [...planData.assessmentQuestions];
                                newQ[i].question = e.target.value;
                                setPlanData(prev => ({ ...prev, assessmentQuestions: newQ }));
                              }}
                            />
                            <Input 
                              placeholder="Answer" 
                              value={q.answer} 
                              onChange={(e) => {
                                const newQ = [...planData.assessmentQuestions];
                                newQ[i].answer = e.target.value;
                                setPlanData(prev => ({ ...prev, assessmentQuestions: newQ }));
                              }}
                            />
                          </div>
                        ))}
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="w-full text-xs"
                          onClick={() => setPlanData(prev => ({ 
                            ...prev, 
                            assessmentQuestions: [...prev.assessmentQuestions, { question: '', answer: '' }] 
                          }))}
                        >
                          <Plus className="size-3 mr-1" /> Add Assessment Question
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="preview" className="mt-6">
              <Card className="border-none shadow-sm">
                <CardContent className="p-8 prose prose-slate max-w-none">
                  <h1 className="font-headline text-3xl text-primary mb-2">
                    {planData.title || 'Untitled Lesson'}
                  </h1>
                  <div className="flex gap-4 text-sm text-muted-foreground mb-8 border-b pb-4">
                    <div className="flex items-center gap-1"><Clock className="size-4" /> {duration} Minutes</div>
                  </div>
                  
                  <section className="mb-8">
                    <h3 className="font-headline text-xl text-primary mb-3">Objectives</h3>
                    <ul className="list-disc pl-5 space-y-1">
                      {planData.learningObjectives.filter(o => o.trim()).map((obj, i) => (
                        <li key={i} className="text-slate-700">{obj}</li>
                      ))}
                    </ul>
                  </section>

                  <section className="mb-8">
                    <h3 className="font-headline text-xl text-primary mb-4">Lesson Flow</h3>
                    <div className="space-y-10">
                      {planData.activities.map((act, i) => (
                        <div key={i} className="flex gap-6 items-start">
                          <div className="flex-none w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-bold mt-1">
                            {i + 1}
                          </div>
                          <div className="flex-1 space-y-4">
                            <div className="flex justify-between font-bold text-slate-800 border-b pb-2">
                              <span>{act.name}</span>
                              <span className="text-muted-foreground font-normal text-xs">{act.durationMinutes} min</span>
                            </div>
                            
                            {act.type === 'text' && (
                              <p className="text-slate-600 whitespace-pre-wrap leading-relaxed text-sm">
                                {act.content || '...'}
                              </p>
                            )}

                            {act.type === 'image' && act.content && (
                              <div className="space-y-2">
                                <img src={act.content} alt={act.name} className="rounded-lg w-full max-h-[400px] object-cover shadow-sm" />
                                {act.description && <p className="text-xs text-muted-foreground italic text-center">{act.description}</p>}
                              </div>
                            )}

                            {act.type === 'video' && act.content && (
                              <div className="space-y-2">
                                <video src={act.content} controls className="rounded-lg w-full shadow-sm" />
                                {act.description && <p className="text-xs text-muted-foreground italic text-center">{act.description}</p>}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>

                  {planData.assessmentQuestions.length > 0 && (
                    <section className="mt-12 pt-8 border-t border-dashed">
                      <div className="flex items-center gap-2 mb-6">
                        <CheckCircle2 className="size-6 text-primary" />
                        <h3 className="font-headline text-2xl text-primary">Quick Assessment</h3>
                      </div>
                      <div className="space-y-6">
                        {planData.assessmentQuestions.map((q, i) => (
                          <div key={i} className="p-4 rounded-lg bg-accent/5 border border-accent/10 space-y-2">
                            <p className="font-bold text-slate-800">Q{i+1}: {q.question}</p>
                            <p className="text-sm text-muted-foreground italic"><span className="font-bold text-accent not-italic">Answer:</span> {q.answer}</p>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  )
}
