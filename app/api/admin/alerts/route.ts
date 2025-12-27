import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    // Get alerts from database or file system
    const alerts = await getAlerts();
    
    return NextResponse.json({ alerts });
  } catch (error) {
    console.error('Error fetching alerts:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, message, type, targetAudience, scheduledFor, imageUrl } = body;

    if (!title || !message) {
      return NextResponse.json({ error: 'Title and message are required' }, { status: 400 });
    }

    // Create new alert
    const alert = await createAlert({
      title,
      message,
      type: type || 'info',
      targetAudience: targetAudience || 'all',
      scheduledFor: scheduledFor ? new Date(scheduledFor) : new Date(),
      imageUrl,
      createdBy: 'admin',
      status: 'pending'
    });

    // Send push notification if scheduledFor is now or in the past
    if (alert.scheduledFor <= new Date()) {
      await sendExpoPushNotification(alert);
    }

    return NextResponse.json({ alert, message: 'Alert created successfully' });
  } catch (error) {
    console.error('Error creating alert:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

async function getAlerts() {
  // This would typically fetch from a database
  // For now, we'll use a simple file-based storage
  try {
    const fs = await import('fs/promises');
    const path = await import('path');
    
    const alertsPath = path.join(process.cwd(), 'data', 'alerts.json');
    
    try {
      const data = await fs.readFile(alertsPath, 'utf-8');
      return JSON.parse(data);
    } catch (error) {
      // File doesn't exist, return empty array
      return [];
    }
  } catch (error) {
    console.error('Error reading alerts:', error);
    return [];
  }
}

async function createAlert(alertData: any) {
  try {
    const fs = await import('fs/promises');
    const path = await import('path');
    
    const alertsPath = path.join(process.cwd(), 'data', 'alerts.json');
    const alertsDir = path.dirname(alertsPath);
    
    // Ensure directory exists
    try {
      await fs.mkdir(alertsDir, { recursive: true });
    } catch (error) {
      // Directory might already exist
    }

    // Read existing alerts
    let alerts = [];
    try {
      const data = await fs.readFile(alertsPath, 'utf-8');
      alerts = JSON.parse(data);
    } catch (error) {
      // File doesn't exist, start with empty array
    }

    // Add new alert
    const newAlert = {
      id: Date.now().toString(),
      ...alertData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    alerts.unshift(newAlert);

    // Save back to file
    await fs.writeFile(alertsPath, JSON.stringify(alerts, null, 2));

    return newAlert;
  } catch (error) {
    console.error('Error creating alert:', error);
    throw error;
  }
}

async function sendExpoPushNotification(alert: any) {
  try {
    // Get push tokens from database or file
    const pushTokens = await getPushTokens();
    
    if (pushTokens.length === 0) {
      console.log('No push tokens found');
      return;
    }

    // Prepare the notification message
    const messages = pushTokens.map(token => ({
      to: token,
      sound: 'default',
      title: alert.title,
      body: alert.message,
      data: {
        type: alert.type,
        alertId: alert.id,
        imageUrl: alert.imageUrl
      },
      channelId: 'alerts',
      priority: 'high'
    }));

    // Send using Expo's push notification service
    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Accept-encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(messages),
    });

    const result = await response.json();
    
    if (response.ok) {
      console.log('Push notifications sent successfully:', result);
      
      // Update alert status
      await updateAlertStatus(alert.id, 'sent');
    } else {
      console.error('Error sending push notifications:', result);
      await updateAlertStatus(alert.id, 'failed');
    }

    return result;
  } catch (error) {
    console.error('Error sending Expo push notification:', error);
    await updateAlertStatus(alert.id, 'failed');
    throw error;
  }
}

async function getPushTokens() {
  try {
    const fs = await import('fs/promises');
    const path = await import('path');
    
    const tokensPath = path.join(process.cwd(), 'data', 'push-tokens.json');
    
    try {
      const data = await fs.readFile(tokensPath, 'utf-8');
      const tokens = JSON.parse(data);
      return tokens.map((t: any) => t.token);
    } catch (error) {
      // File doesn't exist, return empty array
      return [];
    }
  } catch (error) {
    console.error('Error reading push tokens:', error);
    return [];
  }
}

async function updateAlertStatus(alertId: string, status: string) {
  try {
    const fs = await import('fs/promises');
    const path = await import('path');
    
    const alertsPath = path.join(process.cwd(), 'data', 'alerts.json');
    
    const data = await fs.readFile(alertsPath, 'utf-8');
    const alerts = JSON.parse(data);
    
    const alertIndex = alerts.findIndex((a: any) => a.id === alertId);
    if (alertIndex !== -1) {
      alerts[alertIndex].status = status;
      alerts[alertIndex].updatedAt = new Date().toISOString();
      
      await fs.writeFile(alertsPath, JSON.stringify(alerts, null, 2));
    }
  } catch (error) {
    console.error('Error updating alert status:', error);
  }
}