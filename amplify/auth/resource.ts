import { defineAuth } from '@aws-amplify/backend';

/**
 * Hostellers join a party with just a room code, a name and a door tag, so the
 * app talks to AWS as a guest (Cognito identity pool, unauthenticated role).
 * Email sign-in is defined too, for hosts who want an account later.
 */
export const auth = defineAuth({
  loginWith: {
    email: true,
  },
});
