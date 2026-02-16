
"use client"

import { useParams, useRouter } from "next/navigation"
import { useUser, useFirestore, useDoc, useCollection, useMemoFirebase } from "@/firebase"
import { doc, collection, query, orderBy } from "firebase/firestore"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { 
  Carousel, 
  CarouselContent, 
  CarouselItem, 
  CarouselNext, 
  CarouselPrevious,
  type CarouselApi
} from "@/components/ui/carousel"
import { 
  ArrowLeft, 
  Maximize2, 
  Clock, 
  CheckCircle2, 
  Presentation,
  BrainCircuit,
  Eye,
  Loader2,
  Image as ImageIcon,
  Video
} from "lucide-react"
import { useState, useEffect } from "react"

export default function SlideDeckPage() {
  const { lessonId } = useParams()
  const router = useRouter()
  const { user, isUserLoading } = useUser()
  const db = useFirestore()
  const [api, setApi] = useState<CarouselApi>()
  const [current, setCurrent] = useState(0)
  const [count, setCount] = useState(0)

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
    if (!api) return
    setCount(api.scrollSnapList().length)
    setCurrent(api.selectedScrollSnap() + 1)
    api.on("select", () => {
      setCurrent(api.selectedScrollSnap() + 1)
    })
  }, [api])

  if (isLessonLoading || isUserLoading || isBlocksLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4 bg-slate-950 text-white">
        <Loader2 className="size-10 animate-spin text-primary" />
        <p className="animate-pulse font-medium">Assembling Slides...</p>
      </div>
    )
  }

  if (!lesson) return null

  const activities = blocks || []
  const slides = [
    // Title Slide
    { type: 'title', title: lesson.title, objectives: lesson.learningObjectives || [] },
    // Detailed Content Slides
    ...activities,
    // Assessment Slide
    ...(lesson.assessmentQuestions?.length > 0 ? [{ type: 'assessment', questions: lesson.assessmentQuestions }] : [])
  ]

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col overflow-hidden">
      {/* Header */}
      <header className="p-6 flex items-center justify-between border-b border-white/10 bg-slate-900/50 backdrop-blur-md z-10">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()} className="text-white hover:bg-white/10">
            <ArrowLeft className="size-5" />
          </Button>
          <div>
            <h1 className="font-headline text-lg font-bold truncate max-w-[300px]">{lesson.title}</h1>
            <p className="text-[10px] text-white/40 uppercase tracking-widest font-bold">Direct Instruction Mode</p>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <div className="text-sm font-medium text-white/60">
            Slide <span className="text-white font-bold">{current}</span> of {slides.length}
          </div>
          <Button variant="outline" size="sm" className="border-white/20 text-white hover:bg-white/10 gap-2">
            <Maximize2 className="size-4" /> Fullscreen
          </Button>
        </div>
      </header>

      {/* Slide Container */}
      <main className="flex-1 flex items-center justify-center p-8 relative">
        <Carousel setApi={setApi} className="w-full max-w-6xl">
          <CarouselContent>
            {slides.map((slide: any, index: number) => (
              <CarouselItem key={index}>
                <Card className="bg-white border-none shadow-2xl rounded-[2rem] aspect-video flex flex-col overflow-hidden">
                  <CardContent className="flex-1 p-0 flex flex-col text-slate-900 overflow-hidden">
                    
                    {/* Header Bar */}
                    <div className="h-4 bg-primary w-full shrink-0" />

                    {slide.type === 'title' && (
                      <div className="flex-1 flex flex-col p-20 overflow-y-auto custom-scrollbar">
                        <div className="space-y-12 my-auto">
                          <div className="space-y-4">
                            <span className="text-primary font-bold uppercase tracking-widest text-sm">Lesson Kick-off</span>
                            <h2 className="text-6xl font-headline font-extrabold text-slate-800 leading-tight">
                              {slide.title}
                            </h2>
                          </div>
                          <div className="space-y-6">
                            <h3 className="flex items-center gap-3 text-2xl font-bold text-slate-700 border-b pb-2">
                              <CheckCircle2 className="size-7 text-primary" /> Key Learning Targets
                            </h3>
                            <ul className="grid gap-6 sm:grid-cols-2">
                              {slide.objectives.map((obj: string, i: number) => (
                                <li key={i} className="bg-slate-50 p-6 rounded-2xl border border-slate-200 text-lg font-medium text-slate-600 shadow-sm flex gap-4 items-start italic">
                                  <div className="size-2 rounded-full bg-primary mt-2 shrink-0" />
                                  "{obj}"
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>
                    )}

                    {slide.type === 'text' && (
                      <div className="flex-1 flex flex-col p-20 overflow-hidden">
                        <div className="flex justify-between items-start border-b pb-6 shrink-0">
                          <div className="space-y-1">
                            <span className="text-primary font-bold uppercase tracking-widest text-sm">Learning Material</span>
                            <h2 className="text-4xl font-headline font-bold text-slate-800">{slide.description}</h2>
                          </div>
                          <div className="bg-slate-100 px-4 py-2 rounded-xl text-slate-500 font-bold flex items-center gap-2">
                            <Clock className="size-4" /> {slide.durationMinutes}m
                          </div>
                        </div>
                        <div className="flex-1 overflow-y-auto mt-10 pr-4 custom-scrollbar">
                          <div className="text-3xl leading-relaxed text-slate-700 font-body whitespace-pre-wrap">
                            {slide.content || (
                              <div className="flex flex-col items-center justify-center h-full text-slate-300 gap-4">
                                <BrainCircuit className="size-16 animate-pulse" />
                                <p className="text-xl">Waiting for Agent Content...</p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {slide.type === 'image' && (
                      <div className="flex-1 flex overflow-hidden">
                        <div className="w-1/2 p-20 flex flex-col overflow-y-auto custom-scrollbar">
                          <div className="my-auto space-y-10">
                            <div className="space-y-2">
                               <span className="text-primary font-bold uppercase tracking-widest text-sm">Visual Discovery</span>
                               <h2 className="text-5xl font-headline font-bold text-slate-800">{slide.description}</h2>
                            </div>
                            <p className="text-2xl text-slate-600 leading-relaxed">Study this visual reference carefully. Be prepared to discuss your observations.</p>
                          </div>
                        </div>
                        <div className="w-1/2 bg-slate-100 relative">
                          {slide.content ? (
                            <img src={slide.content} alt={slide.description} className="absolute inset-0 w-full h-full object-cover" />
                          ) : (
                            <div className="absolute inset-0 flex items-center justify-center text-slate-200">
                              <ImageIcon className="size-40" />
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {slide.type === 'video' && (
                      <div className="flex-1 flex flex-col bg-black overflow-hidden relative">
                        {slide.content ? (
                          <video src={slide.content} controls className="w-full h-full object-contain" />
                        ) : (
                          <div className="flex-1 flex flex-col items-center justify-center text-white/20 gap-4">
                            <Video className="size-32" />
                            <p className="text-2xl font-bold">Multimedia Reference</p>
                          </div>
                        )}
                        <div className="absolute bottom-10 left-10 p-6 bg-black/60 backdrop-blur-md rounded-2xl border border-white/10">
                           <h3 className="text-white text-2xl font-bold">{slide.description}</h3>
                        </div>
                      </div>
                    )}

                    {slide.type === 'assessment' && (
                      <div className="flex-1 flex flex-col p-20 bg-accent/5 overflow-y-auto custom-scrollbar">
                        <div className="space-y-12">
                          <div className="space-y-4">
                            <span className="text-accent font-bold uppercase tracking-widest text-sm">Learning Check</span>
                            <h2 className="text-6xl font-headline font-extrabold text-slate-800 leading-tight flex items-center gap-6">
                              <BrainCircuit className="size-16 text-accent" /> Show What You Know
                            </h2>
                          </div>
                          <div className="grid gap-6 grid-cols-1 md:grid-cols-2">
                            {slide.questions.map((q: any, i: number) => (
                              <div key={i} className="p-8 rounded-3xl bg-white border border-slate-200 shadow-sm flex gap-6 hover:border-accent/50 transition-colors">
                                <span className="flex-none size-12 rounded-full bg-accent/10 text-accent flex items-center justify-center font-bold text-2xl shadow-inner">Q{i+1}</span>
                                <p className="text-2xl font-bold text-slate-700 leading-snug">{q.question}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                  </CardContent>
                </Card>
              </CarouselItem>
            ))}
          </CarouselContent>
          <div className="hidden lg:block">
            <CarouselPrevious className="size-16 -left-20 bg-white/10 text-white border-white/20 hover:bg-white/20" />
            <CarouselNext className="size-16 -right-20 bg-white/10 text-white border-white/20 hover:bg-white/20" />
          </div>
        </Carousel>
      </main>

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #e2e8f0;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #cbd5e1;
        }
      `}</style>

      {/* Footer */}
      <footer className="p-6 bg-slate-900 border-t border-white/10 flex items-center justify-between shrink-0">
        <div className="flex gap-4">
           <Button 
            variant="ghost" 
            className="text-white/60 hover:text-white"
            onClick={() => api?.scrollPrev()}
          >
            ← Previous Step
          </Button>
          <Button 
            variant="ghost" 
            className="text-white/60 hover:text-white"
            onClick={() => api?.scrollNext()}
          >
            Next Step →
          </Button>
        </div>
        <div className="flex items-center gap-4">
           <div className="size-10 rounded-xl bg-primary/20 text-primary flex items-center justify-center">
             <Presentation className="size-5" />
           </div>
           <div className="text-left">
             <p className="text-xs font-bold text-white uppercase tracking-widest leading-none">LessonForge</p>
             <p className="text-[10px] text-white/40">Classroom Delivery System</p>
           </div>
        </div>
      </footer>
    </div>
  )
}
