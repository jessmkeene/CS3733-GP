# How to Add Lambda Functions from AWS Website to CDK

This guide shows you how to implement Lambda functions in your CDK project.

## Quick Start

### 1. Create a Lambda Function Directory

Create a new directory for your Lambda function:
```
lib/
  └── lambda-functions/
      └── your-function-name/
          ├── index.mjs (or handler.mjs)
          └── package.json (if you need dependencies)
```

### 2. Write Your Lambda Handler

Create `index.mjs` with your handler function:

```javascript
export const handler = async (event) => {
  // Your code here
  return {
    statusCode: 200,
    body: JSON.stringify({ message: 'Hello!' }),
  };
};
```

### 3. Add Lambda to CDK Stack

In `lib/shopcomp-backend-stack.ts`, add:

```typescript
const myLambda = new lambdaNodejs.NodejsFunction(this, 'MyLambda', {
  runtime: lambda.Runtime.NODEJS_22_X,
  handler: 'handler', // Name of exported function
  entry: path.join(__dirname, 'lambda-functions', 'your-function-name', 'index.mjs'),
  timeout: Duration.seconds(30),
});
```

### 4. (Optional) Connect to API Gateway

```typescript
const api = new apigw.RestApi(this, 'MyApi');
const resource = api.root.addResource('my-endpoint');
resource.addMethod('POST', new apigw.LambdaIntegration(myLambda));
```

## Converting Existing AWS Lambda Functions

If you have Lambda functions already created in the AWS Console:

1. **Download the code** from AWS Lambda console
2. **Copy the handler code** to your `lib/lambda-functions/your-function-name/` directory
3. **Update the stack** to reference the new Lambda function
4. **Deploy** with `cdk deploy`

## Adding Dependencies

If your Lambda needs npm packages:

1. Create `package.json` in your Lambda function directory
2. Add dependencies to the `bundling.nodeModules` array in CDK:

```typescript
const myLambda = new lambdaNodejs.NodejsFunction(this, 'MyLambda', {
  // ... other config
  bundling: {
    nodeModules: ['axios', 'lodash'], // Add your packages here
  },
});
```

## VPC Access (for Database Connections)

If your Lambda needs to access RDS or other VPC resources:

```typescript
import * as ec2 from 'aws-cdk-lib/aws-ec2';

const vpc = ec2.Vpc.fromVpcAttributes(this, 'VPC', {
  vpcId: 'vpc-xxxxx',
  availabilityZones: ['us-east-1a', 'us-east-1b', 'us-east-1c'],
  privateSubnetIds: ['subnet-xxx', 'subnet-yyy', 'subnet-zzz'],
});

const securityGroup = ec2.SecurityGroup.fromSecurityGroupId(this, 'SG', 'sg-xxxxx');

const myLambda = new lambdaNodejs.NodejsFunction(this, 'MyLambda', {
  // ... other config
  vpc: vpc,
  securityGroups: [securityGroup],
});
```

## Examples

See the example Lambda functions in:
- `lib/lambda-functions/example1/` - Simple Lambda
- `lib/lambda-functions/example2/` - Lambda with dependencies

## Deployment

```bash
# Build the project
npm run build

# Deploy to AWS
cdk deploy

# View outputs (API endpoints, etc.)
cdk deploy --outputs-file outputs.json
```

