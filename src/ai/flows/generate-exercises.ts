'use server';
/**
 * @fileOverview A Genkit flow for generating practice exercises based on a given topic and grade level.
 *
 * - generateExercises - A function that handles the generation of practice exercises.
 * - GenerateExercisesInput - The input type for the generateExercises function.
 * - GenerateExercisesOutput - The return type for the generateExercises function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateExercisesInputSchema = z.object({
  topic: z
    .string()
    .describe(
      'The specific topic for which to generate exercises (e.g., "Algebraic Equations", "The Water Cycle").'
    ),
  gradeLevel: z
    .string()
    .describe(
      'The target grade level for the exercises (e.g., "5th Grade", "High School Algebra I").'
    ),
});
export type GenerateExercisesInput = z.infer<typeof GenerateExercisesInputSchema>;

const GenerateExercisesOutputSchema = z.array(
  z.object({
    question: z.string().describe('The question for the practice exercise.'),
    answer: z.string().describe('The correct answer to the practice exercise.'),
    difficulty: z.enum(['Easy', 'Medium', 'Hard']).describe('The difficulty level of the exercise.'),
  })
);
export type GenerateExercisesOutput = z.infer<typeof GenerateExercisesOutputSchema>;

export async function generateExercises(
  input: GenerateExercisesInput
): Promise<GenerateExercisesOutput> {
  return generateExercisesFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateExercisesPrompt',
  input: {schema: GenerateExercisesInputSchema},
  output: {schema: GenerateExercisesOutputSchema},
  prompt: `You are an educational content creator specializing in designing practice exercises for students.

Generate a set of 3-5 practice exercises for the following topic and grade level, ensuring the exercises are relevant and appropriate for the specified audience. For each exercise, provide a clear question, the correct answer, and its difficulty level (Easy, Medium, or Hard).

Topic: {{{topic}}}
Grade Level: {{{gradeLevel}}}`,
});

const generateExercisesFlow = ai.defineFlow(
  {
    name: 'generateExercisesFlow',
    inputSchema: GenerateExercisesInputSchema,
    outputSchema: GenerateExercisesOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
