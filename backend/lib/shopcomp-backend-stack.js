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
            handler: 'registerAccount.handler',
            code: lambda.Code.fromAsset(path.join(__dirname, 'RegisterAccount')),
            vpc: vpc,
            securityGroups: [securityGroup],
            timeout: aws_cdk_lib_1.Duration.seconds(30),
        });
        const registerAccountResource = api_endpoint.root.addResource('register-account');
        registerAccountResource.addMethod('POST', new apigw.LambdaIntegration(registerAccount_fn, integration_parameters), response_parameters);
        // LoginToAccount Lambda Function
        // Uses code from the `lib/Login` directory
        const loginToAccount_fn = new lambdaNodejs.NodejsFunction(this, 'LoginToAccountFunction', {
            runtime: lambda.Runtime.NODEJS_22_X,
            handler: 'login.handler',
            code: lambda.Code.fromAsset(path.join(__dirname, 'Login')),
            vpc: vpc,
            securityGroups: [securityGroup],
            timeout: aws_cdk_lib_1.Duration.seconds(30),
        });
        const loginToAccountResource = api_endpoint.root.addResource('login-to-account');
        loginToAccountResource.addMethod('POST', new apigw.LambdaIntegration(loginToAccount_fn, integration_parameters), response_parameters);
        // AddItemToList Lambda Function
        // Uses code from the `lib/addItemToList` directory
        const addItemToList_fn = new lambdaNodejs.NodejsFunction(this, 'AddItemToListFunction', {
            runtime: lambda.Runtime.NODEJS_22_X,
            handler: 'addItemToList.handler',
            code: lambda.Code.fromAsset(path.join(__dirname, 'addItemToList')),
            vpc: vpc,
            securityGroups: [securityGroup],
            timeout: aws_cdk_lib_1.Duration.seconds(30),
        });
        const addItemToListResource = api_endpoint.root.addResource('add-item-to-list');
        addItemToListResource.addMethod('POST', new apigw.LambdaIntegration(addItemToList_fn, integration_parameters), response_parameters);
        // CreateList Lambda Function
        // Uses code from the `lib/createList` directory
        const createList_fn = new lambdaNodejs.NodejsFunction(this, 'CreateListFunction', {
            runtime: lambda.Runtime.NODEJS_22_X,
            handler: 'createList.handler',
            code: lambda.Code.fromAsset(path.join(__dirname, 'createList')),
            vpc: vpc,
            securityGroups: [securityGroup],
            timeout: aws_cdk_lib_1.Duration.seconds(30),
        });
        const createListResource = api_endpoint.root.addResource('create-list');
        createListResource.addMethod('POST', new apigw.LambdaIntegration(createList_fn, integration_parameters), response_parameters);
        // RemoveItemFromList Lambda Function
        // Uses code from the `lib/removeItemFromList` directory
        const removeItemFromList_fn = new lambdaNodejs.NodejsFunction(this, 'RemoveItemFromListFunction', {
            runtime: lambda.Runtime.NODEJS_22_X,
            handler: 'removeItemFromList.handler',
            code: lambda.Code.fromAsset(path.join(__dirname, 'removeItemFromList')),
            vpc: vpc,
            securityGroups: [securityGroup],
            timeout: aws_cdk_lib_1.Duration.seconds(30),
        });
        const removeItemFromListResource = api_endpoint.root.addResource('remove-item-from-list');
        removeItemFromListResource.addMethod('POST', new apigw.LambdaIntegration(removeItemFromList_fn, integration_parameters), response_parameters);
        // CreateReceipt Lambda Function
        // Uses code from the `lib/CreateReceipt` directory
        const createReceipt_fn = new lambdaNodejs.NodejsFunction(this, 'CreateReceiptFunction', {
            runtime: lambda.Runtime.NODEJS_22_X,
            handler: 'createReceipt.handler',
            code: lambda.Code.fromAsset(path.join(__dirname, 'CreateReceipt')),
            vpc: vpc,
            securityGroups: [securityGroup],
            timeout: aws_cdk_lib_1.Duration.seconds(30),
        });
        const createReceiptResource = api_endpoint.root.addResource('create-receipt');
        createReceiptResource.addMethod('POST', new apigw.LambdaIntegration(createReceipt_fn, integration_parameters), response_parameters);
        // AddStoreToChain Lambda Function
        // Uses code from the `lib/AddStoreToChain` directory
        const addStoreToChain_fn = new lambdaNodejs.NodejsFunction(this, 'AddStoreToChainFunction', {
            runtime: lambda.Runtime.NODEJS_22_X,
            handler: 'addStoreToChain.handler',
            code: lambda.Code.fromAsset(path.join(__dirname, 'AddStoreToChain')),
            vpc: vpc,
            securityGroups: [securityGroup],
            timeout: aws_cdk_lib_1.Duration.seconds(30),
        });
        const addStoreToChainResource = api_endpoint.root.addResource('add-store-to-chain');
        addStoreToChainResource.addMethod('POST', new apigw.LambdaIntegration(addStoreToChain_fn, integration_parameters), response_parameters);
        // CreateStoreChain Lambda Function
        // Uses code from the `lib/createStoreChain` directory
        const createStoreChain_fn = new lambdaNodejs.NodejsFunction(this, 'CreateStoreChainFunction', {
            runtime: lambda.Runtime.NODEJS_22_X,
            handler: 'createStoreChain.handler',
            code: lambda.Code.fromAsset(path.join(__dirname, 'createStoreChain')),
            vpc: vpc,
            securityGroups: [securityGroup],
            timeout: aws_cdk_lib_1.Duration.seconds(30),
        });
        const createStoreChainResource = api_endpoint.root.addResource('create-store-chain');
        createStoreChainResource.addMethod('POST', new apigw.LambdaIntegration(createStoreChain_fn, integration_parameters), response_parameters);
        // ListStoreChains Lambda Function
        // Uses code from the `lib/listStoreChains` directory
        const listStoreChains_fn = new lambdaNodejs.NodejsFunction(this, 'ListStoreChainsFunction', {
            runtime: lambda.Runtime.NODEJS_22_X,
            handler: 'listStoreChains.handler',
            code: lambda.Code.fromAsset(path.join(__dirname, 'listStoreChains')),
            vpc: vpc,
            securityGroups: [securityGroup],
            timeout: aws_cdk_lib_1.Duration.seconds(30),
        });
        const listStoreChainsResource = api_endpoint.root.addResource('list-store-chains');
        listStoreChainsResource.addMethod('GET', new apigw.LambdaIntegration(listStoreChains_fn, integration_parameters), response_parameters);
        // ViewShopperDashboard Lambda Function
        // Uses code from the `lib/viewShopperDashboard` directory
        const viewShopperDashboard_fn = new lambdaNodejs.NodejsFunction(this, 'ViewShopperDashboardFunction', {
            runtime: lambda.Runtime.NODEJS_22_X,
            handler: 'viewShopperDashboard.handler',
            code: lambda.Code.fromAsset(path.join(__dirname, 'viewShopperDashboard')),
            vpc: vpc,
            securityGroups: [securityGroup],
            timeout: aws_cdk_lib_1.Duration.seconds(30),
        });
        const viewShopperDashboardResource = api_endpoint.root.addResource('view-shopper-dashboard');
        viewShopperDashboardResource.addMethod('GET', new apigw.LambdaIntegration(viewShopperDashboard_fn, integration_parameters), response_parameters);
        // AdminLogin Lambda Function
        // Uses code from the `lib/AdminLogin` directory
        const adminLogin_fn = new lambdaNodejs.NodejsFunction(this, 'AdminLoginFunction', {
            runtime: lambda.Runtime.NODEJS_22_X,
            handler: 'adminLogin.handler',
            code: lambda.Code.fromAsset(path.join(__dirname, 'AdminLogin')),
            vpc: vpc,
            securityGroups: [securityGroup],
            timeout: aws_cdk_lib_1.Duration.seconds(30),
        });
        const adminLoginResource = api_endpoint.root.addResource('admin-login');
        adminLoginResource.addMethod('POST', new apigw.LambdaIntegration(adminLogin_fn, integration_parameters), response_parameters);
        // RegisterAdmin Lambda Function
        // Uses code from the `lib/RegisterAdmin` directory
        const registerAdmin_fn = new lambdaNodejs.NodejsFunction(this, 'RegisterAdminFunction', {
            runtime: lambda.Runtime.NODEJS_22_X,
            handler: 'registerAdmin.handler',
            code: lambda.Code.fromAsset(path.join(__dirname, 'RegisterAdmin')),
            vpc: vpc,
            securityGroups: [securityGroup],
            timeout: aws_cdk_lib_1.Duration.seconds(30),
        });
        const registerAdminResource = api_endpoint.root.addResource('register-admin');
        registerAdminResource.addMethod('POST', new apigw.LambdaIntegration(registerAdmin_fn, integration_parameters), response_parameters);
        // ShowAdminDashboard Lambda Function
        // Uses code from the `lib/ShowAdminDashboard` directory
        const showAdminDashboard_fn = new lambdaNodejs.NodejsFunction(this, 'ShowAdminDashboardFunction', {
            runtime: lambda.Runtime.NODEJS_22_X,
            handler: 'showAdminDashboard.handler',
            code: lambda.Code.fromAsset(path.join(__dirname, 'ShowAdminDashboard')),
            vpc: vpc,
            securityGroups: [securityGroup],
            timeout: aws_cdk_lib_1.Duration.seconds(30),
        });
        const showAdminDashboardResource = api_endpoint.root.addResource('show-admin-dashboard');
        showAdminDashboardResource.addMethod('GET', new apigw.LambdaIntegration(showAdminDashboard_fn, integration_parameters), response_parameters);
        // StoreChainSalesReport Lambda Function
        // Uses code from the `lib/StoreChainSalesReport` directory
        const storeChainSalesReport_fn = new lambdaNodejs.NodejsFunction(this, 'StoreChainSalesReportFunction', {
            runtime: lambda.Runtime.NODEJS_22_X,
            handler: 'storeChainSalesReport.handler',
            code: lambda.Code.fromAsset(path.join(__dirname, 'StoreChainSalesReport')),
            vpc: vpc,
            securityGroups: [securityGroup],
            timeout: aws_cdk_lib_1.Duration.seconds(30),
        });
        const storeChainSalesReportResource = api_endpoint.root.addResource('store-chain-sales-report');
        storeChainSalesReportResource.addMethod('GET', new apigw.LambdaIntegration(storeChainSalesReport_fn, integration_parameters), response_parameters);
        // RemoveStoreChain Lambda Function
        // Uses code from the `lib/RemoveStoreChain` directory
        const removeStoreChain_fn = new lambdaNodejs.NodejsFunction(this, 'RemoveStoreChainFunction', {
            runtime: lambda.Runtime.NODEJS_22_X,
            handler: 'removeStoreChain.handler',
            code: lambda.Code.fromAsset(path.join(__dirname, 'RemoveStoreChain')),
            vpc: vpc,
            securityGroups: [securityGroup],
            timeout: aws_cdk_lib_1.Duration.seconds(30),
        });
        const removeStoreChainResource = api_endpoint.root.addResource('remove-store-chain');
        removeStoreChainResource.addMethod('POST', new apigw.LambdaIntegration(removeStoreChain_fn, integration_parameters), response_parameters);
        // RemoveStore Lambda Function
        // Uses code from the `lib/RemoveStore` directory
        const removeStore_fn = new lambdaNodejs.NodejsFunction(this, 'RemoveStoreFunction', {
            runtime: lambda.Runtime.NODEJS_22_X,
            handler: 'removeStore.handler',
            code: lambda.Code.fromAsset(path.join(__dirname, 'RemoveStore')),
            vpc: vpc,
            securityGroups: [securityGroup],
            timeout: aws_cdk_lib_1.Duration.seconds(30),
        });
        const removeStoreResource = api_endpoint.root.addResource('remove-store');
        removeStoreResource.addMethod('POST', new apigw.LambdaIntegration(removeStore_fn, integration_parameters), response_parameters);
        // searchRecentPurchases Lambda Function
        // Uses code from the `lib/searchRecentPurchases` directory
        const searchRecentPurchases_fn = new lambdaNodejs.NodejsFunction(this, 'SearchRecentPurchasesFunction', {
            runtime: lambda.Runtime.NODEJS_22_X,
            handler: 'searchRecentPurchases.handler',
            code: lambda.Code.fromAsset(path.join(__dirname, 'searchRecentPurchases')),
            vpc: vpc,
            securityGroups: [securityGroup],
            timeout: aws_cdk_lib_1.Duration.seconds(30),
        });
        const searchRecentPurchasesResource = api_endpoint.root.addResource('search-recent-purchases');
        searchRecentPurchasesResource.addMethod('POST', new apigw.LambdaIntegration(searchRecentPurchases_fn, integration_parameters), response_parameters);
    }
}
exports.ShopcompBackendStack = ShopcompBackendStack;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoic2hvcGNvbXAtYmFja2VuZC1zdGFjay5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbInNob3Bjb21wLWJhY2tlbmQtc3RhY2sudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUEsaURBQW1DO0FBRW5DLGtFQUFvRDtBQUNwRCwrREFBaUQ7QUFDakQsNEVBQThEO0FBQzlELGdEQUFrQztBQUNsQyx5REFBMkM7QUFDM0MsNkNBQXVDO0FBRXZDLE1BQWEsb0JBQXFCLFNBQVEsR0FBRyxDQUFDLEtBQUs7SUFDakQsWUFBWSxLQUFnQixFQUFFLEVBQVUsRUFBRSxLQUFzQjtRQUM5RCxLQUFLLENBQUMsS0FBSyxFQUFFLEVBQUUsRUFBRSxLQUFLLENBQUMsQ0FBQztRQUV4QixNQUFNLEdBQUcsR0FBRyxHQUFHLENBQUMsR0FBRyxDQUFDLGlCQUFpQixDQUFDLElBQUksRUFBRSxLQUFLLEVBQUU7WUFDakQsS0FBSyxFQUFFLHVCQUF1QjtZQUM5QixpQkFBaUIsRUFBRSxDQUFDLFlBQVksRUFBRSxZQUFZLEVBQUUsWUFBWSxDQUFDO1lBQzdELGdCQUFnQixFQUFFLENBQUMsMEJBQTBCLEVBQUUsMEJBQTBCLEVBQUUsMEJBQTBCLENBQUM7U0FDdkcsQ0FBQyxDQUFDO1FBRUgsTUFBTSxhQUFhLEdBQUcsR0FBRyxDQUFDLGFBQWEsQ0FBQyxtQkFBbUIsQ0FBQyxJQUFJLEVBQUUsSUFBSSxFQUFFLHNCQUFzQixFQUFFO1lBQzlGLE9BQU8sRUFBRSxLQUFLO1NBQ2YsQ0FBQyxDQUFDO1FBRUgscUJBQXFCO1FBQ3JCLE1BQU0sWUFBWSxHQUFHLElBQUksS0FBSyxDQUFDLE9BQU8sQ0FBQyxJQUFJLEVBQUUsYUFBYSxFQUFFO1lBQzFELFdBQVcsRUFBRSxhQUFhO1lBQzFCLDJCQUEyQixFQUFFO2dCQUMzQixZQUFZLEVBQUUsS0FBSyxDQUFDLElBQUksQ0FBQyxXQUFXO2dCQUNwQyxZQUFZLEVBQUUsS0FBSyxDQUFDLElBQUksQ0FBQyxXQUFXO2dCQUNwQyxnQkFBZ0IsRUFBRSxJQUFJO2FBQ3ZCO1NBQ0YsQ0FBQyxDQUFDO1FBRUgseUZBQXlGO1FBQ3pGLE1BQU0sc0JBQXNCLEdBQUc7WUFDN0IsS0FBSyxFQUFFLEtBQUs7WUFDWixtQkFBbUIsRUFBRSxLQUFLLENBQUMsbUJBQW1CLENBQUMsYUFBYTtZQUU1RCxvQkFBb0IsRUFBRTtnQkFDcEI7b0JBQ0Usa0VBQWtFO29CQUNsRSxVQUFVLEVBQUUsS0FBSztvQkFDakIsaUJBQWlCLEVBQUU7d0JBQ2pCLGtCQUFrQixFQUFFLG9CQUFvQjtxQkFDekM7b0JBQ0Qsa0JBQWtCLEVBQUU7d0JBQ2xCLHFDQUFxQyxFQUFFLG9CQUFvQjt3QkFDM0Qsb0RBQW9ELEVBQUUsS0FBSzt3QkFDM0QseURBQXlELEVBQUUsUUFBUTtxQkFDcEU7aUJBQ0Y7Z0JBQ0Q7b0JBQ0UsNkVBQTZFO29CQUM3RSxnQkFBZ0IsRUFBRSxTQUFTO29CQUMzQixVQUFVLEVBQUUsS0FBSztvQkFDakIsaUJBQWlCLEVBQUU7d0JBQ2pCLGtCQUFrQixFQUFFLElBQUksQ0FBQyxTQUFTLENBQUMsRUFBRSxLQUFLLEVBQUUsT0FBTyxFQUFFLE9BQU8sRUFBRSx1REFBdUQsRUFBRSxDQUFDO3FCQUN6SDtvQkFDRCxrQkFBa0IsRUFBRTt3QkFDbEIscUNBQXFDLEVBQUUsb0JBQW9CO3dCQUMzRCxvREFBb0QsRUFBRSxLQUFLO3dCQUMzRCx5REFBeUQsRUFBRSxRQUFRO3FCQUNwRTtpQkFDRjthQUNGO1NBQ0YsQ0FBQztRQUVGLE1BQU0sbUJBQW1CLEdBQUc7WUFDMUIsZUFBZSxFQUFFO2dCQUNmO29CQUNFLDJDQUEyQztvQkFDM0MsVUFBVSxFQUFFLEtBQUs7b0JBQ2pCLDRDQUE0QztvQkFDNUMsa0JBQWtCLEVBQUU7d0JBQ2xCLHFDQUFxQyxFQUFFLElBQUk7d0JBQzNDLG9EQUFvRCxFQUFFLElBQUk7d0JBQzFELHlEQUF5RCxFQUFFLElBQUk7cUJBQ2hFO2lCQUNGO2dCQUNEO29CQUNFLHFDQUFxQztvQkFDckMsVUFBVSxFQUFFLEtBQUs7b0JBQ2pCLGtCQUFrQixFQUFFO3dCQUNsQixxQ0FBcUMsRUFBRSxJQUFJO3dCQUMzQyxvREFBb0QsRUFBRSxJQUFJO3dCQUMxRCx5REFBeUQsRUFBRSxJQUFJO3FCQUNoRTtpQkFDRjthQUNGO1NBQ0YsQ0FBQztRQUVGLGtDQUFrQztRQUNsQyxNQUFNLGtCQUFrQixHQUFHLElBQUksWUFBWSxDQUFDLGNBQWMsQ0FBQyxJQUFJLEVBQUUseUJBQXlCLEVBQUU7WUFDMUYsT0FBTyxFQUFFLE1BQU0sQ0FBQyxPQUFPLENBQUMsV0FBVztZQUNuQyxPQUFPLEVBQUUseUJBQXlCO1lBQ2xDLElBQUksRUFBRSxNQUFNLENBQUMsSUFBSSxDQUFDLFNBQVMsQ0FBQyxJQUFJLENBQUMsSUFBSSxDQUFDLFNBQVMsRUFBRSxpQkFBaUIsQ0FBQyxDQUFDO1lBQ3BFLEdBQUcsRUFBRSxHQUFHO1lBQ1IsY0FBYyxFQUFFLENBQUMsYUFBYSxDQUFDO1lBQy9CLE9BQU8sRUFBRSxzQkFBUSxDQUFDLE9BQU8sQ0FBQyxFQUFFLENBQUM7U0FDOUIsQ0FBQyxDQUFDO1FBRUgsTUFBTSx1QkFBdUIsR0FBRyxZQUFZLENBQUMsSUFBSSxDQUFDLFdBQVcsQ0FBQyxrQkFBa0IsQ0FBQyxDQUFDO1FBQ2xGLHVCQUF1QixDQUFDLFNBQVMsQ0FBQyxNQUFNLEVBQUUsSUFBSSxLQUFLLENBQUMsaUJBQWlCLENBQUMsa0JBQWtCLEVBQUUsc0JBQXNCLENBQUMsRUFBRSxtQkFBbUIsQ0FBQyxDQUFDO1FBRXhJLGlDQUFpQztRQUNqQywyQ0FBMkM7UUFDM0MsTUFBTSxpQkFBaUIsR0FBRyxJQUFJLFlBQVksQ0FBQyxjQUFjLENBQUMsSUFBSSxFQUFFLHdCQUF3QixFQUFFO1lBQ3hGLE9BQU8sRUFBRSxNQUFNLENBQUMsT0FBTyxDQUFDLFdBQVc7WUFDbkMsT0FBTyxFQUFFLGVBQWU7WUFDeEIsSUFBSSxFQUFFLE1BQU0sQ0FBQyxJQUFJLENBQUMsU0FBUyxDQUFDLElBQUksQ0FBQyxJQUFJLENBQUMsU0FBUyxFQUFFLE9BQU8sQ0FBQyxDQUFDO1lBQzFELEdBQUcsRUFBRSxHQUFHO1lBQ1IsY0FBYyxFQUFFLENBQUMsYUFBYSxDQUFDO1lBQy9CLE9BQU8sRUFBRSxzQkFBUSxDQUFDLE9BQU8sQ0FBQyxFQUFFLENBQUM7U0FDOUIsQ0FBQyxDQUFDO1FBRUgsTUFBTSxzQkFBc0IsR0FBRyxZQUFZLENBQUMsSUFBSSxDQUFDLFdBQVcsQ0FBQyxrQkFBa0IsQ0FBQyxDQUFDO1FBQ2pGLHNCQUFzQixDQUFDLFNBQVMsQ0FBQyxNQUFNLEVBQUUsSUFBSSxLQUFLLENBQUMsaUJBQWlCLENBQUMsaUJBQWlCLEVBQUUsc0JBQXNCLENBQUMsRUFBRSxtQkFBbUIsQ0FBQyxDQUFDO1FBRXRJLGdDQUFnQztRQUNoQyxtREFBbUQ7UUFDbkQsTUFBTSxnQkFBZ0IsR0FBRyxJQUFJLFlBQVksQ0FBQyxjQUFjLENBQUMsSUFBSSxFQUFFLHVCQUF1QixFQUFFO1lBQ3RGLE9BQU8sRUFBRSxNQUFNLENBQUMsT0FBTyxDQUFDLFdBQVc7WUFDbkMsT0FBTyxFQUFFLHVCQUF1QjtZQUNoQyxJQUFJLEVBQUUsTUFBTSxDQUFDLElBQUksQ0FBQyxTQUFTLENBQUMsSUFBSSxDQUFDLElBQUksQ0FBQyxTQUFTLEVBQUUsZUFBZSxDQUFDLENBQUM7WUFDbEUsR0FBRyxFQUFFLEdBQUc7WUFDUixjQUFjLEVBQUUsQ0FBQyxhQUFhLENBQUM7WUFDL0IsT0FBTyxFQUFFLHNCQUFRLENBQUMsT0FBTyxDQUFDLEVBQUUsQ0FBQztTQUM5QixDQUFDLENBQUM7UUFFSCxNQUFNLHFCQUFxQixHQUFHLFlBQVksQ0FBQyxJQUFJLENBQUMsV0FBVyxDQUFDLGtCQUFrQixDQUFDLENBQUM7UUFDaEYscUJBQXFCLENBQUMsU0FBUyxDQUFDLE1BQU0sRUFBRSxJQUFJLEtBQUssQ0FBQyxpQkFBaUIsQ0FBQyxnQkFBZ0IsRUFBRSxzQkFBc0IsQ0FBQyxFQUFFLG1CQUFtQixDQUFDLENBQUM7UUFFcEksNkJBQTZCO1FBQzdCLGdEQUFnRDtRQUNoRCxNQUFNLGFBQWEsR0FBRyxJQUFJLFlBQVksQ0FBQyxjQUFjLENBQUMsSUFBSSxFQUFFLG9CQUFvQixFQUFFO1lBQ2hGLE9BQU8sRUFBRSxNQUFNLENBQUMsT0FBTyxDQUFDLFdBQVc7WUFDbkMsT0FBTyxFQUFFLG9CQUFvQjtZQUM3QixJQUFJLEVBQUUsTUFBTSxDQUFDLElBQUksQ0FBQyxTQUFTLENBQUMsSUFBSSxDQUFDLElBQUksQ0FBQyxTQUFTLEVBQUUsWUFBWSxDQUFDLENBQUM7WUFDL0QsR0FBRyxFQUFFLEdBQUc7WUFDUixjQUFjLEVBQUUsQ0FBQyxhQUFhLENBQUM7WUFDL0IsT0FBTyxFQUFFLHNCQUFRLENBQUMsT0FBTyxDQUFDLEVBQUUsQ0FBQztTQUM5QixDQUFDLENBQUM7UUFFSCxNQUFNLGtCQUFrQixHQUFHLFlBQVksQ0FBQyxJQUFJLENBQUMsV0FBVyxDQUFDLGFBQWEsQ0FBQyxDQUFDO1FBQ3hFLGtCQUFrQixDQUFDLFNBQVMsQ0FBQyxNQUFNLEVBQUUsSUFBSSxLQUFLLENBQUMsaUJBQWlCLENBQUMsYUFBYSxFQUFFLHNCQUFzQixDQUFDLEVBQUUsbUJBQW1CLENBQUMsQ0FBQztRQUU5SCxxQ0FBcUM7UUFDckMsd0RBQXdEO1FBQ3hELE1BQU0scUJBQXFCLEdBQUcsSUFBSSxZQUFZLENBQUMsY0FBYyxDQUFDLElBQUksRUFBRSw0QkFBNEIsRUFBRTtZQUNoRyxPQUFPLEVBQUUsTUFBTSxDQUFDLE9BQU8sQ0FBQyxXQUFXO1lBQ25DLE9BQU8sRUFBRSw0QkFBNEI7WUFDckMsSUFBSSxFQUFFLE1BQU0sQ0FBQyxJQUFJLENBQUMsU0FBUyxDQUFDLElBQUksQ0FBQyxJQUFJLENBQUMsU0FBUyxFQUFFLG9CQUFvQixDQUFDLENBQUM7WUFDdkUsR0FBRyxFQUFFLEdBQUc7WUFDUixjQUFjLEVBQUUsQ0FBQyxhQUFhLENBQUM7WUFDL0IsT0FBTyxFQUFFLHNCQUFRLENBQUMsT0FBTyxDQUFDLEVBQUUsQ0FBQztTQUM5QixDQUFDLENBQUM7UUFFSCxNQUFNLDBCQUEwQixHQUFHLFlBQVksQ0FBQyxJQUFJLENBQUMsV0FBVyxDQUFDLHVCQUF1QixDQUFDLENBQUM7UUFDMUYsMEJBQTBCLENBQUMsU0FBUyxDQUFDLE1BQU0sRUFBRSxJQUFJLEtBQUssQ0FBQyxpQkFBaUIsQ0FBQyxxQkFBcUIsRUFBRSxzQkFBc0IsQ0FBQyxFQUFFLG1CQUFtQixDQUFDLENBQUM7UUFFOUksZ0NBQWdDO1FBQ2hDLG1EQUFtRDtRQUNuRCxNQUFNLGdCQUFnQixHQUFHLElBQUksWUFBWSxDQUFDLGNBQWMsQ0FBQyxJQUFJLEVBQUUsdUJBQXVCLEVBQUU7WUFDdEYsT0FBTyxFQUFFLE1BQU0sQ0FBQyxPQUFPLENBQUMsV0FBVztZQUNuQyxPQUFPLEVBQUUsdUJBQXVCO1lBQ2hDLElBQUksRUFBRSxNQUFNLENBQUMsSUFBSSxDQUFDLFNBQVMsQ0FBQyxJQUFJLENBQUMsSUFBSSxDQUFDLFNBQVMsRUFBRSxlQUFlLENBQUMsQ0FBQztZQUNsRSxHQUFHLEVBQUUsR0FBRztZQUNSLGNBQWMsRUFBRSxDQUFDLGFBQWEsQ0FBQztZQUMvQixPQUFPLEVBQUUsc0JBQVEsQ0FBQyxPQUFPLENBQUMsRUFBRSxDQUFDO1NBQzlCLENBQUMsQ0FBQztRQUVILE1BQU0scUJBQXFCLEdBQUcsWUFBWSxDQUFDLElBQUksQ0FBQyxXQUFXLENBQUMsZ0JBQWdCLENBQUMsQ0FBQztRQUM5RSxxQkFBcUIsQ0FBQyxTQUFTLENBQUMsTUFBTSxFQUFFLElBQUksS0FBSyxDQUFDLGlCQUFpQixDQUFDLGdCQUFnQixFQUFFLHNCQUFzQixDQUFDLEVBQUUsbUJBQW1CLENBQUMsQ0FBQztRQUVwSSxrQ0FBa0M7UUFDbEMscURBQXFEO1FBQ3JELE1BQU0sa0JBQWtCLEdBQUcsSUFBSSxZQUFZLENBQUMsY0FBYyxDQUFDLElBQUksRUFBRSx5QkFBeUIsRUFBRTtZQUMxRixPQUFPLEVBQUUsTUFBTSxDQUFDLE9BQU8sQ0FBQyxXQUFXO1lBQ25DLE9BQU8sRUFBRSx5QkFBeUI7WUFDbEMsSUFBSSxFQUFFLE1BQU0sQ0FBQyxJQUFJLENBQUMsU0FBUyxDQUFDLElBQUksQ0FBQyxJQUFJLENBQUMsU0FBUyxFQUFFLGlCQUFpQixDQUFDLENBQUM7WUFDcEUsR0FBRyxFQUFFLEdBQUc7WUFDUixjQUFjLEVBQUUsQ0FBQyxhQUFhLENBQUM7WUFDL0IsT0FBTyxFQUFFLHNCQUFRLENBQUMsT0FBTyxDQUFDLEVBQUUsQ0FBQztTQUM5QixDQUFDLENBQUM7UUFFSCxNQUFNLHVCQUF1QixHQUFHLFlBQVksQ0FBQyxJQUFJLENBQUMsV0FBVyxDQUFDLG9CQUFvQixDQUFDLENBQUM7UUFDcEYsdUJBQXVCLENBQUMsU0FBUyxDQUFDLE1BQU0sRUFBRSxJQUFJLEtBQUssQ0FBQyxpQkFBaUIsQ0FBQyxrQkFBa0IsRUFBRSxzQkFBc0IsQ0FBQyxFQUFFLG1CQUFtQixDQUFDLENBQUM7UUFFeEksbUNBQW1DO1FBQ25DLHNEQUFzRDtRQUN0RCxNQUFNLG1CQUFtQixHQUFHLElBQUksWUFBWSxDQUFDLGNBQWMsQ0FBQyxJQUFJLEVBQUUsMEJBQTBCLEVBQUU7WUFDNUYsT0FBTyxFQUFFLE1BQU0sQ0FBQyxPQUFPLENBQUMsV0FBVztZQUNuQyxPQUFPLEVBQUUsMEJBQTBCO1lBQ25DLElBQUksRUFBRSxNQUFNLENBQUMsSUFBSSxDQUFDLFNBQVMsQ0FBQyxJQUFJLENBQUMsSUFBSSxDQUFDLFNBQVMsRUFBRSxrQkFBa0IsQ0FBQyxDQUFDO1lBQ3JFLEdBQUcsRUFBRSxHQUFHO1lBQ1IsY0FBYyxFQUFFLENBQUMsYUFBYSxDQUFDO1lBQy9CLE9BQU8sRUFBRSxzQkFBUSxDQUFDLE9BQU8sQ0FBQyxFQUFFLENBQUM7U0FDOUIsQ0FBQyxDQUFDO1FBRUgsTUFBTSx3QkFBd0IsR0FBRyxZQUFZLENBQUMsSUFBSSxDQUFDLFdBQVcsQ0FBQyxvQkFBb0IsQ0FBQyxDQUFDO1FBQ3JGLHdCQUF3QixDQUFDLFNBQVMsQ0FBQyxNQUFNLEVBQUUsSUFBSSxLQUFLLENBQUMsaUJBQWlCLENBQUMsbUJBQW1CLEVBQUUsc0JBQXNCLENBQUMsRUFBRSxtQkFBbUIsQ0FBQyxDQUFDO1FBRTFJLGtDQUFrQztRQUNsQyxxREFBcUQ7UUFDckQsTUFBTSxrQkFBa0IsR0FBRyxJQUFJLFlBQVksQ0FBQyxjQUFjLENBQUMsSUFBSSxFQUFFLHlCQUF5QixFQUFFO1lBQzFGLE9BQU8sRUFBRSxNQUFNLENBQUMsT0FBTyxDQUFDLFdBQVc7WUFDbkMsT0FBTyxFQUFFLHlCQUF5QjtZQUNsQyxJQUFJLEVBQUUsTUFBTSxDQUFDLElBQUksQ0FBQyxTQUFTLENBQUMsSUFBSSxDQUFDLElBQUksQ0FBQyxTQUFTLEVBQUUsaUJBQWlCLENBQUMsQ0FBQztZQUNwRSxHQUFHLEVBQUUsR0FBRztZQUNSLGNBQWMsRUFBRSxDQUFDLGFBQWEsQ0FBQztZQUMvQixPQUFPLEVBQUUsc0JBQVEsQ0FBQyxPQUFPLENBQUMsRUFBRSxDQUFDO1NBQzlCLENBQUMsQ0FBQztRQUVILE1BQU0sdUJBQXVCLEdBQUcsWUFBWSxDQUFDLElBQUksQ0FBQyxXQUFXLENBQUMsbUJBQW1CLENBQUMsQ0FBQztRQUNuRix1QkFBdUIsQ0FBQyxTQUFTLENBQUMsS0FBSyxFQUFFLElBQUksS0FBSyxDQUFDLGlCQUFpQixDQUFDLGtCQUFrQixFQUFFLHNCQUFzQixDQUFDLEVBQUUsbUJBQW1CLENBQUMsQ0FBQztRQUV2SSx1Q0FBdUM7UUFDdkMsMERBQTBEO1FBQzFELE1BQU0sdUJBQXVCLEdBQUcsSUFBSSxZQUFZLENBQUMsY0FBYyxDQUFDLElBQUksRUFBRSw4QkFBOEIsRUFBRTtZQUNwRyxPQUFPLEVBQUUsTUFBTSxDQUFDLE9BQU8sQ0FBQyxXQUFXO1lBQ25DLE9BQU8sRUFBRSw4QkFBOEI7WUFDdkMsSUFBSSxFQUFFLE1BQU0sQ0FBQyxJQUFJLENBQUMsU0FBUyxDQUFDLElBQUksQ0FBQyxJQUFJLENBQUMsU0FBUyxFQUFFLHNCQUFzQixDQUFDLENBQUM7WUFDekUsR0FBRyxFQUFFLEdBQUc7WUFDUixjQUFjLEVBQUUsQ0FBQyxhQUFhLENBQUM7WUFDL0IsT0FBTyxFQUFFLHNCQUFRLENBQUMsT0FBTyxDQUFDLEVBQUUsQ0FBQztTQUM5QixDQUFDLENBQUM7UUFFSCxNQUFNLDRCQUE0QixHQUFHLFlBQVksQ0FBQyxJQUFJLENBQUMsV0FBVyxDQUFDLHdCQUF3QixDQUFDLENBQUM7UUFDN0YsNEJBQTRCLENBQUMsU0FBUyxDQUFDLEtBQUssRUFBRSxJQUFJLEtBQUssQ0FBQyxpQkFBaUIsQ0FBQyx1QkFBdUIsRUFBRSxzQkFBc0IsQ0FBQyxFQUFFLG1CQUFtQixDQUFDLENBQUM7UUFFakosNkJBQTZCO1FBQzdCLGdEQUFnRDtRQUNoRCxNQUFNLGFBQWEsR0FBRyxJQUFJLFlBQVksQ0FBQyxjQUFjLENBQUMsSUFBSSxFQUFFLG9CQUFvQixFQUFFO1lBQ2hGLE9BQU8sRUFBRSxNQUFNLENBQUMsT0FBTyxDQUFDLFdBQVc7WUFDbkMsT0FBTyxFQUFFLG9CQUFvQjtZQUM3QixJQUFJLEVBQUUsTUFBTSxDQUFDLElBQUksQ0FBQyxTQUFTLENBQUMsSUFBSSxDQUFDLElBQUksQ0FBQyxTQUFTLEVBQUUsWUFBWSxDQUFDLENBQUM7WUFDL0QsR0FBRyxFQUFFLEdBQUc7WUFDUixjQUFjLEVBQUUsQ0FBQyxhQUFhLENBQUM7WUFDL0IsT0FBTyxFQUFFLHNCQUFRLENBQUMsT0FBTyxDQUFDLEVBQUUsQ0FBQztTQUM5QixDQUFDLENBQUM7UUFFSCxNQUFNLGtCQUFrQixHQUFHLFlBQVksQ0FBQyxJQUFJLENBQUMsV0FBVyxDQUFDLGFBQWEsQ0FBQyxDQUFDO1FBQ3hFLGtCQUFrQixDQUFDLFNBQVMsQ0FBQyxNQUFNLEVBQUUsSUFBSSxLQUFLLENBQUMsaUJBQWlCLENBQUMsYUFBYSxFQUFFLHNCQUFzQixDQUFDLEVBQUUsbUJBQW1CLENBQUMsQ0FBQztRQUU5SCxnQ0FBZ0M7UUFDaEMsbURBQW1EO1FBQ25ELE1BQU0sZ0JBQWdCLEdBQUcsSUFBSSxZQUFZLENBQUMsY0FBYyxDQUFDLElBQUksRUFBRSx1QkFBdUIsRUFBRTtZQUN0RixPQUFPLEVBQUUsTUFBTSxDQUFDLE9BQU8sQ0FBQyxXQUFXO1lBQ25DLE9BQU8sRUFBRSx1QkFBdUI7WUFDaEMsSUFBSSxFQUFFLE1BQU0sQ0FBQyxJQUFJLENBQUMsU0FBUyxDQUFDLElBQUksQ0FBQyxJQUFJLENBQUMsU0FBUyxFQUFFLGVBQWUsQ0FBQyxDQUFDO1lBQ2xFLEdBQUcsRUFBRSxHQUFHO1lBQ1IsY0FBYyxFQUFFLENBQUMsYUFBYSxDQUFDO1lBQy9CLE9BQU8sRUFBRSxzQkFBUSxDQUFDLE9BQU8sQ0FBQyxFQUFFLENBQUM7U0FDOUIsQ0FBQyxDQUFDO1FBRUgsTUFBTSxxQkFBcUIsR0FBRyxZQUFZLENBQUMsSUFBSSxDQUFDLFdBQVcsQ0FBQyxnQkFBZ0IsQ0FBQyxDQUFDO1FBQzlFLHFCQUFxQixDQUFDLFNBQVMsQ0FBQyxNQUFNLEVBQUUsSUFBSSxLQUFLLENBQUMsaUJBQWlCLENBQUMsZ0JBQWdCLEVBQUUsc0JBQXNCLENBQUMsRUFBRSxtQkFBbUIsQ0FBQyxDQUFDO1FBRXBJLHFDQUFxQztRQUNyQyx3REFBd0Q7UUFDeEQsTUFBTSxxQkFBcUIsR0FBRyxJQUFJLFlBQVksQ0FBQyxjQUFjLENBQUMsSUFBSSxFQUFFLDRCQUE0QixFQUFFO1lBQ2hHLE9BQU8sRUFBRSxNQUFNLENBQUMsT0FBTyxDQUFDLFdBQVc7WUFDbkMsT0FBTyxFQUFFLDRCQUE0QjtZQUNyQyxJQUFJLEVBQUUsTUFBTSxDQUFDLElBQUksQ0FBQyxTQUFTLENBQUMsSUFBSSxDQUFDLElBQUksQ0FBQyxTQUFTLEVBQUUsb0JBQW9CLENBQUMsQ0FBQztZQUN2RSxHQUFHLEVBQUUsR0FBRztZQUNSLGNBQWMsRUFBRSxDQUFDLGFBQWEsQ0FBQztZQUMvQixPQUFPLEVBQUUsc0JBQVEsQ0FBQyxPQUFPLENBQUMsRUFBRSxDQUFDO1NBQzlCLENBQUMsQ0FBQztRQUVILE1BQU0sMEJBQTBCLEdBQUcsWUFBWSxDQUFDLElBQUksQ0FBQyxXQUFXLENBQUMsc0JBQXNCLENBQUMsQ0FBQztRQUN6RiwwQkFBMEIsQ0FBQyxTQUFTLENBQUMsS0FBSyxFQUFFLElBQUksS0FBSyxDQUFDLGlCQUFpQixDQUFDLHFCQUFxQixFQUFFLHNCQUFzQixDQUFDLEVBQUUsbUJBQW1CLENBQUMsQ0FBQztRQUU3SSx3Q0FBd0M7UUFDeEMsMkRBQTJEO1FBQzNELE1BQU0sd0JBQXdCLEdBQUcsSUFBSSxZQUFZLENBQUMsY0FBYyxDQUFDLElBQUksRUFBRSwrQkFBK0IsRUFBRTtZQUN0RyxPQUFPLEVBQUUsTUFBTSxDQUFDLE9BQU8sQ0FBQyxXQUFXO1lBQ25DLE9BQU8sRUFBRSwrQkFBK0I7WUFDeEMsSUFBSSxFQUFFLE1BQU0sQ0FBQyxJQUFJLENBQUMsU0FBUyxDQUFDLElBQUksQ0FBQyxJQUFJLENBQUMsU0FBUyxFQUFFLHVCQUF1QixDQUFDLENBQUM7WUFDMUUsR0FBRyxFQUFFLEdBQUc7WUFDUixjQUFjLEVBQUUsQ0FBQyxhQUFhLENBQUM7WUFDL0IsT0FBTyxFQUFFLHNCQUFRLENBQUMsT0FBTyxDQUFDLEVBQUUsQ0FBQztTQUM5QixDQUFDLENBQUM7UUFFSCxNQUFNLDZCQUE2QixHQUFHLFlBQVksQ0FBQyxJQUFJLENBQUMsV0FBVyxDQUFDLDBCQUEwQixDQUFDLENBQUM7UUFDaEcsNkJBQTZCLENBQUMsU0FBUyxDQUFDLEtBQUssRUFBRSxJQUFJLEtBQUssQ0FBQyxpQkFBaUIsQ0FBQyx3QkFBd0IsRUFBRSxzQkFBc0IsQ0FBQyxFQUFFLG1CQUFtQixDQUFDLENBQUM7UUFFbkosbUNBQW1DO1FBQ25DLHNEQUFzRDtRQUN0RCxNQUFNLG1CQUFtQixHQUFHLElBQUksWUFBWSxDQUFDLGNBQWMsQ0FBQyxJQUFJLEVBQUUsMEJBQTBCLEVBQUU7WUFDNUYsT0FBTyxFQUFFLE1BQU0sQ0FBQyxPQUFPLENBQUMsV0FBVztZQUNuQyxPQUFPLEVBQUUsMEJBQTBCO1lBQ25DLElBQUksRUFBRSxNQUFNLENBQUMsSUFBSSxDQUFDLFNBQVMsQ0FBQyxJQUFJLENBQUMsSUFBSSxDQUFDLFNBQVMsRUFBRSxrQkFBa0IsQ0FBQyxDQUFDO1lBQ3JFLEdBQUcsRUFBRSxHQUFHO1lBQ1IsY0FBYyxFQUFFLENBQUMsYUFBYSxDQUFDO1lBQy9CLE9BQU8sRUFBRSxzQkFBUSxDQUFDLE9BQU8sQ0FBQyxFQUFFLENBQUM7U0FDOUIsQ0FBQyxDQUFDO1FBRUgsTUFBTSx3QkFBd0IsR0FBRyxZQUFZLENBQUMsSUFBSSxDQUFDLFdBQVcsQ0FBQyxvQkFBb0IsQ0FBQyxDQUFDO1FBQ3JGLHdCQUF3QixDQUFDLFNBQVMsQ0FBQyxNQUFNLEVBQUUsSUFBSSxLQUFLLENBQUMsaUJBQWlCLENBQUMsbUJBQW1CLEVBQUUsc0JBQXNCLENBQUMsRUFBRSxtQkFBbUIsQ0FBQyxDQUFDO1FBRTFJLDhCQUE4QjtRQUM5QixpREFBaUQ7UUFDakQsTUFBTSxjQUFjLEdBQUcsSUFBSSxZQUFZLENBQUMsY0FBYyxDQUFDLElBQUksRUFBRSxxQkFBcUIsRUFBRTtZQUNsRixPQUFPLEVBQUUsTUFBTSxDQUFDLE9BQU8sQ0FBQyxXQUFXO1lBQ25DLE9BQU8sRUFBRSxxQkFBcUI7WUFDOUIsSUFBSSxFQUFFLE1BQU0sQ0FBQyxJQUFJLENBQUMsU0FBUyxDQUFDLElBQUksQ0FBQyxJQUFJLENBQUMsU0FBUyxFQUFFLGFBQWEsQ0FBQyxDQUFDO1lBQ2hFLEdBQUcsRUFBRSxHQUFHO1lBQ1IsY0FBYyxFQUFFLENBQUMsYUFBYSxDQUFDO1lBQy9CLE9BQU8sRUFBRSxzQkFBUSxDQUFDLE9BQU8sQ0FBQyxFQUFFLENBQUM7U0FDOUIsQ0FBQyxDQUFDO1FBRUgsTUFBTSxtQkFBbUIsR0FBRyxZQUFZLENBQUMsSUFBSSxDQUFDLFdBQVcsQ0FBQyxjQUFjLENBQUMsQ0FBQztRQUMxRSxtQkFBbUIsQ0FBQyxTQUFTLENBQUMsTUFBTSxFQUFFLElBQUksS0FBSyxDQUFDLGlCQUFpQixDQUFDLGNBQWMsRUFBRSxzQkFBc0IsQ0FBQyxFQUFFLG1CQUFtQixDQUFDLENBQUM7UUFFaEksd0NBQXdDO1FBQ3hDLDJEQUEyRDtRQUMzRCxNQUFNLHdCQUF3QixHQUFHLElBQUksWUFBWSxDQUFDLGNBQWMsQ0FBQyxJQUFJLEVBQUUsK0JBQStCLEVBQUU7WUFDdEcsT0FBTyxFQUFFLE1BQU0sQ0FBQyxPQUFPLENBQUMsV0FBVztZQUNuQyxPQUFPLEVBQUUsK0JBQStCO1lBQ3hDLElBQUksRUFBRSxNQUFNLENBQUMsSUFBSSxDQUFDLFNBQVMsQ0FBQyxJQUFJLENBQUMsSUFBSSxDQUFDLFNBQVMsRUFBRSx1QkFBdUIsQ0FBQyxDQUFDO1lBQzFFLEdBQUcsRUFBRSxHQUFHO1lBQ1IsY0FBYyxFQUFFLENBQUMsYUFBYSxDQUFDO1lBQy9CLE9BQU8sRUFBRSxzQkFBUSxDQUFDLE9BQU8sQ0FBQyxFQUFFLENBQUM7U0FDOUIsQ0FBQyxDQUFDO1FBRUgsTUFBTSw2QkFBNkIsR0FBRyxZQUFZLENBQUMsSUFBSSxDQUFDLFdBQVcsQ0FBQyx5QkFBeUIsQ0FBQyxDQUFDO1FBQy9GLDZCQUE2QixDQUFDLFNBQVMsQ0FBQyxNQUFNLEVBQUUsSUFBSSxLQUFLLENBQUMsaUJBQWlCLENBQUMsd0JBQXdCLEVBQUUsc0JBQXNCLENBQUMsRUFBRSxtQkFBbUIsQ0FBQyxDQUFDO0lBQ3RKLENBQUM7Q0FDRjtBQS9URCxvREErVEMiLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgKiBhcyBjZGsgZnJvbSAnYXdzLWNkay1saWInO1xyXG5pbXBvcnQgeyBDb25zdHJ1Y3QgfSBmcm9tICdjb25zdHJ1Y3RzJztcclxuaW1wb3J0ICogYXMgYXBpZ3cgZnJvbSBcImF3cy1jZGstbGliL2F3cy1hcGlnYXRld2F5XCI7XHJcbmltcG9ydCAqIGFzIGxhbWJkYSBmcm9tIFwiYXdzLWNkay1saWIvYXdzLWxhbWJkYVwiO1xyXG5pbXBvcnQgKiBhcyBsYW1iZGFOb2RlanMgZnJvbSAnYXdzLWNkay1saWIvYXdzLWxhbWJkYS1ub2RlanMnO1xyXG5pbXBvcnQgKiBhcyBwYXRoIGZyb20gJ25vZGU6cGF0aCc7XHJcbmltcG9ydCAqIGFzIGVjMiBmcm9tICdhd3MtY2RrLWxpYi9hd3MtZWMyJztcclxuaW1wb3J0IHsgRHVyYXRpb24gfSBmcm9tICdhd3MtY2RrLWxpYic7XHJcblxyXG5leHBvcnQgY2xhc3MgU2hvcGNvbXBCYWNrZW5kU3RhY2sgZXh0ZW5kcyBjZGsuU3RhY2sge1xyXG4gIGNvbnN0cnVjdG9yKHNjb3BlOiBDb25zdHJ1Y3QsIGlkOiBzdHJpbmcsIHByb3BzPzogY2RrLlN0YWNrUHJvcHMpIHtcclxuICAgIHN1cGVyKHNjb3BlLCBpZCwgcHJvcHMpO1xyXG5cclxuICAgIGNvbnN0IHZwYyA9IGVjMi5WcGMuZnJvbVZwY0F0dHJpYnV0ZXModGhpcywgJ1ZQQycsIHtcclxuICAgICAgdnBjSWQ6ICd2cGMtMGU4YTYwZmFiZDdmZjk5ZTMnLFxyXG4gICAgICBhdmFpbGFiaWxpdHlab25lczogWyd1cy1lYXN0LTFhJywgJ3VzLWVhc3QtMWInLCAndXMtZWFzdC0xYyddLFxyXG4gICAgICBwcml2YXRlU3VibmV0SWRzOiBbJ3N1Ym5ldC0wZjIxMWNkMzQ1NzY0ODQ4ZCcsICdzdWJuZXQtMGMxMjczNTlkMzZiZGU3OTgnLCAnc3VibmV0LTBhNzlhYWY2NDA5NTZiOGJjJ10sXHJcbiAgICB9KTtcclxuXHJcbiAgICBjb25zdCBzZWN1cml0eUdyb3VwID0gZWMyLlNlY3VyaXR5R3JvdXAuZnJvbVNlY3VyaXR5R3JvdXBJZCh0aGlzLCAnU0cnLCAnc2ctMDQxMDI3NGI1MmY2YTU4NTgnLCB7XHJcbiAgICAgIG11dGFibGU6IGZhbHNlXHJcbiAgICB9KTtcclxuXHJcbiAgICAvLyBDcmVhdGUgQVBJIEdhdGV3YXlcclxuICAgIGNvbnN0IGFwaV9lbmRwb2ludCA9IG5ldyBhcGlndy5SZXN0QXBpKHRoaXMsIGBzaG9wY29tcGFwaWAsIHtcclxuICAgICAgcmVzdEFwaU5hbWU6IGBTaG9wY29tcEFQSWAsXHJcbiAgICAgIGRlZmF1bHRDb3JzUHJlZmxpZ2h0T3B0aW9uczoge1xyXG4gICAgICAgIGFsbG93T3JpZ2luczogYXBpZ3cuQ29ycy5BTExfT1JJR0lOUyxcclxuICAgICAgICBhbGxvd01ldGhvZHM6IGFwaWd3LkNvcnMuQUxMX01FVEhPRFMsXHJcbiAgICAgICAgYWxsb3dDcmVkZW50aWFsczogdHJ1ZSxcclxuICAgICAgfSxcclxuICAgIH0pO1xyXG5cclxuICAgIC8vIGh0dHBzOi8vZ2l0aHViLmNvbS9hd3MvYXdzLWNkay9ibG9iL21haW4vcGFja2FnZXMvYXdzLWNkay1saWIvYXdzLWFwaWdhdGV3YXkvUkVBRE1FLm1kXHJcbiAgICBjb25zdCBpbnRlZ3JhdGlvbl9wYXJhbWV0ZXJzID0ge1xyXG4gICAgICBwcm94eTogZmFsc2UsXHJcbiAgICAgIHBhc3N0aHJvdWdoQmVoYXZpb3I6IGFwaWd3LlBhc3N0aHJvdWdoQmVoYXZpb3IuV0hFTl9OT19NQVRDSCxcclxuXHJcbiAgICAgIGludGVncmF0aW9uUmVzcG9uc2VzOiBbXHJcbiAgICAgICAge1xyXG4gICAgICAgICAgLy8gU3VjY2Vzc2Z1bCByZXNwb25zZSBmcm9tIHRoZSBMYW1iZGEgZnVuY3Rpb24sIG5vIGZpbHRlciBkZWZpbmVkXHJcbiAgICAgICAgICBzdGF0dXNDb2RlOiAnMjAwJyxcclxuICAgICAgICAgIHJlc3BvbnNlVGVtcGxhdGVzOiB7XHJcbiAgICAgICAgICAgICdhcHBsaWNhdGlvbi9qc29uJzogJyRpbnB1dC5qc29uKFxcJyRcXCcpJyxcclxuICAgICAgICAgIH0sXHJcbiAgICAgICAgICByZXNwb25zZVBhcmFtZXRlcnM6IHtcclxuICAgICAgICAgICAgJ21ldGhvZC5yZXNwb25zZS5oZWFkZXIuQ29udGVudC1UeXBlJzogXCInYXBwbGljYXRpb24vanNvbidcIixcclxuICAgICAgICAgICAgJ21ldGhvZC5yZXNwb25zZS5oZWFkZXIuQWNjZXNzLUNvbnRyb2wtQWxsb3ctT3JpZ2luJzogXCInKidcIixcclxuICAgICAgICAgICAgJ21ldGhvZC5yZXNwb25zZS5oZWFkZXIuQWNjZXNzLUNvbnRyb2wtQWxsb3ctQ3JlZGVudGlhbHMnOiBcIid0cnVlJ1wiXHJcbiAgICAgICAgICB9LFxyXG4gICAgICAgIH0sXHJcbiAgICAgICAge1xyXG4gICAgICAgICAgLy8gRm9yIGVycm9ycywgd2UgY2hlY2sgaWYgdGhlIGVycm9yIG1lc3NhZ2UgaXMgbm90IGVtcHR5LCBnZXQgdGhlIGVycm9yIGRhdGFcclxuICAgICAgICAgIHNlbGVjdGlvblBhdHRlcm46ICcoXFxufC4pKycsXHJcbiAgICAgICAgICBzdGF0dXNDb2RlOiBcIjQwMFwiLFxyXG4gICAgICAgICAgcmVzcG9uc2VUZW1wbGF0ZXM6IHtcclxuICAgICAgICAgICAgJ2FwcGxpY2F0aW9uL2pzb24nOiBKU09OLnN0cmluZ2lmeSh7IHN0YXRlOiAnZXJyb3InLCBtZXNzYWdlOiBcIiR1dGlsLmVzY2FwZUphdmFTY3JpcHQoJGlucHV0LnBhdGgoJyQuZXJyb3JNZXNzYWdlJykpXCIgfSlcclxuICAgICAgICAgIH0sXHJcbiAgICAgICAgICByZXNwb25zZVBhcmFtZXRlcnM6IHtcclxuICAgICAgICAgICAgJ21ldGhvZC5yZXNwb25zZS5oZWFkZXIuQ29udGVudC1UeXBlJzogXCInYXBwbGljYXRpb24vanNvbidcIixcclxuICAgICAgICAgICAgJ21ldGhvZC5yZXNwb25zZS5oZWFkZXIuQWNjZXNzLUNvbnRyb2wtQWxsb3ctT3JpZ2luJzogXCInKidcIixcclxuICAgICAgICAgICAgJ21ldGhvZC5yZXNwb25zZS5oZWFkZXIuQWNjZXNzLUNvbnRyb2wtQWxsb3ctQ3JlZGVudGlhbHMnOiBcIid0cnVlJ1wiXHJcbiAgICAgICAgICB9LFxyXG4gICAgICAgIH1cclxuICAgICAgXVxyXG4gICAgfTtcclxuXHJcbiAgICBjb25zdCByZXNwb25zZV9wYXJhbWV0ZXJzID0ge1xyXG4gICAgICBtZXRob2RSZXNwb25zZXM6IFtcclxuICAgICAgICB7XHJcbiAgICAgICAgICAvLyBTdWNjZXNzZnVsIHJlc3BvbnNlIGZyb20gdGhlIGludGVncmF0aW9uXHJcbiAgICAgICAgICBzdGF0dXNDb2RlOiAnMjAwJyxcclxuICAgICAgICAgIC8vIERlZmluZSB3aGF0IHBhcmFtZXRlcnMgYXJlIGFsbG93ZWQgb3Igbm90XHJcbiAgICAgICAgICByZXNwb25zZVBhcmFtZXRlcnM6IHtcclxuICAgICAgICAgICAgJ21ldGhvZC5yZXNwb25zZS5oZWFkZXIuQ29udGVudC1UeXBlJzogdHJ1ZSxcclxuICAgICAgICAgICAgJ21ldGhvZC5yZXNwb25zZS5oZWFkZXIuQWNjZXNzLUNvbnRyb2wtQWxsb3ctT3JpZ2luJzogdHJ1ZSxcclxuICAgICAgICAgICAgJ21ldGhvZC5yZXNwb25zZS5oZWFkZXIuQWNjZXNzLUNvbnRyb2wtQWxsb3ctQ3JlZGVudGlhbHMnOiB0cnVlXHJcbiAgICAgICAgICB9LFxyXG4gICAgICAgIH0sXHJcbiAgICAgICAge1xyXG4gICAgICAgICAgLy8gU2FtZSB0aGluZyBmb3IgdGhlIGVycm9yIHJlc3BvbnNlc1xyXG4gICAgICAgICAgc3RhdHVzQ29kZTogJzQwMCcsXHJcbiAgICAgICAgICByZXNwb25zZVBhcmFtZXRlcnM6IHtcclxuICAgICAgICAgICAgJ21ldGhvZC5yZXNwb25zZS5oZWFkZXIuQ29udGVudC1UeXBlJzogdHJ1ZSxcclxuICAgICAgICAgICAgJ21ldGhvZC5yZXNwb25zZS5oZWFkZXIuQWNjZXNzLUNvbnRyb2wtQWxsb3ctT3JpZ2luJzogdHJ1ZSxcclxuICAgICAgICAgICAgJ21ldGhvZC5yZXNwb25zZS5oZWFkZXIuQWNjZXNzLUNvbnRyb2wtQWxsb3ctQ3JlZGVudGlhbHMnOiB0cnVlXHJcbiAgICAgICAgICB9LFxyXG4gICAgICAgIH1cclxuICAgICAgXVxyXG4gICAgfTtcclxuXHJcbiAgICAvLyBSZWdpc3RlckFjY291bnQgTGFtYmRhIEZ1bmN0aW9uXHJcbiAgICBjb25zdCByZWdpc3RlckFjY291bnRfZm4gPSBuZXcgbGFtYmRhTm9kZWpzLk5vZGVqc0Z1bmN0aW9uKHRoaXMsICdSZWdpc3RlckFjY291bnRGdW5jdGlvbicsIHtcclxuICAgICAgcnVudGltZTogbGFtYmRhLlJ1bnRpbWUuTk9ERUpTXzIyX1gsXHJcbiAgICAgIGhhbmRsZXI6ICdyZWdpc3RlckFjY291bnQuaGFuZGxlcicsXHJcbiAgICAgIGNvZGU6IGxhbWJkYS5Db2RlLmZyb21Bc3NldChwYXRoLmpvaW4oX19kaXJuYW1lLCAnUmVnaXN0ZXJBY2NvdW50JykpLFxyXG4gICAgICB2cGM6IHZwYyxcclxuICAgICAgc2VjdXJpdHlHcm91cHM6IFtzZWN1cml0eUdyb3VwXSxcclxuICAgICAgdGltZW91dDogRHVyYXRpb24uc2Vjb25kcygzMCksXHJcbiAgICB9KTtcclxuXHJcbiAgICBjb25zdCByZWdpc3RlckFjY291bnRSZXNvdXJjZSA9IGFwaV9lbmRwb2ludC5yb290LmFkZFJlc291cmNlKCdyZWdpc3Rlci1hY2NvdW50Jyk7XHJcbiAgICByZWdpc3RlckFjY291bnRSZXNvdXJjZS5hZGRNZXRob2QoJ1BPU1QnLCBuZXcgYXBpZ3cuTGFtYmRhSW50ZWdyYXRpb24ocmVnaXN0ZXJBY2NvdW50X2ZuLCBpbnRlZ3JhdGlvbl9wYXJhbWV0ZXJzKSwgcmVzcG9uc2VfcGFyYW1ldGVycyk7XHJcblxyXG4gICAgLy8gTG9naW5Ub0FjY291bnQgTGFtYmRhIEZ1bmN0aW9uXHJcbiAgICAvLyBVc2VzIGNvZGUgZnJvbSB0aGUgYGxpYi9Mb2dpbmAgZGlyZWN0b3J5XHJcbiAgICBjb25zdCBsb2dpblRvQWNjb3VudF9mbiA9IG5ldyBsYW1iZGFOb2RlanMuTm9kZWpzRnVuY3Rpb24odGhpcywgJ0xvZ2luVG9BY2NvdW50RnVuY3Rpb24nLCB7XHJcbiAgICAgIHJ1bnRpbWU6IGxhbWJkYS5SdW50aW1lLk5PREVKU18yMl9YLFxyXG4gICAgICBoYW5kbGVyOiAnbG9naW4uaGFuZGxlcicsXHJcbiAgICAgIGNvZGU6IGxhbWJkYS5Db2RlLmZyb21Bc3NldChwYXRoLmpvaW4oX19kaXJuYW1lLCAnTG9naW4nKSksXHJcbiAgICAgIHZwYzogdnBjLFxyXG4gICAgICBzZWN1cml0eUdyb3VwczogW3NlY3VyaXR5R3JvdXBdLFxyXG4gICAgICB0aW1lb3V0OiBEdXJhdGlvbi5zZWNvbmRzKDMwKSxcclxuICAgIH0pO1xyXG5cclxuICAgIGNvbnN0IGxvZ2luVG9BY2NvdW50UmVzb3VyY2UgPSBhcGlfZW5kcG9pbnQucm9vdC5hZGRSZXNvdXJjZSgnbG9naW4tdG8tYWNjb3VudCcpO1xyXG4gICAgbG9naW5Ub0FjY291bnRSZXNvdXJjZS5hZGRNZXRob2QoJ1BPU1QnLCBuZXcgYXBpZ3cuTGFtYmRhSW50ZWdyYXRpb24obG9naW5Ub0FjY291bnRfZm4sIGludGVncmF0aW9uX3BhcmFtZXRlcnMpLCByZXNwb25zZV9wYXJhbWV0ZXJzKTtcclxuXHJcbiAgICAvLyBBZGRJdGVtVG9MaXN0IExhbWJkYSBGdW5jdGlvblxyXG4gICAgLy8gVXNlcyBjb2RlIGZyb20gdGhlIGBsaWIvYWRkSXRlbVRvTGlzdGAgZGlyZWN0b3J5XHJcbiAgICBjb25zdCBhZGRJdGVtVG9MaXN0X2ZuID0gbmV3IGxhbWJkYU5vZGVqcy5Ob2RlanNGdW5jdGlvbih0aGlzLCAnQWRkSXRlbVRvTGlzdEZ1bmN0aW9uJywge1xyXG4gICAgICBydW50aW1lOiBsYW1iZGEuUnVudGltZS5OT0RFSlNfMjJfWCxcclxuICAgICAgaGFuZGxlcjogJ2FkZEl0ZW1Ub0xpc3QuaGFuZGxlcicsXHJcbiAgICAgIGNvZGU6IGxhbWJkYS5Db2RlLmZyb21Bc3NldChwYXRoLmpvaW4oX19kaXJuYW1lLCAnYWRkSXRlbVRvTGlzdCcpKSxcclxuICAgICAgdnBjOiB2cGMsXHJcbiAgICAgIHNlY3VyaXR5R3JvdXBzOiBbc2VjdXJpdHlHcm91cF0sXHJcbiAgICAgIHRpbWVvdXQ6IER1cmF0aW9uLnNlY29uZHMoMzApLFxyXG4gICAgfSk7XHJcblxyXG4gICAgY29uc3QgYWRkSXRlbVRvTGlzdFJlc291cmNlID0gYXBpX2VuZHBvaW50LnJvb3QuYWRkUmVzb3VyY2UoJ2FkZC1pdGVtLXRvLWxpc3QnKTtcclxuICAgIGFkZEl0ZW1Ub0xpc3RSZXNvdXJjZS5hZGRNZXRob2QoJ1BPU1QnLCBuZXcgYXBpZ3cuTGFtYmRhSW50ZWdyYXRpb24oYWRkSXRlbVRvTGlzdF9mbiwgaW50ZWdyYXRpb25fcGFyYW1ldGVycyksIHJlc3BvbnNlX3BhcmFtZXRlcnMpO1xyXG5cclxuICAgIC8vIENyZWF0ZUxpc3QgTGFtYmRhIEZ1bmN0aW9uXHJcbiAgICAvLyBVc2VzIGNvZGUgZnJvbSB0aGUgYGxpYi9jcmVhdGVMaXN0YCBkaXJlY3RvcnlcclxuICAgIGNvbnN0IGNyZWF0ZUxpc3RfZm4gPSBuZXcgbGFtYmRhTm9kZWpzLk5vZGVqc0Z1bmN0aW9uKHRoaXMsICdDcmVhdGVMaXN0RnVuY3Rpb24nLCB7XHJcbiAgICAgIHJ1bnRpbWU6IGxhbWJkYS5SdW50aW1lLk5PREVKU18yMl9YLFxyXG4gICAgICBoYW5kbGVyOiAnY3JlYXRlTGlzdC5oYW5kbGVyJyxcclxuICAgICAgY29kZTogbGFtYmRhLkNvZGUuZnJvbUFzc2V0KHBhdGguam9pbihfX2Rpcm5hbWUsICdjcmVhdGVMaXN0JykpLFxyXG4gICAgICB2cGM6IHZwYyxcclxuICAgICAgc2VjdXJpdHlHcm91cHM6IFtzZWN1cml0eUdyb3VwXSxcclxuICAgICAgdGltZW91dDogRHVyYXRpb24uc2Vjb25kcygzMCksXHJcbiAgICB9KTtcclxuXHJcbiAgICBjb25zdCBjcmVhdGVMaXN0UmVzb3VyY2UgPSBhcGlfZW5kcG9pbnQucm9vdC5hZGRSZXNvdXJjZSgnY3JlYXRlLWxpc3QnKTtcclxuICAgIGNyZWF0ZUxpc3RSZXNvdXJjZS5hZGRNZXRob2QoJ1BPU1QnLCBuZXcgYXBpZ3cuTGFtYmRhSW50ZWdyYXRpb24oY3JlYXRlTGlzdF9mbiwgaW50ZWdyYXRpb25fcGFyYW1ldGVycyksIHJlc3BvbnNlX3BhcmFtZXRlcnMpO1xyXG5cclxuICAgIC8vIFJlbW92ZUl0ZW1Gcm9tTGlzdCBMYW1iZGEgRnVuY3Rpb25cclxuICAgIC8vIFVzZXMgY29kZSBmcm9tIHRoZSBgbGliL3JlbW92ZUl0ZW1Gcm9tTGlzdGAgZGlyZWN0b3J5XHJcbiAgICBjb25zdCByZW1vdmVJdGVtRnJvbUxpc3RfZm4gPSBuZXcgbGFtYmRhTm9kZWpzLk5vZGVqc0Z1bmN0aW9uKHRoaXMsICdSZW1vdmVJdGVtRnJvbUxpc3RGdW5jdGlvbicsIHtcclxuICAgICAgcnVudGltZTogbGFtYmRhLlJ1bnRpbWUuTk9ERUpTXzIyX1gsXHJcbiAgICAgIGhhbmRsZXI6ICdyZW1vdmVJdGVtRnJvbUxpc3QuaGFuZGxlcicsXHJcbiAgICAgIGNvZGU6IGxhbWJkYS5Db2RlLmZyb21Bc3NldChwYXRoLmpvaW4oX19kaXJuYW1lLCAncmVtb3ZlSXRlbUZyb21MaXN0JykpLFxyXG4gICAgICB2cGM6IHZwYyxcclxuICAgICAgc2VjdXJpdHlHcm91cHM6IFtzZWN1cml0eUdyb3VwXSxcclxuICAgICAgdGltZW91dDogRHVyYXRpb24uc2Vjb25kcygzMCksXHJcbiAgICB9KTtcclxuXHJcbiAgICBjb25zdCByZW1vdmVJdGVtRnJvbUxpc3RSZXNvdXJjZSA9IGFwaV9lbmRwb2ludC5yb290LmFkZFJlc291cmNlKCdyZW1vdmUtaXRlbS1mcm9tLWxpc3QnKTtcclxuICAgIHJlbW92ZUl0ZW1Gcm9tTGlzdFJlc291cmNlLmFkZE1ldGhvZCgnUE9TVCcsIG5ldyBhcGlndy5MYW1iZGFJbnRlZ3JhdGlvbihyZW1vdmVJdGVtRnJvbUxpc3RfZm4sIGludGVncmF0aW9uX3BhcmFtZXRlcnMpLCByZXNwb25zZV9wYXJhbWV0ZXJzKTtcclxuXHJcbiAgICAvLyBDcmVhdGVSZWNlaXB0IExhbWJkYSBGdW5jdGlvblxyXG4gICAgLy8gVXNlcyBjb2RlIGZyb20gdGhlIGBsaWIvQ3JlYXRlUmVjZWlwdGAgZGlyZWN0b3J5XHJcbiAgICBjb25zdCBjcmVhdGVSZWNlaXB0X2ZuID0gbmV3IGxhbWJkYU5vZGVqcy5Ob2RlanNGdW5jdGlvbih0aGlzLCAnQ3JlYXRlUmVjZWlwdEZ1bmN0aW9uJywge1xyXG4gICAgICBydW50aW1lOiBsYW1iZGEuUnVudGltZS5OT0RFSlNfMjJfWCxcclxuICAgICAgaGFuZGxlcjogJ2NyZWF0ZVJlY2VpcHQuaGFuZGxlcicsXHJcbiAgICAgIGNvZGU6IGxhbWJkYS5Db2RlLmZyb21Bc3NldChwYXRoLmpvaW4oX19kaXJuYW1lLCAnQ3JlYXRlUmVjZWlwdCcpKSxcclxuICAgICAgdnBjOiB2cGMsXHJcbiAgICAgIHNlY3VyaXR5R3JvdXBzOiBbc2VjdXJpdHlHcm91cF0sXHJcbiAgICAgIHRpbWVvdXQ6IER1cmF0aW9uLnNlY29uZHMoMzApLFxyXG4gICAgfSk7XHJcblxyXG4gICAgY29uc3QgY3JlYXRlUmVjZWlwdFJlc291cmNlID0gYXBpX2VuZHBvaW50LnJvb3QuYWRkUmVzb3VyY2UoJ2NyZWF0ZS1yZWNlaXB0Jyk7XHJcbiAgICBjcmVhdGVSZWNlaXB0UmVzb3VyY2UuYWRkTWV0aG9kKCdQT1NUJywgbmV3IGFwaWd3LkxhbWJkYUludGVncmF0aW9uKGNyZWF0ZVJlY2VpcHRfZm4sIGludGVncmF0aW9uX3BhcmFtZXRlcnMpLCByZXNwb25zZV9wYXJhbWV0ZXJzKTtcclxuXHJcbiAgICAvLyBBZGRTdG9yZVRvQ2hhaW4gTGFtYmRhIEZ1bmN0aW9uXHJcbiAgICAvLyBVc2VzIGNvZGUgZnJvbSB0aGUgYGxpYi9BZGRTdG9yZVRvQ2hhaW5gIGRpcmVjdG9yeVxyXG4gICAgY29uc3QgYWRkU3RvcmVUb0NoYWluX2ZuID0gbmV3IGxhbWJkYU5vZGVqcy5Ob2RlanNGdW5jdGlvbih0aGlzLCAnQWRkU3RvcmVUb0NoYWluRnVuY3Rpb24nLCB7XHJcbiAgICAgIHJ1bnRpbWU6IGxhbWJkYS5SdW50aW1lLk5PREVKU18yMl9YLFxyXG4gICAgICBoYW5kbGVyOiAnYWRkU3RvcmVUb0NoYWluLmhhbmRsZXInLFxyXG4gICAgICBjb2RlOiBsYW1iZGEuQ29kZS5mcm9tQXNzZXQocGF0aC5qb2luKF9fZGlybmFtZSwgJ0FkZFN0b3JlVG9DaGFpbicpKSxcclxuICAgICAgdnBjOiB2cGMsXHJcbiAgICAgIHNlY3VyaXR5R3JvdXBzOiBbc2VjdXJpdHlHcm91cF0sXHJcbiAgICAgIHRpbWVvdXQ6IER1cmF0aW9uLnNlY29uZHMoMzApLFxyXG4gICAgfSk7XHJcblxyXG4gICAgY29uc3QgYWRkU3RvcmVUb0NoYWluUmVzb3VyY2UgPSBhcGlfZW5kcG9pbnQucm9vdC5hZGRSZXNvdXJjZSgnYWRkLXN0b3JlLXRvLWNoYWluJyk7XHJcbiAgICBhZGRTdG9yZVRvQ2hhaW5SZXNvdXJjZS5hZGRNZXRob2QoJ1BPU1QnLCBuZXcgYXBpZ3cuTGFtYmRhSW50ZWdyYXRpb24oYWRkU3RvcmVUb0NoYWluX2ZuLCBpbnRlZ3JhdGlvbl9wYXJhbWV0ZXJzKSwgcmVzcG9uc2VfcGFyYW1ldGVycyk7XHJcblxyXG4gICAgLy8gQ3JlYXRlU3RvcmVDaGFpbiBMYW1iZGEgRnVuY3Rpb25cclxuICAgIC8vIFVzZXMgY29kZSBmcm9tIHRoZSBgbGliL2NyZWF0ZVN0b3JlQ2hhaW5gIGRpcmVjdG9yeVxyXG4gICAgY29uc3QgY3JlYXRlU3RvcmVDaGFpbl9mbiA9IG5ldyBsYW1iZGFOb2RlanMuTm9kZWpzRnVuY3Rpb24odGhpcywgJ0NyZWF0ZVN0b3JlQ2hhaW5GdW5jdGlvbicsIHtcclxuICAgICAgcnVudGltZTogbGFtYmRhLlJ1bnRpbWUuTk9ERUpTXzIyX1gsXHJcbiAgICAgIGhhbmRsZXI6ICdjcmVhdGVTdG9yZUNoYWluLmhhbmRsZXInLFxyXG4gICAgICBjb2RlOiBsYW1iZGEuQ29kZS5mcm9tQXNzZXQocGF0aC5qb2luKF9fZGlybmFtZSwgJ2NyZWF0ZVN0b3JlQ2hhaW4nKSksXHJcbiAgICAgIHZwYzogdnBjLFxyXG4gICAgICBzZWN1cml0eUdyb3VwczogW3NlY3VyaXR5R3JvdXBdLFxyXG4gICAgICB0aW1lb3V0OiBEdXJhdGlvbi5zZWNvbmRzKDMwKSxcclxuICAgIH0pO1xyXG5cclxuICAgIGNvbnN0IGNyZWF0ZVN0b3JlQ2hhaW5SZXNvdXJjZSA9IGFwaV9lbmRwb2ludC5yb290LmFkZFJlc291cmNlKCdjcmVhdGUtc3RvcmUtY2hhaW4nKTtcclxuICAgIGNyZWF0ZVN0b3JlQ2hhaW5SZXNvdXJjZS5hZGRNZXRob2QoJ1BPU1QnLCBuZXcgYXBpZ3cuTGFtYmRhSW50ZWdyYXRpb24oY3JlYXRlU3RvcmVDaGFpbl9mbiwgaW50ZWdyYXRpb25fcGFyYW1ldGVycyksIHJlc3BvbnNlX3BhcmFtZXRlcnMpO1xyXG5cclxuICAgIC8vIExpc3RTdG9yZUNoYWlucyBMYW1iZGEgRnVuY3Rpb25cclxuICAgIC8vIFVzZXMgY29kZSBmcm9tIHRoZSBgbGliL2xpc3RTdG9yZUNoYWluc2AgZGlyZWN0b3J5XHJcbiAgICBjb25zdCBsaXN0U3RvcmVDaGFpbnNfZm4gPSBuZXcgbGFtYmRhTm9kZWpzLk5vZGVqc0Z1bmN0aW9uKHRoaXMsICdMaXN0U3RvcmVDaGFpbnNGdW5jdGlvbicsIHtcclxuICAgICAgcnVudGltZTogbGFtYmRhLlJ1bnRpbWUuTk9ERUpTXzIyX1gsXHJcbiAgICAgIGhhbmRsZXI6ICdsaXN0U3RvcmVDaGFpbnMuaGFuZGxlcicsXHJcbiAgICAgIGNvZGU6IGxhbWJkYS5Db2RlLmZyb21Bc3NldChwYXRoLmpvaW4oX19kaXJuYW1lLCAnbGlzdFN0b3JlQ2hhaW5zJykpLFxyXG4gICAgICB2cGM6IHZwYyxcclxuICAgICAgc2VjdXJpdHlHcm91cHM6IFtzZWN1cml0eUdyb3VwXSxcclxuICAgICAgdGltZW91dDogRHVyYXRpb24uc2Vjb25kcygzMCksXHJcbiAgICB9KTtcclxuXHJcbiAgICBjb25zdCBsaXN0U3RvcmVDaGFpbnNSZXNvdXJjZSA9IGFwaV9lbmRwb2ludC5yb290LmFkZFJlc291cmNlKCdsaXN0LXN0b3JlLWNoYWlucycpO1xyXG4gICAgbGlzdFN0b3JlQ2hhaW5zUmVzb3VyY2UuYWRkTWV0aG9kKCdHRVQnLCBuZXcgYXBpZ3cuTGFtYmRhSW50ZWdyYXRpb24obGlzdFN0b3JlQ2hhaW5zX2ZuLCBpbnRlZ3JhdGlvbl9wYXJhbWV0ZXJzKSwgcmVzcG9uc2VfcGFyYW1ldGVycyk7XHJcblxyXG4gICAgLy8gVmlld1Nob3BwZXJEYXNoYm9hcmQgTGFtYmRhIEZ1bmN0aW9uXHJcbiAgICAvLyBVc2VzIGNvZGUgZnJvbSB0aGUgYGxpYi92aWV3U2hvcHBlckRhc2hib2FyZGAgZGlyZWN0b3J5XHJcbiAgICBjb25zdCB2aWV3U2hvcHBlckRhc2hib2FyZF9mbiA9IG5ldyBsYW1iZGFOb2RlanMuTm9kZWpzRnVuY3Rpb24odGhpcywgJ1ZpZXdTaG9wcGVyRGFzaGJvYXJkRnVuY3Rpb24nLCB7XHJcbiAgICAgIHJ1bnRpbWU6IGxhbWJkYS5SdW50aW1lLk5PREVKU18yMl9YLFxyXG4gICAgICBoYW5kbGVyOiAndmlld1Nob3BwZXJEYXNoYm9hcmQuaGFuZGxlcicsXHJcbiAgICAgIGNvZGU6IGxhbWJkYS5Db2RlLmZyb21Bc3NldChwYXRoLmpvaW4oX19kaXJuYW1lLCAndmlld1Nob3BwZXJEYXNoYm9hcmQnKSksXHJcbiAgICAgIHZwYzogdnBjLFxyXG4gICAgICBzZWN1cml0eUdyb3VwczogW3NlY3VyaXR5R3JvdXBdLFxyXG4gICAgICB0aW1lb3V0OiBEdXJhdGlvbi5zZWNvbmRzKDMwKSxcclxuICAgIH0pO1xyXG5cclxuICAgIGNvbnN0IHZpZXdTaG9wcGVyRGFzaGJvYXJkUmVzb3VyY2UgPSBhcGlfZW5kcG9pbnQucm9vdC5hZGRSZXNvdXJjZSgndmlldy1zaG9wcGVyLWRhc2hib2FyZCcpO1xyXG4gICAgdmlld1Nob3BwZXJEYXNoYm9hcmRSZXNvdXJjZS5hZGRNZXRob2QoJ0dFVCcsIG5ldyBhcGlndy5MYW1iZGFJbnRlZ3JhdGlvbih2aWV3U2hvcHBlckRhc2hib2FyZF9mbiwgaW50ZWdyYXRpb25fcGFyYW1ldGVycyksIHJlc3BvbnNlX3BhcmFtZXRlcnMpO1xyXG5cclxuICAgIC8vIEFkbWluTG9naW4gTGFtYmRhIEZ1bmN0aW9uXHJcbiAgICAvLyBVc2VzIGNvZGUgZnJvbSB0aGUgYGxpYi9BZG1pbkxvZ2luYCBkaXJlY3RvcnlcclxuICAgIGNvbnN0IGFkbWluTG9naW5fZm4gPSBuZXcgbGFtYmRhTm9kZWpzLk5vZGVqc0Z1bmN0aW9uKHRoaXMsICdBZG1pbkxvZ2luRnVuY3Rpb24nLCB7XHJcbiAgICAgIHJ1bnRpbWU6IGxhbWJkYS5SdW50aW1lLk5PREVKU18yMl9YLFxyXG4gICAgICBoYW5kbGVyOiAnYWRtaW5Mb2dpbi5oYW5kbGVyJyxcclxuICAgICAgY29kZTogbGFtYmRhLkNvZGUuZnJvbUFzc2V0KHBhdGguam9pbihfX2Rpcm5hbWUsICdBZG1pbkxvZ2luJykpLFxyXG4gICAgICB2cGM6IHZwYyxcclxuICAgICAgc2VjdXJpdHlHcm91cHM6IFtzZWN1cml0eUdyb3VwXSxcclxuICAgICAgdGltZW91dDogRHVyYXRpb24uc2Vjb25kcygzMCksXHJcbiAgICB9KTtcclxuXHJcbiAgICBjb25zdCBhZG1pbkxvZ2luUmVzb3VyY2UgPSBhcGlfZW5kcG9pbnQucm9vdC5hZGRSZXNvdXJjZSgnYWRtaW4tbG9naW4nKTtcclxuICAgIGFkbWluTG9naW5SZXNvdXJjZS5hZGRNZXRob2QoJ1BPU1QnLCBuZXcgYXBpZ3cuTGFtYmRhSW50ZWdyYXRpb24oYWRtaW5Mb2dpbl9mbiwgaW50ZWdyYXRpb25fcGFyYW1ldGVycyksIHJlc3BvbnNlX3BhcmFtZXRlcnMpO1xyXG5cclxuICAgIC8vIFJlZ2lzdGVyQWRtaW4gTGFtYmRhIEZ1bmN0aW9uXHJcbiAgICAvLyBVc2VzIGNvZGUgZnJvbSB0aGUgYGxpYi9SZWdpc3RlckFkbWluYCBkaXJlY3RvcnlcclxuICAgIGNvbnN0IHJlZ2lzdGVyQWRtaW5fZm4gPSBuZXcgbGFtYmRhTm9kZWpzLk5vZGVqc0Z1bmN0aW9uKHRoaXMsICdSZWdpc3RlckFkbWluRnVuY3Rpb24nLCB7XHJcbiAgICAgIHJ1bnRpbWU6IGxhbWJkYS5SdW50aW1lLk5PREVKU18yMl9YLFxyXG4gICAgICBoYW5kbGVyOiAncmVnaXN0ZXJBZG1pbi5oYW5kbGVyJyxcclxuICAgICAgY29kZTogbGFtYmRhLkNvZGUuZnJvbUFzc2V0KHBhdGguam9pbihfX2Rpcm5hbWUsICdSZWdpc3RlckFkbWluJykpLFxyXG4gICAgICB2cGM6IHZwYyxcclxuICAgICAgc2VjdXJpdHlHcm91cHM6IFtzZWN1cml0eUdyb3VwXSxcclxuICAgICAgdGltZW91dDogRHVyYXRpb24uc2Vjb25kcygzMCksXHJcbiAgICB9KTtcclxuXHJcbiAgICBjb25zdCByZWdpc3RlckFkbWluUmVzb3VyY2UgPSBhcGlfZW5kcG9pbnQucm9vdC5hZGRSZXNvdXJjZSgncmVnaXN0ZXItYWRtaW4nKTtcclxuICAgIHJlZ2lzdGVyQWRtaW5SZXNvdXJjZS5hZGRNZXRob2QoJ1BPU1QnLCBuZXcgYXBpZ3cuTGFtYmRhSW50ZWdyYXRpb24ocmVnaXN0ZXJBZG1pbl9mbiwgaW50ZWdyYXRpb25fcGFyYW1ldGVycyksIHJlc3BvbnNlX3BhcmFtZXRlcnMpO1xyXG5cclxuICAgIC8vIFNob3dBZG1pbkRhc2hib2FyZCBMYW1iZGEgRnVuY3Rpb25cclxuICAgIC8vIFVzZXMgY29kZSBmcm9tIHRoZSBgbGliL1Nob3dBZG1pbkRhc2hib2FyZGAgZGlyZWN0b3J5XHJcbiAgICBjb25zdCBzaG93QWRtaW5EYXNoYm9hcmRfZm4gPSBuZXcgbGFtYmRhTm9kZWpzLk5vZGVqc0Z1bmN0aW9uKHRoaXMsICdTaG93QWRtaW5EYXNoYm9hcmRGdW5jdGlvbicsIHtcclxuICAgICAgcnVudGltZTogbGFtYmRhLlJ1bnRpbWUuTk9ERUpTXzIyX1gsXHJcbiAgICAgIGhhbmRsZXI6ICdzaG93QWRtaW5EYXNoYm9hcmQuaGFuZGxlcicsXHJcbiAgICAgIGNvZGU6IGxhbWJkYS5Db2RlLmZyb21Bc3NldChwYXRoLmpvaW4oX19kaXJuYW1lLCAnU2hvd0FkbWluRGFzaGJvYXJkJykpLFxyXG4gICAgICB2cGM6IHZwYyxcclxuICAgICAgc2VjdXJpdHlHcm91cHM6IFtzZWN1cml0eUdyb3VwXSxcclxuICAgICAgdGltZW91dDogRHVyYXRpb24uc2Vjb25kcygzMCksXHJcbiAgICB9KTtcclxuXHJcbiAgICBjb25zdCBzaG93QWRtaW5EYXNoYm9hcmRSZXNvdXJjZSA9IGFwaV9lbmRwb2ludC5yb290LmFkZFJlc291cmNlKCdzaG93LWFkbWluLWRhc2hib2FyZCcpO1xyXG4gICAgc2hvd0FkbWluRGFzaGJvYXJkUmVzb3VyY2UuYWRkTWV0aG9kKCdHRVQnLCBuZXcgYXBpZ3cuTGFtYmRhSW50ZWdyYXRpb24oc2hvd0FkbWluRGFzaGJvYXJkX2ZuLCBpbnRlZ3JhdGlvbl9wYXJhbWV0ZXJzKSwgcmVzcG9uc2VfcGFyYW1ldGVycyk7XHJcblxyXG4gICAgLy8gU3RvcmVDaGFpblNhbGVzUmVwb3J0IExhbWJkYSBGdW5jdGlvblxyXG4gICAgLy8gVXNlcyBjb2RlIGZyb20gdGhlIGBsaWIvU3RvcmVDaGFpblNhbGVzUmVwb3J0YCBkaXJlY3RvcnlcclxuICAgIGNvbnN0IHN0b3JlQ2hhaW5TYWxlc1JlcG9ydF9mbiA9IG5ldyBsYW1iZGFOb2RlanMuTm9kZWpzRnVuY3Rpb24odGhpcywgJ1N0b3JlQ2hhaW5TYWxlc1JlcG9ydEZ1bmN0aW9uJywge1xyXG4gICAgICBydW50aW1lOiBsYW1iZGEuUnVudGltZS5OT0RFSlNfMjJfWCxcclxuICAgICAgaGFuZGxlcjogJ3N0b3JlQ2hhaW5TYWxlc1JlcG9ydC5oYW5kbGVyJyxcclxuICAgICAgY29kZTogbGFtYmRhLkNvZGUuZnJvbUFzc2V0KHBhdGguam9pbihfX2Rpcm5hbWUsICdTdG9yZUNoYWluU2FsZXNSZXBvcnQnKSksXHJcbiAgICAgIHZwYzogdnBjLFxyXG4gICAgICBzZWN1cml0eUdyb3VwczogW3NlY3VyaXR5R3JvdXBdLFxyXG4gICAgICB0aW1lb3V0OiBEdXJhdGlvbi5zZWNvbmRzKDMwKSxcclxuICAgIH0pO1xyXG5cclxuICAgIGNvbnN0IHN0b3JlQ2hhaW5TYWxlc1JlcG9ydFJlc291cmNlID0gYXBpX2VuZHBvaW50LnJvb3QuYWRkUmVzb3VyY2UoJ3N0b3JlLWNoYWluLXNhbGVzLXJlcG9ydCcpO1xyXG4gICAgc3RvcmVDaGFpblNhbGVzUmVwb3J0UmVzb3VyY2UuYWRkTWV0aG9kKCdHRVQnLCBuZXcgYXBpZ3cuTGFtYmRhSW50ZWdyYXRpb24oc3RvcmVDaGFpblNhbGVzUmVwb3J0X2ZuLCBpbnRlZ3JhdGlvbl9wYXJhbWV0ZXJzKSwgcmVzcG9uc2VfcGFyYW1ldGVycyk7XHJcblxyXG4gICAgLy8gUmVtb3ZlU3RvcmVDaGFpbiBMYW1iZGEgRnVuY3Rpb25cclxuICAgIC8vIFVzZXMgY29kZSBmcm9tIHRoZSBgbGliL1JlbW92ZVN0b3JlQ2hhaW5gIGRpcmVjdG9yeVxyXG4gICAgY29uc3QgcmVtb3ZlU3RvcmVDaGFpbl9mbiA9IG5ldyBsYW1iZGFOb2RlanMuTm9kZWpzRnVuY3Rpb24odGhpcywgJ1JlbW92ZVN0b3JlQ2hhaW5GdW5jdGlvbicsIHtcclxuICAgICAgcnVudGltZTogbGFtYmRhLlJ1bnRpbWUuTk9ERUpTXzIyX1gsXHJcbiAgICAgIGhhbmRsZXI6ICdyZW1vdmVTdG9yZUNoYWluLmhhbmRsZXInLFxyXG4gICAgICBjb2RlOiBsYW1iZGEuQ29kZS5mcm9tQXNzZXQocGF0aC5qb2luKF9fZGlybmFtZSwgJ1JlbW92ZVN0b3JlQ2hhaW4nKSksXHJcbiAgICAgIHZwYzogdnBjLFxyXG4gICAgICBzZWN1cml0eUdyb3VwczogW3NlY3VyaXR5R3JvdXBdLFxyXG4gICAgICB0aW1lb3V0OiBEdXJhdGlvbi5zZWNvbmRzKDMwKSxcclxuICAgIH0pO1xyXG5cclxuICAgIGNvbnN0IHJlbW92ZVN0b3JlQ2hhaW5SZXNvdXJjZSA9IGFwaV9lbmRwb2ludC5yb290LmFkZFJlc291cmNlKCdyZW1vdmUtc3RvcmUtY2hhaW4nKTtcclxuICAgIHJlbW92ZVN0b3JlQ2hhaW5SZXNvdXJjZS5hZGRNZXRob2QoJ1BPU1QnLCBuZXcgYXBpZ3cuTGFtYmRhSW50ZWdyYXRpb24ocmVtb3ZlU3RvcmVDaGFpbl9mbiwgaW50ZWdyYXRpb25fcGFyYW1ldGVycyksIHJlc3BvbnNlX3BhcmFtZXRlcnMpO1xyXG5cclxuICAgIC8vIFJlbW92ZVN0b3JlIExhbWJkYSBGdW5jdGlvblxyXG4gICAgLy8gVXNlcyBjb2RlIGZyb20gdGhlIGBsaWIvUmVtb3ZlU3RvcmVgIGRpcmVjdG9yeVxyXG4gICAgY29uc3QgcmVtb3ZlU3RvcmVfZm4gPSBuZXcgbGFtYmRhTm9kZWpzLk5vZGVqc0Z1bmN0aW9uKHRoaXMsICdSZW1vdmVTdG9yZUZ1bmN0aW9uJywge1xyXG4gICAgICBydW50aW1lOiBsYW1iZGEuUnVudGltZS5OT0RFSlNfMjJfWCxcclxuICAgICAgaGFuZGxlcjogJ3JlbW92ZVN0b3JlLmhhbmRsZXInLFxyXG4gICAgICBjb2RlOiBsYW1iZGEuQ29kZS5mcm9tQXNzZXQocGF0aC5qb2luKF9fZGlybmFtZSwgJ1JlbW92ZVN0b3JlJykpLFxyXG4gICAgICB2cGM6IHZwYyxcclxuICAgICAgc2VjdXJpdHlHcm91cHM6IFtzZWN1cml0eUdyb3VwXSxcclxuICAgICAgdGltZW91dDogRHVyYXRpb24uc2Vjb25kcygzMCksXHJcbiAgICB9KTtcclxuXHJcbiAgICBjb25zdCByZW1vdmVTdG9yZVJlc291cmNlID0gYXBpX2VuZHBvaW50LnJvb3QuYWRkUmVzb3VyY2UoJ3JlbW92ZS1zdG9yZScpO1xyXG4gICAgcmVtb3ZlU3RvcmVSZXNvdXJjZS5hZGRNZXRob2QoJ1BPU1QnLCBuZXcgYXBpZ3cuTGFtYmRhSW50ZWdyYXRpb24ocmVtb3ZlU3RvcmVfZm4sIGludGVncmF0aW9uX3BhcmFtZXRlcnMpLCByZXNwb25zZV9wYXJhbWV0ZXJzKTtcclxuXHJcbiAgICAvLyBzZWFyY2hSZWNlbnRQdXJjaGFzZXMgTGFtYmRhIEZ1bmN0aW9uXHJcbiAgICAvLyBVc2VzIGNvZGUgZnJvbSB0aGUgYGxpYi9zZWFyY2hSZWNlbnRQdXJjaGFzZXNgIGRpcmVjdG9yeVxyXG4gICAgY29uc3Qgc2VhcmNoUmVjZW50UHVyY2hhc2VzX2ZuID0gbmV3IGxhbWJkYU5vZGVqcy5Ob2RlanNGdW5jdGlvbih0aGlzLCAnU2VhcmNoUmVjZW50UHVyY2hhc2VzRnVuY3Rpb24nLCB7XHJcbiAgICAgIHJ1bnRpbWU6IGxhbWJkYS5SdW50aW1lLk5PREVKU18yMl9YLFxyXG4gICAgICBoYW5kbGVyOiAnc2VhcmNoUmVjZW50UHVyY2hhc2VzLmhhbmRsZXInLFxyXG4gICAgICBjb2RlOiBsYW1iZGEuQ29kZS5mcm9tQXNzZXQocGF0aC5qb2luKF9fZGlybmFtZSwgJ3NlYXJjaFJlY2VudFB1cmNoYXNlcycpKSxcclxuICAgICAgdnBjOiB2cGMsXHJcbiAgICAgIHNlY3VyaXR5R3JvdXBzOiBbc2VjdXJpdHlHcm91cF0sXHJcbiAgICAgIHRpbWVvdXQ6IER1cmF0aW9uLnNlY29uZHMoMzApLFxyXG4gICAgfSk7XHJcblxyXG4gICAgY29uc3Qgc2VhcmNoUmVjZW50UHVyY2hhc2VzUmVzb3VyY2UgPSBhcGlfZW5kcG9pbnQucm9vdC5hZGRSZXNvdXJjZSgnc2VhcmNoLXJlY2VudC1wdXJjaGFzZXMnKTtcclxuICAgIHNlYXJjaFJlY2VudFB1cmNoYXNlc1Jlc291cmNlLmFkZE1ldGhvZCgnUE9TVCcsIG5ldyBhcGlndy5MYW1iZGFJbnRlZ3JhdGlvbihzZWFyY2hSZWNlbnRQdXJjaGFzZXNfZm4sIGludGVncmF0aW9uX3BhcmFtZXRlcnMpLCByZXNwb25zZV9wYXJhbWV0ZXJzKTtcclxuICB9XHJcbn1cclxuIl19