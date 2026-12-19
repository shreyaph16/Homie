import { defineBackend } from '@aws-amplify/backend';
import { PolicyStatement } from 'aws-cdk-lib/aws-iam';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { storage } from './storage/resource';
import { catchMeUp } from './functions/catch-me-up/resource';

const backend = defineBackend({
  auth,
  data,
  storage,
  catchMeUp,
});

// Let the "Catch me up" function call Claude on Amazon Bedrock.
// Check these actions against the current Amazon Bedrock IAM docs when you deploy;
// narrow `resources` to the model ARNs you enable.
backend.catchMeUp.resources.lambda.addToRolePolicy(
  new PolicyStatement({
    actions: [
      'bedrock:InvokeModel',
      'bedrock:InvokeModelWithResponseStream',
      'bedrock-mantle:*',
    ],
    resources: ['*'],
  }),
);
