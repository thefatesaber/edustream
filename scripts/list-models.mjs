import { BedrockRuntimeClient, ConverseCommand } from '@aws-sdk/client-bedrock-runtime';

const client = new BedrockRuntimeClient({ region: 'us-east-1' });

const models = [
  'us.anthropic.claude-3-5-haiku-20241022-v1:0',
  'us.anthropic.claude-3-7-sonnet-20250219-v1:0',
  'anthropic.claude-3-haiku-20240307-v1:0',
  'us.anthropic.claude-opus-4-5:0',
  'us.anthropic.claude-sonnet-4-5:0',
  'us.anthropic.claude-3-5-sonnet-20241022-v2:0',
];

for (const modelId of models) {
  try {
    await client.send(new ConverseCommand({
      modelId,
      messages: [{ role: 'user', content: [{ text: 'hi' }] }],
      inferenceConfig: { maxTokens: 5 },
    }));
    console.log('✓ WORKS:', modelId);
  } catch (err) {
    console.log('✗', modelId, '-', err.name + ':', err.message.slice(0, 100));
  }
}
