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
      handler: 'registerAccount.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, 'RegisterAccount')),
      vpc: vpc,
      securityGroups: [securityGroup],
      timeout: Duration.seconds(30),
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
      timeout: Duration.seconds(30),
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
      timeout: Duration.seconds(30),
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
      timeout: Duration.seconds(30),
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
      timeout: Duration.seconds(30),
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
      timeout: Duration.seconds(30),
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
      timeout: Duration.seconds(30),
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
      timeout: Duration.seconds(30),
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
      timeout: Duration.seconds(30),
    });
 
    const listStoreChainsResource = api_endpoint.root.addResource('list-store-chains');
    listStoreChainsResource.addMethod('POST', new apigw.LambdaIntegration(listStoreChains_fn, integration_parameters), response_parameters);
 
    // ViewShopperDashboard Lambda Function
    // Uses code from the `lib/viewShopperDashboard` directory
    const viewShopperDashboard_fn = new lambdaNodejs.NodejsFunction(this, 'ViewShopperDashboardFunction', {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'viewShopperDashboard.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, 'viewShopperDashboard')),
      vpc: vpc,
      securityGroups: [securityGroup],
      timeout: Duration.seconds(30),
    });
 
    const viewShopperDashboardResource = api_endpoint.root.addResource('view-shopper-dashboard');
    viewShopperDashboardResource.addMethod('POST', new apigw.LambdaIntegration(viewShopperDashboard_fn, integration_parameters), response_parameters);
 
    // AdminLogin Lambda Function
    // Uses code from the `lib/AdminLogin` directory
    const adminLogin_fn = new lambdaNodejs.NodejsFunction(this, 'AdminLoginFunction', {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'adminLogin.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, 'AdminLogin')),
      vpc: vpc,
      securityGroups: [securityGroup],
      timeout: Duration.seconds(30),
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
      timeout: Duration.seconds(30),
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
      timeout: Duration.seconds(30),
    });
 
    const showAdminDashboardResource = api_endpoint.root.addResource('show-admin-dashboard');
    showAdminDashboardResource.addMethod('POST', new apigw.LambdaIntegration(showAdminDashboard_fn, integration_parameters), response_parameters);
 
    // StoreChainSalesReport Lambda Function
    // Uses code from the `lib/StoreChainSalesReport` directory
    const storeChainSalesReport_fn = new lambdaNodejs.NodejsFunction(this, 'StoreChainSalesReportFunction', {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'storeChainSalesReport.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, 'StoreChainSalesReport')),
      vpc: vpc,
      securityGroups: [securityGroup],
      timeout: Duration.seconds(30),
    });
 
    const storeChainSalesReportResource = api_endpoint.root.addResource('store-chain-sales-report');
    storeChainSalesReportResource.addMethod('POST', new apigw.LambdaIntegration(storeChainSalesReport_fn, integration_parameters), response_parameters);
 
    // RemoveStoreChain Lambda Function
    // Uses code from the `lib/RemoveStoreChain` directory
    const removeStoreChain_fn = new lambdaNodejs.NodejsFunction(this, 'RemoveStoreChainFunction', {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'removeStoreChain.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, 'RemoveStoreChain')),
      vpc: vpc,
      securityGroups: [securityGroup],
      timeout: Duration.seconds(30),
    });
 
    const removeStoreChainResource = api_endpoint.root.addResource('remove-store-chain')
    removeStoreChainResource.addMethod('POST', new apigw.LambdaIntegration(removeStoreChain_fn, integration_parameters), response_parameters);
 
    // RemoveStore Lambda Function
    // Uses code from the `lib/RemoveStore` directory
    const removeStore_fn = new lambdaNodejs.NodejsFunction(this, 'RemoveStoreFunction', {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'removeStore.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, 'RemoveStore')),
      vpc: vpc,
      securityGroups: [securityGroup],
      timeout: Duration.seconds(30),
    });
 
    const removeStoreResource = api_endpoint.root.addResource('remove-store');
    removeStoreResource.addMethod('POST', new apigw.LambdaIntegration(removeStore_fn, integration_parameters), response_parameters);
    // OptionsForShoppingList Lambda Function
    // Uses code from the `lib/optionsForShoppingList` directory
    const optionsForShoppingList_fn = new lambdaNodejs.NodejsFunction(this, 'OptionsForShoppingListFunction', {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'optionsForShoppingList.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, 'optionsForShoppingList')),
      vpc: vpc,
      securityGroups: [securityGroup],
      timeout: Duration.seconds(30),
    });

    const optionsForShoppingListResource = api_endpoint.root.addResource('options-for-shopping-list');
    optionsForShoppingListResource.addMethod('POST', new apigw.LambdaIntegration(optionsForShoppingList_fn, integration_parameters), response_parameters);

    // ReviewHistory Lambda Function
    // Uses code from the `lib/reviewHistory` directory
    const reviewHistory_fn = new lambdaNodejs.NodejsFunction(this, 'ReviewHistoryFunction', {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'reviewHistory.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, 'reviewHistory')),
      vpc: vpc,
      securityGroups: [securityGroup],
      timeout: Duration.seconds(30),
    });

    const reviewHistoryResource = api_endpoint.root.addResource('review-history');
    reviewHistoryResource.addMethod('GET', new apigw.LambdaIntegration(reviewHistory_fn, integration_parameters), response_parameters);
    reviewHistoryResource.addMethod('POST', new apigw.LambdaIntegration(reviewHistory_fn, integration_parameters), response_parameters);

    // ReviewActivity Lambda Function
    // Uses code from the `lib/reviewActivity` directory
    const reviewActivity_fn = new lambdaNodejs.NodejsFunction(this, 'ReviewActivityFunction', {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'reviewActivity.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, 'reviewActivity')),
      vpc: vpc,
      securityGroups: [securityGroup],
      timeout: Duration.seconds(30),
    });

    const reviewActivityResource = api_endpoint.root.addResource('review-activity');
    reviewActivityResource.addMethod('POST', new apigw.LambdaIntegration(reviewActivity_fn, integration_parameters), response_parameters);

    // GetReceiptItemHelper Lambda Function
    // Uses code from the `lib/getReceiptItemHelper` directory
    const getReceiptItemHelper_fn = new lambdaNodejs.NodejsFunction(this, 'GetReceiptItemHelperFunction', {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'getReceiptItemHelper.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, 'getReceiptItemHelper')),
      vpc: vpc,
      securityGroups: [securityGroup],
      timeout: Duration.seconds(30),
    });

    const getReceiptItemHelperResource = api_endpoint.root.addResource('get-receipt-items');
    getReceiptItemHelperResource.addMethod('POST', new apigw.LambdaIntegration(getReceiptItemHelper_fn, integration_parameters), response_parameters);

    // GetListItemHelper Lambda Function
    // Uses code from the `lib/getListItemHelper` directory
    const getListItemHelper_fn = new lambdaNodejs.NodejsFunction(this, 'GetListItemHelperFunction', {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'getListItemHelper.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, 'getListItemHelper')),
      vpc: vpc,
      securityGroups: [securityGroup],
      timeout: Duration.seconds(30),
    });

    const getListItemHelperResource = api_endpoint.root.addResource('get-list-items');
    getListItemHelperResource.addMethod('POST', new apigw.LambdaIntegration(getListItemHelper_fn, integration_parameters), response_parameters);

    // GetChainListHelper Lambda Function
    // Uses code from the `lib/getChainListHelper` directory
    const getChainListHelper_fn = new lambdaNodejs.NodejsFunction(this, 'GetChainListHelperFunction', {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'getChainListHelper.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, 'getChainListHelper')),
      vpc: vpc,
      securityGroups: [securityGroup],
      timeout: Duration.seconds(30),
    });

    const getChainListHelperResource = api_endpoint.root.addResource('get-chain-list-helper');
    getChainListHelperResource.addMethod('POST', new apigw.LambdaIntegration(getChainListHelper_fn, integration_parameters), response_parameters);

    // GetStoreListHelper Lambda Function
    // Uses code from the `lib/getStoreListHelper` directory
    const getStoreListHelper_fn = new lambdaNodejs.NodejsFunction(this, 'GetStoreListHelperFunction', {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'getStoreListHelper.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, 'getStoreListHelper')),
      vpc: vpc,
      securityGroups: [securityGroup],
      timeout: Duration.seconds(30),
    });

    const getStoreListHelperResource = api_endpoint.root.addResource('get-store-list-helper');
    getStoreListHelperResource.addMethod('POST', new apigw.LambdaIntegration(getStoreListHelper_fn, integration_parameters), response_parameters);

    // AddToReceipt Lambda Function
    // Uses code from the `lib/addToReceipt` directory
    const addToReceipt_fn = new lambdaNodejs.NodejsFunction(this, 'AddToReceiptFunction', {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'addToReceipt.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, 'addToReceipt')),
      vpc: vpc,
      securityGroups: [securityGroup],
      timeout: Duration.seconds(30),
    });

    const addToReceiptResource = api_endpoint.root.addResource('add-to-receipt');
    addToReceiptResource.addMethod('POST', new apigw.LambdaIntegration(addToReceipt_fn, integration_parameters), response_parameters);

    // RemoveFromReceipt Lambda Function
    // Uses code from the `lib/removeFromReceipt` directory
    const removeFromReceipt_fn = new lambdaNodejs.NodejsFunction(this, 'RemoveFromReceiptFunction', {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'removeFromReceipt.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, 'removeFromReceipt')),
      vpc: vpc,
      securityGroups: [securityGroup],
      timeout: Duration.seconds(30),
    });

    const removeFromReceiptResource = api_endpoint.root.addResource('remove-from-receipt');
    removeFromReceiptResource.addMethod('POST', new apigw.LambdaIntegration(removeFromReceipt_fn, integration_parameters), response_parameters);

    // EditReceiptItem Lambda Function
    // Uses code from the `lib/editReceiptItem` directory
    const editReceiptItem_fn = new lambdaNodejs.NodejsFunction(this, 'EditReceiptItemFunction', {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'editReceiptItem.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, 'editReceiptItem')),
      vpc: vpc,
      securityGroups: [securityGroup],
      timeout: Duration.seconds(30),
    });

    const editReceiptItemResource = api_endpoint.root.addResource('edit-receipt-item');
    editReceiptItemResource.addMethod('POST', new apigw.LambdaIntegration(editReceiptItem_fn, integration_parameters), response_parameters);

    // CalculateTotalHelper Lambda Function
    // Uses code from the `lib/calculateTotalHelper` directory
    const calculateTotalHelper_fn = new lambdaNodejs.NodejsFunction(this, 'CalculateTotalHelperFunction', {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'calculateTotalHelper.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, 'calculateTotalHelper')),
      vpc: vpc,
      securityGroups: [securityGroup],
      timeout: Duration.seconds(30),
    });

    const calculateTotalHelperResource = api_endpoint.root.addResource('calculate-total-helper');
    calculateTotalHelperResource.addMethod('POST', new apigw.LambdaIntegration(calculateTotalHelper_fn, integration_parameters), response_parameters);

    // SubmitReceipt Lambda Function
    // Uses code from the `lib/submitReceipt` directory
    const submitReceipt_fn = new lambdaNodejs.NodejsFunction(this, 'SubmitReceiptFunction', {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'submitReceipt.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, 'submitReceipt')),
      vpc: vpc,
      securityGroups: [securityGroup],
      timeout: Duration.seconds(30),
    });

    const submitReceiptResource = api_endpoint.root.addResource('submit-receipt');
    submitReceiptResource.addMethod('POST', new apigw.LambdaIntegration(submitReceipt_fn, integration_parameters), response_parameters);

    // SearchRecentPurchases Lambda Function
    // Uses code from the `lib/searchRecentPurchases` directory
    const searchRecentPurchases_fn = new lambdaNodejs.NodejsFunction(this, 'SearchRecentPurchasesFunction', {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'searchRecentPurchases.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, 'searchRecentPurchases')),
      vpc: vpc,
      securityGroups: [securityGroup],
      timeout: Duration.seconds(30),
    });
 
    const searchRecentPurchasesResource = api_endpoint.root.addResource('search-recent-purchases');
    searchRecentPurchasesResource.addMethod('POST', new apigw.LambdaIntegration(searchRecentPurchases_fn, integration_parameters), response_parameters);
  }
}