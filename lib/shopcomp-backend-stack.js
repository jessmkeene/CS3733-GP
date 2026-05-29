"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.ShopcompBackendStack = void 0;
const cdk = __importStar(require("aws-cdk-lib"));
const apigw = __importStar(require("aws-cdk-lib/aws-apigateway"));
const lambda = __importStar(require("aws-cdk-lib/aws-lambda"));
const lambdaNodejs = __importStar(require("aws-cdk-lib/aws-lambda-nodejs"));
const path = __importStar(require("node:path"));
const ec2 = __importStar(require("aws-cdk-lib/aws-ec2"));
const aws_cdk_lib_1 = require("aws-cdk-lib");
class ShopcompBackendStack extends cdk.Stack {
    constructor(scope, id, props) {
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
            timeout: aws_cdk_lib_1.Duration.seconds(30),
        });
        const registerAccountResource = api_endpoint.root.addResource('register-account');
        registerAccountResource.addMethod('POST', new apigw.LambdaIntegration(registerAccount_fn, integration_parameters), response_parameters);
        // LoginToAccount Lambda Function
        // Note: Create index.mjs or handler.mjs in lib/LoginToAccount/ to enable this function
        const loginToAccount_fn = new lambdaNodejs.NodejsFunction(this, 'LoginToAccountFunction', {
            runtime: lambda.Runtime.NODEJS_22_X,
            handler: 'handler',
            entry: path.join(__dirname, 'LoginToAccount', 'index.mjs'),
            vpc: vpc,
            securityGroups: [securityGroup],
            timeout: aws_cdk_lib_1.Duration.seconds(30),
        });
        const loginToAccountResource = api_endpoint.root.addResource('login-to-account');
        loginToAccountResource.addMethod('POST', new apigw.LambdaIntegration(loginToAccount_fn, integration_parameters), response_parameters);
        // AddItemToList Lambda Function
        // Note: Create index.mjs or handler.mjs in lib/additemtolist/ to enable this function
        const addItemToList_fn = new lambdaNodejs.NodejsFunction(this, 'AddItemToListFunction', {
            runtime: lambda.Runtime.NODEJS_22_X,
            handler: 'handler',
            entry: path.join(__dirname, 'additemtolist', 'index.mjs'),
            vpc: vpc,
            securityGroups: [securityGroup],
            timeout: aws_cdk_lib_1.Duration.seconds(30),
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
            timeout: aws_cdk_lib_1.Duration.seconds(30),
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
            timeout: aws_cdk_lib_1.Duration.seconds(30),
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
            timeout: aws_cdk_lib_1.Duration.seconds(30),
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
            timeout: aws_cdk_lib_1.Duration.seconds(30),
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
            timeout: aws_cdk_lib_1.Duration.seconds(30),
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
exports.ShopcompBackendStack = ShopcompBackendStack;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoic2hvcGNvbXAtYmFja2VuZC1zdGFjay5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbInNob3Bjb21wLWJhY2tlbmQtc3RhY2sudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUEsaURBQW1DO0FBRW5DLGtFQUFvRDtBQUNwRCwrREFBaUQ7QUFDakQsNEVBQThEO0FBQzlELGdEQUFrQztBQUNsQyx5REFBMkM7QUFDM0MsNkNBQXVDO0FBRXZDLE1BQWEsb0JBQXFCLFNBQVEsR0FBRyxDQUFDLEtBQUs7SUFDakQsWUFBWSxLQUFnQixFQUFFLEVBQVUsRUFBRSxLQUFzQjtRQUM5RCxLQUFLLENBQUMsS0FBSyxFQUFFLEVBQUUsRUFBRSxLQUFLLENBQUMsQ0FBQztRQUV4QixNQUFNLEdBQUcsR0FBRyxHQUFHLENBQUMsR0FBRyxDQUFDLGlCQUFpQixDQUFDLElBQUksRUFBRSxLQUFLLEVBQUU7WUFDakQsS0FBSyxFQUFFLHVCQUF1QjtZQUM5QixpQkFBaUIsRUFBRSxDQUFDLFlBQVksRUFBRSxZQUFZLEVBQUUsWUFBWSxDQUFDO1lBQzdELGdCQUFnQixFQUFFLENBQUMsMEJBQTBCLEVBQUUsMEJBQTBCLEVBQUUsMEJBQTBCLENBQUM7U0FDdkcsQ0FBQyxDQUFDO1FBRUgsTUFBTSxhQUFhLEdBQUcsR0FBRyxDQUFDLGFBQWEsQ0FBQyxtQkFBbUIsQ0FBQyxJQUFJLEVBQUUsSUFBSSxFQUFFLHNCQUFzQixFQUFFO1lBQzlGLE9BQU8sRUFBRSxLQUFLO1NBQ2YsQ0FBQyxDQUFDO1FBRUgscUJBQXFCO1FBQ3JCLE1BQU0sWUFBWSxHQUFHLElBQUksS0FBSyxDQUFDLE9BQU8sQ0FBQyxJQUFJLEVBQUUsYUFBYSxFQUFFO1lBQzFELFdBQVcsRUFBRSxhQUFhO1lBQzFCLDJCQUEyQixFQUFFO2dCQUMzQixZQUFZLEVBQUUsS0FBSyxDQUFDLElBQUksQ0FBQyxXQUFXO2dCQUNwQyxZQUFZLEVBQUUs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d3MtY2RrLWxpYic7XG5pbXBvcnQgeyBDb25zdHJ1Y3QgfSBmcm9tICdjb25zdHJ1Y3RzJztcbmltcG9ydCAqIGFzIGFwaWd3IGZyb20gXCJhd3MtY2RrLWxpYi9hd3MtYXBpZ2F0ZXdheVwiO1xuaW1wb3J0ICogYXMgbGFtYmRhIGZyb20gXCJhd3MtY2RrLWxpYi9hd3MtbGFtYmRhXCI7XG5pbXBvcnQgKiBhcyBsYW1iZGFOb2RlanMgZnJvbSAnYXdzLWNkay1saWIvYXdzLWxhbWJkYS1ub2RlanMnO1xuaW1wb3J0ICogYXMgcGF0aCBmcm9tICdub2RlOnBhdGgnO1xuaW1wb3J0ICogYXMgZWMyIGZyb20gJ2F3cy1jZGstbGliL2F3cy1lYzInO1xuaW1wb3J0IHsgRHVyYXRpb24gfSBmcm9tICdhd3MtY2RrLWxpYic7XG5cbmV4cG9ydCBjbGFzcyBTaG9wY29tcEJhY2tlbmRTdGFjayBleHRlbmRzIGNkay5TdGFjayB7XG4gIGNvbnN0cnVjdG9yKHNjb3BlOiBDb25zdHJ1Y3QsIGlkOiBzdHJpbmcsIHByb3BzPzogY2RrLlN0YWNrUHJvcHMpIHtcbiAgICBzdXBlcihzY29wZSwgaWQsIHByb3BzKTtcblxuICAgIGNvbnN0IHZwYyA9IGVjMi5WcGMuZnJvbVZwY0F0dHJpYnV0ZXModGhpcywgJ1ZQQycsIHtcbiAgICAgIHZwY0lkOiAndnBjLTBlOGE2MGZhYmQ3ZmY5OWUzJyxcbiAgICAgIGF2YWlsYWJpbGl0eVpvbmVzOiBbJ3VzLWVhc3QtMWEnLCAndXMtZWFzdC0xYicsICd1cy1lYXN0LTFjJ10sXG4gICAgICBwcml2YXRlU3VibmV0SWRzOiBbJ3N1Ym5ldC0wZjIxMWNkMzQ1NzY0ODQ4ZCcsICdzdWJuZXQtMGMxMjczNTlkMzZiZGU3OTgnLCAnc3VibmV0LTBhNzlhYWY2NDA5NTZiOGJjJ10sXG4gICAgfSk7XG5cbiAgICBjb25zdCBzZWN1cml0eUdyb3VwID0gZWMyLlNlY3VyaXR5R3JvdXAuZnJvbVNlY3VyaXR5R3JvdXBJZCh0aGlzLCAnU0cnLCAnc2ctMDQxMDI3NGI1MmY2YTU4NTgnLCB7XG4gICAgICBtdXRhYmxlOiBmYWxzZVxuICAgIH0pO1xuXG4gICAgLy8gQ3JlYXRlIEFQSSBHYXRld2F5XG4gICAgY29uc3QgYXBpX2VuZHBvaW50ID0gbmV3IGFwaWd3LlJlc3RBcGkodGhpcywgYHNob3Bjb21wYXBpYCwge1xuICAgICAgcmVzdEFwaU5hbWU6IGBTaG9wY29tcEFQSWAsXG4gICAgICBkZWZhdWx0Q29yc1ByZWZsaWdodE9wdGlvbnM6IHtcbiAgICAgICAgYWxsb3dPcmlnaW5zOiBhcGlndy5Db3JzLkFMTF9PUklHSU5TLFxuICAgICAgICBhbGxvd01ldGhvZHM6IGFwaWd3LkNvcnMuQUxMX01FVEhPRFMsXG4gICAgICAgIGFsbG93Q3JlZGVudGlhbHM6IHRydWUsXG4gICAgICB9LFxuICAgIH0pO1xuXG4gICAgLy8gaHR0cHM6Ly9naXRodWIuY29tL2F3cy9hd3MtY2RrL2Jsb2IvbWFpbi9wYWNrYWdlcy9hd3MtY2RrLWxpYi9hd3MtYXBpZ2F0ZXdheS9SRUFETUUubWRcbiAgICBjb25zdCBpbnRlZ3JhdGlvbl9wYXJhbWV0ZXJzID0ge1xuICAgICAgcHJveHk6IGZhbHNlLFxuICAgICAgcGFzc3Rocm91Z2hCZWhhdmlvcjogYXBpZ3cuUGFzc3Rocm91Z2hCZWhhdmlvci5XSEVOX05PX01BVENILFxuXG4gICAgICBpbnRlZ3JhdGlvblJlc3BvbnNlczogW1xuICAgICAgICB7XG4gICAgICAgICAgLy8gU3VjY2Vzc2Z1bCByZXNwb25zZSBmcm9tIHRoZSBMYW1iZGEgZnVuY3Rpb24sIG5vIGZpbHRlciBkZWZpbmVkXG4gICAgICAgICAgc3RhdHVzQ29kZTogJzIwMCcsXG4gICAgICAgICAgcmVzcG9uc2VUZW1wbGF0ZXM6IHtcbiAgICAgICAgICAgICdhcHBsaWNhdGlvbi9qc29uJzogJyRpbnB1dC5qc29uKFxcJyRcXCcpJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHJlc3BvbnNlUGFyYW1ldGVyczoge1xuICAgICAgICAgICAgJ21ldGhvZC5yZXNwb25zZS5oZWFkZXIuQ29udGVudC1UeXBlJzogXCInYXBwbGljYXRpb24vanNvbidcIixcbiAgICAgICAgICAgICdtZXRob2QucmVzcG9uc2UuaGVhZGVyLkFjY2Vzcy1Db250cm9sLUFsbG93LU9yaWdpbic6IFwiJyonXCIsXG4gICAgICAgICAgICAnbWV0aG9kLnJlc3BvbnNlLmhlYWRlci5BY2Nlc3MtQ29udHJvbC1BbGxvdy1DcmVkZW50aWFscyc6IFwiJ3RydWUnXCJcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgLy8gRm9yIGVycm9ycywgd2UgY2hlY2sgaWYgdGhlIGVycm9yIG1lc3NhZ2UgaXMgbm90IGVtcHR5LCBnZXQgdGhlIGVycm9yIGRhdGFcbiAgICAgICAgICBzZWxlY3Rpb25QYXR0ZXJuOiAnKFxcbnwuKSsnLFxuICAgICAgICAgIHN0YXR1c0NvZGU6IFwiNDAwXCIsXG4gICAgICAgICAgcmVzcG9uc2VUZW1wbGF0ZXM6IHtcbiAgICAgICAgICAgICdhcHBsaWNhdGlvbi9qc29uJzogSlNPTi5zdHJpbmdpZnkoeyBzdGF0ZTogJ2Vycm9yJywgbWVzc2FnZTogXCIkdXRpbC5lc2NhcGVKYXZhU2NyaXB0KCRpbnB1dC5wYXRoKCckLmVycm9yTWVzc2FnZScpKVwiIH0pXG4gICAgICAgICAgfSxcbiAgICAgICAgICByZXNwb25zZVBhcmFtZXRlcnM6IHtcbiAgICAgICAgICAgICdtZXRob2QucmVzcG9uc2UuaGVhZGVyLkNvbnRlbnQtVHlwZSc6IFwiJ2FwcGxpY2F0aW9uL2pzb24nXCIsXG4gICAgICAgICAgICAnbWV0aG9kLnJlc3BvbnNlLmhlYWRlci5BY2Nlc3MtQ29udHJvbC1BbGxvdy1PcmlnaW4nOiBcIicqJ1wiLFxuICAgICAgICAgICAgJ21ldGhvZC5yZXNwb25zZS5oZWFkZXIuQWNjZXNzLUNvbnRyb2wtQWxsb3ctQ3JlZGVudGlhbHMnOiBcIid0cnVlJ1wiXG4gICAgICAgICAgfSxcbiAgICAgICAgfVxuICAgICAgXVxuICAgIH07XG5cbiAgICBjb25zdCByZXNwb25zZV9wYXJhbWV0ZXJzID0ge1xuICAgICAgbWV0aG9kUmVzcG9uc2VzOiBbXG4gICAgICAgIHtcbiAgICAgICAgICAvLyBTdWNjZXNzZnVsIHJlc3BvbnNlIGZyb20gdGhlIGludGVncmF0aW9uXG4gICAgICAgICAgc3RhdHVzQ29kZTogJzIwMCcsXG4gICAgICAgICAgLy8gRGVmaW5lIHdoYXQgcGFyYW1ldGVycyBhcmUgYWxsb3dlZCBvciBub3RcbiAgICAgICAgICByZXNwb25zZVBhcmFtZXRlcnM6IHtcbiAgICAgICAgICAgICdtZXRob2QucmVzcG9uc2UuaGVhZGVyLkNvbnRlbnQtVHlwZSc6IHRydWUsXG4gICAgICAgICAgICAnbWV0aG9kLnJlc3BvbnNlLmhlYWRlci5BY2Nlc3MtQ29udHJvbC1BbGxvdy1PcmlnaW4nOiB0cnVlLFxuICAgICAgICAgICAgJ21ldGhvZC5yZXNwb25zZS5oZWFkZXIuQWNjZXNzLUNvbnRyb2wtQWxsb3ctQ3JlZGVudGlhbHMnOiB0cnVlXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIC8vIFNhbWUgdGhpbmcgZm9yIHRoZSBlcnJvciByZXNwb25zZXNcbiAgICAgICAgICBzdGF0dXNDb2RlOiAnNDAwJyxcbiAgICAgICAgICByZXNwb25zZVBhcmFtZXRlcnM6IHtcbiAgICAgICAgICAgICdtZXRob2QucmVzcG9uc2UuaGVhZGVyLkNvbnRlbnQtVHlwZSc6IHRydWUsXG4gICAgICAgICAgICAnbWV0aG9kLnJlc3BvbnNlLmhlYWRlci5BY2Nlc3MtQ29udHJvbC1BbGxvdy1PcmlnaW4nOiB0cnVlLFxuICAgICAgICAgICAgJ21ldGhvZC5yZXNwb25zZS5oZWFkZXIuQWNjZXNzLUNvbnRyb2wtQWxsb3ctQ3JlZGVudGlhbHMnOiB0cnVlXG4gICAgICAgICAgfSxcbiAgICAgICAgfVxuICAgICAgXVxuICAgIH07XG5cbiAgICAvLyBSZWdpc3RlckFjY291bnQgTGFtYmRhIEZ1bmN0aW9uXG4gICAgY29uc3QgcmVnaXN0ZXJBY2NvdW50X2ZuID0gbmV3IGxhbWJkYU5vZGVqcy5Ob2RlanNGdW5jdGlvbih0aGlzLCAnUmVnaXN0ZXJBY2NvdW50RnVuY3Rpb24nLCB7XG4gICAgICBydW50aW1lOiBsYW1iZGEuUnVudGltZS5OT0RFSlNfMjJfWCxcbiAgICAgIGhhbmRsZXI6ICdoYW5kbGVyJyxcbiAgICAgIGVudHJ5OiBwYXRoLmpvaW4oX19kaXJuYW1lLCAnUmVnaXN0ZXJBY2NvdW50JywgJ2luZGV4Lm1qcycpLFxuICAgICAgdnBjOiB2cGMsXG4gICAgICBzZWN1cml0eUdyb3VwczogW3NlY3VyaXR5R3JvdXBdLFxuICAgICAgdGltZW91dDogRHVyYXRpb24uc2Vjb25kcygzMCksXG4gICAgfSk7XG5cbiAgICBjb25zdCByZWdpc3RlckFjY291bnRSZXNvdXJjZSA9IGFwaV9lbmRwb2ludC5yb290LmFkZFJlc291cmNlKCdyZWdpc3Rlci1hY2NvdW50Jyk7XG4gICAgcmVnaXN0ZXJBY2NvdW50UmVzb3VyY2UuYWRkTWV0aG9kKCdQT1NUJywgbmV3IGFwaWd3LkxhbWJkYUludGVncmF0aW9uKHJlZ2lzdGVyQWNjb3VudF9mbiwgaW50ZWdyYXRpb25fcGFyYW1ldGVycyksIHJlc3BvbnNlX3BhcmFtZXRlcnMpO1xuXG4gICAgLy8gTG9naW5Ub0FjY291bnQgTGFtYmRhIEZ1bmN0aW9uXG4gICAgLy8gTm90ZTogQ3JlYXRlIGluZGV4Lm1qcyBvciBoYW5kbGVyLm1qcyBpbiBsaWIvTG9naW5Ub0FjY291bnQvIHRvIGVuYWJsZSB0aGlzIGZ1bmN0aW9uXG4gICAgY29uc3QgbG9naW5Ub0FjY291bnRfZm4gPSBuZXcgbGFtYmRhTm9kZWpzLk5vZGVqc0Z1bmN0aW9uKHRoaXMsICdMb2dpblRvQWNjb3VudEZ1bmN0aW9uJywge1xuICAgICAgcnVudGltZTogbGFtYmRhLlJ1bnRpbWUuTk9ERUpTXzIyX1gsXG4gICAgICBoYW5kbGVyOiAnaGFuZGxlcicsXG4gICAgICBlbnRyeTogcGF0aC5qb2luKF9fZGlybmFtZSwgJ0xvZ2luVG9BY2NvdW50JywgJ2luZGV4Lm1qcycpLFxuICAgICAgdnBjOiB2cGMsXG4gICAgICBzZWN1cml0eUdyb3VwczogW3NlY3VyaXR5R3JvdXBdLFxuICAgICAgdGltZW91dDogRHVyYXRpb24uc2Vjb25kcygzMCksXG4gICAgfSk7XG5cbiAgICBjb25zdCBsb2dpblRvQWNjb3VudFJlc291cmNlID0gYXBpX2VuZHBvaW50LnJvb3QuYWRkUmVzb3VyY2UoJ2xvZ2luLXRvLWFjY291bnQnKTtcbiAgICBsb2dpblRvQWNjb3VudFJlc291cmNlLmFkZE1ldGhvZCgnUE9TVCcsIG5ldyBhcGlndy5MYW1iZGFJbnRlZ3JhdGlvbihsb2dpblRvQWNjb3VudF9mbiwgaW50ZWdyYXRpb25fcGFyYW1ldGVycyksIHJlc3BvbnNlX3BhcmFtZXRlcnMpO1xuXG4gICAgLy8gQWRkSXRlbVRvTGlzdCBMYW1iZGEgRnVuY3Rpb25cbiAgICAvLyBOb3RlOiBDcmVhdGUgaW5kZXgubWpzIG9yIGhhbmRsZXIubWpzIGluIGxpYi9hZGRpdGVtdG9saXN0LyB0byBlbmFibGUgdGhpcyBmdW5jdGlvblxuICAgIGNvbnN0IGFkZEl0ZW1Ub0xpc3RfZm4gPSBuZXcgbGFtYmRhTm9kZWpzLk5vZGVqc0Z1bmN0aW9uKHRoaXMsICdBZGRJdGVtVG9MaXN0RnVuY3Rpb24nLCB7XG4gICAgICBydW50aW1lOiBsYW1iZGEuUnVudGltZS5OT0RFSlNfMjJfWCxcbiAgICAgIGhhbmRsZXI6ICdoYW5kbGVyJyxcbiAgICAgIGVudHJ5OiBwYXRoLmpvaW4oX19kaXJuYW1lLCAnYWRkaXRlbXRvbGlzdCcsICdpbmRleC5tanMnKSxcbiAgICAgIHZwYzogdnBjLFxuICAgICAgc2VjdXJpdHlHcm91cHM6IFtzZWN1cml0eUdyb3VwXSxcbiAgICAgIHRpbWVvdXQ6IER1cmF0aW9uLnNlY29uZHMoMzApLFxuICAgIH0pO1xuXG4gICAgY29uc3QgYWRkSXRlbVRvTGlzdFJlc291cmNlID0gYXBpX2VuZHBvaW50LnJvb3QuYWRkUmVzb3VyY2UoJ2FkZC1pdGVtLXRvLWxpc3QnKTtcbiAgICBhZGRJdGVtVG9MaXN0UmVzb3VyY2UuYWRkTWV0aG9kKCdQT1NUJywgbmV3IGFwaWd3LkxhbWJkYUludGVncmF0aW9uKGFkZEl0ZW1Ub0xpc3RfZm4sIGludGVncmF0aW9uX3BhcmFtZXRlcnMpLCByZXNwb25zZV9wYXJhbWV0ZXJzKTtcblxuICAgIC8vIENyZWF0ZUxpc3QgTGFtYmRhIEZ1bmN0aW9uXG4gICAgLy8gTm90ZTogQ3JlYXRlIGluZGV4Lm1qcyBvciBoYW5kbGVyLm1qcyBpbiBsaWIvY3JlYXRlbGlzdC8gdG8gZW5hYmxlIHRoaXMgZnVuY3Rpb25cbiAgICBjb25zdCBjcmVhdGVMaXN0X2ZuID0gbmV3IGxhbWJkYU5vZGVqcy5Ob2RlanNGdW5jdGlvbih0aGlzLCAnQ3JlYXRlTGlzdEZ1bmN0aW9uJywge1xuICAgICAgcnVudGltZTogbGFtYmRhLlJ1bnRpbWUuTk9ERUpTXzIyX1gsXG4gICAgICBoYW5kbGVyOiAnaGFuZGxlcicsXG4gICAgICBlbnRyeTogcGF0aC5qb2luKF9fZGlybmFtZSwgJ2NyZWF0ZWxpc3QnLCAnaW5kZXgubWpzJyksXG4gICAgICB2cGM6IHZwYyxcbiAgICAgIHNlY3VyaXR5R3JvdXBzOiBbc2VjdXJpdHlHcm91cF0sXG4gICAgICB0aW1lb3V0OiBEdXJhdGlvbi5zZWNvbmRzKDMwKSxcbiAgICB9KTtcblxuICAgIGNvbnN0IGNyZWF0ZUxpc3RSZXNvdXJjZSA9IGFwaV9lbmRwb2ludC5yb290LmFkZFJlc291cmNlKCdjcmVhdGUtbGlzdCcpO1xuICAgIGNyZWF0ZUxpc3RSZXNvdXJjZS5hZGRNZXRob2QoJ1BPU1QnLCBuZXcgYXBpZ3cuTGFtYmRhSW50ZWdyYXRpb24oY3JlYXRlTGlzdF9mbiwgaW50ZWdyYXRpb25fcGFyYW1ldGVycyksIHJlc3BvbnNlX3BhcmFtZXRlcnMpO1xuXG4gICAgLy8gQ3JlYXRlUmVjZWlwdCBMYW1iZGEgRnVuY3Rpb25cbiAgICAvLyBOb3RlOiBDcmVhdGUgaW5kZXgubWpzIG9yIGhhbmRsZXIubWpzIGluIGxpYi9jcmVhdGVyZWNpcHQvIHRvIGVuYWJsZSB0aGlzIGZ1bmN0aW9uXG4gICAgY29uc3QgY3JlYXRlUmVjZWlwdF9mbiA9IG5ldyBsYW1iZGFOb2RlanMuTm9kZWpzRnVuY3Rpb24odGhpcywgJ0NyZWF0ZVJlY2VpcHRGdW5jdGlvbicsIHtcbiAgICAgIHJ1bnRpbWU6IGxhbWJkYS5SdW50aW1lLk5PREVKU18yMl9YLFxuICAgICAgaGFuZGxlcjogJ2hhbmRsZXInLFxuICAgICAgZW50cnk6IHBhdGguam9pbihfX2Rpcm5hbWUsICdjcmVhdGVyZWNpcHQnLCAnaW5kZXgubWpzJyksXG4gICAgICB2cGM6IHZwYyxcbiAgICAgIHNlY3VyaXR5R3JvdXBzOiBbc2VjdXJpdHlHcm91cF0sXG4gICAgICB0aW1lb3V0OiBEdXJhdGlvbi5zZWNvbmRzKDMwKSxcbiAgICB9KTtcblxuICAgIGNvbnN0IGNyZWF0ZVJlY2VpcHRSZXNvdXJjZSA9IGFwaV9lbmRwb2ludC5yb290LmFkZFJlc291cmNlKCdjcmVhdGUtcmVjZWlwdCcpO1xuICAgIGNyZWF0ZVJlY2VpcHRSZXNvdXJjZS5hZGRNZXRob2QoJ1BPU1QnLCBuZXcgYXBpZ3cuTGFtYmRhSW50ZWdyYXRpb24oY3JlYXRlUmVjZWlwdF9mbiwgaW50ZWdyYXRpb25fcGFyYW1ldGVycyksIHJlc3BvbnNlX3BhcmFtZXRlcnMpO1xuXG4gICAgLy8gQ3JlYXRlU3RvcmUgTGFtYmRhIEZ1bmN0aW9uXG4gICAgLy8gTm90ZTogQ3JlYXRlIGluZGV4Lm1qcyBvciBoYW5kbGVyLm1qcyBpbiBsaWIvY3JlYXRlU3RvcmUvIHRvIGVuYWJsZSB0aGlzIGZ1bmN0aW9uXG4gICAgY29uc3QgY3JlYXRlU3RvcmVfZm4gPSBuZXcgbGFtYmRhTm9kZWpzLk5vZGVqc0Z1bmN0aW9uKHRoaXMsICdDcmVhdGVTdG9yZUZ1bmN0aW9uJywge1xuICAgICAgcnVudGltZTogbGFtYmRhLlJ1bnRpbWUuTk9ERUpTXzIyX1gsXG4gICAgICBoYW5kbGVyOiAnaGFuZGxlcicsXG4gICAgICBlbnRyeTogcGF0aC5qb2luKF9fZGlybmFtZSwgJ2NyZWF0ZVN0b3JlJywgJ2luZGV4Lm1qcycpLFxuICAgICAgdnBjOiB2cGMsXG4gICAgICBzZWN1cml0eUdyb3VwczogW3NlY3VyaXR5R3JvdXBdLFxuICAgICAgdGltZW91dDogRHVyYXRpb24uc2Vjb25kcygzMCksXG4gICAgfSk7XG5cbiAgICBjb25zdCBjcmVhdGVTdG9yZVJlc291cmNlID0gYXBpX2VuZHBvaW50LnJvb3QuYWRkUmVzb3VyY2UoJ2NyZWF0ZS1zdG9yZScpO1xuICAgIGNyZWF0ZVN0b3JlUmVzb3VyY2UuYWRkTWV0aG9kKCdQT1NUJywgbmV3IGFwaWd3LkxhbWJkYUludGVncmF0aW9uKGNyZWF0ZVN0b3JlX2ZuLCBpbnRlZ3JhdGlvbl9wYXJhbWV0ZXJzKSwgcmVzcG9uc2VfcGFyYW1ldGVycyk7XG5cbiAgICAvLyBDcmVhdGVTdG9yZUNoYWluIExhbWJkYSBGdW5jdGlvblxuICAgIC8vIE5vdGU6IENyZWF0ZSBpbmRleC5tanMgb3IgaGFuZGxlci5tanMgaW4gbGliL2NyZWF0ZVN0b3JlQ2hhaW4vIHRvIGVuYWJsZSB0aGlzIGZ1bmN0aW9uXG4gICAgY29uc3QgY3JlYXRlU3RvcmVDaGFpbl9mbiA9IG5ldyBsYW1iZGFOb2RlanMuTm9kZWpzRnVuY3Rpb24odGhpcywgJ0NyZWF0ZVN0b3JlQ2hhaW5GdW5jdGlvbicsIHtcbiAgICAgIHJ1bnRpbWU6IGxhbWJkYS5SdW50aW1lLk5PREVKU18yMl9YLFxuICAgICAgaGFuZGxlcjogJ2hhbmRsZXInLFxuICAgICAgZW50cnk6IHBhdGguam9pbihfX2Rpcm5hbWUsICdjcmVhdGVTdG9yZUNoYWluJywgJ2luZGV4Lm1qcycpLFxuICAgICAgdnBjOiB2cGMsXG4gICAgICBzZWN1cml0eUdyb3VwczogW3NlY3VyaXR5R3JvdXBdLFxuICAgICAgdGltZW91dDogRHVyYXRpb24uc2Vjb25kcygzMCksXG4gICAgfSk7XG5cbiAgICBjb25zdCBjcmVhdGVTdG9yZUNoYWluUmVzb3VyY2UgPSBhcGlfZW5kcG9pbnQucm9vdC5hZGRSZXNvdXJjZSgnY3JlYXRlLXN0b3JlLWNoYWluJyk7XG4gICAgY3JlYXRlU3RvcmVDaGFpblJlc291cmNlLmFkZE1ldGhvZCgnUE9TVCcsIG5ldyBhcGlndy5MYW1iZGFJbnRlZ3JhdGlvbihjcmVhdGVTdG9yZUNoYWluX2ZuLCBpbnRlZ3JhdGlvbl9wYXJhbWV0ZXJzKSwgcmVzcG9uc2VfcGFyYW1ldGVycyk7XG5cbiAgICAvLyBWaWV3RGFzaGJvYXJkIExhbWJkYSBGdW5jdGlvblxuICAgIC8vIE5vdGU6IENyZWF0ZSBpbmRleC5tanMgb3IgaGFuZGxlci5tanMgaW4gbGliL3ZpZXdkYXNoYm9hcmQvIHRvIGVuYWJsZSB0aGlzIGZ1bmN0aW9uXG4gICAgY29uc3Qgdmlld0Rhc2hib2FyZF9mbiA9IG5ldyBsYW1iZGFOb2RlanMuTm9kZWpzRnVuY3Rpb24odGhpcywgJ1ZpZXdEYXNoYm9hcmRGdW5jdGlvbicsIHtcbiAgICAgIHJ1bnRpbWU6IGxhbWJkYS5SdW50aW1lLk5PREVKU18yMl9YLFxuICAgICAgaGFuZGxlcjogJ2hhbmRsZXInLFxuICAgICAgZW50cnk6IHBhdGguam9pbihfX2Rpcm5hbWUsICd2aWV3ZGFzaGJvYXJkJywgJ2luZGV4Lm1qcycpLFxuICAgICAgdnBjOiB2cGMsXG4gICAgICBzZWN1cml0eUdyb3VwczogW3NlY3VyaXR5R3JvdXBdLFxuICAgICAgdGltZW91dDogRHVyYXRpb24uc2Vjb25kcygzMCksXG4gICAgfSk7XG5cbiAgICBjb25zdCB2aWV3RGFzaGJvYXJkUmVzb3VyY2UgPSBhcGlfZW5kcG9pbnQucm9vdC5hZGRSZXNvdXJjZSgndmlldy1kYXNoYm9hcmQnKTtcbiAgICB2aWV3RGFzaGJvYXJkUmVzb3VyY2UuYWRkTWV0aG9kKCdHRVQnLCBuZXcgYXBpZ3cuTGFtYmRhSW50ZWdyYXRpb24odmlld0Rhc2hib2FyZF9mbiwgaW50ZWdyYXRpb25fcGFyYW1ldGVycyksIHJlc3BvbnNlX3BhcmFtZXRlcnMpO1xuXG4gICAgLy8gQWRkIHN0YWNrIG91dHB1dCBmb3IgdGhlIEFQSSBHYXRld2F5IGVuZHBvaW50XG4gICAgbmV3IGNkay5DZm5PdXRwdXQodGhpcywgJ3Nob3Bjb21wYXBpRW5kcG9pbnQnLCB7XG4gICAgICB2YWx1ZTogYXBpX2VuZHBvaW50LnVybCxcbiAgICAgIGRlc2NyaXB0aW9uOiAnU2hvcGNvbXAgQVBJIEdhdGV3YXkgZW5kcG9pbnQgVVJMJyxcbiAgICAgIGV4cG9ydE5hbWU6ICdzaG9wY29tcGFwaUVuZHBvaW50JyxcbiAgICB9KTtcbiAgfVxufVxuIl19