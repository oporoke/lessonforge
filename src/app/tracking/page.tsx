"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { BarChart, Bar, ResponsiveContainer, XAxis, YAxis, Tooltip, Legend, PieChart, Pie, Cell } from "recharts"
import { useUser, useFirestore, useCollection, useMemoFirebase } from "@/firebase"
import { collection, query, where, collectionGroup } from "firebase/firestore"
import { Loader2 } from "lucide-react"

export default function TrackingPage() {
  const { user } = useUser()
  const db = useFirestore()

  const subtopicsQuery = useMemoFirebase(() => {
    if (!db || !user?.uid) return null
    return query(collectionGroup(db, 'subtopics'), where('userId', '==', user.uid))
  }, [db, user?.uid])

  const { data: subtopics, isLoading } = useCollection(subtopicsQuery)

  const completed = subtopics?.filter(s => s.syllabusCompletionStatus === 'Completed').length || 0
  const inProgress = subtopics?.filter(s => s.syllabusCompletionStatus === 'In Progress').length || 0
  const planned = subtopics?.filter(s => s.syllabusCompletionStatus === 'Planned').length || 0

  const pieData = [
    { name: "Completed", value: completed },
    { name: "In Progress", value: inProgress },
    { name: "Planned", value: planned },
  ].filter(d => d.value > 0)

  if (pieData.length === 0 && !isLoading) {
    pieData.push({ name: "No Data", value: 1 })
  }

  const COLORS = ['hsl(var(--primary))', 'hsl(var(--accent))', 'hsl(var(--muted))']

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in slide-in-from-left-4 duration-500">
      <div>
        <h1 className="font-headline text-3xl font-bold text-primary">Syllabus Tracking</h1>
        <p className="text-muted-foreground">Monitor teaching progress against your schemes of work.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card className="border-none shadow-sm md:col-span-2">
          <CardHeader>
            <CardTitle className="font-headline">Unit Completion Overview</CardTitle>
          </CardHeader>
          <CardContent>
             {isLoading ? (
               <div className="h-[300px] flex items-center justify-center">
                 <Loader2 className="animate-spin text-primary" />
               </div>
             ) : (
                <div className="space-y-8 py-4">
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div className="space-y-1">
                      <p className="text-2xl font-bold text-primary">{completed}</p>
                      <p className="text-[10px] uppercase font-bold text-muted-foreground">Completed</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-2xl font-bold text-accent">{inProgress}</p>
                      <p className="text-[10px] uppercase font-bold text-muted-foreground">In Progress</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-2xl font-bold text-muted-foreground">{planned}</p>
                      <p className="text-[10px] uppercase font-bold text-muted-foreground">Planned</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                     <div className="flex justify-between text-sm">
                        <span className="font-medium">Total Mastery</span>
                        <span className="font-bold text-primary">
                          {subtopics?.length ? Math.round((completed / subtopics.length) * 100) : 0}%
                        </span>
                     </div>
                     <Progress value={subtopics?.length ? (completed / subtopics.length) * 100 : 0} className="h-3" />
                  </div>
                </div>
             )}
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm">
          <CardHeader>
            <CardTitle className="font-headline">Curriculum Split</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-none shadow-sm">
        <CardHeader>
          <CardTitle className="font-headline">Unit Inventory</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Subtopic Name</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Last Updated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {subtopics?.map((sub) => (
                <TableRow key={sub.id}>
                  <TableCell className="font-medium">{sub.name}</TableCell>
                  <TableCell>
                    <Badge variant={sub.syllabusCompletionStatus === 'Completed' ? 'default' : 'outline'}>
                      {sub.syllabusCompletionStatus}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {sub.updatedAt ? new Date(sub.updatedAt).toLocaleDateString() : 'N/A'}
                  </TableCell>
                </TableRow>
              ))}
              {(!subtopics || subtopics.length === 0) && !isLoading && (
                <TableRow>
                  <TableCell colSpan={3} className="text-center py-10 text-muted-foreground italic">
                    No units found in your Schemes of Work.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
