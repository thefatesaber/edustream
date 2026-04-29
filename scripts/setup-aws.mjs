import { DynamoDBClient, CreateTableCommand, DescribeTableCommand } from '@aws-sdk/client-dynamodb';

const region = process.env.AWS_DEFAULT_REGION || 'us-east-1';
const dynamo = new DynamoDBClient({ region });

console.log('Creating DynamoDB table edustream-data...');
try {
  await dynamo.send(new CreateTableCommand({
    TableName: 'edustream-data',
    AttributeDefinitions: [{ AttributeName: 'userId', AttributeType: 'S' }],
    KeySchema: [{ AttributeName: 'userId', KeyType: 'HASH' }],
    BillingMode: 'PAY_PER_REQUEST',
  }));
  console.log('Table created! Waiting for it to be active...');

  for (let i = 0; i < 15; i++) {
    await new Promise(r => setTimeout(r, 2000));
    const res = await dynamo.send(new DescribeTableCommand({ TableName: 'edustream-data' }));
    const status = res.Table.TableStatus;
    console.log(`Status: ${status}`);
    if (status === 'ACTIVE') {
      console.log('DynamoDB table is ready!');
      break;
    }
  }
} catch (err) {
  if (err.name === 'ResourceInUseException') {
    console.log('Table already exists - OK');
  } else {
    console.error('Error:', err.message);
  }
}
