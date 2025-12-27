import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = "edge";

const supabase = createClient(
  "https://api.bigdealz.org/",
  "ZXlKaGJHY2lPaUpJVXpJMU5pSXNJblI1Y0NJNklrcFhWQ0o5LmV5QWdDaUFnSUNBaWNtOXNaU0k2SUNKelpYSjJhV05sWDNKdmJHVWlMQW9nSUNBZ0ltbHpjeUk2SUNKemRYQmhZbUZ6WlMxa1pXMXZJaXdLSUNBZ0lDSnBZWFFpT2lBeE5qUXhOelk1TWpBd0xBb2dJQ0FnSW1WNGNDSTZJREUzT1RrMU16VTJNREFLZlEuRGFZbE5Fb1VyckVuMklnN3RxaWJTLVBISzV2Z3VzYmNibzdYMzZYVnQ0UQ=="
);

export async function GET(req: NextRequest) {
  // List all shouts (optionally filter by expiry)
  const { searchParams } = new URL(req.url);
  const activeOnly = searchParams.get('active') === 'true';
  const now = new Date().toISOString();
  const query = supabase.from('shouts').select('*').order('created_at', { ascending: false });
  if (activeOnly) query.gt('expiry', now);
  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  // Parse multipart/form-data
  const formData = await req.formData();
  const title = formData.get('title');
  const content = formData.get('content');
  const expiry = formData.get('expiry');
  const image = formData.get('image');

  let image_url = '';
  if (image && typeof image === 'object' && 'arrayBuffer' in image) {
    const buffer = Buffer.from(await image.arrayBuffer());
    const fileExt = image.name.split('.').pop();
    const fileName = `${Date.now()}.${fileExt}`;
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('shouts')
      .upload(fileName, buffer, { contentType: image.type });
    if (uploadError) return NextResponse.json({ error: uploadError.message }, { status: 500 });
    const { publicUrl } = supabase.storage.from('shouts').getPublicUrl(fileName).data;
    image_url = publicUrl;
  }

  // Insert shout
  const { data: shout, error: insertError } = await supabase
    .from('shouts')
    .insert([{ title, content, expiry, image_url }])
    .single();
  if (insertError) return NextResponse.json({ error: insertError.message }, { status: 500 });

  let result = shout;
  if (!shout) {
    // Fetch the most recent shout with the same title/content/expiry
    const { data: recent, error: fetchError } = await supabase
      .from('shouts')
      .select('*')
      .eq('title', title)
      .eq('content', content)
      .eq('expiry', expiry)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    if (fetchError) return NextResponse.json({ error: fetchError.message }, { status: 500 });
    result = recent;
  }

  // Send push notifications
  const { data: tokens } = await supabase.from('push_tokens').select('token');
  if (tokens && tokens.length > 0) {
    const messages = tokens.map(t => ({
      to: t.token,
      sound: 'default',
      title,
      body: content,
      data: { image_url },
      ...(image_url && { image: image_url }),
    }));
    await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(messages),
    });
  }

  return NextResponse.json(result);
}

export async function DELETE(req: NextRequest) {
  try {
    // Parse JSON body to get the shout ID
    const body = await req.json();
    const shoutId = body.id;

    if (!shoutId) {
      return NextResponse.json(
        { error: 'Shout ID is required' },
        { status: 400 }
      );
    }

    // First, fetch the shout to get the image URL for cleanup
    const { data: shout, error: fetchError } = await supabase
      .from('shouts')
      .select('image_url')
      .eq('id', shoutId)
      .single();

    if (fetchError || !shout) {
      return NextResponse.json(
        { error: 'Shout not found' },
        { status: 404 }
      );
    }

    // Delete the image from storage if it exists
    if (shout.image_url) {
      try {
        // Extract filename from URL
        const urlParts = shout.image_url.split('/');
        const fileName = urlParts[urlParts.length - 1].split('?')[0];
        
        if (fileName) {
          const { error: deleteImageError } = await supabase.storage
            .from('shouts')
            .remove([fileName]);
          
          // Log but don't fail if image deletion fails
          if (deleteImageError) {
            console.error('Error deleting image:', deleteImageError);
          }
        }
      } catch (imageError) {
        console.error('Error processing image deletion:', imageError);
        // Continue with shout deletion even if image deletion fails
      }
    }

    // Delete the shout from database
    const { error: deleteError } = await supabase
      .from('shouts')
      .delete()
      .eq('id', shoutId);

    if (deleteError) {
      return NextResponse.json(
        { error: deleteError.message },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { message: 'Shout deleted successfully', id: shoutId },
      { status: 200 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to delete shout' },
      { status: 500 }
    );
  }
} 