import Link from "next/link"
import { Button } from "@/components/ui/button"
import { BookOpen, Sparkles, CheckCircle, BarChart, ArrowRight } from "lucide-react"

export default function Home() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center space-y-12">
      <div className="space-y-4 max-w-2xl">
        <div className="flex items-center justify-center gap-2 mb-6">
          <div className="size-12 rounded-2xl bg-primary text-white flex items-center justify-center shadow-lg">
            <BookOpen className="size-7" />
          </div>
          <span className="font-headline text-4xl font-bold tracking-tight text-primary">LessonForge</span>
        </div>
        <h1 className="font-headline text-5xl md:text-6xl font-extrabold text-foreground leading-tight">
          Empowering Educators with <span className="text-primary italic">Precision Planning</span>
        </h1>
        <p className="text-xl text-muted-foreground max-w-xl mx-auto">
          The all-in-one platform for teachers to structure curriculum, draft lesson plans, and generate AI-powered classroom content.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl w-full">
        <div className="p-6 bg-card rounded-2xl shadow-sm border border-border/50 text-left space-y-3">
          <div className="size-10 rounded-full bg-primary/10 text-primary flex items-center justify-center">
            <CheckCircle className="size-5" />
          </div>
          <h3 className="font-headline text-lg font-bold">Scheme Structuring</h3>
          <p className="text-sm text-muted-foreground">Organize your syllabus by subjects, topics, and granular subtopics for perfect clarity.</p>
        </div>
        <div className="p-6 bg-card rounded-2xl shadow-sm border border-border/50 text-left space-y-3">
          <div className="size-10 rounded-full bg-accent/10 text-accent flex items-center justify-center">
            <Sparkles className="size-5" />
          </div>
          <h3 className="font-headline text-lg font-bold">GenAI Content</h3>
          <p className="text-sm text-muted-foreground">Generate tailored exercises and quizzes instantly with our advanced AI tools.</p>
        </div>
        <div className="p-6 bg-card rounded-2xl shadow-sm border border-border/50 text-left space-y-3">
          <div className="size-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
            <BarChart className="size-5" />
          </div>
          <h3 className="font-headline text-lg font-bold">Admin Tracking</h3>
          <p className="text-sm text-muted-foreground">Keep an eye on curriculum progress and teaching schedules with deep analytics.</p>
        </div>
      </div>

      <div className="flex gap-4">
        <Button size="lg" className="rounded-full h-14 px-8 text-lg font-semibold group shadow-xl hover:shadow-primary/20" asChild>
          <Link href="/dashboard">
            Enter Workspace
            <ArrowRight className="ml-2 size-5 transition-transform group-hover:translate-x-1" />
          </Link>
        </Button>
        <Button variant="outline" size="lg" className="rounded-full h-14 px-8 text-lg font-semibold border-primary text-primary hover:bg-primary/5">
          View Demo
        </Button>
      </div>
      
      <div className="pt-8 text-sm text-muted-foreground">
        Trusted by 5,000+ educators worldwide. Secure. Reliable. Smart.
      </div>
    </div>
  )
}