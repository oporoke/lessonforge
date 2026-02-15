"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { 
  Plus, 
  Search, 
  Filter, 
  FileText, 
  Video, 
  Image as ImageIcon,
  Clock,
  MoreHorizontal
} from "lucide-react"
import { Input } from "@/components/ui/input"
import Link from "next/link"

const lessons = [
  {
    id: "l1",
    title: "Introduction to Calculus",
    subject: "Mathematics",
    duration: "45 mins",
    media: ["text", "video"],
    date: "May 12, 2024",
    status: "Draft"
  },
  {
    id: "l2",
    title: "The Laws of Motion",
    subject: "Physics",
    duration: "60 mins",
    media: ["text", "image", "video"],
    date: "May 15, 2024",
    status: "Published"
  },
  {
    id: "l3",
    title: "Cell Division (Mitosis)",
    subject: "Biology",
    duration: "40 mins",
    media: ["text", "image"],
    date: "May 18, 2024",
    status: "Published"
  }
]

export default function LessonsPage() {
  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-headline text-3xl font-bold text-primary">Lesson Plans</h1>
          <p className="text-muted-foreground">Draft and manage your detailed teaching content.</p>
        </div>
        <Button asChild className="bg-accent hover:bg-accent/90">
          <Link href="/lessons/new" className="flex items-center gap-2">
            <Plus className="size-4" />
            Create Lesson Plan
          </Link>
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input placeholder="Search lessons..." className="pl-10" />
        </div>
        <Button variant="outline" size="icon"><Filter className="size-4" /></Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {lessons.map((lesson) => (
          <Card key={lesson.id} className="group hover:border-primary/50 transition-all border-none shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <Badge variant="secondary" className="font-normal">{lesson.subject}</Badge>
                <Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="size-4" /></Button>
              </div>
              <CardTitle className="font-headline text-lg mt-2 group-hover:text-primary transition-colors">
                {lesson.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Clock className="size-3" />
                  {lesson.duration}
                </div>
                <div className="flex items-center gap-1">
                  <FileText className="size-3" />
                  {lesson.date}
                </div>
              </div>
              <div className="flex gap-2">
                {lesson.media.includes("video") && (
                  <div className="p-1.5 rounded bg-blue-100 text-blue-600">
                    <Video className="size-4" />
                  </div>
                )}
                {lesson.media.includes("image") && (
                  <div className="p-1.5 rounded bg-purple-100 text-purple-600">
                    <ImageIcon className="size-4" />
                  </div>
                )}
              </div>
            </CardContent>
            <CardFooter className="pt-0 border-t mt-4 flex justify-between items-center py-4 bg-primary/[0.02]">
              <span className={`text-xs font-medium ${lesson.status === 'Published' ? 'text-green-600' : 'text-amber-600'}`}>
                {lesson.status}
              </span>
              <Button variant="link" size="sm" asChild className="p-0 text-primary">
                <Link href={`/lessons/${lesson.id}`}>Edit Plan</Link>
              </Button>
            </CardFooter>
          </Card>
        ))}
        
        <Link href="/lessons/new" className="group">
          <Card className="h-full border-dashed border-2 hover:border-primary/50 transition-all flex flex-col items-center justify-center p-8 bg-transparent text-muted-foreground hover:text-primary min-h-[220px]">
            <Plus className="size-8 mb-2 group-hover:scale-110 transition-transform" />
            <p className="font-medium">Create New Plan</p>
          </Card>
        </Link>
      </div>
    </div>
  )
}