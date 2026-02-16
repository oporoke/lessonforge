
"use client"

import { useState, useEffect, useRef } from "react"
import { useParams, useRouter } from "next/navigation"
import { useUser, useFirestore, useDoc, useCollection, useMemoFirebase } from "@/firebase"
import { doc, collection, query, orderBy } from "firebase/firestore"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Card, CardContent } from "@/components/ui/card"
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Volume2, 
  VolumeX, 
  ArrowLeft, 
  SkipForward, 
  SkipBack, 
  Loader2,
  BrainCircuit,
  GraduationCap
} from "lucide-react"
import { textToSpeech } from "@/ai/flows/text-to-speech-flow"
import { useToast } from "@/hooks/use-toast"

export default function StudentClassroomPage() {
  const { lessonId } = useParams()
  const router = useRouter()
  const { user, isUserLoading } = useUser()
  const db = useFirestore()
  const { toast } = useToast()

  const [currentIndex, setCurrentIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [isAudioLoading, setIsAudioLoading] = useState(false)
  const [audioUris, setAudioUris] = useState<Record<string, string>>({})
  const [displayedText, setDisplayedText] = useState("")
  
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const textIntervalRef = useRef<NodeJS.Timeout | null>(null)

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

  const currentBlock = blocks?.[currentIndex]

  // Pre-fetch Audio for the current block
  useEffect(() => {
    const fetchAudio = async () => {
      if (!currentBlock || currentBlock.type !== 'text' || !currentBlock.content || audioUris[currentBlock.id]) return
      
      setIsAudioLoading(true)
      try {
        const { audioUri } = await textToSpeech({ text: currentBlock.content })
        setAudioUris(prev => ({ ...prev, [currentBlock.id]: audioUri }))
      } catch (err) {
        console.error("TTS Error:", err)
        toast({ title: "Audio Error", description: "Teacher's voice is having trouble today.", variant: "destructive" })
      } finally {
        setIsAudioLoading(false)
      }
    }
    fetchAudio()
  }, [currentBlock, audioUris, toast])

  // Handle Playback and Text Animation
  useEffect(() => {
    if (isPlaying && currentBlock && audioUris[currentBlock.id]) {
      if (audioRef.current) {
        audioRef.current.src = audioUris[currentBlock.id]
        audioRef.current.play()
        
        // Animated Blackboard Writing Effect
        setDisplayedText("")
        let i = 0
        const fullText = currentBlock.content
        const charDuration = (audioRef.current.duration * 1000) / fullText.length || 50
        
        textIntervalRef.current = setInterval(() => {
          if (i < fullText.length) {
            setDisplayedText(prev => prev + fullText.charAt(i))
            i++
          } else {
            if (textIntervalRef.current) clearInterval(textIntervalRef.current)
          }
        }, charDuration)
      }
    } else {
      if (audioRef.current) audioRef.current.pause()
      if (textIntervalRef.current) clearInterval(textIntervalRef.current)
    }

    return () => {
      if (textIntervalRef.current) clearInterval(textIntervalRef.current)
    }
  }, [isPlaying, currentIndex, audioUris, currentBlock])

  const handleNext = () => {
    if (blocks && currentIndex < blocks.length - 1) {
      setCurrentIndex(prev => prev + 1)
      setDisplayedText("")
    }
  }

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1)
      setDisplayedText("")
    }
  }

  if (isLessonLoading || isUserLoading || isBlocksLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-900 text-white gap-4">
        <Loader2 className="size-10 animate-spin text-primary" />
        <p className="animate-pulse font-medium">Entering Virtual Classroom...</p>
      </div>
    )
  }

  if (!lesson || !blocks || blocks.length === 0) return null

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 sm:p-12 overflow-hidden">
      {/* Background Teacher Image Data Hint */}
      <img src="https://picsum.photos/seed/teacher-studio/1920/1080" className="hidden" data-ai-hint="classroom teacher" />
      
      <header className="fixed top-0 left-0 w-full p-6 flex items-center justify-between bg-black/20 backdrop-blur-md z-50">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()} className="text-white hover:bg-white/10">
            <ArrowLeft className="size-5" />
          </Button>
          <div>
             <h1 className="text-white font-headline font-bold text-lg">{lesson.title}</h1>
             <p className="text-[10px] text-white/40 uppercase tracking-widest font-bold">Immersive Classroom Mode</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-sm text-white/60 font-medium">Step {currentIndex + 1} of {blocks.length}</div>
          <Progress value={((currentIndex + 1) / blocks.length) * 100} className="w-32 h-1.5" />
        </div>
      </header>

      {/* The Blackboard Workspace */}
      <main className="w-full max-w-6xl aspect-video relative group">
        <Card className="w-full h-full bg-[#1a2e26] border-[12px] border-[#3e2723] rounded-[2rem] shadow-[0_30px_60px_-15px_rgba(0,0,0,0.7)] relative overflow-hidden">
          {/* Blackboard Texture Overlay */}
          <div className="absolute inset-0 opacity-10 pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/dark-wood.png')]" />
          
          <CardContent className="h-full p-16 flex flex-col justify-center text-center relative z-10">
             {currentBlock?.type === 'text' ? (
                <div className="space-y-8">
                  <h2 className="text-white/30 font-headline text-3xl font-bold uppercase tracking-tighter italic">
                    {currentBlock.description}
                  </h2>
                  <div className="font-handwriting text-3xl sm:text-5xl text-slate-100 leading-relaxed drop-shadow-[0_2px_2px_rgba(255,255,255,0.3)]">
                    {displayedText}
                    {isPlaying && <span className="animate-pulse ml-1">|</span>}
                  </div>
                </div>
             ) : (
                <div className="h-full flex flex-col items-center justify-center gap-6">
                   <h2 className="text-white/30 font-headline text-2xl font-bold uppercase italic">{currentBlock?.description}</h2>
                   {currentBlock?.type === 'image' && <img src={currentBlock.content} className="max-h-[70%] rounded-xl shadow-2xl border-4 border-white/10" />}
                   {currentBlock?.type === 'video' && <video src={currentBlock.content} controls className="max-h-[70%] rounded-xl shadow-2xl border-4 border-white/10" />}
                </div>
             )}
          </CardContent>

          {/* Virtual Teacher Avatar */}
          <div className="absolute bottom-10 right-10 flex flex-col items-center gap-2 animate-bounce-slow">
             <div className="size-24 rounded-full border-4 border-white/20 overflow-hidden shadow-2xl bg-slate-800 flex items-center justify-center">
                <img 
                  src="https://picsum.photos/seed/teacher-ai/200/200" 
                  data-ai-hint="friendly teacher" 
                  className={`w-full h-full object-cover transition-transform duration-300 ${isPlaying ? 'scale-110' : 'grayscale'}`}
                />
             </div>
             <div className="bg-white/10 backdrop-blur-md px-3 py-1 rounded-full text-[10px] text-white font-bold uppercase tracking-widest border border-white/10">
                Teacher AI
             </div>
          </div>
        </Card>
      </main>

      {/* Controls */}
      <footer className="fixed bottom-10 left-1/2 -translate-x-1/2 w-full max-w-2xl px-6 z-50">
        <div className="bg-slate-900/80 backdrop-blur-xl rounded-full p-4 border border-white/10 shadow-2xl flex items-center justify-between">
           <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={handlePrev} disabled={currentIndex === 0} className="text-white hover:bg-white/10">
                <SkipBack className="size-5" />
              </Button>
              <Button 
                className="size-14 rounded-full bg-primary hover:bg-primary/90 shadow-lg text-white" 
                onClick={() => setIsPlaying(!isPlaying)}
                disabled={isAudioLoading}
              >
                {isAudioLoading ? <Loader2 className="size-6 animate-spin" /> : isPlaying ? <Pause className="size-7" /> : <Play className="size-7 ml-1" />}
              </Button>
              <Button variant="ghost" size="icon" onClick={handleNext} disabled={currentIndex === blocks.length - 1} className="text-white hover:bg-white/10">
                <SkipForward className="size-5" />
              </Button>
           </div>

           <div className="flex items-center gap-4 border-l border-white/10 pl-6 ml-4">
              <Button variant="ghost" size="icon" onClick={() => setIsMuted(!isMuted)} className="text-white hover:bg-white/10">
                {isMuted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
              </Button>
              <Button variant="ghost" size="icon" onClick={() => {
                setDisplayedText("");
                if (audioRef.current) audioRef.current.currentTime = 0;
              }} className="text-white hover:bg-white/10">
                <RotateCcw className="size-5" />
              </Button>
           </div>

           <div className="hidden sm:flex items-center gap-3 border-l border-white/10 pl-6 ml-4">
              <div className="flex flex-col">
                <span className="text-[8px] text-white/40 uppercase font-bold">Classroom Mode</span>
                <span className="text-xs text-white font-medium flex items-center gap-1">
                   <BrainCircuit className="size-3 text-primary" /> Active Guidance
                </span>
              </div>
           </div>
        </div>
      </footer>

      {/* Hidden Audio Element */}
      <audio 
        ref={audioRef} 
        muted={isMuted} 
        onEnded={() => {
          setIsPlaying(false)
          if (currentIndex < blocks.length - 1) {
            setTimeout(handleNext, 1000)
            setTimeout(() => setIsPlaying(true), 1500)
          }
        }}
      />

      <style jsx global>{`
        @import url('https://fonts.googleapis.com/css2?family=Caveat:wght@400;700&display=swap');
        .font-handwriting {
          font-family: 'Caveat', cursive;
        }
        @keyframes bounce-slow {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        .animate-bounce-slow {
          animation: bounce-slow 4s infinite ease-in-out;
        }
      `}</style>
    </div>
  )
}
