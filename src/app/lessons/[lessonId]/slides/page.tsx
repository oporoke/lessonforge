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
  Loader2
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
        <p className="animate-pulse">Preparing Slide Deck...</p>
      </div>
    )
  }

  if (!lesson) return null

  const activities = blocks || []
  const slides = [
    // Intro Slide
    { type: 'title', title: lesson.title, objectives: lesson.learningObjectives || [] },
    // Content Slides
    ...activities,
    // Assessment Slides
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
            <p className="text-[10px] text-white/40 uppercase tracking-widest font-bold">Presentation Mode</p>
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
                  <CardContent className="flex-1 p-0 flex flex-col text-slate-900">
                    
                    {/* Slide Header Decor */}
                    <div className="h-4 bg-primary w-full" />

                    {slide.type === 'title' && (
                      <div className="flex-1 flex flex-col justify-center p-20 space-y-12">
                        <div className="space-y-4">
                          <span className="text-primary font-bold uppercase tracking-widest text-sm">Lesson Introduction</span>
                          <h2 className="text-6xl font-headline font-extrabold text-slate-800 leading-tight">
                            {slide.title}
                          </h2>
                        </div>
                        <div className="space-y-6">
                          <h3 className="flex items-center gap-3 text-2xl font-bold text-slate-700">
                            <CheckCircle2 className="size-7 text-primary" /> Learning Objectives
                          </h3>
                          <ul className="grid gap-4 sm:grid-cols-2">
                            {slide.objectives.map((obj: string, i: number) => (
                              <li key={i} className="bg-slate-50 p-6 rounded-2xl border border-slate-200 text-lg font-medium text-slate-600 shadow-sm italic">
                                "{obj}"
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}

                    {slide.type === 'text' && (
                      <div className="flex-1 flex flex-col p-20 space-y-10">
                        <div className="flex justify-between items-start border-b pb-6">
                          <div className="space-y-1">
                            <span className="text-primary font-bold uppercase tracking-widest text-sm">Activity {index}</span>
                            <h2 className="text-4xl font-headline font-bold text-slate-800">{slide.description}</h2>
                          </div>
                          <div className="bg-slate-100 px-4 py-2 rounded-xl text-slate-500 font-bold flex items-center gap-2">
                            <Clock className="size-4" /> {slide.durationMinutes}m
                          </div>
                        </div>
                        <div className="flex-1 overflow-y-auto pr-4 scrollbar-hide">
                          <div className="text-3xl leading-relaxed text-slate-700 font-body whitespace-pre-wrap">
                            {slide.content || "Generating content..."}
                          </div>
                        </div>
                      </div>
                    )}

                    {slide.type === 'image' && (
                      <div className="flex-1 flex overflow-hidden">
                        <div className="w-1/2 p-20 space-y-10 flex flex-col justify-center">
                          <div className="space-y-2">
                             <span className="text-primary font-bold uppercase tracking-widest text-sm">Visual Reference</span>
                             <h2 className="text-5xl font-headline font-bold text-slate-800">{slide.description}</h2>
                          </div>
                          <p className="text-2xl text-slate-600 italic">Observe the details in this visual aid. What do you see?</p>
                        </div>
                        <div className="w-1/2 bg-slate-200 relative">
                          {slide.content ? (
                            <img src={slide.content} alt={slide.description} className="absolute inset-0 w-full h-full object-cover" />
                          ) : (
                            <div className="absolute inset-0 flex items-center justify-center text-slate-400">
                              <Presentation className="size-32 opacity-10" />
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {slide.type === 'video' && (
                      <div className="flex-1 flex flex-col bg-black overflow-hidden relative group">
                        {slide.content ? (
                          <video src={slide.content} controls className="w-full h-full object-contain" />
                        ) : (
                          <div className="flex-1 flex flex-col items-center justify-center text-white/20 gap-4">
                            <Presentation className="size-32 opacity-20" />
                            <p className="text-2xl font-bold">Video Content Placeholder</p>
                          </div>
                        )}
                        <div className="absolute bottom-10 left-10 right-10 p-6 bg-black/60 backdrop-blur-md rounded-2xl border border-white/10 opacity-0 group-hover:opacity-100 transition-opacity">
                           <h3 className="text-white text-2xl font-bold mb-2">{slide.description}</h3>
                           <p className="text-white/60">Duration: {slide.durationMinutes} mins</p>
                        </div>
                      </div>
                    )}

                    {slide.type === 'assessment' && (
                      <div className="flex-1 flex flex-col p-20 space-y-12 bg-accent/5">
                        <div className="space-y-4">
                          <span className="text-accent font-bold uppercase tracking-widest text-sm">Conclusion</span>
                          <h2 className="text-6xl font-headline font-extrabold text-slate-800 leading-tight flex items-center gap-4">
                            <BrainCircuit className="size-14 text-accent" /> Concept Check
                          </h2>
                        </div>
                        <div className="grid gap-6 grid-cols-1 md:grid-cols-2">
                          {slide.questions.slice(0, 4).map((q: any, i: number) => (
                            <div key={i} className="p-8 rounded-3xl bg-white border border-slate-200 shadow-sm flex gap-6">
                              <span className="flex-none size-10 rounded-full bg-accent/10 text-accent flex items-center justify-center font-bold text-xl">{i+1}</span>
                              <p className="text-2xl font-bold text-slate-700 leading-snug">{q.question}</p>
                            </div>
                          ))}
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

      {/* Footer / Controls */}
      <footer className="p-6 bg-slate-900 border-t border-white/10 flex items-center justify-between">
        <div className="flex gap-2">
           <Button 
            variant="ghost" 
            className="text-white/60 hover:text-white"
            onClick={() => api?.scrollPrev()}
          >
            Previous
          </Button>
          <Button 
            variant="ghost" 
            className="text-white/60 hover:text-white"
            onClick={() => api?.scrollNext()}
          >
            Next
          </Button>
        </div>
        <div className="flex items-center gap-4">
           <div className="size-8 rounded-lg bg-primary/20 text-primary flex items-center justify-center">
             <Presentation className="size-4" />
           </div>
           <span className="text-xs font-bold text-white/40 uppercase tracking-widest">LessonForge Presentation Engine</span>
        </div>
      </footer>
    </div>
  )
}
