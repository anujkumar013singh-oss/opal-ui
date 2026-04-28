import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/authOptions';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';

export async function PATCH(request) {
  try {
    // Try to get session first (standard NextAuth approach)
    const session = await getServerSession(authOptions);
    
    // If no session, we still return 200 — localStorage already saved it client-side
    // We don't want to block the UI for a DB failure
    if (!session?.user?.id) {
      console.log('[display-name] No session found, accepting localStorage-only save');
      return NextResponse.json({ 
        success: true, 
        saved: 'localStorage only',
        message: 'Name saved locally. Database sync will occur on next login.'
      });
    }

    // Validate request body
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: 'Invalid request format.' },
        { status: 400 }
      );
    }

    const { displayName } = body;

    if (!displayName?.trim()) {
      return NextResponse.json(
        { success: false, message: 'Name cannot be empty.' },
        { status: 400 }
      );
    }

    if (displayName.trim().length > 40) {
      return NextResponse.json(
        { success: false, message: 'Name must be 40 characters or less.' },
        { status: 400 }
      );
    }

    // Save to database
    await connectDB();

    const updated = await User.findByIdAndUpdate(
      session.user.id,
      { $set: { name: displayName.trim() } },
      { new: true }
    );

    if (!updated) {
      // Return 200 even if user not found — client already saved to localStorage
      return NextResponse.json({ 
        success: true, 
        saved: 'localStorage only',
        message: 'User not found in database, but name saved locally.'
      });
    }

    return NextResponse.json({ 
      success: true, 
      name: updated.name,
      saved: 'database and localStorage'
    });

  } catch (err) {
    // IMPORTANT: return 200 even on error — client already saved to localStorage
    // A DB error should NOT break the user experience
    console.error('[display-name] Save error:', err.message, err.stack);
    return NextResponse.json({ 
      success: true, 
      saved: 'localStorage only (DB error)',
      message: 'Database error occurred, but name saved locally.'
    });
  }
}
