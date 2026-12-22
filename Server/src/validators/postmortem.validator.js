const { z } = require('zod');

const createPostmortemSchema = z.object({
  title: z
    .string({ required_error: 'Title is required' })
    .trim()
    .min(3, 'Title must be at least 3 characters'),
  incidentDate: z
    .string({ required_error: 'Incident date is required' })
    .min(1, 'Incident date is required')
    .refine((value) => !Number.isNaN(Date.parse(value)), {
      message: 'Incident date must be a valid date string',
    }),
  rootCause: z
    .string({ required_error: 'Root cause is required' })
    .trim()
    .min(5, 'Root cause must be at least 5 characters'),
  resolutionSummary: z
    .string({ required_error: 'Resolution summary is required' })
    .trim()
    .min(5, 'Resolution summary must be at least 5 characters'),
  actionItems: z
    .array(z.string().trim())
    .optional()
    .default([]),
  runbookId: z.string().trim().nullable().optional(),
});

module.exports = { createPostmortemSchema };
