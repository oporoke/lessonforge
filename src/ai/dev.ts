
import { config } from 'dotenv';
config();

import '@/ai/flows/generate-exercises.ts';
import '@/ai/flows/draft-lesson-plan-flow.ts';
import '@/ai/flows/generate-quizzes.ts';
import '@/ai/flows/agent-generate-content.ts';
import '@/ai/flows/text-to-speech-flow.ts';
