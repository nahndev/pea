import { AnalysisSchema } from "@tomato/constants";
import type { AddOnManifest } from "@tomato/types";

export const LeaneoConverter = {
  SLOW_API: "slow-api",
  EXCEPTIONS: "exceptions",
  FRONTEND_PERFORMANCE: "frontend-performance",
  QUERIES: "queries",
} as const;

export type LeaneoConverter =
  (typeof LeaneoConverter)[keyof typeof LeaneoConverter];

export const LEANEO_MANIFEST: AddOnManifest = {
  id: "leaneo",
  version: "1.1.0",
  label: "Leaneo",
  description:
    "Upload Leaneo logs as they are; they are converted to the analysis format on upload.",
  converters: [
    {
      id: LeaneoConverter.SLOW_API,
      schemas: [AnalysisSchema.API, AnalysisSchema.QUERY],
      input: "slow_api.log",
      hint: "JSON Lines of slow_api.log (context.request, context.elapsedMilleSecond) or \"API performance log\" (context method, path, status, duration, response_bytes).",
    },
    {
      id: LeaneoConverter.EXCEPTIONS,
      schemas: [AnalysisSchema.BUG],
      input: "exceptions.log",
      hint: "Monolog JSON Lines with message, level_name, datetime and context.exception. Personal data is dropped.",
    },
    {
      id: LeaneoConverter.FRONTEND_PERFORMANCE,
      schemas: [AnalysisSchema.FRONTEND],
      input: "frontend_performance.log",
      hint: "Monolog JSON Lines with datetime and context.metric (route, status, duration, detail…). Session and user ids are dropped.",
    },
    {
      id: LeaneoConverter.QUERIES,
      schemas: [AnalysisSchema.N_PLUS_ONE],
      input: "queries.log",
      hint: "Monolog lines \"Potential N+1 query detected\" with context method, path and repeated_queries (or count and sql). Values in the SQL are replaced by ?, the user is dropped.",
    },
  ],
};
