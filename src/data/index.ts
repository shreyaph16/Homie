import type { HomieBackend } from './types';
import { createLocalBackend } from './localBackend';
import { createAwsBackend } from './awsBackend';

/**
 * amplify_outputs.json is written by `npx ampx sandbox` (local) or by the
 * Amplify pipeline. If it is there, Homie talks to AWS;
 * if not, it runs in demo mode in the browser.
 */
const found = import.meta.glob('../../amplify_outputs.json', { eager: true, import: 'default' });
const outputs = Object.values(found)[0];

const forceDemo = new URLSearchParams(window.location.search).has('demo');

export const backend: HomieBackend = outputs && !forceDemo ? createAwsBackend(outputs) : createLocalBackend();

export * from './types';
