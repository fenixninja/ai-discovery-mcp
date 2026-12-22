export {
  AI_BOTS_MATRIX,
  type AiBotSpec,
  type BotCategory,
  type BotPolicyDirective,
} from './bots.js';

export {
  checkRobotsMatrix,
  type CheckRobotsMatrixInput,
  type CheckRobotsMatrixResult,
  type RobotsBotEvaluation,
  type RobotsStrategy,
} from './robots.js';

export {
  scanLocalRepo,
  type ScanLocalRepoInput,
  type ScanLocalRepoResult,
  type SupportedStack,
  type IssueSeverity,
  type ScanIssue,
  type ArtifactScoreDetail,
} from './scanner.js';

export {
  auditLiveDomain,
  type AuditLiveDomainInput,
  type AuditLiveDomainOptions,
  type AuditLiveDomainResult,
  type AuditCheckBreakdown,
  type AuditCheckStatus,
  type BotProbeResult,
  type BotProbeVerdict,
  type ActionableFix,
} from './auditor.js';

export {
  generateDiscoveryPack,
  type GenerateDiscoveryPackInput,
  type GenerateDiscoveryPackResult,
  type DiscoveryStrategy,
  type PlatformId,
  type DiscoveryPageInput,
  type EcosystemLinkInput,
  type PlatformConfigFile,
  type PlatformConfigEntry,
} from './generator.js';

export {
  auditAeoReadiness,
  type AuditAeoReadinessInput,
  type AuditAeoReadinessResult,
  type AeoCheckDetail,
  type AeoIssue,
  type AeoIssueSeverity,
  type AeoFaqItem,
} from './aeo.js';
