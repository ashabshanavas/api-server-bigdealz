import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client with anon key (like in React Native app)
const supabase = createClient(
  'https://api.bigdealz.org',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0'
);

// Define types
interface PushToken {
  token: string;
  device_type: string;
}

// POST /api/v1/notifications/send - Send notification to users
export async function POST(request: NextRequest) {
  try {
    const requestBody = await request.json();
    const { 
      userId, // Specific user ID (optional)
      title,
      body: messageBody,
      data = {},
      targetAudience = 'all' // 'all', 'premium', 'specific_user'
    } = requestBody;

    // Validate required fields
    if (!title || !messageBody) {
      return NextResponse.json(
        { success: false, error: 'Title and body are required' },
        { status: 400 }
      );
    }

    let pushTokens: PushToken[] = [];

    // Get push tokens based on target audience
    if (targetAudience === 'specific_user' && userId) {
      // Get tokens for specific user
      const { data: tokens, error } = await supabase
        .from('push_tokens')
        .select('token, device_type')
        .eq('user_id', userId)
        .eq('is_active', true);

      if (error) {
        console.error('Error fetching user tokens:', error);
        return NextResponse.json(
          { success: false, error: 'Failed to fetch user tokens' },
          { status: 500 }
        );
      }

      pushTokens = tokens || [];
    } else if (targetAudience === 'premium') {
      // Get tokens for premium users
      const { data: premiumUserIds, error: premiumError } = await supabase
        .from('user_profiles')
        .select('user_id')
        .eq('is_premium', true);

      if (premiumError) {
        console.error('Error fetching premium users:', premiumError);
        return NextResponse.json(
          { success: false, error: 'Failed to fetch premium users' },
          { status: 500 }
        );
      }

      if (premiumUserIds && premiumUserIds.length > 0) {
        const userIds = premiumUserIds.map(user => user.user_id);
        const { data: tokens, error } = await supabase
          .from('push_tokens')
          .select('token, device_type')
          .eq('is_active', true)
          .in('user_id', userIds);

        if (error) {
          console.error('Error fetching premium user tokens:', error);
          return NextResponse.json(
            { success: false, error: 'Failed to fetch premium user tokens' },
            { status: 500 }
          );
        }

        pushTokens = tokens || [];
      }
    } else {
      // Get tokens for all users
      const { data: tokens, error } = await supabase
        .from('push_tokens')
        .select('token, device_type')
        .eq('is_active', true);

      if (error) {
        console.error('Error fetching all user tokens:', error);
        return NextResponse.json(
          { success: false, error: 'Failed to fetch user tokens' },
          { status: 500 }
        );
      }

      pushTokens = tokens || [];
    }

    if (pushTokens.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No active push tokens found for target audience',
        data: { sent: 0, total: 0 }
      });
    }

    // Group tokens by device type for better delivery
    const androidTokens = pushTokens.filter(pt => pt.device_type === 'android').map(pt => pt.token);
    const iosTokens = pushTokens.filter(pt => pt.device_type === 'ios').map(pt => pt.token);

    let sentCount = 0;

    // Send to Android devices
    if (androidTokens.length > 0) {
      const androidResult = await sendPushNotification({
        tokens: androidTokens,
        title,
        body: messageBody,
        data,
        platform: 'android'
      });
      sentCount += androidResult?.success || 0;
    }

    // Send to iOS devices
    if (iosTokens.length > 0) {
      const iosResult = await sendPushNotification({
        tokens: iosTokens,
        title,
        body: messageBody,
        data,
        platform: 'ios'
      });
      sentCount += iosResult?.success || 0;
    }

    return NextResponse.json({
      success: true,
      message: `Notification sent to ${sentCount} devices`,
      data: {
        sent: sentCount,
        total: pushTokens.length,
        android: androidTokens.length,
        ios: iosTokens.length
      }
    });

  } catch (error) {
    console.error('Send notification API error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Helper function to send push notifications
async function sendPushNotification({
  tokens,
  title,
  body,
  data,
  platform
}: {
  tokens: string[];
  title: string;
  body: string;
  data?: any;
  platform: 'android' | 'ios';
}) {
  try {
    // For Firebase Cloud Messaging (FCM)
    if (process.env.FIREBASE_SERVER_KEY) {
      const response = await fetch('https://fcm.googleapis.com/fcm/send', {
        method: 'POST',
        headers: {
          'Authorization': `key=${process.env.FIREBASE_SERVER_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          registration_ids: tokens,
          notification: {
            title,
            body,
            sound: 'default',
            badge: '1'
          },
          data,
          priority: 'high',
          android: {
            priority: 'high',
            notification: {
              sound: 'default',
              channel_id: 'price_alerts'
            }
          },
          apns: {
            payload: {
              aps: {
                sound: 'default',
                badge: 1
              }
            }
          }
        })
      });

      const result = await response.json();
      console.log(`${platform} push notification result:`, result);
      
      return {
        success: result.success || 0,
        failure: result.failure || 0,
        result
      };
    }

    // For Expo Push Notifications
    if (process.env.EXPO_ACCESS_TOKEN) {
      const response = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.EXPO_ACCESS_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(
          tokens.map(token => ({
            to: token,
            title,
            body,
            data,
            sound: 'default',
            badge: 1,
            priority: 'high'
          }))
        )
      });

      const result = await response.json();
      console.log(`${platform} Expo push notification result:`, result);
      
      return {
        success: tokens.length,
        failure: 0,
        result
      };
    }

    console.log('No push notification service configured');
    return {
      success: 0,
      failure: tokens.length,
      result: null
    };
  } catch (error) {
    console.error(`Error sending ${platform} push notification:`, error);
    return {
      success: 0,
      failure: tokens.length,
      result: null
    };
  }
}