import { AnthropicBedrockMantle } from '@anthropic-ai/bedrock-sdk';
import { BetaFallbackState, betaRefusalFallbackMiddleware } from '@anthropic-ai/sdk';
import type { Schema } from '../../data/resource';

const MODEL_ID = process.env.MODEL_ID ?? 'anthropic.claude-opus-5-5';
const FALLBACK_MODEL_ID = process.env.FALLBACK_MODEL_ID ?? 'anthropic.claude-opus-4-8';

// Region comes from AWS_REGION (set by Lambda); credentials from the function's IAM role.
// If Claude declines a request, the middleware retries it once on the fallback model.
const client = new AnthropicBedrockMantle({
  middleware: [betaRefusalFallbackMiddleware([{ model: FALLBACK_MODEL_ID }])],
});

const SYSTEM = `You are Homie, a warm helper inside a hostel New Year's party-planning app.
You get a party name and a plain-text log of recent activity in its party room
(pinned notes, votes, chores, potluck dishes, RSVPs, photos).
Write a short catch-up for someone who has been away: at most 5 short bullet points,
most important first: decisions made, things that need their answer, chores still
unclaimed, and anything happening soon. Friendly and brief; no greeting or sign-off.
Use only facts from the log. If the log is empty, say nothing has changed yet.`;

export const handler: Schema['catchMeUp']['functionHandler'] = async (event) => {
  const { partyName, activity } = event.arguments;
  const log = activity.slice(0, 20000);

  const response = await client.beta.messages.create(
    {
      model: MODEL_ID,
      max_tokens: 2000,
      output_config: { effort: 'low' },
      system: SYSTEM,
      messages: [
        {
          role: 'user',
          content: `Party: ${partyName}\n\nRecent activity:\n${log}`,
        },
      ],
    },
    { fallbackState: new BetaFallbackState() },
  );

  if (response.stop_reason === 'refusal') {
    return 'Homie could not summarise this one. Have a look at the Corkboard instead.';
  }

  const text = response.content
    .flatMap((block) => (block.type === 'text' ? [block.text] : []))
    .join('\n')
    .trim();
  return text || 'Nothing new since you last looked.';
};
