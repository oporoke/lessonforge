import { config } from 'dotenv';
config();

import '@/ai/flows/generate-exercises.ts';
import '@/ai/flows/draft-lesson-plan-flow.ts';
import '@/ai/flows/generate-quizzes.ts';