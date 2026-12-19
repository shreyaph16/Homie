import { type ClientSchema, a, defineData } from '@aws-amplify/backend';
import { catchMeUp } from '../functions/catch-me-up/resource';

/**
 * One party room = one Party. Everything else hangs off partyId, so each
 * screen subscribes to "all X where partyId = this room" in real time.
 *
 * Access is open to guests (anyone with the app), which is fine for a
 * hackathon demo. Before real launch, tighten this (see README).
 */
const schema = a
  .schema({
    Party: a
      .model({
        code: a.string().required(),
        name: a.string().required(),
        hostName: a.string(),
        place: a.string(),
      })
      .secondaryIndexes((index) => [index('code')]),

    Member: a
      .model({
        partyId: a.id().required(),
        name: a.string().required(),
        color: a.string().required(),
        lanternLit: a.boolean(),
      })
      .secondaryIndexes((index) => [index('partyId')]),

    Note: a
      .model({
        partyId: a.id().required(),
        authorName: a.string().required(),
        authorColor: a.string(),
        text: a.string().required(),
        pinned: a.boolean(),
        seenBy: a.string().array(),
      })
      .secondaryIndexes((index) => [index('partyId')]),

    Poll: a
      .model({
        partyId: a.id().required(),
        question: a.string().required(),
        options: a.string().array().required(),
        createdBy: a.string(),
      })
      .secondaryIndexes((index) => [index('partyId')]),

    Vote: a
      .model({
        partyId: a.id().required(),
        pollId: a.id().required(),
        memberId: a.id().required(),
        optionIndex: a.integer().required(),
      })
      .secondaryIndexes((index) => [index('partyId')]),

    Chore: a
      .model({
        partyId: a.id().required(),
        title: a.string().required(),
        assigneeId: a.id(),
      })
      .secondaryIndexes((index) => [index('partyId')]),

    Dish: a
      .model({
        partyId: a.id().required(),
        memberId: a.id().required(),
        memberName: a.string().required(),
        memberColor: a.string(),
        dish: a.string().required(),
        category: a.string().required(),
      })
      .secondaryIndexes((index) => [index('partyId')]),

    Photo: a
      .model({
        partyId: a.id().required(),
        memberId: a.id(),
        memberName: a.string().required(),
        memberColor: a.string(),
        path: a.string().required(),
        caption: a.string(),
      })
      .secondaryIndexes((index) => [index('partyId')]),

    catchMeUp: a
      .query()
      .arguments({
        partyName: a.string().required(),
        activity: a.string().required(),
      })
      .returns(a.string())
      .handler(a.handler.function(catchMeUp))
      .authorization((allow) => [allow.guest(), allow.authenticated()]),
  })
  .authorization((allow) => [allow.guest(), allow.authenticated()]);

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'identityPool',
  },
});
