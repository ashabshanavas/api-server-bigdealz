import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client with service role key for elevated privileges
// This endpoint needs to access all user data and send notifications
const supabase = createClient(
  'https://api.bigdealz.org',
  'ZXlKaGJHY2lPaUpJVXpJMU5pSXNJblI1Y0NJNklrcFhWQ0o5LmV5QWdDaUFnSUNBaWNtOXNaU0k2SUNKelpYSjJhV05sWDNKdmJHVWlMQW9nSUNBZ0ltbHpjeUk2SUNKemRYQmhZbUZ6WlMxa1pXMXZJaXdLSUNBZ0lDSnBZWFFpT2lBeE5qUXhOelk1TWpBd0xBb2dJQ0FnSW1WNGNDSTZJREUzT1RrMU16VTJNREFLZlEuRGFZbE5Fb1VyckVuMklnN3RxaWJTLVBISzV2Z3VzYmNibzdYMzZYVnQ0UQ=='
);

// Helper function to get current product price from BigDealz API
async function getCurrentProductPrice(productType: string, category: string): Promise<number | null> {
  try {
    // Fetch products from API with product_type filter
    const apiUrl = `https://bigdealz.org/api/v1/products/?limit=1000000000000&valid=true&product_type=${encodeURIComponent(productType.toLowerCase())}`;
    
    const response = await fetch(apiUrl, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      console.log(`API request failed for ${productType}: ${response.status}`);
      return null;
    }

    const apiData = await response.json();
    
    if (!apiData.success || !apiData.data?.products || apiData.data.products.length === 0) {
      console.log(`No products found matching: ${productType}`);
      return null;
    }

    // Get the lowest offer_price from all matching products
    let lowestPrice = Infinity;
    
    for (const product of apiData.data.products) {
      if (product.models && product.models.length > 0) {
        for (const model of product.models) {
          if (model.offer_price && model.offer_price !== "" && model.offer_price !== null) {
            const price = parseFloat(model.offer_price.toString());
            if (!isNaN(price) && price < lowestPrice) {
              lowestPrice = price;
            }
          }
        }
      }
    }

    if (lowestPrice === Infinity) {
      console.log(`No valid prices found for: ${productType}`);
      return null;
    }

    console.log(`Found price ${lowestPrice} for ${productType} via API`);
    return lowestPrice;
    
  } catch (error) {
    console.error(`Error fetching product price from API for ${productType}:`, error);
    return null;
  }
}

// Helper function to send push notifications via Expo
async function sendPushNotification({
  tokens,
  title,
  body,
  data
}: {
  tokens: string[];
  title: string;
  body: string;
  data?: any;
}) {
  try {
    // Send via Expo Push Notifications
    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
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
    console.log('Expo push notification result:', result);
    return result;
  } catch (error) {
    console.error('Error sending push notification:', error);
    return null;
  }
}

// POST /api/v1/alerts/check-prices - Check for price drops and send notifications
export async function POST(request: NextRequest) {
  let body: any = {};
  try {
    try {
      body = await request.json();
    } catch (e) {
      body = {};
    }
    const {
      forceCheck = false // Force check even if recently checked
    } = body;

    // Get all active alerts
    const { data: activeAlerts, error: alertsError } = await supabase
      .from('user_alerts')
      .select('*')
      .eq('is_active', true)
      .eq('notification_sent', false);

    if (alertsError) {
      console.error('Error fetching active alerts:', alertsError);
      return NextResponse.json(
        { success: false, error: 'Failed to fetch alerts' },
        { status: 500 }
      );
    }

    if (!activeAlerts || activeAlerts.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No active alerts to check',
        data: { checked: 0, triggered: 0 }
      });
    }

    let triggeredCount = 0;
    const triggeredAlerts = [];

    // Check each alert for price conditions
    for (const alert of activeAlerts) {
      try {
        // Get current price from BigDealz API
        const currentPrice = await getCurrentProductPrice(alert.product_type, alert.product_category);
        
        if (currentPrice === null) {
          console.log(`Could not find current price for ${alert.product_type}`);
          continue;
        }

        let shouldTrigger = false;

        // Debug: print current and target price
        console.log(`Checking alert for ${alert.product_type} (${alert.product_category}): current price = ${currentPrice}, target price = ${alert.target_price}, type = ${alert.alert_type}`);
        
        // Check if price condition is met
        if (alert.alert_type === 'price_drop' && currentPrice < alert.target_price) {
          shouldTrigger = true;
        } else if (alert.alert_type === 'price_rise' && currentPrice > alert.target_price) {
          shouldTrigger = true;
        }

        if (shouldTrigger) {
          // Update alert with triggered status
          const { error: updateError } = await supabase
            .from('user_alerts')
            .update({
              triggered_at: new Date().toISOString(),
              notification_sent: true,
              current_price: currentPrice
            })
            .eq('id', alert.id);

          if (updateError) {
            console.error('Error updating triggered alert:', updateError);
            continue;
          }

          // Add to alert history
          await supabase
            .from('alert_history')
            .insert({
              alert_id: alert.id,
              user_id: alert.user_id,
              product_type: alert.product_type,
              product_category: alert.product_category,
              target_price: alert.target_price,
              alert_type: alert.alert_type,
              old_price: alert.current_price,
              new_price: currentPrice,
              triggered_at: new Date().toISOString()
            });

          // Get user's push tokens
          const { data: pushTokens } = await supabase
            .from('push_tokens')
            .select('token, device_type')
            .eq('user_id', alert.user_id)
            .eq('is_active', true);

          if (pushTokens && pushTokens.length > 0) {
            // Send push notification
            await sendPushNotification({
              tokens: pushTokens.map(pt => pt.token),
              title: 'Price Alert! 🎉',
              body: `${alert.product_type} is now ${alert.alert_type === 'price_drop' ? 'below' : 'above'} your target price of QR ${alert.target_price}!`,
              data: {
                alertId: alert.id,
                productName: alert.product_type,
                currentPrice: currentPrice.toString(),
                targetPrice: alert.target_price.toString()
              }
            });
          }

          triggeredCount++;
          triggeredAlerts.push({
            alertId: alert.id,
            productName: alert.product_type,
            oldPrice: alert.current_price,
            newPrice: currentPrice,
            userEmail: alert.user_profiles?.email
          });
        }
      } catch (error) {
        console.error(`Error processing alert ${alert.id}:`, error);
      }
    }

    return NextResponse.json({
      success: true,
      message: `Price check completed. ${triggeredCount} alerts triggered.`,
      data: {
        checked: activeAlerts.length,
        triggered: triggeredCount,
        triggeredAlerts
      }
    });

  } catch (error) {
    console.error('Price check API error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
