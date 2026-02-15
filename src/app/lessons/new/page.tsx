"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Video, Image as ImageIcon, FileText, Layout, Save, Sparkles, Plus } from "lucide-react"
import { draftLessonPlan } from "@/ai/flows/draft-lesson-plan-flow"
import { useToast } from "@/hooks/use-toast"
import { useRouter } from "next/navigation"

export default function NewLessonPage() {
  const [topic, setTopic] = useState("")
  const [duration, setDuration] = useState(45)
  const [isDrafting, setIsDrafting] = useState(false)
  const [planData, setPlanData] = useState<any>(null)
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

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in zoom-in-95 duration-500 pb-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-headline text-3xl font-bold text-primary">New Lesson Plan</h1>
          <p className="text-muted-foreground">Structure your teaching content with mixed media.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => router.back()}>Cancel</Button>
          <Button className="bg-primary flex items-center gap-2">
            <Save className="size-4" />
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
                <Select defaultValue="Math">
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
                  onChange={(e) => setDuration(parseInt(e.target.value))}
                />
              </div>
              <Button 
                variant="outline" 
                className="w-full border-accent text-accent hover:bg-accent/5"
                onClick={handleAIDraft}
                disabled={isDrafting || !topic}
              >
                {isDrafting ? <Plus className="size-4 animate-spin mr-2" /> : <Sparkles className="size-4 mr-2" />}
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
                    <Label>Learning Objectives</Label>
                    <Textarea 
                      placeholder="What should students know by the end?" 
                      className="min-h-[100px]"
                      value={planData?.learningObjectives?.join('\n') || ''}
                    />
                  </div>
                  <div className="space-y-4">
                    <Label>Step-by-Step Activities</Label>
                    {(planData?.activities || [{name: '', durationMinutes: 0, description: ''}]).map((act: any, idx: number) => (
                      <div key={idx} className="p-4 border rounded-lg space-y-3 bg-muted/30">
                        <div className="flex gap-4">
                          <Input placeholder="Activity Name" value={act.name} className="flex-1" />
                          <Input placeholder="Mins" type="number" value={act.durationMinutes} className="w-24" />
                        </div>
                        <Textarea placeholder="Activity Description" value={act.description} />
                      </div>
                    ))}
                    <Button variant="ghost" size="sm" className="text-primary font-bold">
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
                  <h1 className="font-headline text-3xl text-primary mb-4">{planData?.title || topic || 'Untitled Lesson'}</h1>
                  <div className="flex gap-4 text-sm text-muted-foreground mb-8">
                    <span>Duration: {duration} mins</span>
                    <span>•</span>
                    <span>Subject: Mathematics</span>
                  </div>
                  
                  <h3 className="font-headline text-xl text-primary mt-6">Objectives</h3>
                  <ul className="list-disc pl-5 mb-6">
                    {planData?.learningObjectives?.map((obj: string, i: number) => (
                      <li key={i}>{obj}</li>
                    )) || <li>Plan objective placeholders...</li>}
                  </ul>

                  <h3 className="font-headline text-xl text-primary mt-6">Activities</h3>
                  <div className="space-y-4">
                    {planData?.activities?.map((act: any, i: number) => (
                      <div key={i} className="border-l-4 border-primary pl-4 py-1">
                        <div className="flex justify-between font-bold">
                          <span>{act.name}</span>
                          <span className="text-muted-foreground">{act.durationMinutes} min</span>
                        </div>
                        <p className="text-sm mt-1">{act.description}</p>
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