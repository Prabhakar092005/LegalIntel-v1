'use server';

/**
 * @fileOverview Classifies uploaded documents as either 'Legal' or 'Not Legal'.
 *
 * - classifyDocument - A function that takes document content and classifies it.
 * - ClassifyDocumentInput - The input type for the classifyDocument function.
 * - ClassifyDocumentOutput - The return type for the classifyDocument function.
 */

import { proModel } from '@/ai/genkit';
import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const ClassifyDocumentInputSchema = z.object({
  fileAsBase64: z.string().describe('The file content as a Base64 encoded string.'),
  mimeType: z.string().describe('The mime type of the file.'),
});
export type ClassifyDocumentInput = z.infer<typeof ClassifyDocumentInputSchema>;

const ClassifyDocumentOutputSchema = z.object({
  classification: z.enum(['Legal', 'Not Legal']).describe('The classification of the document.'),
  confidence_score: z.number().int().min(0).max(100).describe('The confidence score of the classification (0-100).'),
  reasoning: z.string().describe('The reasoning behind the classification.'),
});
export type ClassifyDocumentOutput = z.infer<typeof ClassifyDocumentOutputSchema>;

export async function classifyDocument(input: ClassifyDocumentInput): Promise<ClassifyDocumentOutput> {
  return classifyDocumentFlow(input);
}

const classifyDocumentPrompt = `You are an AI system. You will receive a document.
Your job is to:
1. Analyze the content to determine if the document is "Legal" or "Not Legal."

Follow these rules:

Step 1: Check if the document contains signs of legality:
   - Presence of official seals, stamps, QR codes, watermarks, or signatures.
   - Use of legal/official language.
   - References to laws, government acts, contracts, or court orders.
   - Issuer details (government authority, court, registered organization).
   - Proper structure (date, issuer, recipient, clauses).
Step 2: Detect non-legal or fake documents:
   - Informal style or missing official identifiers.
   - Inconsistent metadata, mismatched names/dates.
   - No signatures, seals, or verifiable identifiers.
   - Possible signs of forgery or random text.
Step 3: Return only a JSON response in the format:
   {
     "classification": "Legal" or "Not Legal",
     "confidence_score": 0-100,
     "reasoning": "Short explanation of why this decision was made"
   }

Constraints:
- Do not output the decoded text or Base64 again.
- Do not generate any extra explanation outside the JSON.
- If unsure, classify as "Not Legal."`;

const classifyDocumentFlow = ai.defineFlow(
  {
    name: 'classifyDocumentFlow',
    inputSchema: ClassifyDocumentInputSchema,
    outputSchema: ClassifyDocumentOutputSchema,
  },
  async (input) => {
    const { fileAsBase64, mimeType } = input;
    const { output } = await ai.generate({
      model: proModel,
      prompt: [
        { text: classifyDocumentPrompt },
        { media: { url: `data:${mimeType};base64,${fileAsBase64}` } }
      ],
      output: { schema: ClassifyDocumentOutputSchema },
    });
    return output!;
  }
);
