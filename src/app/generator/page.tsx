
"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { generateExercises } from "@/ai/flows/generate-exercises"
import { generateQuiz } from "@/ai/flows/generate-quizzes"
import { Sparkles, Loader2, Check, Copy, Printer, Download, FileText } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"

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
      toast({ title: "Exercises Forged!", description: "Formative practice items are ready." })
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
      toast({ title: "Quiz Forged!", description: "Summative assessment is ready." })
    } catch (err) {
      toast({ title: "Error", description: "Failed to generate quiz.", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }

  const getFormattedText = () => {
    if (!results) return ""
    let text = ""
    if (results.type === 'exercises') {
      text = results.data.map((ex: any, i: number) => `Exercise ${i+1} (${ex.difficulty}):\nQuestion: ${ex.question}\nAnswer: ${ex.answer}`).join('\n\n')
    } else {
      text = `${results.data.title}\nTarget Grade: ${grade}\n\n` + results.data.questions.map((q: any, i: number) => 
        `${i+1}. ${q.questionText}\n${q.options ? 'Options: ' + q.options.join(', ') : ''}\nCorrect Answer: ${q.correctAnswer}`
      ).join('\n\n')
    }
    return text
  }

  const handleDownloadDoc = () => {
    const text = getFormattedText()
    if (!text) return

    toast({ title: "Preparing Download", description: "Generating your document..." })

    // Create a simple HTML structure for Word compatibility
    const header = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>Exported Content</title></head><body>`;
    const footer = `</body></html>`;
    const htmlContent = `<h1>${topic || 'Generated Content'}</h1><p><strong>Grade Level:</strong> ${grade}</p><pre style="white-space: pre-wrap; font-family: sans-serif;">${text.replace(/\n/g, '<br>')}</pre>`;
    
    const source = header + htmlContent + footer;
    const blob = new Blob(['\ufeff', source], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `${topic.replace(/\s+/g, '_') || 'LessonForge'}_Content.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast({ title: "Document Downloaded", description: "Ready for editing in Word or Google Docs." })
  }

  const handleCopyAll = async () => {
    const text = getFormattedText()
    if (!text) return

    const performCopy = async (val: string) => {
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(val)
          return true
        }
      } catch (err) {
        console.warn("Clipboard API failed, falling back", err)
      }

      try {
        const textArea = document.createElement("textarea")
        textArea.value = val
        textArea.style.position = "absolute"
        textArea.style.left = "-9999px"
        textArea.style.top = "0"
        document.body.appendChild(textArea)
        textArea.focus()
        textArea.select()
        const successful = document.execCommand('copy')
        document.body.removeChild(textArea)
        return successful
      } catch (err) {
        console.error("Fallback copy failed", err)
        return false
      }
    }

    const success = await performCopy(text)
    if (success) {
      toast({ title: "Copied to clipboard" })
    } else {
      toast({ 
        title: "Failed to copy", 
        description: "Please manually select and copy the text.", 
        variant: "destructive" 
      })
    }
  }

  const handleExportPDF = () => {
    window.print()
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in slide-in-from-right-4 duration-500 pb-20">
      <div className="flex flex-col gap-2 no-print">
        <h1 className="font-headline text-3xl font-bold text-primary flex items-center gap-2">
          AI Content Forge
          <Sparkles className="size-6 text-accent" />
        </h1>
        <p className="text-muted-foreground">Generate tailored educational materials for formative or summative assessment.</p>
      </div>

      <Card className="border-none shadow-sm no-print">
        <CardHeader>
          <CardTitle className="font-headline">Forge Configuration</CardTitle>
          <CardDescription>
            Choose <strong>Exercises</strong> for student practice with difficulty tiers, 
            or a <strong>Quiz</strong> for mixed-style classroom assessment.
          </CardDescription>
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
          <div className="flex items-center justify-between no-print">
            <h2 className="font-headline text-2xl font-semibold">Generated Preview</h2>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="flex items-center gap-1" onClick={handleCopyAll}>
                <Copy className="size-3" /> Copy
              </Button>
              <Button variant="outline" size="sm" className="flex items-center gap-1" onClick={handleDownloadDoc}>
                <FileText className="size-3" /> Download for Word
              </Button>
              <Button variant="outline" size="sm" className="flex items-center gap-1" onClick={handleExportPDF}>
                <Printer className="size-3" /> Print / PDF
              </Button>
            </div>
          </div>

          <div id="print-content" className="print-area">
            {results.type === 'exercises' ? (
              <div className="grid gap-4">
                <div className="hidden print:block mb-8 border-b pb-4">
                  <h1 className="text-3xl font-bold text-slate-900">{topic} - Practice Exercises</h1>
                  <p className="text-slate-500">Target Level: {grade}</p>
                </div>
                {results.data.map((ex: any, i: number) => (
                  <Card key={i} className="border-none shadow-sm print:border print:border-slate-200 print:shadow-none break-inside-avoid">
                    <CardHeader className="pb-2">
                      <div className="flex justify-between items-start">
                        <span className="text-sm font-bold text-accent uppercase tracking-wider">Exercise {i + 1}</span>
                        <span className={cn(
                          "text-xs px-2 py-1 rounded-full no-print",
                          ex.difficulty === 'Easy' ? 'bg-green-100 text-green-700' :
                          ex.difficulty === 'Medium' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
                        )}>
                          {ex.difficulty}
                        </span>
                        <span className="hidden print:block text-xs text-slate-400 italic">Level: {ex.difficulty}</span>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <p className="font-medium text-lg leading-relaxed">{ex.question}</p>
                      <div className="p-3 bg-muted rounded-md text-sm print:bg-slate-50 print:border">
                        <span className="font-bold text-primary mr-2">Answer:</span>
                        {ex.answer}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="border-none shadow-sm print:border print:border-slate-200 print:shadow-none">
                <CardHeader>
                  <CardTitle className="font-headline text-2xl print:text-3xl">{results.data.title}</CardTitle>
                  <CardDescription className="print:hidden">A structured summative assessment.</CardDescription>
                  <div className="hidden print:block text-sm text-slate-500">Grade Level: {grade} | Date: __________________</div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-10">
                    {results.data.questions.map((q: any, i: number) => (
                      <div key={i} className="space-y-3 break-inside-avoid">
                        <div className="flex items-start gap-3">
                          <span className="flex-none size-6 rounded-full bg-primary text-white flex items-center justify-center text-xs font-bold print:bg-slate-200 print:text-slate-900">{i+1}</span>
                          <div className="space-y-4 flex-1">
                            <p className="font-medium text-lg leading-snug">{q.questionText}</p>
                            
                            {q.type === 'multiple-choice' && q.options && (
                              <div className="grid gap-3 pl-2">
                                {q.options.map((opt: string, idx: number) => (
                                  <div key={idx} className="flex items-center gap-3 text-sm text-muted-foreground border p-3 rounded hover:bg-muted cursor-default print:border-slate-200">
                                    <div className="size-4 rounded-full border flex-none" />
                                    {opt}
                                  </div>
                                ))}
                              </div>
                            )}

                            {q.type === 'true-false' && (
                              <div className="flex gap-6 pl-2">
                                <div className="flex items-center gap-2 text-sm border px-4 py-2 rounded">
                                  <div className="size-4 rounded-full border" /> True
                                </div>
                                <div className="flex items-center gap-2 text-sm border px-4 py-2 rounded">
                                  <div className="size-4 rounded-full border" /> False
                                </div>
                              </div>
                            )}

                            {q.type === 'short-answer' && (
                              <div className="h-12 w-full border-b border-dashed border-slate-300 mt-4" />
                            )}
                            
                            <p className="text-xs text-green-600 font-bold mt-2 bg-green-50 px-2 py-1 inline-block rounded print:bg-slate-50 print:text-slate-700 print:border">
                              Teacher Ref: {q.correctAnswer}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
