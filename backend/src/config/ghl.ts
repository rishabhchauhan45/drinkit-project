export interface GhlConfig {
  apiBaseUrl: string;
  privateIntegrationToken: string;
  locationId: string;
  pipelineId: string;
  pipelineStageId: string;
  apiVersion: string;
  dispatchEnabled: boolean;
  webhookSecret: string;
  isLiveDispatchReady: boolean;
}

export function getGhlConfig(): GhlConfig {
  const apiBaseUrl = (process.env.GHL_API_BASE_URL || 'https://services.leadconnectorhq.com').replace(/\/+$/, '');
  const privateIntegrationToken = (process.env.GHL_PRIVATE_INTEGRATION_TOKEN || '').trim();
  const locationId = (process.env.GHL_LOCATION_ID || '').trim();
  const pipelineId = (process.env.GHL_PIPELINE_ID || '').trim();
  const pipelineStageId = (process.env.GHL_PIPELINE_STAGE_ID || '').trim();
  const apiVersion = (process.env.GHL_API_VERSION || '2021-07-28').trim();
  const dispatchEnabled = String(process.env.GHL_DISPATCH_ENABLED || 'false').toLowerCase() === 'true';
  const webhookSecret = (process.env.GHL_WEBHOOK_SECRET || '').trim();

  return {
    apiBaseUrl,
    privateIntegrationToken,
    locationId,
    pipelineId,
    pipelineStageId,
    apiVersion,
    dispatchEnabled,
    webhookSecret,
    isLiveDispatchReady: dispatchEnabled && privateIntegrationToken.length > 0,
  };
}
