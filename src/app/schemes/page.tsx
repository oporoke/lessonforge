"use client"

import { useState } from "react"
import { 
  Accordion, 
  AccordionContent, 
  AccordionItem, 
  AccordionTrigger 
} from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { 
  Plus, 
  ChevronRight, 
  BookOpen, 
  MoreVertical, 
  GripVertical,
  Trash2,
  Loader2
} from "lucide-react"
import { useUser, useFirestore, useCollection, useMemoFirebase } from "@/firebase"
import { collection, query, orderBy, doc } from "firebase/firestore"
import { setDocumentNonBlocking, deleteDocumentNonBlocking } from "@/firebase/non-blocking-updates"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"

function TopicItem({ userId, schemeId, subjectId, topic }: { userId: string, schemeId: string, subjectId: string, topic: any }) {
  const db = useFirestore()
  const subtopicsQuery = useMemoFirebase(() => {
    if (!db) return null
    return query(collection(db, 'users', userId, 'schemesOfWork', schemeId, 'subjects', subjectId, 'topics', topic.id, 'subtopics'), orderBy('createdAt', 'asc'))
  }, [db, userId, schemeId, subjectId, topic.id])

  const { data: subtopics, isLoading } = useCollection(subtopicsQuery)

  const addSubtopic = () => {
    const name = prompt("Enter subtopic name:")
    if (!name || !db) return
    const id = doc(collection(db, "temp")).id
    const ref = doc(db, 'users', userId, 'schemesOfWork', schemeId, 'subjects', subjectId, 'topics', topic.id, 'subtopics', id)
    setDocumentNonBlocking(ref, {
      id,
      name,
      topicId: topic.id,
      userId,
      schemeOfWorkId: schemeId,
      subjectId,
      syllabusCompletionStatus: 'Planned',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }, { merge: true })
  }

  return (
    <AccordionItem value={topic.id} className="border-b last:border-0 px-6">
      <AccordionTrigger className="hover:no-underline">
        <div className="flex flex-1 items-center justify-between pr-4 text-left">
          <div className="flex items-center gap-4">
            <GripVertical className="size-4 text-muted-foreground cursor-grab" />
            <span className="font-medium text-lg">{topic.name}</span>
          </div>
        </div>
      </AccordionTrigger>
      <AccordionContent>
        <div className="pl-12 py-4 space-y-3">
          {isLoading ? (
             <div className="flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="size-3 animate-spin" /> Loading subtopics...</div>
          ) : subtopics?.map((sub) => (
            <div key={sub.id} className="flex items-center justify-between group p-2 rounded-md hover:bg-muted/50 transition-colors">
              <div className="flex items-center gap-2">
                <ChevronRight className="size-4 text-primary/40" />
                <span className="text-muted-foreground">{sub.name}</span>
              </div>
              <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1 transition-opacity">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10" 
                  onClick={() => deleteDocumentNonBlocking(doc(db, 'users', userId, 'schemesOfWork', schemeId, 'subjects', subjectId, 'topics', topic.id, 'subtopics', sub.id))}
                >
                  <Trash2 className="size-3" />
                </Button>
              </div>
            </div>
          ))}
          <div className="pt-2">
            <Button variant="ghost" size="sm" className="text-xs flex items-center gap-1 text-primary" onClick={addSubtopic}>
              <Plus className="size-3" />
              Add Subtopic
            </Button>
          </div>
        </div>
      </AccordionContent>
    </AccordionItem>
  )
}

function SubjectCard({ userId, schemeId, subject }: { userId: string, schemeId: string, subject: any }) {
  const db = useFirestore()
  const topicsQuery = useMemoFirebase(() => {
    if (!db) return null
    return query(collection(db, 'users', userId, 'schemesOfWork', schemeId, 'subjects', subject.id, 'topics'), orderBy('createdAt', 'asc'))
  }, [db, userId, schemeId, subject.id])

  const { data: topics, isLoading } = useCollection(topicsQuery)

  const addTopic = () => {
    const name = prompt("Enter topic title:")
    if (!name || !db) return
    const id = doc(collection(db, "temp")).id
    const ref = doc(db, 'users', userId, 'schemesOfWork', schemeId, 'subjects', subject.id, 'topics', id)
    setDocumentNonBlocking(ref, {
      id,
      name,
      subjectId: subject.id,
      userId,
      schemeOfWorkId: schemeId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }, { merge: true })
  }

  return (
    <Card className="border-none shadow-sm overflow-hidden mb-6">
      <CardHeader className="bg-primary/5 flex flex-row items-center justify-between border-b px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
            <BookOpen className="size-5" />
          </div>
          <div>
            <CardTitle className="text-xl font-headline">{subject.name}</CardTitle>
            <p className="text-xs text-muted-foreground">{topics?.length || 0} topics organized</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={addTopic} tooltip="Add Topic"><Plus className="size-4" /></Button>
          <Button 
            variant="ghost" 
            size="icon" 
            className="text-destructive hover:bg-destructive/10" 
            onClick={() => deleteDocumentNonBlocking(doc(db, 'users', userId, 'schemesOfWork', schemeId, 'subjects', subject.id))}
            tooltip="Delete Subject"
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {isLoading ? (
          <div className="p-12 flex justify-center"><Loader2 className="animate-spin text-primary" /></div>
        ) : (
          <Accordion type="single" collapsible className="w-full">
            {topics?.map((topic) => (
              <TopicItem key={topic.id} userId={userId} schemeId={schemeId} subjectId={subject.id} topic={topic} />
            ))}
            {(!topics || topics.length === 0) && (
              <div className="p-8 text-center text-muted-foreground italic text-sm">
                No topics added yet. Click the plus icon above to start.
              </div>
            )}
          </Accordion>
        )}
      </CardContent>
    </Card>
  )
}

export default function SchemesPage() {
  const { user, isUserLoading } = useUser()
  const db = useFirestore()
  const [newSubjectName, setNewSubjectName] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  const schemeId = 'default-scheme'

  const subjectsQuery = useMemoFirebase(() => {
    if (!db || !user) return null
    return query(collection(db, 'users', user.uid, 'schemesOfWork', schemeId, 'subjects'), orderBy('createdAt', 'asc'))
  }, [db, user])

  const { data: subjects, isLoading } = useCollection(subjectsQuery)

  const handleAddSubject = () => {
    if (!newSubjectName || !user || !db) return
    const id = doc(collection(db, "temp")).id
    const ref = doc(db, 'users', user.uid, 'schemesOfWork', schemeId, 'subjects', id)
    
    setDocumentNonBlocking(ref, {
      id,
      name: newSubjectName,
      schemeOfWorkId: schemeId,
      userId: user.uid,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }, { merge: true })

    setNewSubjectName("")
    setIsDialogOpen(false)
  }

  if (isUserLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-40 gap-4">
        <Loader2 className="size-10 animate-spin text-primary" />
        <p className="text-muted-foreground animate-pulse">Initializing curriculum...</p>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-headline text-3xl font-bold text-primary">Schemes of Work</h1>
          <p className="text-muted-foreground">Structure your subjects, topics, and subtopics.</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2 bg-accent hover:bg-accent/90">
              <Plus className="size-4" />
              Add Subject
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Subject</DialogTitle>
            </DialogHeader>
            <div className="py-4 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="subjectName">Subject Name</Label>
                <Input 
                  id="subjectName" 
                  placeholder="e.g. Mathematics, Physics, Art History..." 
                  value={newSubjectName}
                  onChange={(e) => setNewSubjectName(e.target.value)}
                  autoFocus
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleAddSubject} disabled={!newSubjectName}>Create Subject</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-6">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <Loader2 className="size-8 animate-spin text-primary" />
            <p className="text-muted-foreground">Loading curriculum...</p>
          </div>
        ) : subjects && subjects.length > 0 ? (
          subjects.map((subject) => (
            <SubjectCard key={subject.id} userId={user!.uid} schemeId={schemeId} subject={subject} />
          ))
        ) : (
          <Card className="border-dashed border-2 flex flex-col items-center justify-center p-20 text-center bg-transparent">
            <div className="size-20 rounded-full bg-muted flex items-center justify-center mb-6">
              <BookOpen className="size-10 text-muted-foreground opacity-20" />
            </div>
            <h3 className="text-2xl font-bold mb-2 font-headline">No Subjects Yet</h3>
            <p className="text-muted-foreground max-w-sm mb-8 leading-relaxed">
              Start building your curriculum by adding your first subject area. You can then break it down into topics and detailed subtopics.
            </p>
            <Button variant="outline" className="border-primary text-primary" onClick={() => setIsDialogOpen(true)}>
              <Plus className="size-4 mr-2" /> Add Your First Subject
            </Button>
          </Card>
        )}
      </div>
    </div>
  )
}