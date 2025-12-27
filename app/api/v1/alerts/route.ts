import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client with anon key (like in React Native app)
const supabase = createClient(
  'https://api.bigdealz.org',
  'ZXlKaGJHY2lPaUpJVXpJMU5pSXNJblI1Y0NJNklrcFhWQ0o5LmV5QWdDaUFnSUNBaWNtOXNaU0k2SUNKelpYSjJhV05sWDNKdmJHVWlMQW9nSUNBZ0ltbHpjeUk2SUNKemRYQmhZbUZ6WlMxa1pXMXZJaXdLSUNBZ0lDSnBZWFFpT2lBeE5qUXhOelk1TWpBd0xBb2dJQ0FnSW1WNGNDSTZJREUzT1RrMU16VTJNREFLZlEuRGFZbE5Fb1VyckVuMklnN3RxaWJTLVBISzV2Z3VzYmNibzdYMzZYVnQ0UQ=='
);

// GET /api/v1/alerts - Get user's alerts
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

    // Fetch user's alerts from Supabase
    const { data: alerts, error } = await supabase
      .from('user_alerts')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching alerts:', error);
      return NextResponse.json(
        { success: false, error: 'Failed to fetch alerts' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        alerts: alerts || [],
        count: alerts?.length || 0
      }
    });

  } catch (error) {
    console.error('Alerts API error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST /api/v1/alerts - Create new alert
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { 
      user_id, 
      product_type, 
      product_category, 
      target_price, 
      current_price, 
      alert_type = 'price_drop' 
    } = body;

    // Validate required fields
    if (!user_id || !product_type || !product_category || !target_price || !current_price) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Validate price values
    if (isNaN(target_price) || isNaN(current_price) || target_price <= 0 || current_price <= 0) {
      return NextResponse.json(
        { success: false, error: 'Invalid price values' },
        { status: 400 }
      );
    }

    // Check if user already has an alert for this product
    const { data: existingAlert } = await supabase
      .from('user_alerts')
      .select('id')
      .eq('user_id', user_id)
      .eq('product_type', product_type)
      .eq('product_category', product_category)
      .eq('is_active', true)
      .single();

    if (existingAlert) {
      return NextResponse.json(
        { success: false, error: 'Alert already exists for this product' },
        { status: 409 }
      );
    }

    // Create new alert
    const { data: newAlert, error } = await supabase
      .from('user_alerts')
      .insert({
        user_id,
        product_type,
        product_category,
        target_price,
        current_price,
        alert_type,
        is_active: true
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating alert:', error);
      return NextResponse.json(
        { success: false, error: 'Failed to create alert' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        alert: newAlert,
        message: 'Alert created successfully'
      }
    }, { status: 201 });

  } catch (error) {
    console.error('Create alert API error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}