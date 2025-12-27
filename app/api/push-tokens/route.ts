import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { token, userId, deviceInfo } = body;

    if (!token) {
      return NextResponse.json({ error: 'Push token is required' }, { status: 400 });
    }

    // Save push token
    await savePushToken({
      token,
      userId: userId || 'anonymous',
      deviceInfo: deviceInfo || {},
      createdAt: new Date().toISOString()
    });

    return NextResponse.json({ message: 'Push token registered successfully' });
  } catch (error) {
    console.error('Error registering push token:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json();
    const { token } = body;

    if (!token) {
      return NextResponse.json({ error: 'Push token is required' }, { status: 400 });
    }

    // Remove push token
    await removePushToken(token);

    return NextResponse.json({ message: 'Push token removed successfully' });
  } catch (error) {
    console.error('Error removing push token:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

async function savePushToken(tokenData: any) {
  try {
    const fs = await import('fs/promises');
    const path = await import('path');
    
    const tokensPath = path.join(process.cwd(), 'data', 'push-tokens.json');
    const tokensDir = path.dirname(tokensPath);
    
    // Ensure directory exists
    try {
      await fs.mkdir(tokensDir, { recursive: true });
    } catch (error) {
      // Directory might already exist
    }

    // Read existing tokens
    let tokens = [];
    try {
      const data = await fs.readFile(tokensPath, 'utf-8');
      tokens = JSON.parse(data);
    } catch (error) {
      // File doesn't exist, start with empty array
    }

    // Check if token already exists
    const existingIndex = tokens.findIndex((t: any) => t.token === tokenData.token);
    
    if (existingIndex !== -1) {
      // Update existing token
      tokens[existingIndex] = { ...tokens[existingIndex], ...tokenData, updatedAt: new Date().toISOString() };
    } else {
      // Add new token
      tokens.push({
        ...tokenData,
        updatedAt: new Date().toISOString()
      });
    }

    // Save back to file
    await fs.writeFile(tokensPath, JSON.stringify(tokens, null, 2));

    return true;
  } catch (error) {
    console.error('Error saving push token:', error);
    throw error;
  }
}

async function removePushToken(token: string) {
  try {
    const fs = await import('fs/promises');
    const path = await import('path');
    
    const tokensPath = path.join(process.cwd(), 'data', 'push-tokens.json');
    
    try {
      const data = await fs.readFile(tokensPath, 'utf-8');
      let tokens = JSON.parse(data);
      
      // Remove token
      tokens = tokens.filter((t: any) => t.token !== token);
      
      // Save back to file
      await fs.writeFile(tokensPath, JSON.stringify(tokens, null, 2));
    } catch (error) {
      // File doesn't exist, nothing to remove
    }

    return true;
  } catch (error) {
    console.error('Error removing push token:', error);
    throw error;
  }
}