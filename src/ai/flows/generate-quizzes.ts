'use server';
/**
 * @fileOverview A Genkit flow for generating quizzes based on a specified topic and grade level.
 *
 * - generateQuiz - A function that handles the quiz generation process.
 * - GenerateQuizInput - The input type for the generateQuiz function.
 * - GenerateQuizOutput - The return type for the generateQuiz function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GenerateQuizInputSchema = z.object({
  topic: z.string().describe('The subject or topic for which the quiz should be generated.'),
  gradeLevel: z.string().describe('The target grade level for the quiz, e.g., "5th grade", "High School Chemistry".'),
  difficulty: z.enum(['easy', 'medium', 'hard']).optional().describe('Optional: The desired difficulty level of the quiz.'),
  numberOfQuestions: z.number().int().min(1).max(20).optional().describe('Optional: The desired number of questions in the quiz, between 1 and 20.'),
});
export type GenerateQuizInput = z.infer<typeof GenerateQuizInputSchema>;

const QuizQuestionSchema = z.object({
  questionText: z.string().describe('The text of the quiz question.'),
  type: z.enum(['multiple-choice', 'true-false', 'short-answer']).describe('The type of the quiz question. Can be "multiple-choice", "true-false", or "short-answer".'),
  options: z.array(z.string()).optional().describe('For multiple-choice questions, an array of possible answer options.'),
  correctAnswer: z.string().describe('The correct answer to the question.'),
});

const GenerateQuizOutputSchema = z.object({
  title: z.string().describe('A suitable title for the generated quiz.'),
  questions: z.array(QuizQuestionSchema).describe('An array of quiz questions, each with its text, type, options (if multiple-choice), and correct answer.'),
});
export type GenerateQuizOutput = z.infer<typeof GenerateQuizOutputSchema>;

export async function generateQuiz(input: GenerateQuizInput): Promise<GenerateQuizOutput> {
  return generateQuizFlow(input);
}

const generateQuizPrompt = ai.definePrompt({
  name: 'generateQuizPrompt',
  input: { schema: GenerateQuizInputSchema },
  output: { schema: GenerateQuizOutputSchema },
  prompt: `You are an expert educator tasked with creating a quiz for students.

Generate a quiz with questions on the topic: "{{{topic}}}", suitable for a "{{{gradeLevel}}}" student.

{{#if difficulty}}The difficulty level should be: {{{difficulty}}}.{{/if}}
{{#if numberOfQuestions}}The quiz should contain exactly {{{numberOfQuestions}}} questions.{{else}}The quiz should contain a reasonable number of questions (5-10).{{/if}}

Each question must include its type (multiple-choice, true-false, or short-answer), the question text, and the correct answer. For multiple-choice questions, also provide a list of options.

Ensure the quiz is engaging and accurately assesses understanding of the topic at the specified grade level.`,
});

const generateQuizFlow = ai.defineFlow(
  {
    name: 'generateQuizFlow',
    inputSchema: GenerateQuizInputSchema,
    outputSchema: GenerateQuizOutputSchema,
  },
  async (input) => {
    const { output } = await generateQuizPrompt(input);
    return output!;
  }
);
