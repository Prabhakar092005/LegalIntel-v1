'use server';

import { classifyDocument, type ClassifyDocumentOutput } from '@/ai/flows/classify-uploaded-document';

export async function verifyFile(fileData: { fileAsBase64: string, mimeType: string }): Promise<ClassifyDocumentOutput | { error: string }> {
  if (!fileData || !fileData.fileAsBase64 || !fileData.mimeType) {
    return { error: 'File data is missing or incomplete.' };
  }
  
  try {
    const result = await classifyDocument({
      fileAsBase64: fileData.fileAsBase64,
      mimeType: fileData.mimeType,
    });
    return result;
  } catch (error) {
    console.error('Error processing file:', error);
    return { error: 'Failed to process the file.' };
  }
}
