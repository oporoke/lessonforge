"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Button } from "@/components/ui/button"
import { 
  PlusCircle, 
  BookOpen, 
  CheckCircle2, 
  Clock, 
  ArrowUpRight,
  TrendingUp,
  FileText
} from "lucide-react"
import Link from "next/link"
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip, Cell } from "recharts"

const stats = [
  {
    title: "Lesson Plans",
    value: "24",
    icon: FileText,
    description: "4 drafted this week",
    color: "hsl(var(--primary))"
  },
  {
    title: "Topics Covered",
    value: "18",
    icon: CheckCircle2,
    description: "82% of syllabus",
    color: "hsl(var(--accent))"
  },
  {
    title: "Active Schemes",
    value: "3",
    icon: BookOpen,
    description: "Across 2 subjects",
    color: "hsl(var(--primary))"
  },
  {
    title: "Teaching Hours",
    value: "128",
    icon: Clock,
    description: "+12 from last month",
    color: "hsl(var(--accent))"
  }
]

const chartData = [
  { name: "Mon", lessons: 4 },
  { name: "Tue", lessons: 3 },
  { name: "Wed", lessons: 5 },
  { name: "Thu", lessons: 2 },
  { name: "Fri", lessons: 4 },
  { name: "Sat", lessons: 1 },
  { name: "Sun", lessons: 0 },
]

export default function DashboardPage() {
  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-headline text-3xl font-bold tracking-tight text-primary">Teacher Dashboard</h1>
          <p className="text-muted-foreground">Manage your schemes of work and track student progress.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link href="/tracking">View Report</Link>
          </Button>
          <Button asChild>
            <Link href="/lessons" className="flex items-center gap-2">
              <PlusCircle className="size-4" />
              New Lesson
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.title} className="hover:shadow-md transition-shadow cursor-default border-none shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{stat.title}</CardTitle>
              <stat.icon className="size-4" style={{ color: stat.color }} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-headline">{stat.value}</div>
              <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                <TrendingUp className="size-3 text-green-500" />
                {stat.description}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
        <Card className="lg:col-span-4 border-none shadow-sm">
          <CardHeader>
            <CardTitle className="font-headline text-xl">Teaching Activity</CardTitle>
            <CardDescription>Lesson plans completed per day this week.</CardDescription>
          </CardHeader>
          <CardContent className="pl-2">
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis 
                    dataKey="name" 
                    stroke="#888888" 
                    fontSize={12} 
                    tickLine={false} 
                    axisLine={false} 
                  />
                  <YAxis 
                    stroke="#888888" 
                    fontSize={12} 
                    tickLine={false} 
                    axisLine={false} 
                    tickFormatter={(value) => `${value}`} 
                  />
                  <Tooltip 
                    cursor={{fill: 'transparent'}}
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Bar dataKey="lessons" radius={[4, 4, 0, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index % 2 === 0 ? 'hsl(var(--primary))' : 'hsl(var(--accent))'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3 border-none shadow-sm">
          <CardHeader>
            <CardTitle className="font-headline text-xl">Syllabus Progress</CardTitle>
            <CardDescription>Mathematics - Advanced Calculus</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">Unit 1: Derivatives</span>
                <span className="text-muted-foreground">100%</span>
              </div>
              <Progress value={100} className="h-2" />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">Unit 2: Integrals</span>
                <span className="text-muted-foreground">75%</span>
              </div>
              <Progress value={75} className="h-2" />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">Unit 3: Vector Spaces</span>
                <span className="text-muted-foreground">30%</span>
              </div>
              <Progress value={30} className="h-2" />
            </div>
            <Button variant="ghost" className="w-full mt-4 flex items-center justify-center gap-2 group" asChild>
              <Link href="/schemes">
                View All Units
                <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}