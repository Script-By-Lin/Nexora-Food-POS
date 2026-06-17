import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { UserPayload } from './auth.service';

const JWT_SECRET = process.env.JWT_SECRET || 'supersecretjwtkey';

// Helper to authenticate request and enforce roles
export function authenticateRequest(req: Request, allowedRoles?: string[]): UserPayload {
  const authHeader = req.headers.get('authorization');
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new Error('Unauthorized: Missing or invalid token format');
  }

  const token = authHeader.split(' ')[1];
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as UserPayload;
    
    if (allowedRoles && allowedRoles.length > 0) {
      const hasRole = allowedRoles.map(r => r.toUpperCase()).includes(decoded.role.toUpperCase());
      if (!hasRole) {
        throw new Error('Forbidden: Insufficient permissions');
      }
    }

    return decoded;
  } catch (error: any) {
    if (error.message.startsWith('Forbidden')) {
      throw error;
    }
    throw new Error('Unauthorized: Token is invalid or expired');
  }
}

// Global API error handler mapping errors to HTTP status codes
export function handleApiError(error: any) {
  const message = error.message || 'An unexpected error occurred';
  let status = 500;

  if (message.startsWith('Unauthorized')) {
    status = 401;
  } else if (message.startsWith('Forbidden')) {
    status = 403;
  } else if (
    message.toLowerCase().includes('not found')
  ) {
    status = 404;
  } else if (
    message.toLowerCase().includes('already exists') ||
    message.toLowerCase().includes('required') ||
    message.toLowerCase().includes('invalid') ||
    message.toLowerCase().includes('cannot') ||
    message.toLowerCase().includes('must be')
  ) {
    status = 400;
  }

  return NextResponse.json({ error: message }, { status });
}
