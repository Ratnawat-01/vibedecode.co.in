export type AIProvider = 'gemini' | 'openai' | 'anthropic' | 'sonar' | 'openrouter';

export type AuthType = 'platform' | 'manual';

export interface User {
  id: string;
  email: string;
  name?: string;
  avatar?: string;
  selected_model?: string;
  analyses_today: number;
  last_analysis_date?: string;
  plan_type: 'free' | 'pro';
}

export interface ModelSettings {
  provider: AIProvider;
  modelName: string;
  apiKey?: string;
  isConnected: boolean;
  authType?: AuthType;
}

export interface ProjectFile {
  name: string;
  path: string;
  content: string;
  type: 'html' | 'css' | 'js' | 'python' | 'java' | 'php' | 'sql' | 'config' | 'other';
  size: number;
}

export interface FeatureModule {
  name: string;
  userView: string;
  userAction: string;
  codeLogic: string;
  files: string[];
  keyElements: string[];
  breakingChanges: string;
  safeEdits: string;
  isSecondary?: boolean;
  interactionType?: string;
  automationBehavior?: string;
}

export interface CodeSection {
  name: string;
  file: string;
  lines: string;
  purpose: string;
  explanation: string;
  tips: string;
}

export interface FunctionDetail {
  name: string;
  purpose: string;
  whenItRuns: string;
  modifies: string;
  inputs: string;
  outputs: string;
  logic: string;
}

export interface CoreLogic {
  dataFlow: string;
  connection: string;
  apiStructure: string;
  authentication: string;
  stateManagement: string;
  databaseInteractions: string;
  mainLogicEngines: string[];
  importantStates: string[];
  workingMechanism: string;
  triggers: string[];
}

export interface PainPoint {
  title: string;
  description: string;
  whyTricky: string;
  warning: string;
  bugLikelihood: string;
}

export interface DeploymentInfo {
  envVars: string[];
  requiredServices: string[];
  buildCommands: string[];
  runCommands: string[];
}

export interface HandoverSection {
  title: string;
  description: string;
  keyPoints: string[];
  technicalInsights: string;
  summary: string;
}

export interface HandoverReport {
  projectIdentity?: {
    name: string;
    author: string;
    date: string;
    version: string;
    type: string;
    maturity: string;
  };
  executiveSummary: HandoverSection;
  projectOverview: HandoverSection;
  userExperience: HandoverSection;
  technicalArchitecture: HandoverSection;
  implementationDetails: HandoverSection;
  dataAndIntegrations: HandoverSection;
  securityAndPerformance: HandoverSection;
  competitorAnalysis: HandoverSection;
  maintenanceAndQuality: HandoverSection;
  deploymentStrategy: HandoverSection;
  futureRoadmap: HandoverSection;
}

export interface SecurityVulnerability {
  risk: string;
  details: string;
  impact: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  category: string;
  file?: string;
  line?: string;
  attackScenario?: string;
  fix?: string;
}

export interface AttackSimulation {
  title: string;
  description: string;
  steps: string[];
  exploitPath: string;
}

export interface SecurityMitigation {
  risk: string;
  solution: string;
  bestPractice: string;
}

export interface HostingSecurityTip {
  category: string;
  tip: string;
  description: string;
}

export interface SecurityChecklistItem {
  task: string;
  status: 'pass' | 'fail' | 'warning';
  category: 'api' | 'auth' | 'input' | 'rate-limit' | 'data' | 'other';
}

export interface SecurityTips {
  status: 'Secure' | 'Moderate' | 'Risky';
  score: number;
  vulnerabilities: SecurityVulnerability[];
  mitigations: SecurityMitigation[];
  hostingTips: HostingSecurityTip[];
  maturitySummary: string;
  checklist: SecurityChecklistItem[];
  monitoringSuggestions: string[];
  masterPrompt?: string;
  attackSimulation?: AttackSimulation;
  fixRecommendations?: {
    title: string;
    priority: 'high' | 'medium' | 'low';
    action: string;
    codeSnippet?: string;
  }[];
  productionReadiness: number; // 0 to 100
  riskSummary: {
    businessImpact: string;
    technicalRisk: string;
    overallJudgment: string;
  };
  copyrightRisk?: {
    riskIdentified: boolean;
    recommendation?: string;
  };
}

export interface RecommendedPlatform {
  name: string;
  why: string;
  cost: string;
  url: string;
  bestFor: string;
  beginnerFriendly: boolean;
  trustBadge?: string;
  type: 'hosting' | 'domain' | 'launch' | 'community' | 'business';
}

export interface RegistrationSuggestion {
  type: string;
  platform: string;
  description: string;
  url: string;
}

export interface HostingRoadmap {
  title: string;
  steps: {
    title: string;
    description: string;
    difficulty: 'easy' | 'medium' | 'hard';
    estimatedTime: string;
  }[];
  recommendedPlatforms: RecommendedPlatform[];
  registrationSuggestions: RegistrationSuggestion[];
  launchPlatforms?: LaunchPlatform[];
  launchChecklist?: string[];
  scalingStrategy?: string[];
}

export interface CodeChunk {
  title: string;
  startLine: number;
  endLine: number;
  purpose: string;
  whyItExists: string;
  explanation: string;
  whatHappens: string;
  importantFunctions?: { name: string; purpose: string }[];
  notice: string;
  tip: string;
  analogy?: string;
}

export interface FileBreakdown {
  file: string;
  purpose: string;
  mainLogicSummary?: string;
  mainFunctions?: { name: string; purpose: string; logic: string }[];
  type: string;
  importance: 'critical' | 'high' | 'medium' | 'low';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  dependencies: string[];
  connectedFiles: string[];
  role: 'entry' | 'logic' | 'styling' | 'config' | 'api' | 'component' | 'utility' | 'other';
  chunks: CodeChunk[];
}

export interface LearningRecommendation {
  title: string;
  description: string;
  whyItMatters: string;
  type: 'core' | 'concept' | 'tool';
  resources: {
    title: string;
    reason: string;
    url: string;
  }[];
}

export interface LearningPathStep {
  title: string;
  description: string;
  level: 'beginner' | 'intermediate' | 'advanced';
}

export interface LearningPlaylist {
  title: string;
  channel: string;
  description: string;
  url: string;
  videoCount: number;
}

export interface LearningRecommendations {
  coreTechnologies: LearningRecommendation[];
  keyConcepts: LearningRecommendation[];
  toolsPlatforms: LearningRecommendation[];
  learningPath: LearningPathStep[];
  playlists?: LearningPlaylist[];
}

export interface Competitor {
  name: string;
  type: 'well-known' | 'emerging' | 'niche';
  description: string;
  relationToProject: string;
  url?: string;
}

export interface CompetitiveComparison {
  uniqueFeatures: string[];
  missingFeatures: string[];
  strengths: string[];
  weaknesses: string[];
}

export interface MarketPotential {
  growthPotential: string;
  demandLevel: string;
  scalabilityOutlook: string;
  improvementsForViability: string[];
  judgment: 'High potential' | 'Moderate' | 'Experimental';
  successScore: number; // 0 to 100
}

export interface LaunchPlatform {
  name: string;
  type: 'AI community' | 'Developer community' | 'Product launch' | 'Social media';
  whyUseful: string;
  projectFit: string;
  url?: string;
}

export interface CompetitorAnalysis {
  competitors: Competitor[];
  comparison: CompetitiveComparison;
  marketPotential: MarketPotential;
}

export interface AnalysisResult {
  projectType: 'frontend' | 'backend' | 'fullstack' | 'monorepo' | 'microservices';
  snapshot: string;
  summary: {
    overview: string;
    whoItIsFor: string;
    problemSolved: string;
    mainFeatures: string[];
    workingExplanation: string;
    targetAudience: string;
    analogy: string;
  };
  architecture: {
    structureExplanation: string;
    fileResponsibilities: { file: string; responsibility: string }[];
    entryPoint: string;
    mainController: string;
    cssResponsibility: string;
    organizingLogic: string;
    mainLayers: string[];
    componentRelationships: string;
    majorModules: string[];
  };
  features: FeatureModule[];
  understandCode: {
    overview: string;
    projectOwnerSummary?: string;
    globalLogic: CoreLogic;
    deployment: DeploymentInfo;
    fileBreakdowns: FileBreakdown[];
  };
  painPoints: PainPoint[];
  diagrams: {
    mainFlow: string;
    featureFlow: string;
    dataFlow: string;
    interactionFlow: string;
    dependencyFlow?: string;
    logicFlow?: string;
  };
  securityTips: SecurityTips;
  competitorAnalysis?: CompetitorAnalysis;
  hostingRoadmap: HostingRoadmap;
  learningRecommendations?: LearningRecommendations;
  handover: HandoverReport;
  files: ProjectFile[];
}

export interface SavedProject {
  id: string;
  user_id: string;
  name: string;
  source_type: 'upload' | 'github';
  github_url?: string;
  summary?: string;
  timestamp: any;
  model: string;
  status: 'completed' | 'failed' | 'partial';
  analysis_result: AnalysisResult;
}
