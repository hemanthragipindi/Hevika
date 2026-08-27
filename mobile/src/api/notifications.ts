import { client } from './client';

export interface PushTokenRequest {
    token: string;
    device_id: string;
    app_version?: string;
    platform: 'android' | 'ios' | 'web';
}

export const registerPushToken = async (data: PushTokenRequest) => {
    const response = await client.post('/notifications/push-tokens', data);
    return response.data;
};
