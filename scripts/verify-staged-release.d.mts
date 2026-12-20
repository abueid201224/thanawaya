export interface VerifiedReleaseArtifacts {
  version: string;
  setupName: string;
  portableName: string;
  blockmapName: string;
  setupSize: number;
  portableSize: number;
  sha512: string;
}

export interface StagedFeedCheckResult {
  fromVersion: string;
  toVersion: string;
  feedUrl: string;
  downloadedBytes: number;
  sha512Verified: boolean;
}

export function parseLatestYml(content: string): {
  version?: string;
  path?: string;
  sha512?: string;
  releaseDate?: string;
  files: Array<{ url: string; sha512?: string; size?: number }>;
};

export function computeSha512Base64(filePath: string): string;

export function verifyReleaseArtifacts(dir: string, expectedVersion: string): VerifiedReleaseArtifacts;

export function runStagedFeedCheck(options: {
  v1Dir: string;
  v2Dir: string;
  fromVersion: string;
  toVersion: string;
}): Promise<StagedFeedCheckResult>;
