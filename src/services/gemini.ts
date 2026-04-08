import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult, ProjectFile } from "../types";

export async function validateGeminiKey(apiKey?: string): Promise<boolean> {
  try {
    const keyToUse = (apiKey || process.env.GEMINI_API_KEY || (import.meta as any).env?.VITE_GEMINI_API_KEY || (process.env as any).GOOGLE_API_KEY || (process.env as any).API_KEY || '').trim().replace(/^["']|["']$/g, '');
    if (!keyToUse || keyToUse.length < 10 || keyToUse.toLowerCase().includes('your_')) return false;
    
    console.log(`[Gemini-Service] Validating key (starts with: ${keyToUse.substring(0, 4)}...)`);
    const ai = new GoogleGenAI({ apiKey: keyToUse });
    // Simple lightweight request to validate
    await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: "hi",
      config: { maxOutputTokens: 1 }
    });
    return true;
  } catch (e) {
    console.error("Gemini Key Validation failed:", e);
    return false;
  }
}

export async function performDeepAnalysis(files: ProjectFile[], model: string = "gemini-3-flash-preview", customApiKey?: string): Promise<AnalysisResult> {
  let apiKey = (customApiKey || process.env.GEMINI_API_KEY || (import.meta as any).env?.VITE_GEMINI_API_KEY || (process.env as any).GOOGLE_API_KEY || (process.env as any).API_KEY || '').trim().replace(/^["']|["']$/g, '');
  
  // Model mapping to prevent 404s
  let finalModel = model;
  if (model === 'gemini' || !model.includes('-') || model.includes('gemini-2.0')) {
    finalModel = 'gemini-3-flash-preview';
  } else if (model.includes('pro') || model.includes('ultra')) {
    finalModel = 'gemini-3.1-pro-preview';
  } else {
    finalModel = 'gemini-3-flash-preview';
  }
  
  // If no key provided and we're in the browser, try to see if platform key is selected
  if (!apiKey && typeof window !== 'undefined' && (window as any).aistudio) {
    // We can't easily get the key here, but we can assume process.env.GEMINI_API_KEY 
    // might be injected if the user selected it. 
    // In this environment, process.env.GEMINI_API_KEY is the way.
  }

  if (!apiKey || apiKey.toLowerCase().includes('your_')) {
    throw new Error("No valid Gemini API key found. Please connect your account in Settings.");
  }

  const ai = new GoogleGenAI({ apiKey: apiKey });

  // 1. Filter and prioritize files
  const relevantFiles = files.filter(f => {
    const skip = [
      'node_modules', 'dist', 'build', '.git', '.next', 'vendor',
      'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml',
      '.png', '.jpg', '.jpeg', '.gif', '.svg', '.ico', '.woff', '.woff2', '.ttf', '.eot',
      '.mp4', '.webm', '.pdf', '.zip', '.tar', '.gz'
    ];
    return !skip.some(s => f.path.includes(s));
  });

  // 2. Batch files if too large (Gemini 3.1 Pro has large context, but we still want to be smart)
  // We'll process in chunks of ~30 files to ensure high quality per batch
  const CHUNK_SIZE = 30;
  const chunks = [];
  for (let i = 0; i < relevantFiles.length; i += CHUNK_SIZE) {
    chunks.push(relevantFiles.slice(i, i + CHUNK_SIZE));
  }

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
    8. Perform a deep security analysis for vulnerabilities and mitigations.
    9. Provide a clear hosting roadmap for deployment.
    10. For "registrationSuggestions", recommend real platforms like:
       - Domain: Namecheap, Google Domains, GoDaddy
       - Brand/Logo: Looka, Canva, 99designs
       - Startup Listing: Product Hunt, Indie Hackers, BetaList
       - Business: Stripe Atlas, Clerky
       - IP/Patents: Google Patents, WIPO
       - Trademark Search: Trademarkia, USPTO
       - Social Handles: Namechk, Knowem
    11. For "recommendedPlatforms", provide REAL URLs (e.g., https://vercel.com, https://railway.app, https://supabase.com).
    12. For "learningRecommendations", you MUST provide REAL, WORKING YouTube URLs. 
       - Prefer well-known, stable educational channels (e.g., FreeCodeCamp, Traversy Media, Fireship, The Net Ninja, Academind, Programming with Mosh, Derek Banas).
       - MANDATORY: Prefer YouTube PLAYLIST links over single videos for comprehensive learning.
       - For each technology or concept, use the googleSearch tool to find a high-quality playlist. Search specifically for "YouTube [Technology/Concept] playlist [Channel Name]" or "best [Technology/Concept] course YouTube".
       - Ensure links follow the exact format: https://www.youtube.com/watch?v=VIDEO_ID or https://www.youtube.com/playlist?list=PLAYLIST_ID.
       - NEVER hallucinate or guess URLs. Use the googleSearch tool to find and verify every single link.
       - Avoid outdated, private, or removed content. Prioritize high-quality, beginner-friendly resources.
    13. CRITICAL: The "handover" report MUST contain exactly 11 sections as defined in the schema, plus a "projectIdentity" object. Each of the 11 main sections MUST be extremely detailed and professional, designed to fill approximately one A4 page (around 400-600 words per section). 
    14. For each handover section:
       - "title": A professional heading for the section.
       - "description": Provide a comprehensive, high-level narrative (8-12 sentences).
       - "keyPoints": Provide 5-8 detailed bullet points.
       - "technicalInsights": Provide a deep technical dive (8-12 sentences) into the underlying implementation, patterns, and logic.
       - "summary": A concise concluding paragraph (3-5 sentences).
    15. The "projectIdentity" object MUST contain:
       - "name": The project's name.
       - "author": "VibeDecode.co.in".
       - "date": Current date in YYYY-MM-DD format.
       - "version": "1.0.0".
       - "type": "Full-Stack Application" or similar.
       - "maturity": "Production Ready" or similar.
    16. The tone must be that of a senior technical architect delivering a final project report to a high-stakes client. Ensure no section feels empty or repetitive.
  `;

  // For simplicity in this implementation, we'll send the most important files first
  // In a production app, we'd do multi-stage synthesis.
  const fileContext = relevantFiles.slice(0, 100).map(f => `File: ${f.path}\nContent:\n${f.content}`).join('\n\n---\n\n');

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
        "projectOwnerSummary": "A comprehensive summary of the entire project's core logic, business value, and critical systems that the project owner MUST understand to manage this codebase effectively.",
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
          "mainLogicSummary": "A detailed explanation of the core logic and business rules in this file that a project owner MUST understand.",
          "mainFunctions": [
            { "name": "functionName", "purpose": "What it does", "logic": "How it works step-by-step" }
          ],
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
      "diagrams": {
        "mainFlow": "mermaid code for main flow (Use A[\"label\"] syntax for nodes with dots/hyphens)",
        "featureFlow": "mermaid code for feature flow (Use A[\"label\"] syntax for nodes with dots/hyphens)",
        "dataFlow": "mermaid code for data flow (Use A[\"label\"] syntax for nodes with dots/hyphens)",
        "interactionFlow": "mermaid code for interaction flow (Use A[\"label\"] syntax for nodes with dots/hyphens)",
        "dependencyFlow": "mermaid code for file dependency flow (Use A[\"label\"] syntax for nodes with dots/hyphens)",
        "logicFlow": "mermaid code for function logic flow (Use A[\"label\"] syntax for nodes with dots/hyphens)"
      },
      "securityTips": {
        "status": "Secure|Moderate|Risky",
        "score": 85,
        "vulnerabilities": [{
          "risk": "risk name",
          "details": "details",
          "impact": "impact",
          "severity": "low|medium|high|critical",
          "category": "category",
          "file": "file path",
          "line": "line number",
          "attackScenario": "step-by-step exploit scenario",
          "fix": "secure code implementation"
        }],
        "mitigations": [{"risk": "risk name", "solution": "solution", "bestPractice": "best practice"}],
        "hostingTips": [{"category": "category", "tip": "tip", "description": "description"}],
        "maturitySummary": "detailed security posture summary",
        "checklist": [{
          "task": "security task",
          "status": "pass|fail|warning",
          "category": "api|auth|input|rate-limit|data|other"
        }],
        "monitoringSuggestions": ["Post-deployment monitoring suggestion"],
        "masterPrompt": "A comprehensive, project-specific security auditor prompt that the user can copy and paste into tools like Cursor, ChatGPT, or Claude to fix the identified vulnerabilities. This prompt should include the full project context and specific instructions to rewrite the vulnerable parts.",
        "attackSimulation": {
          "title": "Primary Attack Vector",
          "description": "How a hacker would most likely target this app",
          "steps": ["Step 1", "Step 2"],
          "exploitPath": "The most critical exploit path identified"
        },
        "fixRecommendations": [{
          "title": "Priority Fix",
          "priority": "high|medium|low",
          "action": "Actionable improvement",
          "codeSnippet": "Secure code example"
        }],
        "productionReadiness": 75,
        "riskSummary": {
          "businessImpact": "Potential business consequences of the vulnerabilities",
          "technicalRisk": "Deep technical risk assessment",
          "overallJudgment": "Final security verdict"
        },
        "copyrightRisk": {
          "riskIdentified": true,
          "recommendation": "Legal/copyright recommendations"
        }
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
        "launchChecklist": ["Pre-launch task"],
        "scalingStrategy": ["Future scaling strategy"]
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
        }],
        "playlists": [{
          "title": "Playlist Title",
          "channel": "Channel Name",
          "description": "Brief description of the playlist",
          "url": "https://youtube.com/playlist?list=...",
          "videoCount": 10
        }]
      },
      "handover": {
        "projectIdentity": {
          "name": "Project Name",
          "author": "VibeDecode.co.in",
          "date": "2026-03-28",
          "version": "1.0.0",
          "type": "Full-Stack Application",
          "maturity": "Production Ready"
        },
        "executiveSummary": {
          "title": "1. Executive Summary",
          "description": "A comprehensive narrative summarizing the project's vision, current state, and overall value proposition. This section provides a high-level overview for stakeholders.",
          "keyPoints": ["Strategic alignment with business goals", "Core value proposition and problem solved", "Key technical achievements and milestones", "Current project status and stability", "Readiness for production deployment"],
          "technicalInsights": "Deep dive into the core architectural philosophy and high-level tech stack decisions. The system is built on a modular foundation using modern patterns.",
          "summary": "Final summary of the project's impact and its readiness for the next phase of its lifecycle."
        },
        "projectOverview": {
          "title": "2. Project Overview & Objectives",
          "description": "Detailed background on the problem statement, target audience, and strategic objectives. This section outlines the 'why' behind the project.",
          "keyPoints": ["Detailed problem statement analysis", "Target user personas and their needs", "Primary and secondary project objectives", "Success metrics and KPIs", "Project scope and boundaries"],
          "technicalInsights": "Analysis of how technical requirements were derived from business objectives. The tech stack was chosen to meet specific performance and scalability needs.",
          "summary": "Summary of project goals and how the delivered solution aligns with the initial vision."
        },
        "userExperience": {
          "title": "3. User Experience & Feature Journey",
          "description": "In-depth look at the user journey, primary features, and interaction design principles. This section focuses on the user-facing aspects of the application.",
          "keyPoints": ["User journey mapping and core flows", "Primary feature set and functionality", "Interaction design and UI/UX principles", "Accessibility and responsiveness standards", "User feedback and iterative improvements"],
          "technicalInsights": "Technical implementation of key user flows and UI state management. The frontend leverages modern React patterns for a seamless experience.",
          "summary": "Summary of user experience and how the application provides value to its end users."
        },
        "technicalArchitecture": {
          "title": "4. Technical Architecture & System Design",
          "description": "Comprehensive breakdown of the system architecture, component relationships, and data flow patterns. This section explains the system's structure.",
          "keyPoints": ["High-level system architecture diagram", "Component-based design and modularity", "Data flow and communication patterns", "Tech stack rationale and selection", "Scalability and performance considerations"],
          "technicalInsights": "Detailed explanation of the architectural patterns used (e.g., MVC, Microservices, SPA). The system is designed for high availability and maintainability.",
          "summary": "Summary of system design and its robustness in handling production workloads."
        },
        "implementationDetails": {
          "title": "5. Implementation Details & Core Logic",
          "description": "Deep dive into the codebase organization, critical modules, and complex logic engines. This section provides a technical view of the implementation.",
          "keyPoints": ["Codebase organization and folder structure", "Critical modules and their responsibilities", "Complex logic and algorithm implementation", "State management and data persistence", "Error handling and resilience patterns"],
          "technicalInsights": "Low-level logic breakdown of the most critical functions and algorithms. The code follows clean code principles and industry best practices.",
          "summary": "Summary of implementation quality and the technical excellence of the codebase."
        },
        "dataAndIntegrations": {
          "title": "6. Data Management & API Integrations",
          "description": "Detailed analysis of data structures, database schemas, and third-party API integrations. This section covers the data layer.",
          "keyPoints": ["Database schema design and normalization", "Data flow between frontend and backend", "Third-party API integration and management", "Data validation and sanitization", "Caching and performance optimizations"],
          "technicalInsights": "Technical details on data persistence, caching, and external service communication. The data layer is optimized for speed and reliability.",
          "summary": "Summary of data strategy and how the project manages its most valuable asset: data."
        },
        "securityAndPerformance": {
          "title": "7. Security Posture & Performance Analysis",
          "description": "Comprehensive review of security measures, identified risks, and performance optimization strategies. This section focuses on non-functional requirements.",
          "keyPoints": ["Security best practices and implementation", "Risk assessment and mitigation strategies", "Performance benchmarking and analysis", "Optimization techniques for speed and efficiency", "Security monitoring and incident response"],
          "technicalInsights": "Deep dive into authentication flows, encryption, and rendering optimizations. The application is built with a security-first mindset.",
          "summary": "Summary of security and performance and the project's commitment to safety and speed."
        },
        "competitorAnalysis": {
          "title": "8. Competitor Analysis & Market Intelligence",
          "description": "In-depth analysis of the market landscape, existing alternatives, and future potential. This section helps understand the project's positioning.",
          "keyPoints": ["Identification of existing competitors and similar tools", "Competitive comparison of strengths and gaps", "Analysis of market potential and growth scope", "Strategic launch and promotion platforms", "AI communities and distribution channels"],
          "technicalInsights": "Analysis of how the project differentiates itself from competitors. The unique value proposition is backed by technical advantages.",
          "summary": "Summary of market landscape and the project's competitive positioning."
        },
        "maintenanceAndQuality": {
          "title": "9. Maintenance, Scalability & Code Quality",
          "description": "Evaluation of code maintainability, technical debt, and future scalability readiness. This section looks at long-term sustainability.",
          "keyPoints": ["Code maintainability and readability standards", "Technical debt assessment and management", "Scalability roadmap and growth potential", "Quality assurance and testing strategy", "Documentation and knowledge transfer"],
          "technicalInsights": "Analysis of code modularity, testing coverage, and potential bottlenecks. The project is designed for easy maintenance and future growth.",
          "summary": "Summary of code quality and the project's readiness for long-term operation."
        },
        "deploymentStrategy": {
          "title": "10. Deployment Strategy & Operational Readiness",
          "description": "Step-by-step guide to deployment, hosting requirements, and post-launch monitoring. This section covers the path to production.",
          "keyPoints": ["Deployment pipeline and CI/CD setup", "Hosting environment and infrastructure", "Operational monitoring and alerting", "Backup and disaster recovery plans", "Post-launch support and maintenance"],
          "technicalInsights": "CI/CD pipeline details, environment configuration, and infrastructure as code. The deployment process is automated and reliable.",
          "summary": "Summary of deployment plan and the project's readiness for a successful launch."
        },
        "futureRoadmap": {
          "title": "11. Strategic Roadmap & Growth Recommendations",
          "description": "Long-term vision for the project, including immediate next steps and growth opportunities. This section looks ahead.",
          "keyPoints": ["Immediate next steps and priorities", "Short-term feature roadmap", "Long-term strategic vision", "Growth opportunities and market expansion", "Recommendations for future development"],
          "technicalInsights": "Technical considerations for future feature expansions and platform scaling. The roadmap is aligned with business goals and user needs.",
          "summary": "Final strategic outlook and the project's potential for continued success."
        }
      }
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model: finalModel,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        maxOutputTokens: 16384,
        tools: [{ googleSearch: {} }],
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    
    // Ensure all required sections exist (fallback for frontend)
    const result = {
      ...parsed,
      summary: parsed.summary || {
        overview: "Project overview not available.",
        whoItIsFor: "Not specified",
        problemSolved: "Not specified",
        mainFeatures: [],
        workingExplanation: "Not specified",
        targetAudience: "Not specified",
        analogy: "Not specified"
      },
      architecture: parsed.architecture || {
        structureExplanation: "Not specified",
        fileResponsibilities: [],
        entryPoint: "Not specified",
        mainController: "Not specified",
        cssResponsibility: "Not specified",
        organizingLogic: "Not specified",
        mainLayers: [],
        componentRelationships: "Not specified",
        majorModules: []
      },
      understandCode: parsed.understandCode || {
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
      },
      securityTips: parsed.securityTips || {
        status: "Analysis incomplete",
        vulnerabilities: [],
        mitigations: [],
        hostingTips: [],
        maturitySummary: "Security analysis could not be completed for this project.",
        checklist: [],
        monitoringSuggestions: [],
        masterPrompt: "",
        copyrightRisk: { riskIdentified: false }
      },
      hostingRoadmap: parsed.hostingRoadmap || {
        title: "Hosting Roadmap",
        steps: [],
        recommendedPlatforms: [],
        registrationSuggestions: [],
        launchPlatforms: [],
        launchChecklist: [],
        scalingStrategy: []
      },
      competitorAnalysis: parsed.competitorAnalysis || {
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
      },
      learningRecommendations: parsed.learningRecommendations || {
        coreTechnologies: [],
        keyConcepts: [],
        toolsPlatforms: [],
        learningPath: [],
        playlists: []
      }
    };

    return { ...result, files };
  } catch (e: any) {
    console.error("Deep Analysis failed:", e);
    const errorMsg = e.message || '';
    if (errorMsg.includes('API key not valid') || errorMsg.includes('API_KEY_INVALID')) {
      throw new Error("The platform's Gemini API key appears to be invalid. Please try connecting your own Gemini API key in Settings.");
    }
    throw new Error("Gemini failed to analyze the project. Please try again.");
  }
}

export async function performGeminiChat(
  messages: { role: 'user' | 'assistant', content: string }[],
  projectContext: { analysis: any, files: ProjectFile[] },
  model: string = "gemini-3-flash-preview",
  customApiKey?: string
): Promise<string> {
  let apiKey = (customApiKey || process.env.GEMINI_API_KEY || (import.meta as any).env?.VITE_GEMINI_API_KEY || (process.env as any).GOOGLE_API_KEY || (process.env as any).API_KEY || '').trim().replace(/^["']|["']$/g, '');
  
  if (!apiKey || apiKey.toLowerCase().includes('your_')) {
    throw new Error("No valid Gemini API key found. Please connect your account in Settings.");
  }

  const ai = new GoogleGenAI({ apiKey: apiKey });
  
  let finalModelName = model;
  if (model === 'gemini' || !model.includes('-') || model.includes('gemini-2.0')) {
    finalModelName = 'gemini-3-flash-preview';
  } else if (model.includes('pro') || model.includes('ultra')) {
    finalModelName = 'gemini-3.1-pro-preview';
  }

  // Limit total context size
  let totalContextChars = 0;
  const MAX_CONTEXT_CHARS = 100000;
  
  const fileContext = projectContext.files.slice(0, 50).map(f => {
    if (totalContextChars > MAX_CONTEXT_CHARS) return '';
    const fileText = `File: ${f.path}\nContent:\n${f.content.substring(0, 5000)}`;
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
    console.error(`[Gemini-Service] Chat Error:`, err);
    if (err.message?.includes('RESOURCE_EXHAUSTED') || err.status === 429) {
      throw new Error("QUOTA_EXCEEDED: You have exceeded your Gemini API quota.");
    }
    if (err.message?.includes('API_KEY_INVALID') || err.message?.includes('API key not valid')) {
      throw new Error("INVALID_API_KEY: Your Gemini API key is invalid.");
    }
    throw err;
  }
}
