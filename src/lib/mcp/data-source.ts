import { ANATOMY_ORGANS } from "@/lib/anatomy/organs";
import {
  REFERENCE_DATASET_CATALOG,
  VERIFIED_NIPAH_PUBLICATIONS,
} from "@/lib/knowledge/nipah-catalog";
import type { McpToolContext } from "@/services/mcp-tools";
import type {
  ActivityLogRow,
  AggregateSurveillanceRow,
  DatasetMetadataRow,
  ProjectRow,
  PublicationRow,
  ReportMetricsRow,
  ResearchNoteRow,
  ResearchReportRow,
} from "@/types/database";

export interface McpWorkspaceSnapshot {
  authContext: McpToolContext;
  projects: ProjectRow[];
  publications: PublicationRow[];
  datasetMetadata: DatasetMetadataRow[];
  researchNotes: ResearchNoteRow[];
  surveillanceRecords: AggregateSurveillanceRow[];
  reportMetrics: ReportMetricsRow[];
  reports: ResearchReportRow[];
  activityLogs: ActivityLogRow[];
}

export interface McpAnatomyInfo {
  id: string;
  name: string;
  system: string;
  anatomicalPosition: string;
  biologicalFunction: string;
  educationalDescription: string;
  sourceUrls: string[];
}

export const METRIC_EDUCATION: Record<
  "auroc" | "recall" | "precision" | "f1",
  {
    name: string;
    plainExplanation: string;
    limitations: string;
  }
> = {
  auroc: {
    name: "AUROC (Area Under the Receiver Operating Characteristic Curve)",
    plainExplanation:
      "Measures how well a binary classifier separates positive from negative cases across all classification thresholds (0.50 indicates random chance; 1.00 indicates perfect rank separation).",
    limitations:
      "AUROC can appear optimistic on strongly imbalanced public-health datasets and does not indicate calibration or clinical usefulness by itself. A single AUROC value cannot reconstruct a true ROC curve without stored threshold coordinates.",
  },
  recall: {
    name: "Recall (Sensitivity / True Positive Rate)",
    plainExplanation:
      "Measures the fraction of actual positive observations that were correctly identified by the reported model or screening threshold.",
    limitations:
      "High recall alone does not account for false positives and varies strongly when case definitions or reporting thresholds change.",
  },
  precision: {
    name: "Precision (Positive Predictive Value)",
    plainExplanation:
      "Measures the fraction of positively flagged observations that were true positives in the evaluated sample.",
    limitations:
      "Precision depends directly on underlying prevalence in the test sample and is not invariant across populations with differing incidence.",
  },
  f1: {
    name: "F1 Score",
    plainExplanation:
      "The harmonic mean of Precision and Recall (2 * Precision * Recall / (Precision + Recall)), balancing missed detections against false alerts.",
    limitations:
      "Weights Precision and Recall equally and summarises only one threshold without distinguishing false-positive versus false-negative costs.",
  },
};

export function findAnatomyInfo(organQuery: string): McpAnatomyInfo[] {
  const q = organQuery.trim().toLowerCase();
  const matched = q
    ? ANATOMY_ORGANS.filter(
        (o) =>
          o.name.toLowerCase().includes(q) ||
          o.system.toLowerCase().includes(q) ||
          o.biologicalFunction.toLowerCase().includes(q) ||
          o.id.toLowerCase().includes(q),
      )
    : ANATOMY_ORGANS.slice(0, 6);

  return matched.slice(0, 8).map((o) => ({
    id: o.id,
    name: o.name,
    system: o.system,
    anatomicalPosition: o.anatomicalPosition,
    biologicalFunction: o.biologicalFunction,
    educationalDescription: o.educationalDescription,
    sourceUrls: o.sourceReferences.map((r) => r.url),
  }));
}

export function getPublicCatalogFallbackReferences() {
  return {
    publications: VERIFIED_NIPAH_PUBLICATIONS,
    datasets: REFERENCE_DATASET_CATALOG,
  };
}
