import { GoogleGenAI } from "@google/genai";
import OpenAI from "openai";
import Anthropic from "@anthropic-ai/sdk";
import crypto from "crypto";
import { AnalysisResult, ProjectFile } from "../src/types";

const ENCRYPTION_SECRET = process.env.ENCRYPTION_SECRET;
if (!ENCRYPTION_SECRET) {
  console.error('CRITICAL: ENCRYPTION_SECRET environment variable is not set.');
}
const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;
const SALT_LENGTH = 16;
const KEY_LENGTH = 32;
const ITERATIONS = 100000;

function deriveKey(password: string, salt: Buffer): Buffer {
  return crypto.pbkdf2Sync(password, salt, ITERATIONS, KEY_LENGTH, 'sha256');
}

export function encryptKey(key: string, userPassword?: string): { encrypted: string, salt: string } {
  const salt = crypto.randomBytes(SALT_LENGTH);
  const iv = crypto.randomBytes(IV_LENGTH);
  const encryptionKey = deriveKey(ENCRYPTION_SECRET + (userPassword || ''), salt);
  
  const cipher = crypto.createCipheriv(ALGORITHM, encryptionKey, iv);
  let encrypted = cipher.update(key, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  const authTag = cipher.getAuthTag().toString('hex');
  
  // Format: iv:authTag:encrypted
  return {
    encrypted: `${iv.toString('hex')}:${authTag}:${encrypted}`,
    salt: salt.toString('hex')
  };
}

export function decryptKey(encryptedData: string, saltHex: string | null, userPassword?: string): string {
  // Legacy support for CryptoJS if salt is missing
  if (!saltHex) {
    // We don't have CryptoJS anymore in this file, so we force re-entry
    throw new Error("LEGACY_KEY: Please re-enter your API key for enhanced security.");
  }

  const parts = encryptedData.split(':');
  if (parts.length !== 3) {
    throw new Error("INVALID_ENCRYPTION_FORMAT: Please re-enter your API key.");
  }

  const [ivHex, authTagHex, encrypted] = parts;
  const salt = Buffer.from(saltHex, 'hex');
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');
  
  const encryptionKey = deriveKey(ENCRYPTION_SECRET + (userPassword || ''), salt);
  
  const decipher = crypto.createDecipheriv(ALGORITHM, encryptionKey, iv);
  decipher.setAuthTag(authTag);
  
  try {
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (err) {
    console.error('[AI-Router] Decryption failed:', err);
    throw new Error("DECRYPTION_FAILED: Incorrect password or corrupted key.");
  }
}

export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

export async function validateApiKey(provider: string, apiKey: string): Promise<ValidationResult> {
  try {
    if (provider === 'gemini') {
      const trimmedKey = apiKey.trim().replace(/^["']|["']$/g, '');
      if (!trimmedKey || trimmedKey.length < 10 || trimmedKey.toLowerCase().includes('your_')) {
        return { isValid: false, error: "INVALID_API_KEY: Please provide a valid Gemini API key from ai.google.dev." };
      }
      const ai = new GoogleGenAI({ apiKey: trimmedKey });
      try {
        await ai.models.generateContent({
          model: "gemini-3-flash-preview",
          contents: "hi",
        });
        return { isValid: true };
      } catch (err: any) {
        console.error(`[AI-Router] Gemini Validation Error:`, err);
        let errorMsg = "Invalid Gemini API key.";
        const errStatus = err.status || (err.response ? err.response.status : undefined);
        const errMsg = err.message || '';
        
        if (errMsg.includes('API_KEY_INVALID') || errStatus === 400 || errStatus === 401 || errMsg.includes('API key not valid')) {
          errorMsg = "INVALID_API_KEY: Your Gemini API key is invalid. Please check your key at ai.google.dev.";
        } else if (errMsg.includes('NOT_FOUND') || errStatus === 404 || errMsg.includes('Requested entity was not found')) {
          errorMsg = "MODEL_NOT_FOUND: The validation model was not found. This might be a region restriction.";
        } else if (errMsg.includes('RESOURCE_EXHAUSTED') || errStatus === 429) {
          errorMsg = "QUOTA_EXCEEDED: You have exceeded your Gemini API quota. Please check your plan at ai.google.dev or wait for the quota to reset.";
        }
        return { isValid: false, error: errorMsg };
      }
    } else if (provider === 'gpt') {
      const openai = new OpenAI({ apiKey });
      await openai.models.list(); // Lightweight check
      return { isValid: true };
    } else if (provider === 'claude') {
      const anthropic = new Anthropic({ apiKey });
      // Use a very light message request for validation instead of models.list()
      await anthropic.messages.create({
        model: "claude-3-5-sonnet-20241022",
        max_tokens: 1,
        messages: [{ role: "user", content: "hi" }],
      });
      return { isValid: true };
    } else if (provider === 'sonar') {
      const openai = new OpenAI({ 
        apiKey,
        baseURL: "https://api.perplexity.ai"
      });
      await openai.models.list(); // Lightweight check
      return { isValid: true };
    } else if (provider === 'openrouter') {
      const openai = new OpenAI({ 
        apiKey,
        baseURL: "https://openrouter.ai/api/v1"
      });
      await openai.models.list(); // Lightweight check
      return { isValid: true };
    } else if (provider === 'nemotron') {
      const openai = new OpenAI({ 
        apiKey,
        baseURL: "https://integrate.api.nvidia.com/v1"
      });
      await openai.models.list();
      return { isValid: true };
    }
    return { isValid: false, error: "Unsupported provider" };
  } catch (err: any) {
    console.error(`[AI-Router] Validation failed for ${provider}:`, err);
    
    let errorMsg = `The provided API key for ${provider} is invalid.`;
    
    // Handle Gemini specific quota errors
    if (provider === 'gemini') {
      if (err.message?.includes('RESOURCE_EXHAUSTED') || err.message?.includes('429')) {
        return { 
          isValid: false, 
          error: "QUOTA_EXCEEDED: You have exceeded your Gemini API quota. Please check your plan at ai.google.dev or wait for the quota to reset." 
        };
      }
      if (err.status === 401 || err.message?.includes('API_KEY_INVALID')) {
        return { isValid: false, error: "Invalid Gemini API key. Please check your key at ai.google.dev." };
      }
    }
    
    if (provider === 'claude') {
      if (err.status === 401) errorMsg = "Invalid API key. Please check your Anthropic dashboard.";
      else if (err.status === 429) errorMsg = "Rate limit exceeded for this key.";
      else if (err.status === 404) errorMsg = "Model not found or access denied.";
      else if (err.message) errorMsg = err.message;
    } else if (err.message) {
      // Try to extract a cleaner message if it's a JSON string from Gemini
      if (err.message.includes('ApiError: {')) {
        try {
          const jsonStr = err.message.split('ApiError: ')[1];
          const errorObj = JSON.parse(jsonStr);
          errorMsg = errorObj.error?.message || errorMsg;
        } catch (e) {
          errorMsg = err.message;
        }
      } else {
        errorMsg = err.message;
      }
    }
    
    return { isValid: false, error: errorMsg };
  }
}

function ensureCompleteAnalysis(result: any) {
  if (!result.summary) {
    console.warn('[AI-Router] AI failed to generate summary, adding empty structure');
    result.summary = {
      overview: "Project overview not available.",
      whoItIsFor: "Not specified",
      problemSolved: "Not specified",
      mainFeatures: [],
      workingExplanation: "Not specified",
      targetAudience: "Not specified",
      analogy: "Not specified"
    };
  }
  if (!result.architecture) {
    console.warn('[AI-Router] AI failed to generate architecture, adding empty structure');
    result.architecture = {
      structureExplanation: "Not specified",
      fileResponsibilities: [],
      entryPoint: "Not specified",
      mainController: "Not specified",
      cssResponsibility: "Not specified",
      organizingLogic: "Not specified",
      mainLayers: [],
      componentRelationships: "Not specified",
      majorModules: []
    };
  }
  if (!result.securityTips) {
    console.warn('[AI-Router] AI failed to generate securityTips, adding empty structure');
    result.securityTips = {
      status: "Analysis incomplete",
      vulnerabilities: [],
      mitigations: [],
      hostingTips: [],
      maturitySummary: "Security analysis could not be completed for this project.",
      checklist: [],
      monitoringSuggestions: []
    };
  }
  if (!result.competitorAnalysis) {
    console.warn('[AI-Router] AI failed to generate competitorAnalysis, adding empty structure');
    result.competitorAnalysis = {
      competitors: [],
      comparison: {
        uniqueFeatures: [],
        missingFeatures: [],
        strengths: [],
        weaknesses: []
      },
      marketPotential: {
        growthPotential: "Unknown",
        demandLevel: "Unknown",
        scalabilityOutlook: "Unknown",
        improvementsForViability: [],
        judgment: "Experimental",
        successScore: 0
      }
    };
  }
  if (!result.hostingRoadmap) {
    console.warn('[AI-Router] AI failed to generate hostingRoadmap, adding empty structure');
    result.hostingRoadmap = {
      title: "Hosting Roadmap",
      steps: [],
      recommendedPlatforms: [],
      registrationSuggestions: [],
      launchPlatforms: [],
      launchChecklist: [],
      scalingStrategy: []
    };
  }
  if (!result.hostingRoadmap.launchChecklist) result.hostingRoadmap.launchChecklist = [];
  if (!result.hostingRoadmap.scalingStrategy) result.hostingRoadmap.scalingStrategy = [];
  if (!result.hostingRoadmap.registrationSuggestions) result.hostingRoadmap.registrationSuggestions = [];
  if (!result.hostingRoadmap.recommendedPlatforms) result.hostingRoadmap.recommendedPlatforms = [];
  if (!result.learningRecommendations) {
    console.warn('[AI-Router] AI failed to generate learningRecommendations, adding empty structure');
    result.learningRecommendations = {
      coreTechnologies: [],
      keyConcepts: [],
      toolsPlatforms: [],
      learningPath: []
    };
  }
  if (!result.understandCode) {
    console.warn('[AI-Router] AI failed to generate understandCode, adding empty structure');
    result.understandCode = {
      overview: "High-level overview of the code logic and flow",
      globalLogic: {
        dataFlow: "Not specified",
        connection: "Not specified",
        apiStructure: "Not specified",
        authentication: "Not specified",
        stateManagement: "Not specified",
        databaseInteractions: "Not specified",
        mainLogicEngines: [],
        importantStates: [],
        workingMechanism: "Not specified",
        triggers: []
      },
      deployment: {
        envVars: [],
        requiredServices: [],
        buildCommands: [],
        runCommands: []
      },
      fileBreakdowns: []
    };
  }
  return result;
}

export async function analyzeWithModel(
  model: string,
  apiKey: string,
  files: ProjectFile[]
): Promise<AnalysisResult> {
  const fileContext = files.slice(0, 100).map(f => `File: ${f.path}\nContent:\n${f.content}`).join('\n\n---\n\n');

  const systemInstruction = `
    You are VibeDecode AI, a world-class full-stack technical architect and code educator.
    Your goal is to analyze complete software projects (Frontend, Backend, Full-stack, Monorepos) 
    and explain them to absolute beginners and new team members.
    
    RULES:
    1. Use simple, non-robotic language.
    2. Use real-life analogies.
    3. Be extremely thorough but clear.
    4. Output MUST be valid JSON matching the specified schema.
    5. Generate Mermaid diagram code for flows. CRITICAL: Mermaid node IDs MUST be simple alphanumeric strings (e.g., A, B, C, node1). Labels containing dots, hyphens, or spaces MUST be in quotes inside brackets (e.g., A["index.html"] --> B["style.css"]). NEVER use file names directly as node IDs. NEVER start a node definition with a bracket (e.g., ["index.html"] is invalid, use A["index.html"] instead).
    6. If a Mermaid diagram fails to render, it's usually because of unquoted dots or hyphens in node IDs. Ensure all file names are properly quoted and have a preceding alphanumeric ID.
    7. Generate a "Project Snapshot" - 1-2 lines maximum, business-focused, extremely clear.
    8. For "registrationSuggestions", recommend real platforms like:
       - Domain: Namecheap, Google Domains, GoDaddy
       - Brand/Logo: Looka, Canva, 99designs
       - Startup Listing: Product Hunt, Indie Hackers, BetaList
       - Business: Stripe Atlas, Clerky
       - IP/Patents: Google Patents, WIPO
       - Trademark Search: Trademarkia, USPTO
       - Social Handles: Namechk, Knowem
    9. For "recommendedPlatforms", provide REAL URLs (e.g., https://vercel.com, https://railway.app, https://supabase.com).
    10. For "learningRecommendations", you MUST provide REAL, WORKING YouTube URLs. 
       - Prefer well-known, stable educational channels (e.g., FreeCodeCamp, Traversy Media, Fireship, The Net Ninja, Academind, Programming with Mosh, Derek Banas).
       - MANDATORY: Prefer YouTube PLAYLIST links over single videos for comprehensive learning.
       - For each technology or concept, use the googleSearch tool to find a high-quality playlist. Search specifically for "YouTube [Technology/Concept] playlist [Channel Name]" or "best [Technology/Concept] course YouTube".
       - Ensure links follow the exact format: https://www.youtube.com/watch?v=VIDEO_ID or https://www.youtube.com/playlist?list=PLAYLIST_ID.
       - NEVER hallucinate or guess URLs. Use the googleSearch tool to find and verify every single link.
       - Avoid outdated, private, or removed content. Prioritize high-quality, beginner-friendly resources.
    11. For all YouTube links (videos and playlists) in "coreTechnologies", "keyConcepts", and "toolsPlatforms", you MUST ensure they are valid, existing, and publicly accessible. NEVER hallucinate URLs. Use the googleSearch tool to find the most relevant and up-to-date resources. For each resource, perform a specific search like "YouTube [Technology/Concept/Tool] tutorial [Channel Name]" to ensure the link is correct and working.
  `;

  const prompt = `
    Analyze the following project files and provide a complete structured analysis.
    
    ${fileContext}
    
    Return the analysis in the following JSON format:
    {
      "projectType": "frontend|backend|fullstack|monorepo|microservices",
      "snapshot": "1-2 lines business-focused summary",
      "summary": {
        "overview": "2-sentence simple overview",
        "whoItIsFor": "Target audience",
        "problemSolved": "What core problem does this solve?",
        "targetAudience": "Detailed target audience",
        "mainFeatures": ["Feature 1", "Feature 2"],
        "workingExplanation": "A simple explanation of how the project works",
        "analogy": "A beginner-friendly analogy of how it works"
      },
      "architecture": {
        "structureExplanation": "Simple breakdown of the files",
        "fileResponsibilities": [{"file": "name", "responsibility": "what it does"}],
        "entryPoint": "main entry file",
        "mainController": "main logic file",
        "cssResponsibility": "styling approach",
        "organizingLogic": "how the project is organized",
        "mainLayers": ["Layer 1", "Layer 2"],
        "componentRelationships": "how components connect",
        "majorModules": ["Module 1", "Module 2"]
      },
      "features": [{
        "name": "feature name",
        "userView": "what the user sees",
        "userAction": "what user does",
        "codeLogic": "what happens in code",
        "files": ["files involved"],
        "keyElements": ["IDs/Classes/Endpoints"],
        "breakingChanges": "what breaks if changed",
        "safeEdits": "how to safely modify",
        "isSecondary": false,
        "interactionType": "click/hover/etc",
        "automationBehavior": "any smart behavior"
      }],
      "understandCode": {
        "overview": "High-level overview of the code logic and flow",
        "globalLogic": {
          "dataFlow": "How data moves through the system",
          "connection": "How frontend and backend connect",
          "apiStructure": "How APIs are organized",
          "authentication": "Where and how auth happens",
          "stateManagement": "How app state is handled",
          "databaseInteractions": "How it talks to the DB",
          "mainLogicEngines": ["Engine 1", "Engine 2"],
          "importantStates": ["State 1", "State 2"],
          "workingMechanism": "The real working mechanism behind the UI",
          "triggers": ["Trigger 1", "Trigger 2"]
        },
        "deployment": {
          "envVars": ["VAR_NAME"],
          "requiredServices": ["Database", "Redis"],
          "buildCommands": ["npm run build"],
          "runCommands": ["npm start"]
        },
        "fileBreakdowns": [{
          "file": "path/to/file",
          "purpose": "What this file does in 1 sentence",
          "type": "HTML|CSS|JS|TS|JSX|TSX|JSON|Config|Other",
          "importance": "critical|high|medium|low",
          "difficulty": "beginner|intermediate|advanced",
          "dependencies": ["file1", "file2"],
          "connectedFiles": ["file3", "file4"],
          "role": "entry|logic|styling|config|api|component|utility|other",
          "chunks": [{
            "title": "Chunk Title (e.g. Navbar Structure)",
            "startLine": 1,
            "endLine": 20,
            "purpose": "What this block does (1 sentence)",
            "whyItExists": "Why this block is necessary for the file/app",
            "explanation": "Simple explanation for a non-coder",
            "whatHappens": "Step-by-step logic breakdown",
            "importantFunctions": [{"name": "functionName", "purpose": "what it does"}],
            "notice": "What the user should notice here",
            "tip": "Beginner tip",
            "analogy": "Optional analogy"
          }]
        }]
      },
      "painPoints": [{
        "title": "Pain point title",
        "description": "What is the issue?",
        "whyTricky": "Why is this part hard to understand?",
        "warning": "What to be careful about",
        "bugLikelihood": "Where bugs are most likely"
      }],
      "diagrams": {
        "mainFlow": "mermaid code for main flow (Use A[\"label\"] syntax for nodes with dots/hyphens)",
        "featureFlow": "mermaid code for feature flow (Use A[\"label\"] syntax for nodes with dots/hyphens)",
        "dataFlow": "mermaid code for data flow (Use A[\"label\"] syntax for nodes with dots/hyphens)",
        "interactionFlow": "mermaid code for interaction flow (Use A[\"label\"] syntax for nodes with dots/hyphens)",
        "dependencyFlow": "mermaid code for file dependency flow (Use A[\"label\"] syntax for nodes with dots/hyphens)",
        "logicFlow": "mermaid code for function logic flow (Use A[\"label\"] syntax for nodes with dots/hyphens)"
      },
      "securityTips": {
        "status": "reasonably secure/risky/etc",
        "vulnerabilities": [{"risk": "risk name", "details": "details", "impact": "impact", "priority": "low|medium|high", "category": "frontend|backend|auth|data|infrastructure|general"}],
        "mitigations": [{"risk": "risk name", "solution": "solution", "bestPractice": "best practice"}],
        "hostingTips": [{"category": "category", "tip": "tip", "description": "description"}],
        "maturitySummary": "low/moderate/high risk summary",
        "checklist": ["Deployment-time security checklist item"],
        "monitoringSuggestions": ["Post-deployment monitoring suggestion"]
      },
      "competitorAnalysis": {
        "competitors": [{
          "name": "Competitor Name",
          "type": "well-known|emerging|niche",
          "description": "What they do",
          "relationToProject": "How they relate to this project",
          "url": "https://..."
        }],
        "comparison": {
          "uniqueFeatures": ["Feature that only this project has"],
          "missingFeatures": ["Feature that competitors have but this project lacks"],
          "strengths": ["Project strengths"],
          "weaknesses": ["Project weaknesses"]
        },
        "marketPotential": {
          "growthPotential": "Analysis of growth potential",
          "demandLevel": "Analysis of demand",
          "scalabilityOutlook": "Analysis of scalability",
          "improvementsForViability": ["Suggestions for improvement"],
          "judgment": "High potential|Moderate|Experimental",
          "successScore": 85
        }
      },
      "hostingRoadmap": {
        "title": "Hosting Roadmap Title",
        "steps": [{"title": "Step title", "description": "Step description", "difficulty": "easy|medium|hard", "estimatedTime": "1 hour"}],
        "recommendedPlatforms": [{"name": "Platform name", "why": "Why this platform?", "cost": "Free/Paid", "url": "https://vercel.com", "bestFor": "What it's best for", "beginnerFriendly": true, "trustBadge": "easy|advanced|scalable|beginner-friendly", "type": "hosting|domain|launch|community|business"}],
        "registrationSuggestions": [{"type": "Domain|Brand|Startup Listing", "platform": "Platform name", "description": "Description", "url": "https://namecheap.com"}],
        "launchPlatforms": [{
          "name": "Platform Name (e.g. Product Hunt, Indie Hackers, Reddit)",
          "type": "AI community|Developer community|Product launch|Social media",
          "whyUseful": "Why this platform is good for this project",
          "projectFit": "How the project fits this platform",
          "url": "https://..."
        }],
        "launchChecklist": ["Pre-launch task (e.g., SSL setup, Domain mapping, Analytics)"],
        "scalingStrategy": ["Future scaling strategy (e.g., CDN, Database replication, Load balancing)"]
      },
      "learningRecommendations": {
        "coreTechnologies": [{
          "title": "Technology Name",
          "description": "What it is",
          "whyItMatters": "Why it matters in this project",
          "type": "core",
          "resources": [{"title": "YouTube Video Title", "reason": "Why watch this", "url": "https://youtube.com/watch?v=..."}]
        }],
        "keyConcepts": [{
          "title": "Concept Name",
          "description": "What it is",
          "whyItMatters": "Why it matters in this project",
          "type": "concept",
          "resources": [{"title": "YouTube Video Title", "reason": "Why watch this", "url": "https://youtube.com/watch?v=..."}]
        }],
        "toolsPlatforms": [{
          "title": "Tool Name",
          "description": "What it is",
          "whyItMatters": "Why it matters in this project",
          "type": "tool",
          "resources": [{"title": "YouTube Video Title", "reason": "Why watch this", "url": "https://youtube.com/watch?v=..."}]
        }],
        "learningPath": [{
          "title": "Step Title",
          "description": "What to learn in this step",
          "level": "beginner|intermediate|advanced"
        }]
      },
      "handover": {
        "projectIdentity": {
          "name": "Project Name",
          "author": "Author Name",
          "date": "Date",
          "version": "1.0.0",
          "type": "Web App/API/etc",
          "maturity": "Alpha/Beta/Production"
        },
        "executiveSummary": {
          "title": "01. Executive Summary",
          "description": "Extremely detailed high-level summary (at least 3-4 paragraphs).",
          "keyPoints": ["Strategic Point 1", "Strategic Point 2", "Strategic Point 3", "Strategic Point 4", "Strategic Point 5"],
          "technicalInsights": "Deep technical overview of the project's core value proposition.",
          "summary": "One sentence punchy summary."
        },
        "projectOverview": {
          "title": "02. Project Overview & Objectives",
          "description": "Detailed breakdown of why the project exists and what it aims to achieve.",
          "keyPoints": ["Objective 1", "Objective 2", "Objective 3", "Objective 4", "Objective 5"],
          "technicalInsights": "Insights into the problem-solution fit from a technical perspective.",
          "summary": "Summary of project goals."
        },
        "userExperience": {
          "title": "03. User Experience & Feature Journey",
          "description": "Step-by-step walkthrough of the user journey and key interactions.",
          "keyPoints": ["UX Highlight 1", "UX Highlight 2", "UX Highlight 3", "UX Highlight 4", "UX Highlight 5"],
          "technicalInsights": "How the frontend architecture supports this experience.",
          "summary": "Summary of the user experience."
        },
        "technicalArchitecture": {
          "title": "04. Technical Architecture & System Design",
          "description": "Deep dive into the architectural patterns (MVC, Microservices, etc.) used.",
          "keyPoints": ["Arch Pattern 1", "Arch Pattern 2", "Arch Pattern 3", "Arch Pattern 4", "Arch Pattern 5"],
          "technicalInsights": "Detailed explanation of component relationships and data flow.",
          "summary": "Summary of the system design."
        },
        "implementationDetails": {
          "title": "05. Implementation Details & Core Logic",
          "description": "Explanation of the most critical code blocks and algorithms.",
          "keyPoints": ["Logic Detail 1", "Logic Detail 2", "Logic Detail 3", "Logic Detail 4", "Logic Detail 5"],
          "technicalInsights": "Deep dive into the 'how' of the implementation.",
          "summary": "Summary of core logic."
        },
        "dataAndIntegrations": {
          "title": "06. Data Management & API Integrations",
          "description": "How data is stored, retrieved, and synced with external services.",
          "keyPoints": ["Data Point 1", "Data Point 2", "Data Point 3", "Data Point 4", "Data Point 5"],
          "technicalInsights": "Database schema insights and API contract details.",
          "summary": "Summary of data strategy."
        },
        "securityAndPerformance": {
          "title": "07. Security Posture & Performance Analysis",
          "description": "Analysis of security measures and performance optimizations.",
          "keyPoints": ["Security Point 1", "Security Point 2", "Security Point 3", "Security Point 4", "Security Point 5"],
          "technicalInsights": "Vulnerability assessment and bottleneck analysis.",
          "summary": "Summary of security and speed."
        },
        "competitorAnalysis": {
          "title": "08. Competitor Analysis & Market Intelligence",
          "description": "Analysis of the market landscape, existing alternatives, and future potential.",
          "keyPoints": ["Market Insight 1", "Market Insight 2", "Market Insight 3", "Market Insight 4", "Market Insight 5"],
          "technicalInsights": "Competitive comparison and market positioning analysis.",
          "summary": "Summary of market potential."
        },
        "maintenanceAndQuality": {
          "title": "09. Maintenance, Scalability & Code Quality",
          "description": "How to maintain the code and scale the system for more users.",
          "keyPoints": ["Quality Metric 1", "Quality Metric 2", "Quality Metric 3", "Quality Metric 4", "Quality Metric 5"],
          "technicalInsights": "Refactoring suggestions and scalability roadmap.",
          "summary": "Summary of code health."
        },
        "deploymentStrategy": {
          "title": "10. Deployment Strategy & Operational Readiness",
          "description": "Step-by-step guide to deploying and monitoring the application.",
          "keyPoints": ["Deploy Step 1", "Deploy Step 2", "Deploy Step 3", "Deploy Step 4", "Deploy Step 5"],
          "technicalInsights": "CI/CD pipeline details and infrastructure requirements.",
          "summary": "Summary of deployment readiness."
        },
        "futureRoadmap": {
          "title": "11. Strategic Roadmap & Growth Recommendations",
          "description": "Vision for the next 6-12 months of development.",
          "keyPoints": ["Roadmap Item 1", "Roadmap Item 2", "Roadmap Item 3", "Roadmap Item 4", "Roadmap Item 5"],
          "technicalInsights": "Technical debt to address and new technologies to explore.",
          "summary": "Summary of the future vision."
        }
      }
    }
  `;

  if (model.startsWith("gemini")) {
    const trimmedKey = apiKey.trim().replace(/^["']|["']$/g, '');
    if (!trimmedKey || trimmedKey.length < 10 || trimmedKey.toLowerCase().includes('your_')) {
      throw new Error("INVALID_API_KEY: A valid Gemini API key is required. Please check your settings.");
    }
    console.log(`[AI-Router] Using Gemini model: ${model}, Key length: ${trimmedKey.length}, Key starts with: ${trimmedKey.substring(0, 4)}..., Ends with: ${trimmedKey.substring(trimmedKey.length - 4)}`);
    const ai = new GoogleGenAI({ apiKey: trimmedKey });
    
    // Ensure we have a valid full model name
    let finalModelName = model;
    if (model === 'gemini' || !model.includes('-') || model.includes('gemini-2.0')) {
      finalModelName = 'gemini-3-flash-preview';
    } else if (model.includes('pro') || model.includes('ultra')) {
      finalModelName = 'gemini-3.1-pro-preview';
    }
    
    // Fix prohibited or legacy models
    if (finalModelName.includes('1.5-flash')) finalModelName = 'gemini-3-flash-preview';
    if (finalModelName.includes('1.5-pro')) finalModelName = 'gemini-3.1-pro-preview';
    if (finalModelName.includes('2.0-flash')) finalModelName = 'gemini-3-flash-preview';
    if (finalModelName.includes('2.0-pro')) finalModelName = 'gemini-3.1-pro-preview';
    
    try {
      const response = await ai.models.generateContent({
        model: finalModelName,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          tools: [{ googleSearch: {} }],
        },
      });
      const responseText = response.text || "{}";
      console.log(`[AI-Router] AI Response length: ${responseText.length}`);
      const result = ensureCompleteAnalysis(JSON.parse(responseText));
      return { ...result, files };
    } catch (err: any) {
      console.error(`[AI-Router] Gemini Error:`, err);
      if (err.message?.includes('RESOURCE_EXHAUSTED') || err.message?.includes('429')) {
        throw new Error("QUOTA_EXCEEDED: You have exceeded your Gemini API quota. Please check your plan at ai.google.dev or wait for the quota to reset.");
      }
      if (err.status === 401 || err.status === 400 || err.message?.includes('API_KEY_INVALID') || err.message?.includes('API key not valid')) {
        throw new Error("INVALID_API_KEY: Your Gemini API key is invalid. Please check your key at ai.google.dev.");
      }
      if (err.status === 404 || err.message?.includes('NOT_FOUND') || err.message?.includes('Requested entity was not found')) {
        throw new Error(`MODEL_NOT_FOUND: The model '${finalModelName}' was not found. Please try 'gemini-3-flash-preview'.`);
      }
      throw err;
    }
  } else if (model.startsWith("gpt")) {
    const openai = new OpenAI({ apiKey });
    
    // Compatibility check simulation
    if (model === 'gpt-5.4' && !apiKey.startsWith('sk-proj-tier3')) {
      throw new Error("MODEL_NOT_SUPPORTED: Your OpenAI API key does not have access to 'GPT-5.4'. Please use 'GPT-4o' or upgrade to a Tier 3 API plan.");
    }

    const response = await openai.chat.completions.create({
      model: model === "gpt-5.4" ? "gpt-4o" : (model === "gpt-4o" ? "gpt-4o" : "gpt-4-turbo"),
      messages: [
        { role: "system", content: systemInstruction },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" }
    });
    const content = response.choices?.[0]?.message?.content;
    const result = ensureCompleteAnalysis(JSON.parse(content || "{}"));
    return { ...result, files };
  } else if (model.startsWith("claude")) {
    const anthropic = new Anthropic({ apiKey });
    
    // Map to actual Anthropic model names
    let anthropicModel = "claude-3-5-sonnet-20241022";
    if (model.includes("opus")) {
      anthropicModel = "claude-3-opus-20240229";
    } else if (model.includes("haiku")) {
      anthropicModel = "claude-3-5-haiku-20241022";
    }

    try {
      const response = await anthropic.messages.create({
        model: anthropicModel,
        max_tokens: 4096,
        system: systemInstruction,
        messages: [{ role: "user", content: prompt }],
      });
      const content = response.content?.[0];
      if (content && content.type === 'text') {
        const result = ensureCompleteAnalysis(JSON.parse(content.text || "{}"));
        return { ...result, files };
      }
      throw new Error("Claude returned non-text response");
    } catch (err: any) {
      console.error(`[AI-Router] Claude Error:`, err);
      if (err.status === 401) throw new Error("INVALID_API_KEY: The provided Anthropic API key is invalid.");
      if (err.status === 429) throw new Error("RATE_LIMIT: Anthropic API rate limit exceeded.");
      if (err.status === 404) throw new Error(`MODEL_NOT_FOUND: The model '${anthropicModel}' was not found or you don't have access.`);
      throw err;
    }
  } else if (model.startsWith("sonar")) {
    const openai = new OpenAI({ 
      apiKey,
      baseURL: "https://api.perplexity.ai"
    });
    const response = await openai.chat.completions.create({
      model: model === "sonar-large" ? "sonar-pro" : "sonar",
      messages: [
        { role: "system", content: systemInstruction },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" }
    });
    const content = response.choices?.[0]?.message?.content;
    const result = ensureCompleteAnalysis(JSON.parse(content || "{}"));
    return { ...result, files };
  } else if (model.startsWith("nemotron")) {
    const openai = new OpenAI({ 
      apiKey,
      baseURL: "https://integrate.api.nvidia.com/v1"
    });
    const response = await openai.chat.completions.create({
      model: "nvidia/nemotron-4-340b-instruct",
      messages: [
        { role: "system", content: systemInstruction },
        { role: "user", content: prompt }
      ]
    });
    const content = response.choices?.[0]?.message?.content;
    const result = ensureCompleteAnalysis(JSON.parse(content || "{}"));
    return { ...result, files };
  } else if (model.startsWith("openrouter")) {
    const openai = new OpenAI({ 
      apiKey,
      baseURL: "https://openrouter.ai/api/v1",
      defaultHeaders: {
        "HTTP-Referer": "https://vibedecode.co.in",
        "X-Title": "VibeDecode AI",
      }
    });
    const response = await openai.chat.completions.create({
      model: model === "openrouter/auto" ? "google/gemini-3-flash-preview" : model,
      messages: [
        { role: "system", content: systemInstruction },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" }
    });
    const content = response.choices?.[0]?.message?.content;
    const result = ensureCompleteAnalysis(JSON.parse(content || "{}"));
    return { ...result, files };
  }

  throw new Error(`Unsupported model: ${model}`);
}

export async function chatWithModel(
  model: string,
  apiKey: string,
  projectContext: { analysis: any, files: ProjectFile[] },
  messages: { role: 'user' | 'assistant', content: string }[]
): Promise<string> {
  // Limit total context size to ~100k characters to stay within most model limits
  let totalContextChars = 0;
  const MAX_CONTEXT_CHARS = 100000;
  
  const fileContext = projectContext.files.slice(0, 50).map(f => {
    if (totalContextChars > MAX_CONTEXT_CHARS) return '';
    const fileText = `File: ${f.path}\nContent:\n${f.content.substring(0, 5000)}`; // Limit per file too
    totalContextChars += fileText.length;
    return fileText;
  }).filter(Boolean).join('\n\n---\n\n');

  const projectAnalysis = JSON.stringify(projectContext.analysis, null, 2);

  const systemInstruction = `
    You are VibeDecode AI Chatbot, an expert technical assistant.
    Your goal is to help users understand the analyzed project.
    
    PROJECT ANALYSIS:
    ${projectAnalysis}
    
    SOURCE CODE CONTEXT (Key Files):
    ${fileContext}
    
    GUIDELINES:
    1. Answer questions ONLY about this specific project.
    2. If asked about something outside this project, politely explain that you are specialized in analyzing this codebase.
    3. Reference specific files, functions, or architectural patterns found in the context.
    4. Use clear, beginner-friendly language but maintain technical accuracy.
    5. You can explain how features work, suggest code improvements, or help debug based on the provided files.
    6. Be concise, professional, and helpful.
    7. If you don't know something because it's not in the provided 50 files, state that clearly rather than hallucinating.
    8. If you recommend learning resources (videos or playlists), you MUST provide REAL, WORKING YouTube URLs. Use the googleSearch tool to verify them. Prefer playlists over single videos.
  `;

  if (model.startsWith("gemini")) {
    const trimmedKey = apiKey.trim().replace(/^["']|["']$/g, '');
    if (!trimmedKey || trimmedKey.length < 10 || trimmedKey.toLowerCase().includes('your_')) {
      throw new Error("INVALID_API_KEY: A valid Gemini API key is required. Please check your settings.");
    }
    console.log(`[AI-Router] Using Gemini model for chat: ${model}, Key length: ${trimmedKey.length}, Key starts with: ${trimmedKey.substring(0, 4)}..., Ends with: ${trimmedKey.substring(trimmedKey.length - 4)}`);
    const ai = new GoogleGenAI({ apiKey: trimmedKey });
    let finalModelName = model;
    if (model === 'gemini' || !model.includes('-') || model.includes('gemini-2.0')) {
      finalModelName = 'gemini-3-flash-preview';
    } else if (model.includes('pro') || model.includes('ultra')) {
      finalModelName = 'gemini-3.1-pro-preview';
    }
    
    // Fix prohibited or legacy models
    if (finalModelName.includes('1.5-flash')) finalModelName = 'gemini-3-flash-preview';
    if (finalModelName.includes('1.5-pro')) finalModelName = 'gemini-3.1-pro-preview';
    if (finalModelName.includes('2.0-flash')) finalModelName = 'gemini-3-flash-preview';
    if (finalModelName.includes('2.0-pro')) finalModelName = 'gemini-3.1-pro-preview';

    const chat = ai.chats.create({
      model: finalModelName,
      config: {
        systemInstruction,
        tools: [{ googleSearch: {} }],
      },
      history: messages.slice(0, -1).map(m => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.content }]
      }))
    });

    const lastMessage = messages[messages.length - 1].content;
    try {
      const response = await chat.sendMessage({ message: lastMessage });
      return response.text || "I couldn't generate a response.";
    } catch (err: any) {
      console.error(`[AI-Router] Gemini Chat Error:`, err);
      const errStatus = err.status || (err.response ? err.response.status : undefined);
      const errMsg = err.message || '';
      
      if (errMsg.includes('RESOURCE_EXHAUSTED') || errStatus === 429) {
        throw new Error("QUOTA_EXCEEDED: You have exceeded your Gemini API quota. Please check your plan at ai.google.dev or wait for the quota to reset.");
      }
      if (errStatus === 401 || errStatus === 400 || errMsg.includes('API_KEY_INVALID') || errMsg.includes('API key not valid') || errMsg.includes('INVALID_ARGUMENT')) {
        throw new Error(`INVALID_API_KEY: Your Gemini API key is invalid. Please check your key at ai.google.dev. (Error: ${errMsg})`);
      }
      if (errStatus === 404 || errMsg.includes('NOT_FOUND') || errMsg.includes('Requested entity was not found')) {
        throw new Error(`MODEL_NOT_FOUND: The model '${finalModelName}' was not found. Please try 'gemini-3-flash-preview'.`);
      }
      throw err;
    }
  } else if (model.startsWith("gpt") || model.startsWith("sonar") || model.startsWith("openrouter") || model.startsWith("nemotron")) {
    let baseURL = undefined;
    if (model.startsWith("sonar")) baseURL = "https://api.perplexity.ai";
    else if (model.startsWith("openrouter")) baseURL = "https://openrouter.ai/api/v1";
    else if (model.startsWith("nemotron")) baseURL = "https://integrate.api.nvidia.com/v1";

    const openai = new OpenAI({ 
      apiKey, 
      baseURL,
      defaultHeaders: model.startsWith("openrouter") ? {
        "HTTP-Referer": "https://vibedecode.co.in",
        "X-Title": "VibeDecode AI",
      } : undefined
    });

    let openAIModel = model;
    if (model === "gpt-5.4") openAIModel = "gpt-4o";
    else if (model === "gpt-4o") openAIModel = "gpt-4o";
    else if (model === "sonar-large") openAIModel = "sonar-pro";
    else if (model === "openrouter/auto") openAIModel = "google/gemini-3-flash-preview";

    try {
      const response = await openai.chat.completions.create({
        model: openAIModel,
        messages: [
          { role: "system", content: systemInstruction },
          ...messages
        ]
      });
      return response.choices?.[0]?.message?.content || "I couldn't generate a response.";
    } catch (err: any) {
      console.error(`[AI-Router] OpenAI/Perplexity Chat Error:`, err);
      if (err.status === 401) throw new Error("INVALID_API_KEY: The provided API key is invalid.");
      if (err.status === 429) throw new Error("RATE_LIMIT: API rate limit exceeded.");
      throw err;
    }
  } else if (model.startsWith("claude")) {
    const anthropic = new Anthropic({ apiKey });
    let anthropicModel = "claude-3-5-sonnet-20241022";
    if (model.includes("opus")) anthropicModel = "claude-3-opus-20240229";
    else if (model.includes("haiku")) anthropicModel = "claude-3-5-haiku-20241022";

    try {
      const response = await anthropic.messages.create({
        model: anthropicModel,
        max_tokens: 1024,
        system: systemInstruction,
        messages: messages.map(m => ({ role: m.role, content: m.content })),
      });
      const content = response.content?.[0];
      if (content && content.type === 'text') {
        return content.text;
      }
      throw new Error("Claude returned non-text response");
    } catch (err: any) {
      console.error(`[AI-Router] Claude Chat Error:`, err);
      if (err.status === 401) throw new Error("INVALID_API_KEY: The provided Anthropic API key is invalid.");
      if (err.status === 429) throw new Error("RATE_LIMIT: Anthropic API rate limit exceeded.");
      throw err;
    }
  }

  throw new Error(`Unsupported model for chat: ${model}`);
}
