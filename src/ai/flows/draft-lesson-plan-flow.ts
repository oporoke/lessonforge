'use server';
/**
 * @fileOverview A Genkit flow for drafting lesson plans based on topic and duration.
 *
 * - draftLessonPlan - A function that handles the lesson plan drafting process.
 * - DraftLessonPlanInput - The input type for the draftLessonPlan function.
 * - DraftLessonPlanOutput - The return type for the draftLessonPlan function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const DraftLessonPlanInputSchema = z.object({
  topic: z.string().describe('The subject or topic for which to draft the lesson plan.'),
  durationMinutes: z.number().describe('The intended duration of the lesson in minutes.').min(1),
});
export type DraftLessonPlanInput = z.infer<typeof DraftLessonPlanInputSchema>;

const DraftLessonPlanOutputSchema = z.object({
  title: z.string().describe('A concise title for the lesson plan.'),
  learningObjectives: z.array(z.string()).describe('A list of clear and measurable learning objectives for the lesson.'),
  activities: z.array(
    z.object({
      name: z.string().describe('The name of the activity.'),
      description: z.string().describe('A brief description of the activity.'),
      durationMinutes: z.number().describe('The estimated duration of the activity in minutes.'),
    })
  ).describe('A sequence of engaging activities for the lesson, including name, description, and estimated duration.'),
  assessmentIdeas: z.array(z.string()).describe('Suggestions for how to assess student understanding and progress.'),
});
export type DraftLessonPlanOutput = z.infer<typeof DraftLessonPlanOutputSchema>;

export async function draftLessonPlan(input: DraftLessonPlanInput): Promise<DraftLessonPlanOutput> {
  return draftLessonPlanFlow(input);
}

const draftLessonPlanPrompt = ai.definePrompt({
  name: 'draftLessonPlanPrompt',
  input: { schema: DraftLessonPlanInputSchema },
  output: { schema: DraftLessonPlanOutputSchema },
  prompt: `You are an expert educator and lesson planner. Your task is to generate a draft lesson plan based on the provided topic and duration.

Structure the lesson plan with a clear title, specific learning objectives, a sequence of engaging activities with estimated durations, and practical assessment ideas.

Topic: {{{topic}}}
Duration: {{{durationMinutes}}} minutes`,
});

const draftLessonPlanFlow = ai.defineFlow(
  {
    name: 'draftLessonPlanFlow',
    inputSchema: DraftLessonPlanInputSchema,
    outputSchema: DraftLessonPlanOutputSchema,
  },
  async (input) => {
    const { output } = await draftLessonPlanPrompt(input);
    return output!;
  }
);
