import { GoogleGenerativeAI } from '@google/generative-ai';
import { constrainedMemory } from 'node:process';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

export const analyzeFailure = async (payload: {
  testName: string;
  tableFqn: string;
  result: string | null;
  upstreamTables: string[];
  downstreamTables: string[];
}): Promise<string> => {
  const { testName, tableFqn, result, upstreamTables, downstreamTables } = payload;

  const prompt = `
You are a data quality expert. A data quality test has failed in OpenMetadata.

Failure Details:
- Test Name: ${testName}
- Table: ${tableFqn}
- Failure Result: ${result || 'No details provided'}
- Upstream Tables (possible sources of bad data): ${upstreamTables.length > 0 ? upstreamTables.join(', ') : 'None'}
- Downstream Tables (tables affected by this failure): ${downstreamTables.length > 0 ? downstreamTables.join(', ') : 'None'}

Provide a concise analysis in exactly 3 bullet points:
1. Most likely root cause of this failure
2. Immediate action the data owner should take
3. Which downstream tables are at risk and why

Keep each bullet point under 20 words. Be specific and technical.
`;

  try {
    const result_ai = await model.generateContent(prompt);
    const text = result_ai.response.text().trim();
    return text;
  } catch (error) {
    console.error('Gemini API error:', error);
    return '• AI analysis unavailable at this time.';
  }
};