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
  GripVertical,
  Trash2,
  Loader2,
  Tag,
  Layers
} from "lucide-react"
import { useUser, useFirestore, useCollection, useMemoFirebase } from "@/firebase"
import { collection, query, orderBy, doc } from "firebase/firestore"
import { setDocumentNonBlocking, deleteDocumentNonBlocking } from "@/firebase/non-blocking-updates"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"

function AddItemDialog({ 
  title, 
  placeholder, 
  onAdd, 
  buttonLabel,
  icon: Icon = Plus
}: { 
  title: string, 
  placeholder: string, 
  onAdd: (name: string) => void,
  buttonLabel: string,
  icon?: any
}) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")

  const handleSubmit = () => {
    if (name.trim()) {
      onAdd(name.trim())
      setName("")
      setOpen(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="h-8 text-xs flex items-center gap-1 text-primary hover:bg-primary/10">
          <Icon className="size-3" />
          {buttonLabel}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="py-4 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="itemName">Name</Label>
            <Input 
              id="itemName" 
              placeholder={placeholder} 
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
              autoFocus
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={!name.trim()}>Add Item</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function TopicItem({ userId, schemeId, subjectId, topic }: { userId: string, schemeId: string, subjectId: string, topic: any }) {
  const db = useFirestore()
  
  const subtopicsQuery = useMemoFirebase(() => {
    if (!db || !userId || !schemeId || !subjectId || !topic?.id) return null
    return query(
      collection(db, 'users', userId, 'schemesOfWork', schemeId, 'subjects', subjectId, 'topics', topic.id, 'subtopics'), 
      orderBy('createdAt', 'asc')
    )
  }, [db, userId, schemeId, subjectId, topic.id])

  const { data: subtopics, isLoading } = useCollection(subtopicsQuery)

  const handleAddSubtopic = (name: string) => {
    if (!db) return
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

  const handleDeleteSubtopic = (subId: string) => {
    if (!db) return
    const ref = doc(db, 'users', userId, 'schemesOfWork', schemeId, 'subjects', subjectId, 'topics', topic.id, 'subtopics', subId)
    deleteDocumentNonBlocking(ref)
  }

  const handleDeleteTopic = () => {
    if (!db) return
    const ref = doc(db, 'users', userId, 'schemesOfWork', schemeId, 'subjects', subjectId, 'topics', topic.id)
    deleteDocumentNonBlocking(ref)
  }

  return (
    <AccordionItem value={topic.id} className="border-b last:border-0">
      <div className="flex items-center px-6 group">
        <AccordionTrigger className="hover:no-underline py-4 flex-1 pr-4">
          <div className="flex items-center gap-4 text-left">
            <GripVertical className="size-4 text-muted-foreground cursor-grab shrink-0" />
            <span className="font-medium text-lg leading-tight">{topic.name}</span>
          </div>
        </AccordionTrigger>
        <Button 
          variant="ghost" 
          size="icon" 
          className="h-8 w-8 text-muted-foreground hover:text-destructive shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={(e) => {
            e.stopPropagation()
            handleDeleteTopic()
          }}
        >
          <Trash2 className="size-4" />
        </Button>
      </div>
      <AccordionContent>
        <div className="pl-12 py-2 space-y-2">
          {isLoading ? (
             <div className="flex items-center gap-2 text-xs text-muted-foreground py-2">
               <Loader2 className="size-3 animate-spin" /> Loading subtopics...
             </div>
          ) : subtopics?.map((sub) => (
            <div key={sub.id} className="flex items-center justify-between group p-2 rounded-md hover:bg-muted/50 transition-colors">
              <div className="flex items-center gap-2 overflow-hidden">
                <ChevronRight className="size-4 text-primary/40 shrink-0" />
                <span className="text-muted-foreground truncate">{sub.name}</span>
              </div>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity" 
                onClick={() => handleDeleteSubtopic(sub.id)}
              >
                <Trash2 className="size-3" />
              </Button>
            </div>
          ))}
          
          <div className="pt-2">
            <AddItemDialog 
              title="Add New Subtopic"
              placeholder="e.g. Solving Quadratic Equations, Newton's First Law..."
              buttonLabel="Add Subtopic"
              icon={Layers}
              onAdd={handleAddSubtopic}
            />
          </div>
        </div>
      </AccordionContent>
    </AccordionItem>
  )
}

function SubjectCard({ userId, schemeId, subject }: { userId: string, schemeId: string, subject: any }) {
  const db = useFirestore()
  
  const topicsQuery = useMemoFirebase(() => {
    if (!db || !userId || !schemeId || !subject?.id) return null
    return query(
      collection(db, 'users', userId, 'schemesOfWork', schemeId, 'subjects', subject.id, 'topics'), 
      orderBy('createdAt', 'asc')
    )
  }, [db, userId, schemeId, subject.id])

  const { data: topics, isLoading } = useCollection(topicsQuery)

  const handleAddTopic = (name: string) => {
    if (!db) return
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

  const handleDeleteSubject = () => {
    if (!db) return
    const ref = doc(db, 'users', userId, 'schemesOfWork', schemeId, 'subjects', subject.id)
    deleteDocumentNonBlocking(ref)
  }

  return (
    <Card className="border-none shadow-sm overflow-hidden mb-8">
      <CardHeader className="bg-primary/5 flex flex-row items-center justify-between border-b px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
            <BookOpen className="size-5" />
          </div>
          <div>
            <CardTitle className="text-xl font-headline leading-tight">{subject.name}</CardTitle>
            <p className="text-xs text-muted-foreground">{topics?.length || 0} topics organized</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <AddItemDialog 
            title="Add New Topic"
            placeholder="e.g. Algebra, Thermodynamics, Ancient Rome..."
            buttonLabel="Add Topic"
            icon={Tag}
            onAdd={handleAddTopic}
          />
          <Button 
            variant="ghost" 
            size="icon" 
            className="text-muted-foreground hover:text-destructive h-9 w-9" 
            onClick={handleDeleteSubject}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {isLoading ? (
          <div className="p-12 flex flex-col items-center justify-center gap-3">
            <Loader2 className="animate-spin text-primary size-6" />
            <span className="text-xs text-muted-foreground italic">Fetching topics...</span>
          </div>
        ) : (
          <Accordion type="single" collapsible className="w-full">
            {topics?.map((topic) => (
              <TopicItem 
                key={topic.id} 
                userId={userId} 
                schemeId={schemeId} 
                subjectId={subject.id} 
                topic={topic} 
              />
            ))}
            {(!topics || topics.length === 0) && (
              <div className="p-10 text-center text-muted-foreground italic text-sm">
                No topics added yet. Use the "Add Topic" button above to get started.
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
    return query(
      collection(db, 'users', user.uid, 'schemesOfWork', schemeId, 'subjects'), 
      orderBy('createdAt', 'asc')
    )
  }, [db, user])

  const { data: subjects, isLoading } = useCollection(subjectsQuery)

  const handleAddSubject = () => {
    if (!newSubjectName.trim() || !user || !db) return
    const id = doc(collection(db, "temp")).id
    const ref = doc(db, 'users', user.uid, 'schemesOfWork', schemeId, 'subjects', id)
    
    setDocumentNonBlocking(ref, {
      id,
      name: newSubjectName.trim(),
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
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-3xl font-bold text-primary">Schemes of Work</h1>
          <p className="text-muted-foreground">Structure your subjects, topics, and subtopics.</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2 bg-accent hover:bg-accent/90 shadow-md">
              <Plus className="size-4" />
              Add Subject
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Subject Area</DialogTitle>
            </DialogHeader>
            <div className="py-4 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="subjectName">Subject Name</Label>
                <Input 
                  id="subjectName" 
                  placeholder="e.g. Mathematics, Organic Chemistry, World History..." 
                  value={newSubjectName}
                  onChange={(e) => setNewSubjectName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddSubject()}
                  autoFocus
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleAddSubject} disabled={!newSubjectName.trim()}>Create Subject</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-2">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-32 gap-4">
            <Loader2 className="size-10 animate-spin text-primary opacity-20" />
            <p className="text-muted-foreground text-sm italic">Loading your curriculum map...</p>
          </div>
        ) : subjects && subjects.length > 0 ? (
          subjects.map((subject) => (
            <SubjectCard key={subject.id} userId={user!.uid} schemeId={schemeId} subject={subject} />
          ))
        ) : (
          <Card className="border-dashed border-2 flex flex-col items-center justify-center p-20 text-center bg-transparent mt-8">
            <div className="size-20 rounded-full bg-muted flex items-center justify-center mb-6">
              <BookOpen className="size-10 text-muted-foreground opacity-20" />
            </div>
            <h3 className="text-2xl font-bold mb-2 font-headline">Your Curriculum is Empty</h3>
            <p className="text-muted-foreground max-w-sm mb-8 leading-relaxed">
              Start building your syllabus by adding your first subject area. You can then break it down into major topics and specific lessons.
            </p>
            <Button variant="outline" className="border-primary text-primary hover:bg-primary/5" onClick={() => setIsDialogOpen(true)}>
              <Plus className="size-4 mr-2" /> Add Your First Subject
            </Button>
          </Card>
        )}
      </div>
    </div>
  )
}
