"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { 
  Plus, 
  Search, 
  Filter, 
  FileText, 
  Clock,
  MoreHorizontal,
  Loader2,
  Calendar,
  BookOpen,
  Settings2
} from "lucide-react"
import { Input } from "@/components/ui/input"
import Link from "next/link"
import { useUser, useFirestore, useCollection, useMemoFirebase } from "@/firebase"
import { collectionGroup, query, orderBy, where } from "firebase/firestore"
import { format } from "date-fns"
import { useState } from "react"

export default function LessonsPage() {
  const { user } = useUser()
  const db = useFirestore()
  const [search, setSearch] = useState("")

  const lessonsQuery = useMemoFirebase(() => {
    if (!db || !user?.uid) return null
    // Fetch all lesson plans owned by this user
    // We remove the complex orderBy for now to ensure query authorization without composite index
    return query(
      collectionGroup(db, 'lessonPlans'),
      where('userId', '==', user.uid)
    )
  }, [db, user?.uid])

  const { data: lessons, isLoading } = useCollection(lessonsQuery)

  const filteredLessons = lessons?.filter(l => 
    l.title.toLowerCase().includes(search.toLowerCase()) ||
    (l.subjectId || "").toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-headline text-3xl font-bold text-primary">Lesson Workspace</h1>
          <p className="text-muted-foreground">Manage your blueprints and instructional content.</p>
        </div>
        <Button asChild className="bg-accent hover:bg-accent/90 shadow-lg">
          <Link href="/lessons/new" className="flex items-center gap-2">
            <Plus className="size-4" />
            New Lesson Plan
          </Link>
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input 
            placeholder="Search your lessons..." 
            className="pl-10 h-11 border-none shadow-sm" 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Button variant="outline" size="icon" className="h-11 w-11"><Filter className="size-4" /></Button>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4">
          <Loader2 className="size-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground italic">Fetching your curriculum...</p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredLessons?.map((lesson: any) => (
            <Card key={lesson.id} className="group hover:border-primary/50 transition-all border-none shadow-sm flex flex-col overflow-hidden">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <Badge variant="secondary" className="font-medium bg-primary/5 text-primary border-none capitalize">
                    {lesson.subjectId || 'Lesson'}
                  </Badge>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground"><MoreHorizontal className="size-4" /></Button>
                </div>
                <CardTitle className="font-headline text-lg mt-3 group-hover:text-primary transition-colors line-clamp-2">
                  {lesson.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 flex-1">
                <div className="flex flex-wrap items-center gap-y-2 gap-x-4 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <Clock className="size-3.5" />
                    {lesson.durationMinutes} mins
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Calendar className="size-3.5" />
                    {lesson.createdAt ? format(new Date(lesson.createdAt), 'MMM d') : 'Recently'}
                  </div>
                </div>
              </CardContent>
              <CardFooter className="pt-0 border-t mt-4 flex gap-2 p-4 bg-primary/[0.01]">
                <Button variant="outline" size="sm" asChild className="flex-1 text-xs">
                  <Link href={`/lessons/${lesson.id}`}>
                    <Settings2 className="size-3.5 mr-1.5" />
                    Edit Plan
                  </Link>
                </Button>
                <Button variant="default" size="sm" asChild className="flex-1 bg-primary hover:bg-primary/90 text-xs">
                  <Link href={`/lessons/${lesson.id}/content`}>
                    <BookOpen className="size-3.5 mr-1.5" />
                    Open Content
                  </Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
          
          <Link href="/lessons/new" className="group h-full">
            <Card className="h-full border-dashed border-2 hover:border-primary/50 transition-all flex flex-col items-center justify-center p-8 bg-transparent text-muted-foreground hover:text-primary min-h-[220px]">
              <div className="size-12 rounded-full bg-muted flex items-center justify-center group-hover:bg-primary/10 transition-colors mb-3">
                <Plus className="size-6 group-hover:scale-110 transition-transform" />
              </div>
              <p className="font-bold">New Lesson Workspace</p>
              <p className="text-xs mt-1">Start from your Scheme of Work</p>
            </Card>
          </Link>
        </div>
      )}
    </div>
  )
}
