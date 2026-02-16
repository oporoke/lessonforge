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
import { 
  FileText, 
  Layout, 
  Save, 
  Sparkles, 
  Plus, 
  Trash2, 
  Loader2, 
  Clock, 
  ArrowLeft, 
  Type, 
  Video, 
  Image as ImageIcon, 
  GripVertical, 
  CheckCircle2, 
  BrainCircuit, 
  PlayCircle, 
  Edit3,
  BookOpen,
  Eye,
  Settings2,
  Presentation
} from "lucide-react"
import { draftLessonPlan } from "@/ai/flows/draft-lesson-plan-flow"
import { generateTeachingContent } from "@/ai/flows/agent-generate-content"
import { useToast } from "@/hooks/use-toast"
import { useUser, useFirestore, useDoc, useCollection, useMemoFirebase } from "@/firebase"
import { doc, collection, query, orderBy } from "firebase/firestore"
import { setDocumentNonBlocking, updateDocumentNonBlocking } from "@/firebase/non-blocking-updates"
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core'
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import Link from "next/link"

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
    <div ref={setNodeRef} style={style} className="p-4 border rounded-lg space-y-3 bg-muted/30 relative group shadow-sm">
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
        <div className="flex-1 space-y-2">
          <Input 
            placeholder="Step Name (e.g. Introduction)" 
            value={act.name} 
            className="bg-background font-medium" 
            onChange={(e) => onChange(idx, 'name', e.target.value)}
          />
          <Textarea 
            placeholder="Brief pedagogical note or summary for the builder..." 
            className="bg-background h-16 text-xs"
            value={act.description} 
            onChange={(e) => onChange(idx, 'description', e.target.value)}
          />
        </div>
        <div className="flex flex-col items-center gap-1 shrink-0">
          <Input 
            type="number" 
            value={act.durationMinutes} 
            className="w-16 bg-background px-1 text-center h-8" 
            onChange={(e) => onChange(idx, 'durationMinutes', parseInt(e.target.value) || 0)}
          />
          <span className="text-[10px] text-muted-foreground font-bold uppercase">min</span>
        </div>
      </div>
      
      <div className="pt-2 border-t">
        <Label className="text-[10px] uppercase font-bold text-muted-foreground mb-1 block">Teaching Script / Content</Label>
        {act.type === 'text' ? (
          <Textarea 
            placeholder="The full teaching script or instructional content (Agent fills this)..." 
            className="bg-background min-h-[100px] text-sm"
            value={act.content} 
            onChange={(e) => onChange(idx, 'content', e.target.value)}
          />
        ) : (
          <Input 
            placeholder={act.type === 'image' ? "Image URL (https://...)" : "Video URL (https://...)"} 
            value={act.content} 
            className="bg-background text-sm"
            onChange={(e) => onChange(idx, 'content', e.target.value)}
          />
        )}
      </div>
    </div>
  );
}

export default function LessonWorkspacePage() {
  const { lessonId } = useParams()
  const { user, isUserLoading } = useUser()
  const db = useFirestore()
  const router = useRouter()
  const { toast } = useToast()

  const [duration, setDuration] = useState(45)
  const [isDrafting, setIsDrafting] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isGeneratingContent, setIsGeneratingContent] = useState(false)
  const [activeTab, setActiveTab] = useState("delivery")
  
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
          name: b.description || "Activity",
          durationMinutes: b.durationMinutes || 5,
          description: b.description || '', 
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
          description: a.description, 
          content: '' 
        })),
        assessmentIdeas: data.assessmentIdeas,
        assessmentQuestions: data.assessmentQuestions || []
      }))
      toast({ title: "Plan Structured", description: "The core structure is ready. Use the Delivery tab to flesh it out with the Agent." })
    } catch (err) {
      toast({ title: "Draft Failed", description: "AI could not generate the plan.", variant: "destructive" })
    } finally {
      setIsDrafting(false)
    }
  }

  const handleAgentContent = async () => {
    if (planData.activities.length === 0) {
      toast({ title: "No Structure", description: "Please build your plan structure first in the Builder tab.", variant: "destructive" })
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
      toast({ title: "Content Generated", description: "The Teacher Agent has finished drafting the detailed content." })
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

    toast({ title: "Workspace Saved", description: "Your plan and content are synced." })
    setIsSaving(false)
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
        <p className="text-muted-foreground animate-pulse font-medium">Preparing workspace...</p>
      </div>
    )
  }

  if (!lesson) {
    return (
      <div className="text-center py-12 space-y-4">
        <h2 className="text-2xl font-bold">Lesson Not Found</h2>
        <p className="text-muted-foreground">This content is either deleted or restricted.</p>
        <Button onClick={() => router.push('/lessons')}>Return to Workspace</Button>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500 pb-20">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b pb-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push('/lessons')}>
            <ArrowLeft className="size-5" />
          </Button>
          <div>
            <h1 className="font-headline text-3xl font-bold text-primary">{planData.title || "Untitled Lesson"}</h1>
            <div className="flex items-center gap-3 text-sm">
              <span className="bg-primary/10 text-primary px-2 py-0.5 rounded-full font-bold text-[10px] uppercase">Mathematics</span>
              <span className="text-muted-foreground flex items-center gap-1">
                <Clock className="size-3" /> {duration} min
              </span>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline"
            className="flex items-center gap-2 border-primary text-primary hover:bg-primary/5"
            onClick={handleSavePlan}
            disabled={isSaving}
          >
            {isSaving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            Save Changes
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="w-full max-w-md mx-auto grid grid-cols-2 h-12 mb-10 bg-muted/30 p-1 rounded-xl">
          <TabsTrigger value="delivery" className="rounded-lg flex items-center gap-2 data-[state=active]:bg-background data-[state=active]:shadow-sm">
            <PlayCircle className="size-4" /> Lesson Content
          </TabsTrigger>
          <TabsTrigger value="builder" className="rounded-lg flex items-center gap-2 data-[state=active]:bg-background data-[state=active]:shadow-sm">
            <Settings2 className="size-4" /> Plan Builder
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="delivery" className="mt-0 space-y-8 animate-in zoom-in-95 duration-300">
          <div className="grid gap-8 lg:grid-cols-4">
            <div className="lg:col-span-3 space-y-8">
              <Card className="border-none shadow-md overflow-hidden bg-card">
                <CardHeader className="bg-primary/5 border-b flex flex-row items-center justify-between py-5 px-8">
                  <div className="space-y-1">
                    <CardTitle className="font-headline text-xl text-primary flex items-center gap-2">
                      <BookOpen className="size-6" /> Delivery Workspace
                    </CardTitle>
                    <p className="text-xs text-muted-foreground italic">Professional teaching scripts and classroom resources</p>
                  </div>
                  <Button 
                    className="bg-accent text-white shadow-lg hover:scale-105 transition-transform flex items-center gap-2 px-6"
                    onClick={handleAgentContent}
                    disabled={isGeneratingContent || planData.activities.length === 0}
                  >
                    {isGeneratingContent ? <Loader2 className="size-4 animate-spin" /> : <BrainCircuit className="size-5" />}
                    Generate Detailed Content
                  </Button>
                </CardHeader>
                <CardContent className="p-10">
                  <section className="mb-12">
                    <h3 className="font-headline text-xl text-primary mb-6 flex items-center gap-2">
                      <CheckCircle2 className="size-5" /> Learning Objectives
                    </h3>
                    <div className="grid gap-4 sm:grid-cols-2">
                      {planData.learningObjectives.map((obj, i) => (
                        <div key={i} className="p-4 rounded-xl bg-primary/5 border border-primary/10 text-slate-700 text-sm leading-relaxed">
                          {obj}
                        </div>
                      ))}
                      {planData.learningObjectives.length === 0 && <p className="text-muted-foreground italic text-sm">No objectives defined in the builder.</p>}
                    </div>
                  </section>

                  <section className="space-y-16">
                    {planData.activities.map((act, i) => (
                      <div key={i} className="relative">
                        <div className="absolute -left-12 top-0 bottom-0 w-px bg-muted hidden lg:block" />
                        <div className="flex gap-8 items-start">
                          <div className="flex-none w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center text-sm font-bold shadow-md z-10 lg:-ml-17">
                            {i + 1}
                          </div>
                          <div className="flex-1 space-y-6">
                            <div className="flex justify-between items-center border-b pb-3">
                              <h4 className="text-2xl font-headline font-bold text-slate-800">{act.name}</h4>
                              <span className="bg-muted px-3 py-1 rounded-full text-xs font-bold text-muted-foreground flex items-center gap-1">
                                <Clock className="size-3" /> {act.durationMinutes}m
                              </span>
                            </div>
                            
                            <div className="bg-muted/10 p-8 rounded-3xl border border-muted/20 shadow-inner">
                              {act.type === 'text' && (
                                <div className="text-slate-700 leading-relaxed whitespace-pre-wrap text-lg font-body">
                                  {act.content || (
                                    <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground gap-4 border-2 border-dashed rounded-2xl bg-background">
                                      <p className="italic">No teaching content drafted for this activity.</p>
                                      <Button variant="outline" onClick={handleAgentContent} className="text-xs">
                                        <BrainCircuit className="size-3 mr-2" />
                                        Flesh out with Teacher Agent
                                      </Button>
                                    </div>
                                  )}
                                </div>
                              )}

                              {act.type === 'image' && (
                                <div className="space-y-4">
                                  {act.content ? (
                                    <img src={act.content} alt={act.name} className="rounded-2xl w-full max-h-[500px] object-cover shadow-xl border-4 border-white" />
                                  ) : (
                                    <div className="bg-muted/50 rounded-2xl h-64 flex items-center justify-center border-2 border-dashed text-muted-foreground">
                                      Image Placeholder (Add URL in Builder)
                                    </div>
                                  )}
                                  {act.description && <p className="text-sm text-center font-medium text-muted-foreground px-10 italic">{act.description}</p>}
                                </div>
                              )}

                              {act.type === 'video' && (
                                <div className="space-y-4">
                                  {act.content ? (
                                    <div className="aspect-video rounded-2xl overflow-hidden shadow-xl border-4 border-white bg-black">
                                      <video src={act.content} controls className="w-full h-full object-cover" />
                                    </div>
                                  ) : (
                                    <div className="bg-muted/50 rounded-2xl aspect-video flex items-center justify-center border-2 border-dashed text-muted-foreground">
                                      Video Placeholder (Add URL in Builder)
                                    </div>
                                  )}
                                  {act.description && <p className="text-sm text-center font-medium text-muted-foreground px-10 italic">{act.description}</p>}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </section>

                  {planData.assessmentQuestions.length > 0 && (
                    <section className="mt-20 pt-12 border-t-4 border-dotted border-muted">
                      <div className="flex items-center gap-3 mb-10">
                        <div className="size-12 rounded-2xl bg-accent text-white flex items-center justify-center shadow-lg">
                          <Eye className="size-7" />
                        </div>
                        <h3 className="font-headline text-3xl text-primary">Concept Check</h3>
                      </div>
                      <div className="grid gap-6 sm:grid-cols-2">
                        {planData.assessmentQuestions.map((q, i) => (
                          <div key={i} className="group p-6 rounded-3xl bg-white border border-muted shadow-sm hover:shadow-md transition-all hover:-translate-y-1">
                            <div className="flex items-start gap-4">
                              <span className="flex-none size-8 rounded-full bg-accent/10 text-accent flex items-center justify-center font-bold">Q{i+1}</span>
                              <div className="space-y-4">
                                <p className="font-bold text-slate-800 text-lg leading-tight">{q.question}</p>
                                <div className="pt-4 border-t border-muted/50">
                                  <p className="text-sm text-muted-foreground leading-relaxed">
                                    <span className="font-bold text-accent uppercase text-[10px] tracking-widest block mb-1">Expected Response</span>
                                    {q.answer}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="lg:col-span-1 space-y-6">
              <Card className="border-none shadow-md sticky top-6 bg-primary text-primary-foreground overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-10">
                  <BrainCircuit className="size-32 rotate-12" />
                </div>
                <CardHeader>
                  <CardTitle className="font-headline text-lg">Agent Insights</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6 relative z-10">
                  <div className="space-y-2">
                    <p className="text-[10px] uppercase tracking-widest font-bold opacity-70">Generated Status</p>
                    <div className="flex items-center gap-2">
                      <div className={`size-2 rounded-full ${planData.activities.every(a => !!a.content) ? 'bg-green-400' : 'bg-amber-400'}`} />
                      <p className="text-xl font-headline font-bold">
                        {planData.activities.filter(a => !!a.content).length} / {planData.activities.length} Complete
                      </p>
                    </div>
                  </div>
                  
                  <div className="pt-6 border-t border-white/10">
                    <Button 
                      className="w-full bg-white text-primary hover:bg-white/90 font-bold"
                      onClick={handleAgentContent}
                      disabled={isGeneratingContent}
                    >
                      {isGeneratingContent ? <Loader2 className="size-4 animate-spin mr-2" /> : <BrainCircuit className="size-4 mr-2" />}
                      {planData.activities.some(a => !!a.content) ? 'Refresh Content' : 'Draft All Content'}
                    </Button>
                    <p className="text-[10px] text-white/60 text-center mt-3 italic">
                      This will rewrite scripts for all text-based activities based on your current objectives.
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-none shadow-sm">
                <CardHeader>
                  <CardTitle className="text-sm font-bold uppercase tracking-widest text-muted-foreground">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button variant="outline" className="w-full justify-start gap-2 h-11" asChild>
                    <Link href={`/lessons/${lessonId}/slides`}>
                      <Presentation className="size-4 text-primary" /> Slide Deck
                    </Link>
                  </Button>
                  <Button variant="outline" className="w-full justify-start gap-2 h-11">
                    <FileText className="size-4 text-primary" /> Download PDF
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="builder" className="mt-0 space-y-6 animate-in slide-in-from-top-2 duration-300">
          <div className="grid gap-8 lg:grid-cols-3">
            <div className="lg:col-span-1">
              <Card className="border-none shadow-md">
                <CardHeader className="bg-muted/10 border-b">
                  <CardTitle className="font-headline text-lg flex items-center gap-2">
                    <Settings2 className="size-5" /> Structural Specs
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6 pt-6">
                  <div className="space-y-2">
                    <Label htmlFor="topic">Lesson Topic</Label>
                    <Input 
                      id="topic" 
                      value={planData.title}
                      className="font-bold"
                      onChange={(e) => setPlanData(prev => ({ ...prev, title: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="duration">Total Duration (minutes)</Label>
                    <Input 
                      id="duration" 
                      type="number" 
                      value={duration}
                      onChange={(e) => setDuration(parseInt(e.target.value) || 0)}
                    />
                  </div>
                  <div className="pt-6 border-t">
                    <Button 
                      variant="outline" 
                      className="w-full border-accent text-accent hover:bg-accent/5 font-bold"
                      onClick={handleAIDraft}
                      disabled={isDrafting}
                    >
                      {isDrafting ? <Loader2 className="size-4 animate-spin mr-2" /> : <Sparkles className="size-4 mr-2" />}
                      Re-structure Plan
                    </Button>
                    <p className="text-[10px] text-muted-foreground text-center mt-3 italic leading-tight">
                      Re-drafting will re-organize the sequence and objectives, but won't touch your detailed scripts in the Delivery tab unless you run the Agent again.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="lg:col-span-2 space-y-8">
              <Card className="border-none shadow-md">
                <CardHeader className="flex flex-row items-center justify-between border-b bg-muted/5">
                  <CardTitle className="font-headline text-xl">Plan Sequence</CardTitle>
                  <div className="flex gap-2">
                    <Button variant="ghost" size="sm" className="h-9 px-3 text-xs bg-background border" onClick={() => addActivity('text', setPlanData)}>
                      <Plus className="size-3 mr-1" /> Text Step
                    </Button>
                    <Button variant="ghost" size="sm" className="h-9 px-3 text-xs bg-background border" onClick={() => addActivity('image', setPlanData)}>
                      <ImageIcon className="size-3 mr-1" /> Image
                    </Button>
                    <Button variant="ghost" size="sm" className="h-9 px-3 text-xs bg-background border" onClick={() => addActivity('video', setPlanData)}>
                      <Video className="size-3 mr-1" /> Video
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-8 pt-6">
                  <div className="space-y-3">
                    <Label className="text-primary font-bold">Learning Objectives</Label>
                    <Textarea 
                      placeholder="One objective per line..." 
                      className="min-h-[100px] bg-muted/10 border-none shadow-inner"
                      value={planData.learningObjectives.join('\n')}
                      onChange={(e) => setPlanData(prev => ({
                        ...prev,
                        learningObjectives: e.target.value.split('\n').filter(l => l.trim() !== '')
                      }))}
                    />
                  </div>
                  
                  <div className="space-y-4">
                    <Label className="text-primary font-bold flex items-center justify-between">
                      Activity Flow
                      <span className="text-[10px] text-muted-foreground font-normal italic">Drag handle to reorder</span>
                    </Label>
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
                              onRemove={(i) => {
                                const newActivities = planData.activities.filter((_, idx) => idx !== i);
                                setPlanData(prev => ({ ...prev, activities: newActivities }))
                              }} 
                              onChange={(i, field, value) => {
                                const newActivities = [...planData.activities]
                                newActivities[i] = { ...newActivities[i], [field]: value } as any
                                setPlanData(prev => ({ ...prev, activities: newActivities }))
                              }} 
                            />
                          ))}
                        </div>
                      </SortableContext>
                    </DndContext>
                  </div>

                  <div className="pt-8 border-t space-y-4">
                    <Label className="text-accent font-bold">Assessments</Label>
                    <div className="grid gap-4">
                      {planData.assessmentQuestions.map((q, i) => (
                        <div key={i} className="grid gap-2 p-4 border rounded-xl bg-accent/5 relative group transition-colors hover:bg-accent/10">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="absolute -top-2 -right-2 size-7 bg-background border rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => {
                              const newQ = planData.assessmentQuestions.filter((_, idx) => idx !== i);
                              setPlanData(prev => ({ ...prev, assessmentQuestions: newQ }));
                            }}
                          >
                            <Trash2 className="size-3" />
                          </Button>
                          <div className="space-y-3">
                            <div className="space-y-1">
                              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Question</Label>
                              <Input 
                                placeholder="e.g. What is the value of X?" 
                                value={q.question} 
                                className="bg-background"
                                onChange={(e) => {
                                  const newQ = [...planData.assessmentQuestions];
                                  newQ[i].question = e.target.value;
                                  setPlanData(prev => ({ ...prev, assessmentQuestions: newQ }));
                                }}
                              />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Correct Answer</Label>
                              <Input 
                                placeholder="Answer details..." 
                                value={q.answer} 
                                className="bg-background"
                                onChange={(e) => {
                                  const newQ = [...planData.assessmentQuestions];
                                  newQ[i].answer = e.target.value;
                                  setPlanData(prev => ({ ...prev, assessmentQuestions: newQ }));
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="w-full border-dashed h-12 text-muted-foreground hover:text-primary"
                        onClick={() => setPlanData(prev => ({ 
                          ...prev, 
                          assessmentQuestions: [...prev.assessmentQuestions, { question: '', answer: '' }] 
                        }))}
                      >
                        <Plus className="size-4 mr-2" /> Add Manual Question
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <div className="fixed bottom-6 right-6 lg:right-12 z-50">
        <Button 
          className="rounded-full h-14 w-14 shadow-2xl bg-primary hover:scale-110 transition-transform" 
          onClick={handleSavePlan}
          disabled={isSaving}
        >
          {isSaving ? <Loader2 className="size-6 animate-spin" /> : <Save className="size-6" />}
        </Button>
      </div>
    </div>
  )
}

function addActivity(type: ContentBlockType, setPlanData: any) {
  setPlanData((prev: any) => ({
    ...prev,
    activities: [...prev.activities, { 
      id: `block-${Date.now()}`, 
      type, 
      name: `New ${type.charAt(0).toUpperCase() + type.slice(1)} Step`, 
      durationMinutes: 5, 
      description: '', 
      content: '' 
    }]
  }))
}
