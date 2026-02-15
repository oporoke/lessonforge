
"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Video, Image as ImageIcon, FileText, Layout, Save, Sparkles, Plus, Trash2, Loader2 } from "lucide-react"
import { draftLessonPlan, type DraftLessonPlanOutput } from "@/ai/flows/draft-lesson-plan-flow"
import { useToast } from "@/hooks/use-toast"
import { useRouter } from "next/navigation"
import { useUser, useFirestore } from "@/firebase"
import { doc, collection } from "firebase/firestore"
import { setDocumentNonBlocking } from "@/firebase/non-blocking-updates"

export default function NewLessonPage() {
  const { user } = useUser()
  const db = useFirestore()
  const [topic, setTopic] = useState("")
  const [subject, setSubject] = useState("Math")
  const [duration, setDuration] = useState(45)
  const [isDrafting, setIsDrafting] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [planData, setPlanData] = useState<DraftLessonPlanOutput>({
    title: "",
    learningObjectives: [],
    activities: [{ name: '', durationMinutes: 0, description: '' }],
    assessmentIdeas: []
  })
  
  const { toast } = useToast()
  const router = useRouter()

  const handleAIDraft = async () => {
    if (!topic) return
    setIsDrafting(true)
    try {
      const data = await draftLessonPlan({ topic, durationMinutes: duration })
      setPlanData(data)
      toast({ title: "Draft Created", description: "AI has structured your lesson plan." })
    } catch (err) {
      toast({ title: "Draft Failed", description: "AI could not generate the plan.", variant: "destructive" })
    } finally {
      setIsDrafting(false)
    }
  }

  const handleSavePlan = () => {
    if (!user || !db) {
      toast({ title: "Error", description: "You must be signed in to save.", variant: "destructive" })
      return
    }

    setIsSaving(true)
    const lessonPlanId = doc(collection(db, "temp")).id
    
    // Following the hierarchy in backend.json: 
    // /users/{userId}/schemesOfWork/{schemeOfWorkId}/subjects/{subjectId}/topics/{topicId}/subtopics/{subtopicId}/lessonPlans/{lessonPlanId}
    // For the prototype, we use 'default' for parent IDs.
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
      // Denormalized fields for rules
      schemeOfWorkId: 'default-scheme',
      subjectId: subject.toLowerCase(),
      topicId: 'default-topic',
      learningObjectives: planData.learningObjectives,
      assessmentIdeas: planData.assessmentIdeas
    }

    setDocumentNonBlocking(lessonPlanRef, lessonData, { merge: true })

    // Save activities as ContentBlocks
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
        durationMinutes: act.durationMinutes,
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

    toast({ title: "Saved", description: "Lesson plan saved successfully." })
    router.push('/lessons')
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
      activities: [...prev.activities, { name: '', durationMinutes: 0, description: '' }]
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
          <h1 className="font-headline text-3xl font-bold text-primary">New Lesson Plan</h1>
          <p className="text-muted-foreground">Structure your teaching content with mixed media.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => router.back()}>Cancel</Button>
          <Button 
            className="bg-primary flex items-center gap-2" 
            onClick={handleSavePlan}
            disabled={isSaving || (!topic && !planData.title)}
          >
            {isSaving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            Save Plan
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1 space-y-6">
          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle className="font-headline text-lg">Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="subject">Subject</Label>
                <Select value={subject} onValueChange={setSubject}>
                  <SelectTrigger id="subject">
                    <SelectValue placeholder="Select Subject" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Math">Mathematics</SelectItem>
                    <SelectItem value="Science">Science</SelectItem>
                    <SelectItem value="History">History</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="topic">Topic Title</Label>
                <Input 
                  id="topic" 
                  placeholder="e.g. Introduction to Derivatives" 
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="duration">Duration (min)</Label>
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
            <TabsList className="w-full grid grid-cols-3 h-12">
              <TabsTrigger value="content" className="flex items-center gap-2"><Layout className="size-4" /> Structure</TabsTrigger>
              <TabsTrigger value="media" className="flex items-center gap-2"><Video className="size-4" /> Media</TabsTrigger>
              <TabsTrigger value="preview" className="flex items-center gap-2"><FileText className="size-4" /> Final Plan</TabsTrigger>
            </TabsList>
            
            <TabsContent value="content" className="mt-6 space-y-6">
              <Card className="border-none shadow-sm">
                <CardHeader>
                  <CardTitle className="font-headline text-xl">Lesson Content</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Learning Objectives (One per line)</Label>
                    <Textarea 
                      placeholder="What should students know by the end?" 
                      className="min-h-[100px]"
                      value={planData.learningObjectives.join('\n')}
                      onChange={(e) => handleObjectiveChange(e.target.value)}
                    />
                  </div>
                  <div className="space-y-4">
                    <Label>Step-by-Step Activities</Label>
                    {planData.activities.map((act: any, idx: number) => (
                      <div key={idx} className="p-4 border rounded-lg space-y-3 bg-muted/30 relative">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="absolute top-2 right-2 h-8 w-8 text-destructive hover:bg-destructive/10"
                          onClick={() => removeActivity(idx)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                        <div className="flex gap-4">
                          <Input 
                            placeholder="Activity Name" 
                            value={act.name} 
                            className="flex-1" 
                            onChange={(e) => handleActivityChange(idx, 'name', e.target.value)}
                          />
                          <Input 
                            placeholder="Mins" 
                            type="number" 
                            value={act.durationMinutes} 
                            className="w-24" 
                            onChange={(e) => handleActivityChange(idx, 'durationMinutes', parseInt(e.target.value) || 0)}
                          />
                        </div>
                        <Textarea 
                          placeholder="Activity Description" 
                          value={act.description} 
                          onChange={(e) => handleActivityChange(idx, 'description', e.target.value)}
                        />
                      </div>
                    ))}
                    <Button variant="ghost" size="sm" className="text-primary font-bold" onClick={addActivity}>
                      <Plus className="size-4 mr-2" /> Add Activity
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="media" className="mt-6">
              <div className="grid gap-6 md:grid-cols-2">
                <Card className="border-none shadow-sm flex flex-col items-center justify-center p-8 border-dashed border-2 bg-transparent text-muted-foreground">
                  <Video className="size-12 mb-4 opacity-20" />
                  <p className="font-medium">Drag Video Here</p>
                  <p className="text-xs">MP4, YouTube, or Vimeo links</p>
                  <Button variant="outline" size="sm" className="mt-4">Browse Files</Button>
                </Card>
                <Card className="border-none shadow-sm flex flex-col items-center justify-center p-8 border-dashed border-2 bg-transparent text-muted-foreground">
                  <ImageIcon className="size-12 mb-4 opacity-20" />
                  <p className="font-medium">Drag Images Here</p>
                  <p className="text-xs">PNG, JPG, WebP</p>
                  <Button variant="outline" size="sm" className="mt-4">Browse Files</Button>
                </Card>
              </div>
            </TabsContent>
            
            <TabsContent value="preview" className="mt-6">
              <Card className="border-none shadow-sm">
                <CardContent className="p-8 prose prose-slate max-w-none">
                  <h1 className="font-headline text-3xl text-primary mb-4">{planData.title || topic || 'Untitled Lesson'}</h1>
                  <div className="flex gap-4 text-sm text-muted-foreground mb-8">
                    <span>Duration: {duration} mins</span>
                    <span>•</span>
                    <span>Subject: {subject}</span>
                  </div>
                  
                  <h3 className="font-headline text-xl text-primary mt-6">Objectives</h3>
                  <ul className="list-disc pl-5 mb-6">
                    {planData.learningObjectives.length > 0 ? planData.learningObjectives.map((obj: string, i: number) => (
                      <li key={i}>{obj}</li>
                    )) : <li className="text-muted-foreground">No objectives defined yet.</li>}
                  </ul>

                  <h3 className="font-headline text-xl text-primary mt-6">Activities</h3>
                  <div className="space-y-4">
                    {planData.activities.map((act: any, i: number) => (
                      <div key={i} className="border-l-4 border-primary pl-4 py-1">
                        <div className="flex justify-between font-bold">
                          <span>{act.name || 'Unnamed Activity'}</span>
                          <span className="text-muted-foreground">{act.durationMinutes} min</span>
                        </div>
                        <p className="text-sm mt-1">{act.description || 'No description provided.'}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  )
}
