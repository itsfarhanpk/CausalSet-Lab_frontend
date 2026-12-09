import type { components, paths } from "@/lib/openapi";

type JsonBody<T> = T extends { content: { "application/json": infer Body } }
  ? Body
  : never;
type RequestBody<T> = T extends { requestBody: { content: { "application/json": infer Body } } }
  ? Body
  : never;
type SuccessBody<T> = T extends { responses: { 200: infer Response } }
  ? JsonBody<Response>
  : never;

type ApiOperations = {
  simulation: paths["/api/v1/simulation"]["post"];
  "causal-graph": paths["/api/v1/causal-graph"]["post"];
  "dimension-estimation": paths["/api/v1/dimension-estimation"]["post"];
  "longest-chains": paths["/api/v1/longest-chains"]["post"];
  "geodesic-thickness": paths["/api/v1/geodesic-thickness"]["post"];
  "monte-carlo": paths["/api/v1/monte-carlo"]["post"];
  "scaling-analysis": paths["/api/v1/scaling-analysis"]["post"];
};

export type Point = components["schemas"]["PointResponse"];
export type DimensionEstimate = components["schemas"]["DimensionEstimateResponse"];
export type SimulationResult = components["schemas"]["SimulationResponse"];
export type CausalGraphResult = components["schemas"]["CausalGraphResponse"];
export type DimensionResult = components["schemas"]["DimensionResponse"];
export type ChainResult = components["schemas"]["LongestChainsResponse"];
export type MonteCarloResult = components["schemas"]["MonteCarloResponse"];
export type ThicknessResult = components["schemas"]["ThicknessResponse"];
export type ScalingResult = components["schemas"]["ScalingResponse"];

export type ApiPath = keyof ApiOperations;
export type ApiRequestPayload<P extends ApiPath = ApiPath> = RequestBody<ApiOperations[P]>;
export type ApiResponse<P extends ApiPath = ApiPath> = SuccessBody<ApiOperations[P]>;
