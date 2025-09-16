'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, FileJson, FileSearch2, Loader2, Upload, XCircle } from 'lucide-react';
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { verifyFile } from '@/app/actions';
import type { ClassifyDocumentOutput } from '@/ai/flows/classify-uploaded-document';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormMessage } from '@/components/ui/form';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const formSchema = z.object({
  content: z.string(),
});

const ACCEPTED_FILE_TYPES = {
  'text/plain': '.txt',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'application/pdf': '.pdf',
};

export default function DocumentVerifierPage() {
  const [result, setResult] = useState<ClassifyDocumentOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { content: '' },
  });

  const handleVerificationResult = (response: ClassifyDocumentOutput | { error: string }) => {
    if ('error' in response) {
      toast({
        variant: 'destructive',
        title: 'Verification Failed',
        description: response.error,
      });
    } else {
      setResult(response);
    }
    setIsLoading(false);
  };
  
  const processFile = (file: File) => {
    if (Object.keys(ACCEPTED_FILE_TYPES).includes(file.type)) {
      setIsLoading(true);
      setResult(null);
      form.reset();

      const reader = new FileReader();
      reader.onload = async (e) => {
        const fileAsBuffer = e.target?.result as ArrayBuffer;
        if (fileAsBuffer) {
          const base64String = Buffer.from(fileAsBuffer).toString('base64');
          const response = await verifyFile({ fileAsBase64: base64String, mimeType: file.type });
          handleVerificationResult(response);
        }
      };
      reader.onerror = () => {
        toast({ variant: 'destructive', title: 'Error reading file.' });
        setIsLoading(false);
      };
      reader.readAsArrayBuffer(file);
    } else {
      toast({
        variant: 'destructive',
        title: 'Unsupported File Type',
        description: 'Only .txt, .docx and .pdf files are supported for upload.',
      });
    }
  };
  
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleDragEvents = (event: React.DragEvent<HTMLDivElement>, dragging: boolean) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(dragging);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    handleDragEvents(event, false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    setIsLoading(true);
    setResult(null);

    const content = values.content;
    if (!content || content.trim().length === 0) {
      handleVerificationResult({ error: 'Document content cannot be empty.' });
      return;
    }
    
    const fileAsBase64 = Buffer.from(content).toString('base64');
    const response = await verifyFile({ fileAsBase64, mimeType: 'text/plain' });
    handleVerificationResult(response);
  };

  return (
    <div className="container mx-auto px-4 py-8 sm:py-12">
      <header className="text-center mb-8 md:mb-12">
        <div className="inline-flex items-center gap-3">
            <FileJson className="h-10 w-10 text-primary" />
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight">Document Verifier</h1>
        </div>
        <p className="mt-4 text-lg text-muted-foreground max-w-3xl mx-auto">
            Leverage AI to classify your documents. Simply paste the content below or upload a .txt, .docx or .pdf file to get a classification, confidence score, and reasoning.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        <Card>
          <CardHeader>
            <CardTitle>Submit Document</CardTitle>
            <CardDescription>Paste content or upload a file.</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div
                  onDragEnter={(e) => handleDragEvents(e, true)}
                  onDragLeave={(e) => handleDragEvents(e, false)}
                  onDragOver={(e) => handleDragEvents(e, true)}
                  onDrop={handleDrop}
                  className={cn(
                    "relative flex flex-col items-center justify-center w-full p-4 rounded-lg border-2 border-dashed transition-colors",
                    isDragging ? "border-primary bg-accent/20" : "border-input"
                  )}
                >
                  <div className="text-center">
                    <Upload className="mx-auto h-10 w-10 text-muted-foreground" />
                    <p className="mt-2 text-sm text-muted-foreground">
                      <label htmlFor="file-upload" className="font-semibold text-primary hover:underline cursor-pointer">
                        Upload a file
                      </label>
                      {' '}or drag and drop
                    </p>
                    <p className="text-xs text-muted-foreground">.txt, .docx, .pdf files</p>
                    <input id="file-upload" type="file" className="sr-only" accept={Object.values(ACCEPTED_FILE_TYPES).join(',')} onChange={handleFileSelect} />
                  </div>
                  <div className="relative w-full">
                    <div className="flex items-center my-4">
                      <div className="flex-grow border-t border-muted-foreground/20"></div>
                      <span className="flex-shrink mx-4 text-xs text-muted-foreground uppercase">Or paste here</span>
                      <div className="flex-grow border-t border-muted-foreground/20"></div>
                    </div>
                    <FormField
                      control={form.control}
                      name="content"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Textarea
                              {...field}
                              placeholder="Paste document content..."
                              className="min-h-[250px] bg-background"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
                <Button type="submit" disabled={isLoading || !form.getValues('content')} className="w-full">
                  {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Verify Pasted Content
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        <Card className="min-h-[580px]">
          <CardHeader>
            <CardTitle>Verification Result</CardTitle>
            <CardDescription>AI-powered classification analysis.</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-8 pt-4">
                <div className="space-y-2">
                  <Skeleton className="h-5 w-24" />
                  <Skeleton className="h-8 w-32" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-6 w-full" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-5 w-24" />
                  <Skeleton className="h-20 w-full" />
                </div>
              </div>
            ) : result ? (
              <div className="space-y-6">
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">Classification</h3>
                  <Badge variant={result.classification === 'Legal' ? 'default' : 'destructive'} className="mt-1 text-lg">
                    {result.classification === 'Legal' ? <CheckCircle2 className="mr-2 h-4 w-4" /> : <XCircle className="mr-2 h-4 w-4" />}
                    {result.classification}
                  </Badge>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">Confidence Score</h3>
                  <div className="flex items-center gap-4 mt-1">
                    <Progress value={result.confidence_score} className="w-full" />
                    <span className="font-semibold text-lg">{result.confidence_score}%</span>
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">Reasoning</h3>
                  <p className="mt-1 text-sm bg-secondary/50 p-3 rounded-md">{result.reasoning}</p>
                </div>
              </div>
            ) : (
                <div className="flex flex-col items-center justify-center h-[400px] text-center text-muted-foreground">
                    <FileSearch2 className="h-16 w-16" />
                    <h3 className="mt-4 text-lg font-semibold">Awaiting Document</h3>
                    <p className="mt-1 text-sm">
                        Your verification results will appear here.
                    </p>
                </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
