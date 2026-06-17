import { NextResponse } from 'next/server';
import { AdminService } from '@/services/admin.service';
import { authenticateRequest, handleApiError } from '@/services/auth.middleware';

type RouteParams = {
  params: Promise<{ id: string }>;
};

export async function PUT(req: Request, { params }: RouteParams) {
  try {
    authenticateRequest(req, ['ADMIN']);
    
    const resolvedParams = await params;
    const userId = parseInt(resolvedParams.id, 10);

    if (isNaN(userId)) {
      return NextResponse.json({ error: 'Invalid User ID' }, { status: 400 });
    }

    const { roleId } = await req.json();

    if (roleId === undefined) {
      return NextResponse.json({ error: 'roleId is required' }, { status: 400 });
    }

    const parsedRoleId = parseInt(roleId, 10);
    if (isNaN(parsedRoleId)) {
      return NextResponse.json({ error: 'roleId must be a valid integer' }, { status: 400 });
    }

    const updatedUser = await AdminService.updateUserRole(userId, parsedRoleId);
    return NextResponse.json(updatedUser, { status: 200 });
  } catch (error: any) {
    return handleApiError(error);
  }
}
