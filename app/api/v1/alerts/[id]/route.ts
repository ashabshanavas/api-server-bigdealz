import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client with anon key (like in React Native app)
const supabase = createClient(
  'https://api.bigdealz.org',
  'ZXlKaGJHY2lPaUpJVXpJMU5pSXNJblI1Y0NJNklrcFhWQ0o5LmV5QWdDaUFnSUNBaWNtOXNaU0k2SUNKelpYSjJhV05sWDNKdmJHVWlMQW9nSUNBZ0ltbHpjeUk2SUNKemRYQmhZbUZ6WlMxa1pXMXZJaXdLSUNBZ0lDSnBZWFFpT2lBeE5qUXhOelk1TWpBd0xBb2dJQ0FnSW1WNGNDSTZJREUzT1RrMU16VTJNREFLZlEuRGFZbE5Fb1VyckVuMklnN3RxaWJTLVBISzV2Z3VzYmNibzdYMzZYVnQ0UQ=='
);

// PUT /api/v1/alerts/[id] - Update alert
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const alertId = params.id;
    const body = await request.json();
    const { 
      userId, 
      targetPrice, 
      currentPrice, 
      alertType 
    } = body;

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'User ID is required' },
        { status: 400 }
      );
    }

    // Verify the alert belongs to the user
    const { data: existingAlert, error: fetchError } = await supabase
      .from('user_alerts')
      .select('*')
      .eq('id', alertId)
      .eq('user_id', userId)
      .single();

    if (fetchError || !existingAlert) {
      return NextResponse.json(
        { success: false, error: 'Alert not found or access denied' },
        { status: 404 }
      );
    }

    // Prepare update data
    const updateData: any = {
      updated_at: new Date().toISOString()
    };

    if (targetPrice !== undefined) {
      if (isNaN(targetPrice) || targetPrice <= 0) {
        return NextResponse.json(
          { success: false, error: 'Invalid target price' },
          { status: 400 }
        );
      }
      updateData.target_price = targetPrice;
    }

    if (currentPrice !== undefined) {
      if (isNaN(currentPrice) || currentPrice <= 0) {
        return NextResponse.json(
          { success: false, error: 'Invalid current price' },
          { status: 400 }
        );
      }
      updateData.current_price = currentPrice;
    }

    if (alertType !== undefined) {
      if (!['price_drop', 'price_rise'].includes(alertType)) {
        return NextResponse.json(
          { success: false, error: 'Invalid alert type' },
          { status: 400 }
        );
      }
      updateData.alert_type = alertType;
    }

    // Update the alert
    const { data: updatedAlert, error } = await supabase
      .from('user_alerts')
      .update(updateData)
      .eq('id', alertId)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) {
      console.error('Error updating alert:', error);
      return NextResponse.json(
        { success: false, error: 'Failed to update alert' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        alert: updatedAlert,
        message: 'Alert updated successfully'
      }
    });

  } catch (error) {
    console.error('Update alert API error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE /api/v1/alerts/[id] - 
// DELETE /api/v1/alerts/[id] - Delete alert
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const alertId = params.id;
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'User ID is required' },
        { status: 400 }
      );
    }

    // Verify the alert belongs to the user
    const { data: existingAlert, error: fetchError } = await supabase
      .from('user_alerts')
      .select('id')
      .eq('id', alertId)
      .eq('user_id', userId)
      .single();

    if (fetchError || !existingAlert) {
      return NextResponse.json(
        { success: false, error: 'Alert not found or access denied' },
        { status: 404 }
      );
    }

    // Soft delete by setting is_active to false
    const { error } = await supabase
      .from('user_alerts')
      .update({ 
        is_active: false,
        updated_at: new Date().toISOString()
      })
      .eq('id', alertId)
      .eq('user_id', userId);

    if (error) {
      console.error('Error deleting alert:', error);
      return NextResponse.json(
        { success: false, error: 'Failed to delete alert' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Alert deleted successfully'
    });

  } catch (error) {
    console.error('Delete alert API error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

