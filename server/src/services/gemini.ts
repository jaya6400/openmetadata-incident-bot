import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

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

Provide a concise analysis in exactly 3 bullet points starting with •
1. Most likely root cause of this failure
2. Immediate action the data owner should take
3. Which downstream tables are at risk and why

Rules:
- No markdown formatting — no **, no ##, no backticks
- Start each point with • 
- Format exactly like this:
  • Root cause: [your analysis here]
  • Action: [your analysis here]  
  • Risk: [your analysis here]
- Keep each point under 20 words after the label
- Do not include any intro line
`;

const cleanAnalysis = (text: string): string => {
  return text
    .replace(/\*\*/g, '')           // remove bold **
    .replace(/#{1,6}\s/g, '')       // remove headers
    .replace(/`/g, '')              // remove backticks
    .replace(/^Here.*?:\n?/im, '')  // remove "Here's the analysis:" intro
    .replace(/^\d+\.\s+/gm, '• ')  // convert "1. " to "• "
    .trim();
};

  // Retry up to 3 times on 503
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const result_ai = await model.generateContent(prompt);
      return cleanAnalysis(result_ai.response.text().trim());
    } catch (error: any) {
      const is503 = error?.status === 503;
      console.error(`Gemini API error (attempt ${attempt}):`, error?.message || error);
      if (is503 && attempt < 3) {
        console.log(`Retrying in ${attempt * 2}s...`);
        await sleep(attempt * 2000);
        continue;
      }
      return '• AI analysis unavailable at this time.';
    }
  }
  return '• AI analysis unavailable at this time.';
};