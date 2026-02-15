"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { BarChart, Bar, ResponsiveContainer, XAxis, YAxis, Tooltip, Legend, PieChart, Pie, Cell } from "recharts"

const subjects = [
  { name: "Mathematics", progress: 82, total: 24, completed: 20 },
  { name: "Physics", progress: 65, total: 18, completed: 12 },
  { name: "Biology", progress: 40, total: 20, completed: 8 },
  { name: "Chemistry", progress: 25, total: 22, completed: 6 },
]

const chartData = [
  { name: "Week 1", planned: 4, actual: 4 },
  { name: "Week 2", planned: 5, actual: 3 },
  { name: "Week 3", planned: 4, actual: 5 },
  { name: "Week 4", planned: 6, actual: 4 },
]

const pieData = [
  { name: "Completed", value: 46 },
  { name: "In Progress", value: 30 },
  { name: "Upcoming", value: 24 },
]

const COLORS = ['hsl(var(--primary))', 'hsl(var(--accent))', 'hsl(var(--muted-foreground))']

export default function TrackingPage() {
  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in slide-in-from-left-4 duration-500">
      <div>
        <h1 className="font-headline text-3xl font-bold text-primary">Syllabus Tracking</h1>
        <p className="text-muted-foreground">Monitor teaching progress against your schemes of work.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card className="border-none shadow-sm md:col-span-2">
          <CardHeader>
            <CardTitle className="font-headline">Completion Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="planned" fill="hsl(var(--muted))" radius={[4, 4, 0, 0]} name="Planned Lessons" />
                  <Bar dataKey="actual" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name="Completed Lessons" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm">
          <CardHeader>
            <CardTitle className="font-headline">Curriculum Status</CardTitle>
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
          <CardTitle className="font-headline">Subject Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Subject</TableHead>
                <TableHead>Progress</TableHead>
                <TableHead>Units</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {subjects.map((subject) => (
                <TableRow key={subject.name}>
                  <TableCell className="font-medium">{subject.name}</TableCell>
                  <TableCell className="w-[300px]">
                    <div className="flex items-center gap-3">
                      <Progress value={subject.progress} className="h-2 flex-1" />
                      <span className="text-xs font-medium">{subject.progress}%</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {subject.completed} / {subject.total}
                  </TableCell>
                  <TableCell>
                    <Badge variant={subject.progress > 70 ? 'default' : 'outline'}>
                      {subject.progress > 70 ? 'On Track' : subject.progress > 40 ? 'Moderate' : 'Behind'}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}