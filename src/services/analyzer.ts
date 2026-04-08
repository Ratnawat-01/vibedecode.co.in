import { AnalysisResult, ProjectFile } from '../types';
import { performDeepAnalysis } from './gemini';

export async function analyzeProject(files: ProjectFile[]): Promise<AnalysisResult> {
  // We now delegate 100% of the logic to Gemini as per the new requirements
  return await performDeepAnalysis(files);
}
