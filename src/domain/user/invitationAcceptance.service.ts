// domain/user/invitationAcceptance.service.ts (Complete Version)
import { EntityManager } from 'typeorm';
import { User, STATUS, USER_TYPE } from '../../database/entity/User';
import { Role } from '../../database/entity/Role';
import { InvitationToken, INVITATION_STATUS } from '../../database/entity/InvitationToken';
import { CLIENT_PERMISSION_TYPE } from '../../database/entity/Permission';
import { sendMail, TEMPLATES, SUBJECTS } from '../../services/mail';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';

// Enhanced invite team member service (creates invitation tokens)
export function enhancedInviteTeamMember({ entityManager }: { entityManager: EntityManager }) {
  return async ({
    invitedBy,
    email,
    firstName,
    lastName,
    roleId,
    userType = USER_TYPE.CLIENT,
  }: {
    invitedBy: number;
    email: string;
    firstName: string;
    lastName?: string;
    roleId: number;
    userType?: USER_TYPE;
  }) => {
    // Check if inviter has permission
    const inviter = await entityManager.findOne(User, {
      where: { id: invitedBy },
      relations: ['role', 'role.permissions'],
    });

    if (!inviter) {
      throw new Error('Inviter not found');
    }

    const canInviteTeam = inviter.role?.permissions?.some(p => 
      p.type === CLIENT_PERMISSION_TYPE.INVITE_TEAM_MEMBERS ||
      p.type === CLIENT_PERMISSION_TYPE.CREATE_TEAM
    );

    if (!canInviteTeam) {
      throw new Error('Insufficient permissions to invite team members');
    }

    // Check if user already exists
    const existingUser = await entityManager.findOne(User, {
      where: { email }
    });

    // Check if there's already a pending invitation
    const existingInvitation = await entityManager.findOne(InvitationToken, {
      where: { 
        email, 
        status: INVITATION_STATUS.PENDING,
      }
    });

    if (existingInvitation && existingInvitation.expiresAt > new Date()) {
      throw new Error('A pending invitation already exists for this email');
    }

    // Get role
    const role = await entityManager.findOne(Role, {
      where: { id: roleId, scope: 'user' },
      relations: ['permissions']
    });

    if (!role) {
      throw new Error('Role not found');
    }

    // Generate invitation token
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days expiry

    // Create invitation token
    const invitation = await entityManager.save(InvitationToken, {
      token,
      email,
      firstName,
      lastName: lastName || '',
      expiresAt,
      invitedByUserId: invitedBy,
      roleId,
      status: INVITATION_STATUS.PENDING,
    });

    // Send invitation email
    const invitationLink = `http://localhost:3000/accept-invitation?token=${token}`;
    
    try {
      await sendMail({
        identifier: TEMPLATES.TEAM_INVITATION,
        data: {
          inviteeName: `${firstName} ${lastName || ''}`.trim(),
          inviterName: `${inviter.firstName} ${inviter.lastName || ''}`.trim(),
          inviterEmail: inviter.email,
          roleName: role.name,
          rolePermissions: role.permissions?.map(p => p.name) || [],
          invitationLink,
          expiryDate: expiresAt.toLocaleDateString(),
          isExistingUser: !!existingUser,
          companyName: process.env.COMPANY_NAME || 'Buildeezy',
        },
        subject: SUBJECTS.TEAM_INVITATION,
        to: email,
      });
    } catch (emailError) {
      console.error('Failed to send invitation email:', emailError);
      // Don't throw error, but log it - invitation still created
    }

    return {
      success: true,
      message: `Team member invited successfully. Invitation email sent to ${email}`,
      invitation: {
        id: invitation.id,
        token: invitation.token,
        email: invitation.email,
        expiresAt: invitation.expiresAt,
        isExistingUser: !!existingUser,
      },
      invitationLink,
    };
  };
}

// Get invitation details by token (for the invitation acceptance page)
export function getInvitationByToken({ entityManager }: { entityManager: EntityManager }) {
    return async ({ token }: { token: string }) => {
      try {
        console.log('🔍 [Service] Looking for invitation token:', token);
  
        // Step 1: Find the invitation
        const invitation = await entityManager.findOne(InvitationToken, {
          where: { 
            token,
            status: INVITATION_STATUS.PENDING,
          },
          relations: ['invitedBy', 'role', 'role.permissions']
        });
  
        console.log('🔍 [Service] Found invitation:', !!invitation);
  
        if (!invitation) {
          console.log('❌ [Service] Invitation not found with pending status');
          
          // Check if invitation exists with any status
          const anyInvitation = await entityManager.findOne(InvitationToken, {
            where: { token },
            relations: ['invitedBy', 'role']
          });
  
          if (anyInvitation) {
            console.log('🔍 [Service] Found invitation with status:', anyInvitation.status);
            if (anyInvitation.status !== INVITATION_STATUS.PENDING) {
              throw new Error(`Invitation has status: ${anyInvitation.status}`);
            }
          } else {
            throw new Error('Invitation not found');
          }
        }
  
        // Step 2: Check expiry
        console.log('🔍 [Service] Checking expiry:', invitation.expiresAt, 'vs', new Date());
        if (invitation.expiresAt < new Date()) {
          console.log('❌ [Service] Invitation expired');
          invitation.status = INVITATION_STATUS.EXPIRED;
          await entityManager.save(invitation);
          throw new Error('Invitation has expired');
        }
  
        // Step 3: Check if user already exists
        console.log('🔍 [Service] Checking if user exists for email:', invitation.email);
        const existingUser = await entityManager.findOne(User, {
          where: { email: invitation.email }
        });
  
        console.log('🔍 [Service] User exists:', !!existingUser);
  
        // Step 4: Format response
        const response = {
          invitation: {
            id: invitation.id,
            email: invitation.email,
            firstName: invitation.firstName,
            lastName: invitation.lastName,
            role: {
              id: invitation.role.id,
              name: invitation.role.name,
              type: invitation.role.type,
              permissions: invitation.role.permissions?.map(p => ({
                type: p.type,
                name: p.name,
                description: p.description
              })) || []
            },
            invitedBy: {
              firstName: invitation.invitedBy.firstName,
              lastName: invitation.invitedBy.lastName,
              email: invitation.invitedBy.email,
            },
            expiresAt: invitation.expiresAt,
            createdAt: invitation.createdAt,
          },
          isExistingUser: !!existingUser,
          needsPasswordSetup: !existingUser,
        };
  
        console.log('✅ [Service] Returning response:', JSON.stringify(response, null, 2));
        return response;
  
      } catch (error) {
        console.error('❌ [Service] Error in getInvitationByToken:', error);
        throw error;
      }
    };
  }
  

// Accept invitation for new users (create account and accept)
export function acceptInvitationNewUser({ entityManager }: { entityManager: EntityManager }) {
  return async ({
    token,
    password,
    phoneNumber
  }: {
    token: string;
    password: string;
    phoneNumber?: string;
  }) => {
    // Find and validate invitation token
    const invitation = await entityManager.findOne(InvitationToken, {
      where: { 
        token,
        status: INVITATION_STATUS.PENDING,
      },
      relations: ['invitedBy', 'role', 'role.permissions']
    });

    if (!invitation) {
      throw new Error('Invalid or expired invitation token');
    }

    if (invitation.expiresAt < new Date()) {
      invitation.status = INVITATION_STATUS.EXPIRED;
      await entityManager.save(invitation);
      throw new Error('Invitation has expired');
    }

    // Check if user already exists
    const existingUser = await entityManager.findOne(User, {
      where: { email: invitation.email }
    });

    if (existingUser) {
      throw new Error('User already exists. Please use existing user flow.');
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new user account
    const newUser = await entityManager.save(User, {
      email: invitation.email,
      firstName: invitation.firstName,
      lastName: invitation.lastName || '',
      password: hashedPassword,
      phoneNumber: phoneNumber || `+temp${Date.now()}`,
      userType: USER_TYPE.CLIENT,
      status: STATUS.VERIFIED,
      isVerified: true,
      isPasswordChanged: true,
      emailVerifiedAt: new Date(),
      invitedByUserId: invitation.invitedByUserId,
      roleId: invitation.roleId,
    });

    // Mark invitation as accepted
    invitation.status = INVITATION_STATUS.ACCEPTED;
    invitation.acceptedByUserId = newUser.id;
    invitation.acceptedAt = new Date();
    await entityManager.save(invitation);

    // Send welcome email to new user
    try {
      await sendMail({
        identifier: TEMPLATES.WELCOME_TEAM_MEMBER,
        data: {
          userName: `${newUser.firstName} ${newUser.lastName}`.trim(),
          teamOwnerName: `${invitation.invitedBy.firstName} ${invitation.invitedBy.lastName}`.trim(),
          roleName: invitation.role.name,
          loginUrl: `${process.env.FRONTEND_URL}/login`,
          companyName: process.env.COMPANY_NAME || 'Buildeezy',
        },
        subject: SUBJECTS.WELCOME_TO_TEAM,
        to: newUser.email,
      });
    } catch (emailError) {
      console.error('Failed to send welcome email:', emailError);
    }

    // Notify team owner
    try {
      await sendMail({
        identifier: TEMPLATES.INVITATION_ACCEPTED,
        data: {
          memberName: `${newUser.firstName} ${newUser.lastName}`.trim(),
          memberEmail: newUser.email,
          roleName: invitation.role.name,
          teamOwnerName: `${invitation.invitedBy.firstName} ${invitation.invitedBy.lastName}`.trim(),
          dashboardUrl: `${process.env.FRONTEND_URL}/team`,
          companyName: process.env.COMPANY_NAME || 'Buildeezy',
        },
        subject: SUBJECTS.TEAM_INVITATION_ACCEPTED,
        to: invitation.invitedBy.email,
      });
    } catch (emailError) {
      console.error('Failed to send notification to team owner:', emailError);
    }

    return {
      success: true,
      message: 'Account created and invitation accepted successfully',
      user: {
        id: newUser.id,
        email: newUser.email,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        role: invitation.role,
        teamOwner: invitation.invitedBy,
      },
    };
  };
}

// Accept invitation for existing users (just assign role and team)
export function acceptInvitationExistingUser({ entityManager }: { entityManager: EntityManager }) {
  return async ({
    token,
    userId
  }: {
    token: string;
    userId: number;
  }) => {
    // Find and validate invitation token
    const invitation = await entityManager.findOne(InvitationToken, {
      where: { 
        token,
        status: INVITATION_STATUS.PENDING,
      },
      relations: ['invitedBy', 'role', 'role.permissions']
    });

    if (!invitation) {
      throw new Error('Invalid or expired invitation token');
    }

    if (invitation.expiresAt < new Date()) {
      invitation.status = INVITATION_STATUS.EXPIRED;
      await entityManager.save(invitation);
      throw new Error('Invitation has expired');
    }

    // Get the existing user
    const user = await entityManager.findOne(User, {
      where: { id: userId, email: invitation.email }
    });

    if (!user) {
      throw new Error('User not found or email mismatch');
    }

    // Check if user is already part of another team
    if (user.invitedByUserId && user.invitedByUserId !== invitation.invitedByUserId) {
      throw new Error('User is already part of another team. Please contact support.');
    }

    // Update user with team association and role
    user.invitedByUserId = invitation.invitedByUserId;
    user.roleId = invitation.roleId;
    await entityManager.save(user);

    // Mark invitation as accepted
    invitation.status = INVITATION_STATUS.ACCEPTED;
    invitation.acceptedByUserId = user.id;
    invitation.acceptedAt = new Date();
    await entityManager.save(invitation);

    // Send welcome email to existing user
    try {
      await sendMail({
        identifier: TEMPLATES.EXISTING_USER_WELCOME,
        data: {
          userName: `${user.firstName} ${user.lastName}`.trim(),
          teamOwnerName: `${invitation.invitedBy.firstName} ${invitation.invitedBy.lastName}`.trim(),
          roleName: invitation.role.name,
          dashboardUrl: `${process.env.FRONTEND_URL}/dashboard`,
          companyName: process.env.COMPANY_NAME || 'Buildeezy',
        },
        subject: SUBJECTS.ADDED_TO_TEAM,
        to: user.email,
      });
    } catch (emailError) {
      console.error('Failed to send welcome email:', emailError);
    }

    // Notify team owner
    try {
      await sendMail({
        identifier: TEMPLATES.INVITATION_ACCEPTED,
        data: {
          memberName: `${user.firstName} ${user.lastName}`.trim(),
          memberEmail: user.email,
          roleName: invitation.role.name,
          teamOwnerName: `${invitation.invitedBy.firstName} ${invitation.invitedBy.lastName}`.trim(),
          dashboardUrl: `${process.env.FRONTEND_URL}/team`,
          companyName: process.env.COMPANY_NAME || 'Buildeezy',
        },
        subject: SUBJECTS.TEAM_INVITATION_ACCEPTED,
        to: invitation.invitedBy.email,
      });
    } catch (emailError) {
      console.error('Failed to send notification to team owner:', emailError);
    }

    return {
      success: true,
      message: 'Invitation accepted successfully',
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: invitation.role,
        teamOwner: invitation.invitedBy,
      },
    };
  };
}

// Resend invitation with new token and extended expiry
export function resendTeamInvitation({ entityManager }: { entityManager: EntityManager }) {
  return async ({
    userId,
    invitationId
  }: {
    userId: number;
    invitationId: number;
  }) => {
    const invitation = await entityManager.findOne(InvitationToken, {
      where: { 
        id: invitationId,
        invitedByUserId: userId,
        status: INVITATION_STATUS.PENDING
      },
      relations: ['invitedBy', 'role', 'role.permissions']
    });

    if (!invitation) {
      throw new Error('Invitation not found or cannot be resent');
    }

    // Generate new token and extend expiry date
    const newToken = crypto.randomBytes(32).toString('hex');
    const newExpiryDate = new Date();
    newExpiryDate.setDate(newExpiryDate.getDate() + 7);
    
    invitation.token = newToken;
    invitation.expiresAt = newExpiryDate;
    await entityManager.save(invitation);

    // Check if user exists
    const existingUser = await entityManager.findOne(User, {
      where: { email: invitation.email }
    });

    // Send invitation email again
    const invitationLink = `${process.env.FRONTEND_URL}/accept-invitation?token=${newToken}`;
    
    try {
      await sendMail({
        identifier: TEMPLATES.TEAM_INVITATION,
        data: {
          inviteeName: `${invitation.firstName} ${invitation.lastName || ''}`.trim(),
          inviterName: `${invitation.invitedBy.firstName} ${invitation.invitedBy.lastName || ''}`.trim(),
          inviterEmail: invitation.invitedBy.email,
          roleName: invitation.role.name,
          rolePermissions: invitation.role.permissions?.map(p => p.name) || [],
          invitationLink,
          expiryDate: newExpiryDate.toLocaleDateString(),
          isExistingUser: !!existingUser,
          isResend: true,
          companyName: process.env.COMPANY_NAME || 'Buildeezy',
        },
        subject: `Reminder: ${SUBJECTS.TEAM_INVITATION}`,
        to: invitation.email,
      });
    } catch (emailError) {
      console.error('Failed to resend invitation email:', emailError);
      throw new Error('Failed to send invitation email');
    }
    
    return {
      success: true,
      message: 'Invitation resent successfully',
      invitationLink,
      expiresAt: invitation.expiresAt
    };
  };
}

// Cancel invitation
export function cancelTeamInvitation({ entityManager }: { entityManager: EntityManager }) {
  return async ({
    userId,
    invitationId
  }: {
    userId: number;
    invitationId: number;
  }) => {
    const invitation = await entityManager.findOne(InvitationToken, {
      where: { 
        id: invitationId,
        invitedByUserId: userId,
        status: INVITATION_STATUS.PENDING
      }
    });

    if (!invitation) {
      throw new Error('Invitation not found or already processed');
    }

    invitation.status = INVITATION_STATUS.CANCELLED;
    await entityManager.save(invitation);

    // Send cancellation email to invitee
    try {
      await sendMail({
        identifier: TEMPLATES.INVITATION_CANCELLED,
        data: {
          inviteeName: `${invitation.firstName} ${invitation.lastName || ''}`.trim(),
          companyName: process.env.COMPANY_NAME || 'Buildeezy',
        },
        subject: SUBJECTS.TEAM_INVITATION_CANCELLED,
        to: invitation.email,
      });
    } catch (emailError) {
      console.error('Failed to send cancellation email:', emailError);
    }

    return {
      success: true,
      message: 'Invitation cancelled successfully'
    };
  };
}

// Get all pending invitations for a team owner
export function getTeamInvitations({ entityManager }: { entityManager: EntityManager }) {
  return async ({
    userId,
    page = 1,
    pageSize = 10,
    status = 'pending'
  }: {
    userId: number;
    page?: number;
    pageSize?: number;
    status?: string;
  }) => {
    const skip = (page - 1) * pageSize;
    
    let whereConditions: any = { invitedByUserId: userId };
    
    if (status !== 'all') {
      switch (status) {
        case 'pending':
          whereConditions.status = INVITATION_STATUS.PENDING;
          break;
        case 'accepted':
          whereConditions.status = INVITATION_STATUS.ACCEPTED;
          break;
        case 'expired':
          whereConditions.status = INVITATION_STATUS.EXPIRED;
          break;
        case 'cancelled':
          whereConditions.status = INVITATION_STATUS.CANCELLED;
          break;
      }
    }

    const [invitations, total] = await entityManager.findAndCount(InvitationToken, {
      where: whereConditions,
      relations: ['role', 'acceptedByUser'],
      order: { createdAt: 'DESC' },
      skip,
      take: pageSize,
    });

    return {
      data: invitations.map(invitation => ({
        id: invitation.id,
        email: invitation.email,
        firstName: invitation.firstName,
        lastName: invitation.lastName,
        role: invitation.role ? {
          id: invitation.role.id,
          name: invitation.role.name,
          type: invitation.role.type,
        } : null,
        status: invitation.status,
        expiresAt: invitation.expiresAt,
        createdAt: invitation.createdAt,
        acceptedAt: invitation.acceptedAt,
        acceptedBy: invitation.acceptedByUser ? {
          id: invitation.acceptedByUser.id,
          firstName: invitation.acceptedByUser.firstName,
          lastName: invitation.acceptedByUser.lastName,
        } : null,
      })),
      meta: {
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
        totalRecords: total,
      },
    };
  };
}