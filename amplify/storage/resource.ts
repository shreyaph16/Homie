import { defineStorage } from '@aws-amplify/backend';

/** Memory jar photos: party-photos/<partyId>/<file>. */
export const storage = defineStorage({
  name: 'homiePhotos',
  access: (allow) => ({
    'party-photos/*': [
      allow.guest.to(['read', 'write']),
      allow.authenticated.to(['read', 'write', 'delete']),
    ],
  }),
});
