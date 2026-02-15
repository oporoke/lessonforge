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
import { FileText, Layout, Save, Sparkles, Plus, Trash2, Loader2, Clock, ArrowLeft } from "lucide-react"
import { draftLessonPlan } from "@/ai/flows/draft-lesson-plan-flow"
import { useToast } from "@/hooks/use-toast"
import { useUser, useFirestore, useDoc, useCollection, useMemoFirebase } from "@/firebase"
import { doc, collection, query, orderBy } from "firebase/firestore"
import { setDocumentNonBlocking, updateDocumentNonBlocking } from "@/firebase/non-blocking-updates"

export default function EditLessonPage() {
  const { lessonId } = useParams()
  const { user, isUserLoading } = useUser()
  const db = useFirestore()
  const router = useRouter()
  const { toast } = useToast()

  const [topic, setTopic] = useState("")
  const [subject, setSubject] = useState("Math")
  const [duration, setDuration] = useState(45)
  const [isDrafting, setIsDrafting] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  
  const [planData, setPlanData] = useState({
    title: "",
    learningObjectives: [] as string[],
    activities: [] as { name: string; durationMinutes: number; description: string; id?: string }[],
    assessmentIdeas: [] as string[]
  })

  // Reconstruct path based on default hierarchy used in NewLessonPage
  // In a real app, these would be dynamic, but we match NewLessonPage's 'default' strategy
  const lessonRef = useMemoFirebase(() => {
    if (!db || !user || !lessonId) return null
    return doc(
      db, 
      'users', user.uid, 
      'schemesOfWork', 'default-scheme', 
      'subjects', 'math', // Defaulting to math to match the list query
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

  // Populate state when data arrives
  useEffect(() => {
    if (lesson) {
      setPlanData(prev => ({
        ...prev,
        title: lesson.title || "",
        learningObjectives: lesson.learningObjectives || [],
        assessmentIdeas: lesson.assessmentIdeas || []
      }))
      setTopic(lesson.title || "")
      setDuration(lesson.durationMinutes || 45)
    }
  }, [lesson])

  useEffect(() => {
    if (blocks && blocks.length > 0) {
      setPlanData(prev => ({
        ...prev,
        activities: blocks.map(b => ({
          id: b.id,
          name: b.description || "",
          durationMinutes: b.durationMinutes || 5,
          description: b.content || ""
        }))
      }))
    }
  }, [blocks])

  const handleAIDraft = async () => {
    if (!topic) {
      toast({ title: "Topic Required", description: "Please enter a topic for the AI to draft." })
      return
    }
    setIsDrafting(true)
    try {
      const data = await draftLessonPlan({ topic, durationMinutes: duration })
      setPlanData(prev => ({
        ...prev,
        title: data.title,
        learningObjectives: data.learningObjectives,
        activities: data.activities.map(a => ({ ...a })),
        assessmentIdeas: data.assessmentIdeas
      }))
      toast({ title: "Draft Created", description: "AI has re-structured your lesson plan." })
    } catch (err) {
      toast({ title: "Draft Failed", description: "AI could not generate the plan.", variant: "destructive" })
    } finally {
      setIsDrafting(false)
    }
  }

  const handleSavePlan = () => {
    if (!user || !db || !lessonRef || !lessonId) return

    setIsSaving(true)
    
    const updatedLessonData = {
      title: planData.title || topic || "Untitled Lesson",
      durationMinutes: duration,
      updatedAt: new Date().toISOString(),
      learningObjectives: planData.learningObjectives,
      assessmentIdeas: planData.assessmentIdeas
    }

    // Update main document
    updateDocumentNonBlocking(lessonRef, updatedLessonData)

    // Handle activities - for simplicity in this prototype, we update existing ones or add new ones
    planData.activities.forEach((act, idx) => {
      const blockId = act.id || doc(collection(db, "temp")).id
      const blockRef = doc(lessonRef, 'contentBlocks', blockId)
      
      const blockData = {
        id: blockId,
        lessonPlanId: lessonId as string,
        type: 'text',
        content: act.description,
        orderIndex: idx,
        description: act.name,
        updatedAt: new Date().toISOString(),
        // Denormalized fields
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

  const handleActivityChange = (index: number, field: string, value: string | number) => {
    const newActivities = [...planData.activities]
    newActivities[index] = { ...newActivities[index], [field]: value } as any
    setPlanData(prev => ({ ...prev, activities: newActivities }))
  }

  const addActivity = () => {
    setPlanData(prev => ({
      ...prev,
      activities: [...prev.activities, { name: '', durationMinutes: 5, description: '' }]
    }))
  }

  const removeActivity = (index: number) => {
    if (planData.activities.length <= 1) return
    const newActivities = planData.activities.filter((_, i) => i !== index)
    setPlanData(prev => ({ ...prev, activities: newActivities }))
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
            <p className="text-muted-foreground">Modify your existing teaching content.</p>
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
              <Button 
                variant="outline" 
                className="w-full border-accent text-accent hover:bg-accent/5"
                onClick={handleAIDraft}
                disabled={isDrafting}
              >
                {isDrafting ? <Loader2 className="size-4 animate-spin mr-2" /> : <Sparkles className="size-4 mr-2" />}
                Re-draft with AI
              </Button>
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
                <CardHeader>
                  <CardTitle className="font-headline text-xl">Objectives & Steps</CardTitle>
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
                    <Label className="flex items-center justify-between">
                      Lesson Sequence
                      <Button variant="ghost" size="sm" className="text-primary h-8" onClick={addActivity}>
                        <Plus className="size-4 mr-1" /> Add Activity
                      </Button>
                    </Label>
                    <div className="space-y-4">
                      {planData.activities.map((act, idx) => (
                        <div key={idx} className="p-4 border rounded-lg space-y-3 bg-muted/30 relative group">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="absolute top-2 right-2 h-8 w-8 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => removeActivity(idx)}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                          <div className="flex gap-4">
                            <Input 
                              placeholder="Activity Title" 
                              value={act.name} 
                              className="flex-1 bg-background" 
                              onChange={(e) => handleActivityChange(idx, 'name', e.target.value)}
                            />
                            <div className="flex items-center gap-2">
                              <Input 
                                type="number" 
                                value={act.durationMinutes} 
                                className="w-16 bg-background" 
                                onChange={(e) => handleActivityChange(idx, 'durationMinutes', parseInt(e.target.value) || 0)}
                              />
                              <span className="text-xs text-muted-foreground">min</span>
                            </div>
                          </div>
                          <Textarea 
                            placeholder="Activity notes..." 
                            className="bg-background"
                            value={act.description} 
                            onChange={(e) => handleActivityChange(idx, 'description', e.target.value)}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="preview" className="mt-6">
              <Card className="border-none shadow-sm">
                <CardContent className="p-8 prose prose-slate max-w-none">
                  <h1 className="font-headline text-3xl text-primary mb-2">
                    {planData.title || topic || 'Untitled Lesson Plan'}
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

                  <section>
                    <h3 className="font-headline text-xl text-primary mb-4">Lesson Flow</h3>
                    <div className="space-y-4">
                      {planData.activities.map((act, i) => (
                        <div key={i} className="flex gap-4 items-start">
                          <div className="flex-none w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold mt-1">
                            {i + 1}
                          </div>
                          <div className="flex-1 border-b pb-4 last:border-0">
                            <div className="flex justify-between font-bold text-slate-800">
                              <span>{act.name || 'Activity'}</span>
                              <span className="text-muted-foreground font-normal text-sm">{act.durationMinutes} min</span>
                            </div>
                            <p className="text-sm text-slate-600 mt-2 whitespace-pre-wrap">
                              {act.description || 'No instructions provided.'}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  )
}
