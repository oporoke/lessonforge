"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { generateExercises } from "@/ai/flows/generate-exercises"
import { generateQuiz } from "@/ai/flows/generate-quizzes"
import { Sparkles, Loader2, Check, Copy, FileDown } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export default function GeneratorPage() {
  const [loading, setLoading] = useState(false)
  const [topic, setTopic] = useState("")
  const [grade, setGrade] = useState("High School")
  const [results, setResults] = useState<any>(null)
  const { toast } = useToast()

  const handleGenerateExercises = async () => {
    if (!topic) return
    setLoading(true)
    try {
      const data = await generateExercises({ topic, gradeLevel: grade })
      setResults({ type: 'exercises', data })
      toast({ title: "Content Generated!", description: "Exercises are ready for review." })
    } catch (err) {
      toast({ title: "Error", description: "Failed to generate exercises.", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }

  const handleGenerateQuiz = async () => {
    if (!topic) return
    setLoading(true)
    try {
      const data = await generateQuiz({ topic, gradeLevel: grade, numberOfQuestions: 5 })
      setResults({ type: 'quiz', data })
      toast({ title: "Quiz Generated!", description: "Quiz questions are ready for review." })
    } catch (err) {
      toast({ title: "Error", description: "Failed to generate quiz.", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in slide-in-from-right-4 duration-500">
      <div className="flex flex-col gap-2">
        <h1 className="font-headline text-3xl font-bold text-primary flex items-center gap-2">
          AI Content Forge
          <Sparkles className="size-6 text-accent" />
        </h1>
        <p className="text-muted-foreground">Generate high-quality educational materials using AI.</p>
      </div>

      <Card className="border-none shadow-sm">
        <CardHeader>
          <CardTitle className="font-headline">Configuration</CardTitle>
          <CardDescription>Specify the topic and audience for your content.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="topic">Main Topic</Label>
              <Input 
                id="topic" 
                placeholder="e.g. Thermodynamics, Shakespeare, etc." 
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="grade">Grade Level</Label>
              <Select value={grade} onValueChange={setGrade}>
                <SelectTrigger id="grade">
                  <SelectValue placeholder="Select Grade" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Elementary">Elementary School</SelectItem>
                  <SelectItem value="Middle School">Middle School</SelectItem>
                  <SelectItem value="High School">High School</SelectItem>
                  <SelectItem value="University">University</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="flex gap-4">
            <Button 
              className="flex-1 bg-primary" 
              onClick={handleGenerateExercises}
              disabled={loading || !topic}
            >
              {loading ? <Loader2 className="size-4 animate-spin mr-2" /> : <Sparkles className="size-4 mr-2" />}
              Generate Exercises
            </Button>
            <Button 
              variant="outline" 
              className="flex-1 border-accent text-accent hover:bg-accent hover:text-white"
              onClick={handleGenerateQuiz}
              disabled={loading || !topic}
            >
              {loading ? <Loader2 className="size-4 animate-spin mr-2" /> : <Check className="size-4 mr-2" />}
              Generate Quiz
            </Button>
          </div>
        </CardContent>
      </Card>

      {results && (
        <div className="space-y-6 animate-in fade-in duration-500">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-2xl font-semibold">Generated Preview</h2>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="flex items-center gap-1">
                <Copy className="size-3" /> Copy All
              </Button>
              <Button variant="outline" size="sm" className="flex items-center gap-1">
                <FileDown className="size-3" /> Export PDF
              </Button>
            </div>
          </div>

          {results.type === 'exercises' ? (
            <div className="grid gap-4">
              {results.data.map((ex: any, i: number) => (
                <Card key={i} className="border-none shadow-sm">
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-start">
                      <span className="text-sm font-bold text-accent uppercase tracking-wider">Exercise {i + 1}</span>
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        ex.difficulty === 'Easy' ? 'bg-green-100 text-green-700' :
                        ex.difficulty === 'Medium' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
                      }`}>
                        {ex.difficulty}
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="font-medium text-lg leading-relaxed">{ex.question}</p>
                    <div className="p-3 bg-muted rounded-md text-sm">
                      <span className="font-bold text-primary mr-2">Answer:</span>
                      {ex.answer}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="border-none shadow-sm">
              <CardHeader>
                <CardTitle className="font-headline">{results.data.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-8">
                  {results.data.questions.map((q: any, i: number) => (
                    <div key={i} className="space-y-3">
                      <div className="flex items-start gap-3">
                        <span className="flex-none size-6 rounded-full bg-primary text-white flex items-center justify-center text-xs font-bold">{i+1}</span>
                        <div className="space-y-2 flex-1">
                          <p className="font-medium leading-tight">{q.questionText}</p>
                          {q.type === 'multiple-choice' && (
                            <div className="grid gap-2 pl-2">
                              {q.options.map((opt: string, idx: number) => (
                                <div key={idx} className="flex items-center gap-2 text-sm text-muted-foreground border p-2 rounded hover:bg-muted cursor-default">
                                  <div className="size-4 rounded-full border flex-none" />
                                  {opt}
                                </div>
                              ))}
                            </div>
                          )}
                          <p className="text-xs text-green-600 font-bold mt-2">Correct: {q.correctAnswer}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}