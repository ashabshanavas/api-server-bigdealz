import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client with anon key (like in React Native app)
const supabase = createClient(
  'https://api.bigdealz.org',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0'
);

// POST /api/v1/push-tokens - Register push token
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { 
      userId, 
      token, 
      deviceType = 'android',
      appVersion 
    } = body;

    // Validate required fields
    if (!userId || !token) {
      return NextResponse.json(
        { success: false, error: 'User ID and token are required' },
        { status: 400 }
      );
    }

    // Validate device type
    if (!['android', 'ios'].includes(deviceType)) {
      return NextResponse.json(
        { success: false, error: 'Invalid device type' },
        { status: 400 }
      );
    }

    // Check if token already exists for this user
    const { data: existingToken } = await supabase
      .from('push_tokens')
      .select('id')
      .eq('user_id', userId)
      .eq('token', token)
      .eq('is_active', true)
      .single();

    if (existingToken) {
      // Update last_used timestamp
      const { error: updateError } = await supabase
        .from('push_tokens')
        .update({ 
          last_used: new Date().toISOString(),
          app_version: appVersion
        })
        .eq('id', existingToken.id);

      if (updateError) {
        console.error('Error updating existing token:', updateError);
        return NextResponse.json(
          { success: false, error: 'Failed to update token' },
          { status: 500 }
        );
      }

      return NextResponse.json({
        success: true,
        message: 'Token updated successfully'
      });
    }

    // Deactivate any existing tokens for this user and device type
    await supabase
      .from('push_tokens')
      .update({ is_active: false })
      .eq('user_id', userId)
      .eq('device_type', deviceType);

    // Create new token
    const { data: newToken, error } = await supabase
      .from('push_tokens')
      .insert({
        user_id: userId,
        token: token,
        device_type: deviceType,
        app_version: appVersion,
        is_active: true
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating push token:', error);
      return NextResponse.json(
        { success: false, error: 'Failed to register token' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        token: newToken,
        message: 'Push token registered successfully'
      }
    }, { status: 201 });

  } catch (error) {
    console.error('Push token API error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// GET /api/v1/push-tokens - Get user's active tokens
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'User ID is required' },
        { status: 400 }
      );
    }

    // Fetch user's active push tokens
    const { data: tokens, error } = await supabase
      .from('push_tokens')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching push tokens:', error);
      return NextResponse.json(
        { success: false, error: 'Failed to fetch tokens' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        tokens: tokens || [],
        count: tokens?.length || 0
      }
    });

  } catch (error) {
    console.error('Get push tokens API error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}