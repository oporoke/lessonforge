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
  Edit2,
  Trash2
} from "lucide-react"
import { Badge } from "@/components/ui/badge"

const initialSchemes = [
  {
    id: "math-01",
    subject: "Mathematics",
    topics: [
      {
        id: "t1",
        title: "Algebra Fundamentals",
        subtopics: ["Variables & Expressions", "Linear Equations", "Inequalities"],
        status: "Completed"
      },
      {
        id: "t2",
        title: "Quadratic Equations",
        subtopics: ["Factoring", "Completing the Square", "Quadratic Formula"],
        status: "In Progress"
      }
    ]
  },
  {
    id: "sci-01",
    subject: "Physics",
    topics: [
      {
        id: "t3",
        title: "Kinematics",
        subtopics: ["Motion in 1D", "Velocity & Acceleration", "Gravity"],
        status: "Planned"
      }
    ]
  }
]

export default function SchemesPage() {
  const [schemes] = useState(initialSchemes)

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-headline text-3xl font-bold text-primary">Schemes of Work</h1>
          <p className="text-muted-foreground">Structure your subjects, topics, and subtopics.</p>
        </div>
        <Button className="flex items-center gap-2">
          <Plus className="size-4" />
          Add Subject
        </Button>
      </div>

      <div className="grid gap-6">
        {schemes.map((scheme) => (
          <Card key={scheme.id} className="border-none shadow-sm overflow-hidden">
            <CardHeader className="bg-primary/5 flex flex-row items-center justify-between border-b px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                  <BookOpen className="size-5" />
                </div>
                <div>
                  <CardTitle className="text-xl font-headline">{scheme.subject}</CardTitle>
                  <p className="text-xs text-muted-foreground">{scheme.topics.length} topics organized</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon"><Plus className="size-4" /></Button>
                <Button variant="ghost" size="icon"><MoreVertical className="size-4" /></Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Accordion type="single" collapsible className="w-full">
                {scheme.topics.map((topic, idx) => (
                  <AccordionItem key={topic.id} value={topic.id} className="border-b last:border-0 px-6">
                    <AccordionTrigger className="hover:no-underline">
                      <div className="flex flex-1 items-center justify-between pr-4">
                        <div className="flex items-center gap-4">
                          <GripVertical className="size-4 text-muted-foreground cursor-grab" />
                          <span className="font-medium text-lg">{topic.title}</span>
                          <Badge variant={topic.status === 'Completed' ? 'default' : topic.status === 'In Progress' ? 'secondary' : 'outline'}>
                            {topic.status}
                          </Badge>
                        </div>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="pl-12 py-4 space-y-3">
                        {topic.subtopics.map((sub, sIdx) => (
                          <div key={sIdx} className="flex items-center justify-between group p-2 rounded-md hover:bg-muted/50 transition-colors">
                            <div className="flex items-center gap-2">
                              <ChevronRight className="size-4 text-primary/40" />
                              <span className="text-muted-foreground">{sub}</span>
                            </div>
                            <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1 transition-opacity">
                              <Button variant="ghost" size="sm" className="h-8 w-8 p-0"><Edit2 className="size-3" /></Button>
                              <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-destructive"><Trash2 className="size-3" /></Button>
                            </div>
                          </div>
                        ))}
                        <div className="pt-2">
                          <Button variant="ghost" size="sm" className="text-xs flex items-center gap-1 text-primary">
                            <Plus className="size-3" />
                            Add Subtopic
                          </Button>
                        </div>
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}