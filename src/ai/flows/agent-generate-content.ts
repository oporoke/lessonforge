'use server';
/**
 * @fileOverview A Genkit flow that acts as a teaching assistant to generate detailed classroom delivery content.
 *
 * - generateTeachingContent - A function that generates detailed scripts and explanations for lesson activities.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const ActivityInputSchema = z.object({
  name: z.string(),
  description: z.string(),
  durationMinutes: z.number(),
});

const AgentContentInputSchema = z.object({
  title: z.string(),
  learningObjectives: z.array(z.string()),
  activities: z.array(ActivityInputSchema),
});
export type AgentContentInput = z.infer<typeof AgentContentInputSchema>;

const AgentContentOutputSchema = z.object({
  detailedContent: z.array(z.object({
    activityName: z.string(),
    content: z.string().describe('Detailed teaching script, explanation, or student instructions for this specific activity.'),
  })),
});
export type AgentContentOutput = z.infer<typeof AgentContentOutputSchema>;

export async function generateTeachingContent(input: AgentContentInput): Promise<AgentContentOutput> {
  return agentGenerateContentFlow(input);
}

const agentGenerateContentPrompt = ai.definePrompt({
  name: 'agentGenerateContentPrompt',
  input: { schema: AgentContentInputSchema },
  output: { schema: AgentContentOutputSchema },
  prompt: `You are an expert Teacher's Assistant Agent. Your goal is to take a lesson plan structure and generate the actual teaching material for each activity.

For each activity provided, write a detailed, high-quality teaching script or instructional content. 
- If it's an introduction, provide a hook and opening explanation.
- If it's a main task, provide clear, step-by-step instructions for the students and key points for the teacher to highlight.
- If it's a summary, provide the concluding points and check-for-understanding questions.

Make the tone engaging and appropriate for the learning objectives.

Lesson Title: {{{title}}}
Learning Objectives:
{{#each learningObjectives}}
- {{{this}}}
{{/each}}

Activities to expand:
{{#each activities}}
- Activity: {{{name}}} ({{{durationMinutes}}} mins)
  Brief: {{{description}}}
{{/each}}`,
});

const agentGenerateContentFlow = ai.defineFlow(
  {
    name: 'agentGenerateContentFlow',
    inputSchema: AgentContentInputSchema,
    outputSchema: AgentContentOutputSchema,
  },
  async (input) => {
    const { output } = await agentGenerateContentPrompt(input);
    return output!;
  }
);
