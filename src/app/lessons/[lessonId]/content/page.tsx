
"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { 
  BrainCircuit, 
  Loader2, 
  ArrowLeft, 
  BookOpen, 
  Presentation, 
  Save, 
  Eye, 
  CheckCircle2, 
  Check, 
  Clock, 
  Settings2,
  GraduationCap
} from "lucide-react"
import { generateTeachingContent } from "@/ai/flows/agent-generate-content"
import { useToast } from "@/hooks/use-toast"
import { useUser, useFirestore, useDoc, useCollection, useMemoFirebase } from "@/firebase"
import { doc, collection, query, orderBy } from "firebase/firestore"
import { setDocumentNonBlocking } from "@/firebase/non-blocking-updates"
import Link from "next/link"

export default function DeliveryWorkspacePage() {
  const { lessonId } = useParams()
  const { user, isUserLoading } = useUser()
  const db = useFirestore()
  const router = useRouter()
  const { toast } = useToast()

  const [isGenerating, setIsGenerating] = useState(false)
  const [localContent, setLocalContent] = useState<Record<string, string>>({})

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
    if (blocks) {
      const content: Record<string, string> = {}
      blocks.forEach(b => {
        content[b.id] = b.content || ""
      })
      setLocalContent(content)
    }
  }, [blocks])

  const handleAgentGenerate = async () => {
    if (!lesson || !blocks || blocks.length === 0) {
      toast({ title: "No Structure", description: "Define your activities in the Plan Builder first.", variant: "destructive" })
      return
    }

    setIsGenerating(true)
    try {
      const result = await generateTeachingContent({
        title: lesson.title,
        learningObjectives: lesson.learningObjectives || [],
        activities: blocks.map(b => ({
          name: b.description || "Activity",
          description: b.description || "",
          durationMinutes: b.durationMinutes || 5
        }))
      })

      // Update Firestore for each block that has generated content
      blocks.forEach(b => {
        const generated = result.detailedContent.find(g => g.activityName === b.description)
        if (generated && b.type === 'text') {
          const blockRef = doc(lessonRef!, 'contentBlocks', b.id)
          setDocumentNonBlocking(blockRef, { content: generated.content }, { merge: true })
        }
      })

      toast({ title: "Content Forged", description: "Teacher Agent has populated your delivery material." })
    } catch (err) {
      toast({ title: "Agent Error", description: "Could not generate content.", variant: "destructive" })
    } finally {
      setIsGenerating(false)
    }
  }

  const handleSaveContent = (blockId: string, content: string) => {
    if (!lessonRef) return
    const blockRef = doc(lessonRef, 'contentBlocks', blockId)
    setDocumentNonBlocking(blockRef, { content }, { merge: true })
  }

  if (isLessonLoading || isUserLoading || isBlocksLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader2 className="size-10 animate-spin text-primary" />
        <p className="text-muted-foreground animate-pulse font-medium">Assembling Delivery Workspace...</p>
      </div>
    )
  }

  if (!lesson) return null

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500 pb-20">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b pb-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push(`/lessons/${lessonId}`)}>
            <ArrowLeft className="size-5" />
          </Button>
          <div>
            <h1 className="font-headline text-3xl font-bold text-primary">Delivery Workspace</h1>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <BookOpen className="size-3" /> {lesson.title}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button 
            className="bg-accent text-white shadow-lg hover:scale-105 transition-transform"
            onClick={handleAgentGenerate}
            disabled={isGenerating || !blocks?.length}
          >
            {isGenerating ? <Loader2 className="size-4 animate-spin mr-2" /> : <BrainCircuit className="size-5 mr-2" />}
            {blocks?.some(b => b.content) ? 'Regenerate Material' : 'Invoke Teacher Agent'}
          </Button>
          <Button className="bg-primary text-white shadow-md" asChild>
            <Link href={`/lessons/${lessonId}/student`}>
              <GraduationCap className="size-5 mr-2" />
              Student View
            </Link>
          </Button>
          <Button variant="outline" size="icon" asChild>
            <Link href={`/lessons/${lessonId}/slides`}>
              <Presentation className="size-4" />
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-4">
        <div className="lg:col-span-3 space-y-12">
          <section>
            <h3 className="font-headline text-xl text-primary mb-6 flex items-center gap-2">
              <CheckCircle2 className="size-5" /> Learning Targets
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              {lesson.learningObjectives?.map((obj: string, i: number) => (
                <div key={i} className="p-4 rounded-xl bg-primary/5 border border-primary/10 text-slate-700 text-sm leading-relaxed flex gap-3">
                  <Check className="size-4 text-primary shrink-0 mt-0.5" />
                  {obj}
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-16">
            <h3 className="font-headline text-2xl text-primary border-b pb-4">Instructional Content</h3>
            {blocks?.map((block: any, i: number) => (
              <div key={block.id} className="relative group">
                <div className="flex gap-8 items-start">
                  <div className="flex-none w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center text-sm font-bold shadow-md">
                    {i + 1}
                  </div>
                  <div className="flex-1 space-y-6">
                    <div className="flex justify-between items-center border-b border-muted/50 pb-3">
                      <div className="space-y-1">
                        <h4 className="text-2xl font-headline font-bold text-slate-800">{block.description}</h4>
                        <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest">{block.type} component</p>
                      </div>
                      <span className="bg-muted px-3 py-1 rounded-full text-xs font-bold text-muted-foreground flex items-center gap-1">
                        <Clock className="size-3" /> {block.durationMinutes}m
                      </span>
                    </div>

                    <div className="bg-white p-8 rounded-3xl border shadow-sm hover:shadow-md transition-shadow relative">
                      {block.type === 'text' ? (
                        <div className="space-y-4">
                          <Label className="text-[10px] uppercase font-bold text-muted-foreground mb-1 block">Teaching Material / Learner Script</Label>
                          <Textarea 
                            className="min-h-[200px] border-none shadow-none focus-visible:ring-0 p-0 text-lg leading-relaxed text-slate-700 font-body custom-scrollbar"
                            placeholder="Generate content with the Teacher Agent or type here..."
                            value={localContent[block.id] || ""}
                            onChange={(e) => {
                              const val = e.target.value
                              setLocalContent(prev => ({ ...prev, [block.id]: val }))
                              handleSaveContent(block.id, val)
                            }}
                          />
                        </div>
                      ) : (
                        <div className="space-y-4">
                           <Label className="text-[10px] uppercase font-bold text-muted-foreground mb-1 block">Media URL</Label>
                           <Input 
                            className="bg-muted/30 mb-4"
                            placeholder={block.type === 'image' ? "https://image-url..." : "https://video-url..."}
                            value={localContent[block.id] || ""}
                            onChange={(e) => {
                              const val = e.target.value
                              setLocalContent(prev => ({ ...prev, [block.id]: val }))
                              handleSaveContent(block.id, val)
                            }}
                           />
                           {block.content && block.type === 'image' && (
                             <img src={block.content} className="rounded-xl w-full max-h-[400px] object-cover border" alt={block.description} />
                           )}
                           {block.content && block.type === 'video' && (
                             <video src={block.content} controls className="rounded-xl w-full border bg-black" />
                           )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </section>

          {lesson.assessmentQuestions?.length > 0 && (
            <section className="mt-20 pt-12 border-t-4 border-dotted border-muted">
              <div className="flex items-center gap-3 mb-10">
                <div className="size-12 rounded-2xl bg-accent text-white flex items-center justify-center shadow-lg">
                  <Eye className="size-7" />
                </div>
                <h3 className="font-headline text-3xl text-primary">Concept Check</h3>
              </div>
              <div className="grid gap-6 sm:grid-cols-2">
                {lesson.assessmentQuestions.map((q: any, i: number) => (
                  <Card key={i} className="border-none shadow-sm bg-accent/5 rounded-3xl overflow-hidden">
                    <CardHeader className="pb-2">
                      <span className="text-accent font-bold text-xs uppercase tracking-widest">Question {i+1}</span>
                    </CardHeader>
                    <CardContent className="space-y-4">
                       <p className="font-bold text-slate-800 text-lg">{q.question}</p>
                       <div className="pt-4 border-t border-accent/10">
                         <p className="text-sm text-muted-foreground italic">
                           <span className="font-bold text-accent not-italic">Expected Outcome:</span> {q.answer}
                         </p>
                       </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          )}
        </div>

        <div className="lg:col-span-1">
          <div className="sticky top-6 space-y-6">
            <Card className="border-none shadow-md bg-primary text-primary-foreground overflow-hidden">
               <div className="absolute top-0 right-0 p-4 opacity-10">
                  <BrainCircuit className="size-32 rotate-12" />
                </div>
              <CardHeader>
                <CardTitle className="font-headline text-lg">Agent Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6 relative z-10">
                <div className="space-y-2">
                  <p className="text-[10px] uppercase tracking-widest font-bold opacity-70">Content Coverage</p>
                  <p className="text-2xl font-headline font-bold">
                    {blocks?.filter(b => !!b.content).length || 0} / {blocks?.length || 0} Blocks
                  </p>
                </div>
                <Button 
                  className="w-full bg-white text-primary hover:bg-white/90 font-bold"
                  onClick={handleAgentGenerate}
                  disabled={isGenerating}
                >
                  {isGenerating ? <Loader2 className="size-4 animate-spin mr-2" /> : <BrainCircuit className="size-4 mr-2" />}
                  Generate Material
                </Button>
                <p className="text-[10px] text-white/60 text-center italic">
                  Transforms your structural briefs into detailed instructional scripts.
                </p>
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm">
              <CardHeader>
                <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Classroom Links</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button variant="outline" className="w-full justify-start h-11" asChild>
                  <Link href={`/lessons/${lessonId}/student`}>
                    <GraduationCap className="size-4 mr-2 text-primary" /> Student Experience
                  </Link>
                </Button>
                <Button variant="outline" className="w-full justify-start h-11" asChild>
                  <Link href={`/lessons/${lessonId}/slides`}>
                    <Presentation className="size-4 mr-2 text-primary" /> Slide Presentation
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
