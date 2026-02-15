"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Video, Image as ImageIcon, FileText, Layout, Save, Sparkles, Plus, Trash2, Loader2, Clock } from "lucide-react"
import { draftLessonPlan, type DraftLessonPlanOutput } from "@/ai/flows/draft-lesson-plan-flow"
import { useToast } from "@/hooks/use-toast"
import { useRouter } from "next/navigation"
import { useUser, useFirestore } from "@/firebase"
import { doc, collection } from "firebase/firestore"
import { setDocumentNonBlocking } from "@/firebase/non-blocking-updates"

export default function NewLessonPage() {
  const { user, isUserLoading } = useUser()
  const db = useFirestore()
  const [topic, setTopic] = useState("")
  const [subject, setSubject] = useState("Math")
  const [duration, setDuration] = useState(45)
  const [isDrafting, setIsDrafting] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  
  const [planData, setPlanData] = useState<DraftLessonPlanOutput>({
    title: "",
    learningObjectives: [],
    activities: [{ name: '', durationMinutes: 10, description: '' }],
    assessmentIdeas: []
  })
  
  const { toast } = useToast()
  const router = useRouter()

  const handleAIDraft = async () => {
    if (!topic) {
      toast({ title: "Topic Required", description: "Please enter a topic for the AI to draft." })
      return
    }
    setIsDrafting(true)
    try {
      const data = await draftLessonPlan({ topic, durationMinutes: duration })
      setPlanData(data)
      toast({ title: "Draft Created", description: "AI has structured your lesson plan." })
    } catch (err) {
      toast({ title: "Draft Failed", description: "AI could not generate the plan. Please try again.", variant: "destructive" })
    } finally {
      setIsDrafting(false)
    }
  }

  const handleSavePlan = () => {
    if (isUserLoading) return
    if (!user || !db) {
      toast({ title: "Authentication Error", description: "Waiting for user session to initialize...", variant: "destructive" })
      return
    }

    setIsSaving(true)
    const lessonPlanId = doc(collection(db, "temp")).id
    
    // Consistent path based on backend.json hierarchy
    // For this prototype, we use 'default' identifiers for parent resources
    const lessonPlanRef = doc(
      db, 
      'users', user.uid, 
      'schemesOfWork', 'default-scheme', 
      'subjects', subject.toLowerCase(), 
      'topics', 'default-topic', 
      'subtopics', 'default-subtopic', 
      'lessonPlans', lessonPlanId
    )

    const lessonData = {
      id: lessonPlanId,
      title: planData.title || topic || "Untitled Lesson",
      subtopicId: 'default-subtopic',
      userId: user.uid,
      durationMinutes: duration,
      status: 'Draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      // Denormalized fields for security rule authorization
      schemeOfWorkId: 'default-scheme',
      subjectId: subject.toLowerCase(),
      topicId: 'default-topic',
      learningObjectives: planData.learningObjectives,
      assessmentIdeas: planData.assessmentIdeas
    }

    // Write lesson plan document
    setDocumentNonBlocking(lessonPlanRef, lessonData, { merge: true })

    // Save activities as ContentBlocks within the lesson plan
    planData.activities.forEach((act, idx) => {
      const blockId = doc(collection(db, "temp")).id
      const blockRef = doc(lessonPlanRef, 'contentBlocks', blockId)
      const blockData = {
        id: blockId,
        lessonPlanId: lessonPlanId,
        type: 'text',
        content: act.description,
        orderIndex: idx,
        description: act.name,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        // Denormalized fields for rules
        userId: user.uid,
        schemeOfWorkId: 'default-scheme',
        subjectId: subject.toLowerCase(),
        topicId: 'default-topic',
        subtopicId: 'default-subtopic'
      }
      setDocumentNonBlocking(blockRef, blockData, { merge: true })
    })

    toast({ title: "Plan Saved", description: "Redirecting to your lesson list..." })
    
    // Small delay to allow local cache to propagate before navigation
    setTimeout(() => {
      router.push('/lessons')
    }, 500)
  }

  const handleObjectiveChange = (val: string) => {
    setPlanData(prev => ({
      ...prev,
      learningObjectives: val.split('\n').filter(l => l.trim() !== '')
    }))
  }

  const handleActivityChange = (index: number, field: string, value: string | number) => {
    const newActivities = [...planData.activities]
    newActivities[index] = { ...newActivities[index], [field]: value }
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

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in zoom-in-95 duration-500 pb-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-headline text-3xl font-bold text-primary">Create Lesson Plan</h1>
          <p className="text-muted-foreground">Design your curriculum with AI-assisted drafting.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => router.back()}>Discard</Button>
          <Button 
            className="bg-primary flex items-center gap-2" 
            onClick={handleSavePlan}
            disabled={isSaving || isUserLoading || (!topic && !planData.title)}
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
              <CardTitle className="font-headline text-lg">Initial Setup</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="subject">Subject Area</Label>
                <Select value={subject} onValueChange={setSubject}>
                  <SelectTrigger id="subject">
                    <SelectValue placeholder="Select Subject" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Math">Mathematics</SelectItem>
                    <SelectItem value="Science">Science</SelectItem>
                    <SelectItem value="History">History</SelectItem>
                    <SelectItem value="English">English</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="topic">Topic or Title</Label>
                <Input 
                  id="topic" 
                  placeholder="e.g. Intro to Trigonometry" 
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="duration">Lesson Length (min)</Label>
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
                disabled={isDrafting || !topic}
              >
                {isDrafting ? <Loader2 className="size-4 animate-spin mr-2" /> : <Sparkles className="size-4 mr-2" />}
                Draft with AI
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <Tabs defaultValue="content" className="w-full">
            <TabsList className="w-full grid grid-cols-2 h-12">
              <TabsTrigger value="content" className="flex items-center gap-2">
                <Layout className="size-4" /> Structure
              </TabsTrigger>
              <TabsTrigger value="preview" className="flex items-center gap-2">
                <FileText className="size-4" /> Preview
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="content" className="mt-6 space-y-6">
              <Card className="border-none shadow-sm">
                <CardHeader>
                  <CardTitle className="font-headline text-xl">Content & Objectives</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-2">
                    <Label>Learning Objectives (one per line)</Label>
                    <Textarea 
                      placeholder="Students will be able to..." 
                      className="min-h-[100px]"
                      value={planData.learningObjectives.join('\n')}
                      onChange={(e) => handleObjectiveChange(e.target.value)}
                    />
                  </div>
                  <div className="space-y-4">
                    <Label className="flex items-center justify-between">
                      Lesson Activities
                      <Button variant="ghost" size="sm" className="text-primary h-8" onClick={addActivity}>
                        <Plus className="size-4 mr-1" /> Add Step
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
                            placeholder="Instructions and notes..." 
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
                    <div className="flex items-center gap-1"><FileText className="size-4" /> {subject}</div>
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
                    <h3 className="font-headline text-xl text-primary mb-4">Lesson Sequence</h3>
                    <div className="space-y-4">
                      {planData.activities.map((act, i) => (
                        <div key={i} className="flex gap-4 items-start">
                          <div className="flex-none w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold mt-1">
                            {i + 1}
                          </div>
                          <div className="flex-1 border-b pb-4 last:border-0">
                            <div className="flex justify-between font-bold text-slate-800">
                              <span>{act.name || 'Activity Detail'}</span>
                              <span className="text-muted-foreground font-normal text-sm">{act.durationMinutes} min</span>
                            </div>
                            <p className="text-sm text-slate-600 mt-2 whitespace-pre-wrap">
                              {act.description || 'Provide activity instructions...'}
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
