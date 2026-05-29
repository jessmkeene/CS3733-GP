import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as apigw from "aws-cdk-lib/aws-apigateway";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as lambdaNodejs from 'aws-cdk-lib/aws-lambda-nodejs';
import * as path from 'node:path';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import { Duration } from 'aws-cdk-lib';

export class ShopcompBackendStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const vpc = ec2.Vpc.fromVpcAttributes(this, 'VPC', {
      vpcId: 'vpc-0e8a60fabd7ff99e3',
      availabilityZones: ['us-east-1a', 'us-east-1b', 'us-east-1c'],
      privateSubnetIds: ['subnet-0f211cd345764848d', 'subnet-0c127359d36bde798', 'subnet-0a79aaf640956b8bc'],
    });

    const securityGroup = ec2.SecurityGroup.fromSecurityGroupId(this, 'SG', 'sg-0410274b52f6a5858', {
      mutable: false
    });

    // Create API Gateway
    const api_endpoint = new apigw.RestApi(this, `shopcompapi`, {
      restApiName: `ShopcompAPI`,
      defaultCorsPreflightOptions: {
        allowOrigins: apigw.Cors.ALL_ORIGINS,
        allowMethods: apigw.Cors.ALL_METHODS,
        allowCredentials: true,
      },
    });

    // https://github.com/aws/aws-cdk/blob/main/packages/aws-cdk-lib/aws-apigateway/README.md
    const integration_parameters = {
      proxy: false,
      passthroughBehavior: apigw.PassthroughBehavior.WHEN_NO_MATCH,

      integrationResponses: [
        {
          // Successful response from the Lambda function, no filter defined
          statusCode: '200',
          responseTemplates: {
            'application/json': '$input.json(\'$\')',
          },
          responseParameters: {
            'method.response.header.Content-Type': "'application/json'",
            'method.response.header.Access-Control-Allow-Origin': "'*'",
            'method.response.header.Access-Control-Allow-Credentials': "'true'"
          },
        },
        {
          // For errors, we check if the error message is not empty, get the error data
          selectionPattern: '(\n|.)+',
          statusCode: "400",
          responseTemplates: {
            'application/json': JSON.stringify({ state: 'error', message: "$util.escapeJavaScript($input.path('$.errorMessage'))" })
          },
          responseParameters: {
            'method.response.header.Content-Type': "'application/json'",
            'method.response.header.Access-Control-Allow-Origin': "'*'",
            'method.response.header.Access-Control-Allow-Credentials': "'true'"
          },
        }
      ]
    };

    const response_parameters = {
      methodResponses: [
        {
          // Successful response from the integration
          statusCode: '200',
          // Define what parameters are allowed or not
          responseParameters: {
            'method.response.header.Content-Type': true,
            'method.response.header.Access-Control-Allow-Origin': true,
            'method.response.header.Access-Control-Allow-Credentials': true
          },
        },
        {
          // Same thing for the error responses
          statusCode: '400',
          responseParameters: {
            'method.response.header.Content-Type': true,
            'method.response.header.Access-Control-Allow-Origin': true,
            'method.response.header.Access-Control-Allow-Credentials': true
          },
        }
      ]
    };

    // RegisterAccount Lambda Function
    const registerAccount_fn = new lambdaNodejs.NodejsFunction(this, 'RegisterAccountFunction', {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'handler',
      entry: path.join(__dirname, 'RegisterAccount', 'index.mjs'),
      vpc: vpc,
      securityGroups: [securityGroup],
      timeout: Duration.seconds(30),
    });

    const registerAccountResource = api_endpoint.root.addResource('register-account');
    registerAccountResource.addMethod('POST', new apigw.LambdaIntegration(registerAccount_fn, integration_parameters), response_parameters);

    // LoginToAccount Lambda Function
    // Note: Create index.mjs or handler.mjs in lib/LoginToAccount/ to enable this function
    // const loginToAccount_fn = new lambdaNodejs.NodejsFunction(this, 'LoginToAccountFunction', {
    //   runtime: lambda.Runtime.NODEJS_22_X,
    //   handler: 'handler',
    //   entry: path.join(__dirname, 'LoginToAccount', 'index.mjs'),
    //   vpc: vpc,
    //   securityGroups: [securityGroup],
    //   timeout: Duration.seconds(30),
    // });

    // const loginToAccountResource = api_endpoint.root.addResource('login-to-account');
    // loginToAccountResource.addMethod('POST', new apigw.LambdaIntegration(loginToAccount_fn, integration_parameters), response_parameters);

    // AddItemToList Lambda Function
    // Note: Create index.mjs or handler.mjs in lib/additemtolist/ to enable this function
    const addItemToList_fn = new lambdaNodejs.NodejsFunction(this, 'AddItemToListFunction', {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'handler',
      entry: path.join(__dirname, 'additemtolist', 'index.mjs'),
      vpc: vpc,
      securityGroups: [securityGroup],
      timeout: Duration.seconds(30),
    });

    const addItemToListResource = api_endpoint.root.addResource('add-item-to-list');
    addItemToListResource.addMethod('POST', new apigw.LambdaIntegration(addItemToList_fn, integration_parameters), response_parameters);

    // CreateList Lambda Function
    // Note: Create index.mjs or handler.mjs in lib/createlist/ to enable this function
    const createList_fn = new lambdaNodejs.NodejsFunction(this, 'CreateListFunction', {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'handler',
      entry: path.join(__dirname, 'createlist', 'index.mjs'),
      vpc: vpc,
      securityGroups: [securityGroup],
      timeout: Duration.seconds(30),
    });

    const createListResource = api_endpoint.root.addResource('create-list');
    createListResource.addMethod('POST', new apigw.LambdaIntegration(createList_fn, integration_parameters), response_parameters);

    // CreateReceipt Lambda Function
    // Note: Create index.mjs or handler.mjs in lib/createrecipt/ to enable this function
    const createReceipt_fn = new lambdaNodejs.NodejsFunction(this, 'CreateReceiptFunction', {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'handler',
      entry: path.join(__dirname, 'createrecipt', 'index.mjs'),
      vpc: vpc,
      securityGroups: [securityGroup],
      timeout: Duration.seconds(30),
    });

    const createReceiptResource = api_endpoint.root.addResource('create-receipt');
    createReceiptResource.addMethod('POST', new apigw.LambdaIntegration(createReceipt_fn, integration_parameters), response_parameters);

    // CreateStore Lambda Function
    // Note: Create index.mjs or handler.mjs in lib/createStore/ to enable this function
    const createStore_fn = new lambdaNodejs.NodejsFunction(this, 'CreateStoreFunction', {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'handler',
      entry: path.join(__dirname, 'createStore', 'index.mjs'),
      vpc: vpc,
      securityGroups: [securityGroup],
      timeout: Duration.seconds(30),
    });

    const createStoreResource = api_endpoint.root.addResource('create-store');
    createStoreResource.addMethod('POST', new apigw.LambdaIntegration(createStore_fn, integration_parameters), response_parameters);

    // CreateStoreChain Lambda Function
    // Note: Create index.mjs or handler.mjs in lib/createStoreChain/ to enable this function
    const createStoreChain_fn = new lambdaNodejs.NodejsFunction(this, 'CreateStoreChainFunction', {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'handler',
      entry: path.join(__dirname, 'createStoreChain', 'index.mjs'),
      vpc: vpc,
      securityGroups: [securityGroup],
      timeout: Duration.seconds(30),
    });

    const createStoreChainResource = api_endpoint.root.addResource('create-store-chain');
    createStoreChainResource.addMethod('POST', new apigw.LambdaIntegration(createStoreChain_fn, integration_parameters), response_parameters);

    // ViewDashboard Lambda Function
    // Note: Create index.mjs or handler.mjs in lib/viewdashboard/ to enable this function
    const viewDashboard_fn = new lambdaNodejs.NodejsFunction(this, 'ViewDashboardFunction', {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'handler',
      entry: path.join(__dirname, 'viewdashboard', 'index.mjs'),
      vpc: vpc,
      securityGroups: [securityGroup],
      timeout: Duration.seconds(30),
    });

    const viewDashboardResource = api_endpoint.root.addResource('view-dashboard');
    viewDashboardResource.addMethod('GET', new apigw.LambdaIntegration(viewDashboard_fn, integration_parameters), response_parameters);

    // Add stack output for the API Gateway endpoint
    new cdk.CfnOutput(this, 'shopcompapiEndpoint', {
      value: api_endpoint.url,
      description: 'Shopcomp API Gateway endpoint URL',
      exportName: 'shopcompapiEndpoint',
    });
  }
}
