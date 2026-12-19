import { defineFunction } from '@aws-amplify/backend';

/** "Catch me up": summarises what changed in a party room, using Claude on Amazon Bedrock. */
export const catchMeUp = defineFunction({
  name: 'catch-me-up',
  entry: './handler.ts',
  timeoutSeconds: 60,
  memoryMB: 512,
  environment: {
    // Claude in Amazon Bedrock model IDs carry the `anthropic.` prefix.
    MODEL_ID: 'anthropic.claude-opus-5-5',
    FALLBACK_MODEL_ID: 'anthropic.claude-opus-4-8',
  },
});
