"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { FileText, Layout, Save, Sparkles, Plus, Trash2, Loader2, Clock, ArrowLeft, Type, Video, Image as ImageIcon, GripVertical, CheckCircle2, BrainCircuit } from "lucide-react"
import { draftLessonPlan } from "@/ai/flows/draft-lesson-plan-flow"
import { generateTeachingContent } from "@/ai/flows/agent-generate-content"
import { useToast } from "@/hooks/use-toast"
import { useUser, useFirestore, useDoc, useCollection, useMemoFirebase } from "@/firebase"
import { doc, collection, query, orderBy } from "firebase/firestore"
import { setDocumentNonBlocking, updateDocumentNonBlocking } from "@/firebase/non-blocking-updates"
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
          placeholder="Block Name" 
          value={act.name} 
          className="flex-1 bg-background" 
          onChange={(e) => onChange(idx, 'name', e.target.value)}
        />
        <div className="flex items-center gap-2 shrink-0">
          <Input 
            type="number" 
            value={act.durationMinutes} 
            className="w-16 bg-background px-1 text-center" 
            onChange={(e) => onChange(idx, 'durationMinutes', parseInt(e.target.value) || 0)}
          />
          <span className="text-xs text-muted-foreground">min</span>
        </div>
      </div>
      
      {act.type === 'text' ? (
        <Textarea 
          placeholder="Content notes..." 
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
            placeholder="Caption or summary..." 
            className="bg-background h-20"
            value={act.description} 
            onChange={(e) => onChange(idx, 'description', e.target.value)}
          />
        </div>
      )}
    </div>
  );
}

export default function EditLessonPage() {
  const { lessonId } = useParams()
  const { user, isUserLoading } = useUser()
  const db = useFirestore()
  const router = useRouter()
  const { toast } = useToast()

  const [subject, setSubject] = useState("Math")
  const [duration, setDuration] = useState(45)
  const [isDrafting, setIsDrafting] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isGeneratingContent, setIsGeneratingContent] = useState(false)
  
  const [planData, setPlanData] = useState({
    title: "",
    learningObjectives: [] as string[],
    activities: [] as EnhancedContentBlock[],
    assessmentIdeas: [] as string[],
    assessmentQuestions: [] as AssessmentQuestion[]
  })

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const lessonRef = useMemoFirebase(() => {
    if (!db || !user || !lessonId) return null
    return doc(
      db, 
      'users', user.uid, 
      'schemesOfWork', 'default-scheme', 
      'subjects', 'math',
      'topics', 'default-topic', 
      'subtopics', 'default-subtopic', 
      'lessonPlans', lessonId as string
    )
  }, [db, user, lessonId])

  const { data: lesson, isLoading: isLessonLoading } = useDoc(lessonRef)

  const contentBlocksQuery = useMemoFirebase(() => {
    if (!lessonRef) return null
    return query(collection(lessonRef, 'contentBlocks'), orderBy('orderIndex', 'asc'))
  }, [lessonRef])

  const { data: blocks, isLoading: isBlocksLoading } = useCollection(contentBlocksQuery)

  useEffect(() => {
    if (lesson) {
      setPlanData(prev => ({
        ...prev,
        title: lesson.title || "",
        learningObjectives: lesson.learningObjectives || [],
        assessmentIdeas: lesson.assessmentIdeas || [],
        assessmentQuestions: lesson.assessmentQuestions || []
      }))
      setDuration(lesson.durationMinutes || 45)
    }
  }, [lesson])

  useEffect(() => {
    if (blocks && blocks.length > 0) {
      setPlanData(prev => ({
        ...prev,
        activities: blocks.map(b => ({
          id: b.id,
          type: (b.type as ContentBlockType) || 'text',
          name: b.description || "Block",
          durationMinutes: b.durationMinutes || 5,
          description: b.type === 'text' ? '' : b.description,
          content: b.content || ""
        }))
      }))
    }
  }, [blocks])

  const handleAIDraft = async () => {
    if (!planData.title) {
      toast({ title: "Title Required", description: "Please enter a title for the AI to draft." })
      return
    }
    setIsDrafting(true)
    try {
      const data = await draftLessonPlan({ topic: planData.title, durationMinutes: duration })
      setPlanData(prev => ({
        ...prev,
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
      }))
      toast({ title: "Draft Created", description: "AI has re-structured your lesson plan and assessment questions." })
    } catch (err) {
      toast({ title: "Draft Failed", description: "AI could not generate the plan.", variant: "destructive" })
    } finally {
      setIsDrafting(false)
    }
  }

  const handleAgentContent = async () => {
    if (planData.activities.length === 0) {
      toast({ title: "No Activities", description: "Please add activities before generating teaching content.", variant: "destructive" })
      return
    }
    setIsGeneratingContent(true)
    try {
      const result = await generateTeachingContent({
        title: planData.title,
        learningObjectives: planData.learningObjectives,
        activities: planData.activities.map(a => ({
          name: a.name,
          description: a.description || a.content,
          durationMinutes: a.durationMinutes
        }))
      })

      const updatedActivities = planData.activities.map(act => {
        const generated = result.detailedContent.find(g => g.activityName === act.name)
        if (generated && act.type === 'text') {
          return { ...act, content: generated.content }
        }
        return act
      })

      setPlanData(prev => ({ ...prev, activities: updatedActivities }))
      toast({ title: "Content Generated", description: "Teacher Agent has drafted the delivery content for your activities." })
    } catch (err) {
      toast({ title: "Agent Failed", description: "The agent could not generate teaching content.", variant: "destructive" })
    } finally {
      setIsGeneratingContent(false)
    }
  }

  const handleSavePlan = () => {
    if (!user || !db || !lessonRef || !lessonId) return

    setIsSaving(true)
    
    const updatedLessonData = {
      title: planData.title || "Untitled Lesson",
      durationMinutes: duration,
      updatedAt: new Date().toISOString(),
      learningObjectives: planData.learningObjectives,
      assessmentIdeas: planData.assessmentIdeas,
      assessmentQuestions: planData.assessmentQuestions
    }

    updateDocumentNonBlocking(lessonRef, updatedLessonData)

    planData.activities.forEach((act, idx) => {
      const blockId = act.id || doc(collection(db, "temp")).id
      const blockRef = doc(lessonRef, 'contentBlocks', blockId)
      
      const blockData = {
        id: blockId,
        lessonPlanId: lessonId as string,
        type: act.type,
        content: act.content,
        orderIndex: idx,
        description: act.name,
        durationMinutes: act.durationMinutes,
        updatedAt: new Date().toISOString(),
        userId: user.uid,
        schemeOfWorkId: 'default-scheme',
        subjectId: 'math',
        topicId: 'default-topic',
        subtopicId: 'default-subtopic'
      }

      setDocumentNonBlocking(blockRef, blockData, { merge: true })
    })

    toast({ title: "Changes Saved", description: "Your lesson plan has been updated." })
    setIsSaving(false)
  }

  const handleObjectiveChange = (val: string) => {
    setPlanData(prev => ({
      ...prev,
      learningObjectives: val.split('\n').filter(l => l.trim() !== '')
    }))
  }

  const handleActivityChange = (index: number, field: keyof EnhancedContentBlock, value: any) => {
    const newActivities = [...planData.activities]
    newActivities[index] = { ...newActivities[index], [field]: value } as any
    setPlanData(prev => ({ ...prev, activities: newActivities }))
  }

  const addActivity = (type: ContentBlockType = 'text') => {
    setPlanData(prev => ({
      ...prev,
      activities: [...prev.activities, { id: `block-${Date.now()}`, type, name: '', durationMinutes: 5, description: '', content: '' }]
    }))
  }

  const removeActivity = (index: number) => {
    if (planData.activities.length <= 1) return
    const newActivities = planData.activities.filter((_, i) => i !== index)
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

  if (isLessonLoading || isUserLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader2 className="size-10 animate-spin text-primary" />
        <p className="text-muted-foreground animate-pulse">Loading lesson plan...</p>
      </div>
    )
  }

  if (!lesson) {
    return (
      <div className="text-center py-12 space-y-4">
        <h2 className="text-2xl font-bold">Plan Not Found</h2>
        <p className="text-muted-foreground">The lesson plan you are looking for does not exist or you don't have permission.</p>
        <Button onClick={() => router.push('/lessons')}>Back to Lessons</Button>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500 pb-12">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push('/lessons')}>
            <ArrowLeft className="size-5" />
          </Button>
          <div>
            <h1 className="font-headline text-3xl font-bold text-primary">Edit Plan</h1>
            <p className="text-muted-foreground">Modify multi-media teaching content.</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => router.push('/lessons')}>Cancel</Button>
          <Button 
            className="bg-primary flex items-center gap-2" 
            onClick={handleSavePlan}
            disabled={isSaving}
          >
            {isSaving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            Save Changes
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1 space-y-6">
          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle className="font-headline text-lg">Lesson Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="subject">Subject</Label>
                <Select value={subject} onValueChange={setSubject} disabled>
                  <SelectTrigger id="subject">
                    <SelectValue placeholder="Select Subject" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Math">Mathematics</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-[10px] text-muted-foreground italic">Subject cannot be changed after creation.</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="topic">Topic Title</Label>
                <Input 
                  id="topic" 
                  value={planData.title}
                  onChange={(e) => setPlanData(prev => ({ ...prev, title: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="duration">Length (min)</Label>
                <Input 
                  id="duration" 
                  type="number" 
                  value={duration}
                  onChange={(e) => setDuration(parseInt(e.target.value) || 0)}
                />
              </div>
              <div className="pt-4 space-y-2">
                <Button 
                  variant="outline" 
                  className="w-full border-accent text-accent hover:bg-accent/5"
                  onClick={handleAIDraft}
                  disabled={isDrafting}
                >
                  {isDrafting ? <Loader2 className="size-4 animate-spin mr-2" /> : <Sparkles className="size-4 mr-2" />}
                  Re-draft with AI
                </Button>
                <Button 
                  className="w-full bg-accent hover:bg-accent/90 flex items-center gap-2"
                  onClick={handleAgentContent}
                  disabled={isGeneratingContent || planData.activities.length === 0}
                >
                  {isGeneratingContent ? <Loader2 className="size-4 animate-spin" /> : <BrainCircuit className="size-4" />}
                  Teacher Agent Mode
                </Button>
                <p className="text-[10px] text-muted-foreground text-center italic">Agent mode fills activity content based on your plan.</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <Tabs defaultValue="content" className="w-full">
            <TabsList className="w-full grid grid-cols-2 h-12">
              <TabsTrigger value="content" className="flex items-center gap-2">
                <Layout className="size-4" /> Content
              </TabsTrigger>
              <TabsTrigger value="preview" className="flex items-center gap-2">
                <FileText className="size-4" /> Preview
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="content" className="mt-6 space-y-6">
              <Card className="border-none shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="font-headline text-xl">Objectives & Blocks</CardTitle>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" className="h-8 text-[10px]" onClick={() => addActivity('text')}>
                      <Type className="size-3 mr-1" /> Text
                    </Button>
                    <Button variant="ghost" size="sm" className="h-8 text-[10px]" onClick={() => addActivity('image')}>
                      <ImageIcon className="size-3 mr-1" /> Image
                    </Button>
                    <Button variant="ghost" size="sm" className="h-8 text-[10px]" onClick={() => addActivity('video')}>
                      <Video className="size-3 mr-1" /> Video
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-2">
                    <Label>Learning Objectives</Label>
                    <Textarea 
                      placeholder="Students will be able to..." 
                      className="min-h-[100px]"
                      value={planData.learningObjectives.join('\n')}
                      onChange={(e) => handleObjectiveChange(e.target.value)}
                    />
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
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="preview" className="mt-6">
              <Card className="border-none shadow-sm">
                <CardContent className="p-8 prose prose-slate max-w-none">
                  <h1 className="font-headline text-3xl text-primary mb-2">
                    {planData.title || 'Untitled Lesson Plan'}
                  </h1>
                  <div className="flex gap-4 text-sm text-muted-foreground mb-8 border-b pb-4">
                    <div className="flex items-center gap-1"><FileText className="size-4" /> Mathematics</div>
                    <div className="flex items-center gap-1"><Clock className="size-4" /> {duration} Minutes</div>
                  </div>
                  
                  <section className="mb-8">
                    <h3 className="font-headline text-xl text-primary mb-3">Learning Objectives</h3>
                    <ul className="list-disc pl-5 space-y-1">
                      {planData.learningObjectives.length > 0 ? planData.learningObjectives.map((obj, i) => (
                        <li key={i} className="text-slate-700">{obj}</li>
                      )) : <li className="text-muted-foreground italic">No objectives listed.</li>}
                    </ul>
                  </section>

                  <section className="mb-8">
                    <h3 className="font-headline text-xl text-primary mb-4">Lesson Flow</h3>
                    <div className="space-y-8">
                      {planData.activities.map((act, i) => (
                        <div key={i} className="flex gap-4 items-start">
                          <div className="flex-none w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold mt-1">
                            {i + 1}
                          </div>
                          <div className="flex-1 space-y-3">
                            <div className="flex justify-between font-bold text-slate-800">
                              <span>{act.name || 'Activity'}</span>
                              <span className="text-muted-foreground font-normal text-sm">{act.durationMinutes} min</span>
                            </div>
                            
                            {act.type === 'text' && (
                              <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">
                                {act.content || 'No instructions provided.'}
                              </p>
                            )}

                            {act.type === 'image' && (
                              <div className="space-y-2">
                                {act.content && <img src={act.content} alt={act.name} className="rounded-md w-full max-h-[300px] object-cover" />}
                                {act.description && <p className="text-xs text-muted-foreground italic text-center">{act.description}</p>}
                              </div>
                            )}

                            {act.type === 'video' && (
                              <div className="space-y-2">
                                {act.content && <video src={act.content} controls className="rounded-md w-full" />}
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
