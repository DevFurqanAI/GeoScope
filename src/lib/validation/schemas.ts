import { z } from "zod";
import { BUSINESS_CATEGORIES, LIVING_PRIORITIES, RADII } from "@/config/categories";

export const analyzeRequestSchema = z.object({
  latitude: z.number().gte(-90).lte(90),
  longitude: z.number().gte(-180).lte(180),
  name: z.string().trim().min(1).max(180),
  radiusMeters: z.union([
    z.literal(500),
    z.literal(1000),
    z.literal(2000),
    z.literal(3000),
    z.literal(5000),
  ]),
  purpose: z.enum(["living", "business", "property", "community"]),
  businessCategory: z.enum(Object.keys(BUSINESS_CATEGORIES) as [string, ...string[]]).nullable().optional(),
  priorities: z.array(z.enum(LIVING_PRIORITIES)).max(5).optional(),
  explain: z.boolean().optional(),
}).superRefine((value, ctx) => {
  if (value.purpose === "business" && !value.businessCategory) {
    ctx.addIssue({
      code: "custom",
      path: ["businessCategory"],
      message: "Choose a business category.",
    });
  }
});

export const geocodeRequestSchema = z.object({
  query: z.string().trim().min(2).max(160),
});

export const explanationSchema = z.object({
  summary: z.string().min(1).max(900),
  strengths: z.array(z.string().max(320)).max(5),
  limitations: z.array(z.string().max(320)).max(6),
  recommendations: z.array(z.string().max(320)).max(6),
  questionsToVerify: z.array(z.string().max(320)).max(6),
});

export const saveAssessmentSchema = z.object({
  locationName: z.string().trim().min(1).max(180),
  latitude: z.number().gte(-90).lte(90),
  longitude: z.number().gte(-180).lte(180),
  radiusMeters: z.number().int().refine((value) => (RADII as readonly number[]).includes(value)),
  purpose: z.enum(["living", "business", "property", "community"]),
  businessCategory: z.string().max(40).nullable(),
  analysisResult: z.record(z.string(), z.unknown()),
  sourceMetadata: z.array(z.record(z.string(), z.unknown())).max(12),
});

export const saveComparisonSchema = z.object({
  name: z.string().trim().min(1).max(180),
  firstAssessmentId: z.uuid(),
  secondAssessmentId: z.uuid(),
});

export const renameSchema = z.object({
  id: z.uuid(),
  name: z.string().trim().min(1).max(180),
});

export const saveLocationSchema = z.object({
  name: z.string().trim().min(1).max(180),
  latitude: z.number().gte(-90).lte(90),
  longitude: z.number().gte(-180).lte(180),
});

const categorySchema = z.enum(Object.keys(BUSINESS_CATEGORIES) as [string, ...string[]]);
const score = z.number().int().gte(1).lte(5);

export const businessSchema = z.object({
  name: z.string().trim().min(2).max(120),
  category: categorySchema,
  description: z.string().trim().max(1200).optional().default(""),
  latitude: z.number().gte(-90).lte(90),
  longitude: z.number().gte(-180).lte(180),
  address: z.string().trim().max(240).optional().default(""),
  phone: z.string().trim().max(40).optional().default(""),
  publicEmail: z.string().trim().max(120).optional().default(""),
  hours: z.string().trim().max(240).optional().default(""),
  offerings: z.string().trim().max(800).optional().default(""),
  photoUrls: z.array(z.string().url().max(400)).max(4).optional().default([]),
});

export const reviewSchema = z.object({
  businessId: z.uuid(),
  overall: score,
  pricing: score.nullable().optional(),
  availability: score.nullable().optional(),
  serviceQuality: score.nullable().optional(),
  accessibility: score.nullable().optional(),
  body: z.string().trim().max(1200).optional().default(""),
  missingItems: z.string().trim().max(400).optional().default(""),
});

export const reviewUpdateSchema = reviewSchema.omit({ businessId: true }).extend({ id: z.uuid() });

export const reviewReportSchema = z.object({
  reviewId: z.uuid(),
  reason: z.string().trim().min(4).max(500),
});

export const demandSchema = z.object({
  category: categorySchema,
  areaLabel: z.string().trim().min(2).max(160),
  description: z.string().trim().min(8).max(600),
  budgetMin: z.number().int().nonnegative().max(100000000).nullable().optional(),
  budgetMax: z.number().int().nonnegative().max(100000000).nullable().optional(),
});

export type AnalyzeRequest = z.infer<typeof analyzeRequestSchema>;
