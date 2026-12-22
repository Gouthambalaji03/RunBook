const { z } = require('zod');

const runbookSchema = z.object({
  title: z
    .string({ required_error: 'Title is required' })
    .trim()
    .min(3, 'Title must be at least 3 characters'),
  service: z
    .string({ required_error: 'Service is required' })
    .trim()
    .toLowerCase()
    .min(2, 'Service must be at least 2 characters'),
  severity: z.enum(['P1', 'P2', 'P3', 'P4'], {
    errorMap: (issue) => ({
      message:
        issue.code === 'invalid_type'
          ? 'Severity is required'
          : 'Severity must be P1, P2, P3, or P4',
    }),
  }),
  errorType: z
    .string({ required_error: 'Error type is required' })
    .trim()
    .min(2, 'Error type must be at least 2 characters'),
  content: z
    .string({ required_error: 'Markdown content is required' })
    .min(10, 'Content must be at least 10 characters'),
});

module.exports = {
  createRunbookSchema: runbookSchema,
  updateRunbookSchema: runbookSchema,
};
