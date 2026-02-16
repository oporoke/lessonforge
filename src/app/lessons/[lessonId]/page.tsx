"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { 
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
  Settings2,
  ArrowRight,
  BookOpen
} from "lucide-react"
import { draftLessonPlan } from "@/ai/flows/draft-lesson-plan-flow"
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
            placeholder="Structural brief (e.g. explain the core concept of X)" 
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
    </div>
  );
}

export default function PlanBuilderPage() {
  const { lessonId } = useParams()
  const { user, isUserLoading } = useUser()
  const db = useFirestore()
  const router = useRouter()
  const { toast } = useToast()

  const [duration, setDuration] = useState(45)
  const [isDrafting, setIsDrafting] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  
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

  const saveToFirebase = (data: typeof planData, newDuration: number) => {
    if (!user || !db || !lessonRef || !lessonId) return

    const updatedLessonData = {
      title: data.title || "Untitled Lesson",
      durationMinutes: newDuration,
      updatedAt: new Date().toISOString(),
      learningObjectives: data.learningObjectives,
      assessmentIdeas: data.assessmentIdeas,
      assessmentQuestions: data.assessmentQuestions
    }

    updateDocumentNonBlocking(lessonRef, updatedLessonData)

    data.activities.forEach((act, idx) => {
      const blockId = act.id.startsWith('ai-') || act.id.startsWith('block-') ? doc(collection(db, "temp")).id : act.id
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
  }

  const handleAIDraft = async () => {
    if (!planData.title) {
      toast({ title: "Title Required", description: "Please enter a title for the AI to draft." })
      return
    }
    setIsDrafting(true)
    try {
      const data = await draftLessonPlan({ topic: planData.title, durationMinutes: duration })
      const newPlan = {
        ...planData,
        title: data.title,
        learningObjectives: data.learningObjectives,
        activities: data.activities.map((a, idx) => ({
          id: `ai-${idx}-${Date.now()}`,
          type: 'text' as ContentBlockType,
          name: a.name,
          durationMinutes: a.durationMinutes,
          description: a.description, 
          content: '' 
        })),
        assessmentIdeas: data.assessmentIdeas,
        assessmentQuestions: data.assessmentQuestions || []
      }
      setPlanData(newPlan)
      saveToFirebase(newPlan, duration)
      toast({ title: "Plan Structured", description: "The structure has been saved." })
    } catch (err) {
      toast({ title: "Draft Failed", description: "AI could not generate the structure.", variant: "destructive" })
    } finally {
      setIsDrafting(false)
    }
  }

  const handleSavePlan = () => {
    setIsSaving(true)
    saveToFirebase(planData, duration)
    toast({ title: "Plan Builder Saved", description: "Structural changes are live." })
    setTimeout(() => setIsSaving(false), 500)
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setPlanData((prev) => {
        const oldIndex = prev.activities.findIndex((a) => a.id === active.id);
        const newIndex = prev.activities.findIndex((a) => a.id === over.id);
        const newActivities = arrayMove(prev.activities, oldIndex, newIndex)
        return {
          ...prev,
          activities: newActivities,
        };
      });
    }
  }

  if (isLessonLoading || isUserLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader2 className="size-10 animate-spin text-primary" />
        <p className="text-muted-foreground animate-pulse font-medium">Opening Builder...</p>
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
            <h1 className="font-headline text-3xl font-bold text-primary">Plan Builder</h1>
            <p className="text-sm text-muted-foreground">Structure your subjects, topics, and sequence.</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline"
            className="flex items-center gap-2 border-primary text-primary hover:bg-primary/5 shadow-sm"
            onClick={handleSavePlan}
            disabled={isSaving}
          >
            {isSaving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            Save Structure
          </Button>
          <Button className="bg-accent text-white shadow-md hover:scale-105 transition-transform" asChild>
            <Link href={`/lessons/${lessonId}/content`} className="flex items-center gap-2">
              <BookOpen className="size-4" />
              Delivery Workspace
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-1 space-y-6">
          <Card className="border-none shadow-md">
            <CardHeader className="bg-muted/10 border-b">
              <CardTitle className="font-headline text-lg flex items-center gap-2">
                <Settings2 className="size-5" /> Structural Specs
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6 pt-6">
              <div className="space-y-2">
                <Label htmlFor="topic">Lesson Title</Label>
                <Input 
                  id="topic" 
                  value={planData.title}
                  className="font-bold"
                  placeholder="e.g. Introduction to Derivatives"
                  onChange={(e) => setPlanData(prev => ({ ...prev, title: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="duration">Estimated Duration (min)</Label>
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
                  AI Magic Structure
                </Button>
                <p className="text-[10px] text-muted-foreground mt-3 italic text-center">
                  Drafts the learning objectives and activity list based on the title.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2 space-y-8">
          <Card className="border-none shadow-md">
            <CardHeader className="flex flex-row items-center justify-between border-b bg-muted/5">
              <CardTitle className="font-headline text-xl text-primary">Activity Sequence</CardTitle>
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
                  placeholder="One measurable objective per line..." 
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
                  Activity Blueprint
                  <span className="text-[10px] text-muted-foreground font-normal italic">Drag handles to reorder sequence</span>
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
                            const newActivities = planData.activities.filter((_, index) => index !== i);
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
            </CardContent>
          </Card>
        </div>
      </div>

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
      name: `New ${type.charAt(0).toUpperCase() + type.slice(1)} Block`, 
      durationMinutes: 5, 
      description: '', 
      content: '' 
    }]
  }))
}
