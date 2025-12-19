import { GoogleGenAI, Type, Schema } from "@google/genai";
import { AnalysisResult } from "../types";

const apiKey = ((import.meta as any).env?.VITE_API_KEY as string) || process.env.API_KEY || "";
const ai = new GoogleGenAI({ apiKey });

// New schema for 4-part output + optional issues / best practices
const analysisSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    errorSummary: {
      type: Type.STRING,
      description: "High-level description of the main error(s) or problems in the code."
    },
    suggestedFix: {
      type: Type.STRING,
      description: "Textual explanation of how to fix the problem step by step."
    },
    fixedCode: {
      type: Type.STRING,
      description: "The full corrected version of the code."
    },
    explanation: {
      type: Type.STRING,
      description: "Why this fix works, including concepts and reasoning for learners."
    },
    issues: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          line: { type: Type.NUMBER, description: "Line number of the issue." },
          message: { type: Type.STRING, description: "Description of the issue." },
          severity: {
            type: Type.STRING,
            enum: ["critical", "warning", "info"],
            description: "Severity level."
          },
          suggestion: {
            type: Type.STRING,
            description: "Optional line-specific suggestion."
          }
        },
        required: ["line", "message", "severity"]
      },
      description: "Optional list of line-level issues for highlighting."
    },
    bestPractices: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Optional best-practice tips relevant to this code."
    }
  },
  required: ["errorSummary", "suggestedFix", "fixedCode", "explanation"]
};

export const analyzeCode = async (
  code: string,
  language: string
): Promise<AnalysisResult> => {
  if (!apiKey) {
    throw new Error(
      "API Key is missing. Set VITE_API_KEY in your .env (or process.env.API_KEY for server). Restart dev server after changes. Do not commit your key; consider using a backend proxy."
    );
  }

  const prompt = `
You are an expert AI Programming Tutor and Debugging Assistant.

Given the following ${language} code, you must:

1) Read the error or likely problems.
2) Inspect the code carefully.
3) Form a hypothesis about the root cause.
4) Propose and apply a fix.

Return JSON strictly matching the provided response schema:
- errorSummary: short overview of the main issue(s).
- suggestedFix: step-by-step description of what to change and why.
- fixedCode: the full corrected code block.
- explanation: deeper teaching-style explanation (concepts, pitfalls).
- issues: optional array of { line, message, severity, suggestion }.
- bestPractices: optional array of short best-practice tips.

Code to analyze:

\`\`\`${language}
${code}
\`\`\`
`;

  try {
    // retry with exponential backoff for transient 503 / overloaded model errors
    const maxRetries = 3;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            responseSchema: analysisSchema,
            systemInstruction:
              "You are a strict but friendly code tutor. Focus on correctness, clarity, and pedagogy. Line numbers must match the given code."
          }
        });

        const text = response.text;
        if (!text) {
          throw new Error("No response from AI");
        }

        return JSON.parse(text) as AnalysisResult;
      } catch (err: any) {
        const errMsg = err?.message || JSON.stringify(err);
        const statusCode = err?.error?.code || err?.status || err?.code;

        // If model overloaded / 503, retry with backoff
        const isTransient =
          statusCode === 503 || /overloaded|unavailable|503/i.test(errMsg);

        if (attempt < maxRetries && isTransient) {
          const delay = Math.min(16000, 1000 * Math.pow(2, attempt));
          console.warn(`Gemini overloaded, retrying in ${delay}ms (attempt ${attempt + 1})`);
          await new Promise((res) => setTimeout(res, delay));
          continue;
        }

        // Not recoverable or out of retries — rethrow for caller handling
        throw err;
      }
    }

    throw new Error("Failed to get a response from the AI after retries");
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    throw error;
  }
};
