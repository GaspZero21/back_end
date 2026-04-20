'use strict';

const swaggerJsdoc = require('swagger-jsdoc');

const productionUrl = process.env.RAILWAY_PUBLIC_DOMAIN
  ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`
  : process.env.PUBLIC_URL || null;

const servers = productionUrl
  ? [{ url: productionUrl, description: 'Production server' }]
  : [{ url: 'http://localhost:5000', description: 'Development server' }];

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'GaspZero API',
      version: '1.0.0',
      description: 'REST API for the GaspZero food waste reduction platform',
    },
    servers,
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        // ─── Auth ────────────────────────────────────────────
        RegisterRequest: {
          type: 'object',
          required: ['name', 'email', 'password'],
          properties: {
            name:        { type: 'string', example: 'John Doe' },
            email:       { type: 'string', format: 'email', example: 'john@example.com' },
            password:    { type: 'string', example: 'Password1', description: 'Min 8 chars, 1 uppercase, 1 number' },
            phoneNumber: { type: 'string', example: '+33612345678' },
          },
        },
        LoginRequest: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email:    { type: 'string', format: 'email', example: 'john@example.com' },
            password: { type: 'string', example: 'Password1' },
          },
        },
        RefreshRequest: {
          type: 'object',
          required: ['refreshToken'],
          properties: {
            refreshToken: { type: 'string', example: 'eyJhbGci...' },
          },
        },
        LogoutRequest: {
          type: 'object',
          required: ['refreshToken'],
          properties: {
            refreshToken: { type: 'string', example: 'eyJhbGci...' },
          },
        },
        ForgotPasswordRequest: {
          type: 'object',
          required: ['email'],
          properties: {
            email: { type: 'string', format: 'email', example: 'john@example.com' },
          },
        },
        VerifyOtpRequest: {
          type: 'object',
          required: ['email', 'otp'],
          properties: {
            email: { type: 'string', format: 'email', example: 'john@example.com' },
            otp:   { type: 'string', example: '482910', description: '6-digit code sent to email' },
          },
        },
        ResetPasswordRequest: {
          type: 'object',
          required: ['email', 'otp', 'password'],
          properties: {
            email:    { type: 'string', format: 'email', example: 'john@example.com' },
            otp:      { type: 'string', example: '482910', description: '6-digit code sent to email' },
            password: { type: 'string', example: 'NewPassword1', description: 'Min 8 chars, 1 uppercase, 1 number' },
          },
        },
        AuthResponse: {
          type: 'object',
          properties: {
            success:      { type: 'boolean', example: true },
            message:      { type: 'string' },
            data: {
              type: 'object',
              properties: {
                user:         { $ref: '#/components/schemas/UserProfile' },
                accessToken:  { type: 'string', example: 'eyJhbGci...' },
                refreshToken: { type: 'string', example: 'eyJhbGci...' },
              },
            },
          },
        },
        // ─── User ────────────────────────────────────────────
        UserProfile: {
          type: 'object',
          properties: {
            id:              { type: 'string', format: 'uuid' },
            name:            { type: 'string' },
            email:           { type: 'string', format: 'email' },
            phoneNumber:     { type: 'string', example: '+33612345678' },
            avatar:          { type: 'string', example: 'https://example.com/avatar.jpg' },
            bio:             { type: 'string', example: 'Food lover and sustainability advocate' },
            city:            { type: 'string', example: 'Paris' },
            reputationScore: { type: 'integer' },
            isActive:        { type: 'boolean', example: true },
            isBanned:        { type: 'boolean', example: false },
            roles:           { type: 'array', items: { type: 'string' }, example: ['USER', 'DONATOR'] },
            createdAt:       { type: 'string', format: 'date-time' },
          },
        },
        UpdateProfileRequest: {
          type: 'object',
          properties: {
            name:        { type: 'string', example: 'Jane Doe' },
            avatar:      { type: 'string', example: 'https://example.com/avatar.jpg' },
            bio:         { type: 'string', example: 'Food lover and sustainability advocate' },
            city:        { type: 'string', example: 'Paris' },
            phoneNumber: { type: 'string', example: '+33612345678' },
          },
        },
        UpdatePreferencesRequest: {
          type: 'object',
          properties: {
            preferred_categories:   { type: 'array', items: { type: 'string' }, example: ['bread', 'vegetables'] },
            notification_radius_km: { type: 'integer', example: 3 },
            urgent_only:            { type: 'boolean', example: false },
          },
        },
        // ─── Roles ───────────────────────────────────────────
        RoleRequest: {
          type: 'object',
          required: ['role'],
          properties: {
            role: {
              type: 'string',
              enum: ['DONATOR', 'BENEFICIARY'],
              example: 'DONATOR',
              description: 'Only DONATOR and BENEFICIARY are self-assignable',
            },
          },
        },
        UpdateUserStatusRequest: {
          type: 'object',
          properties: {
            isActive: { type: 'boolean', example: false },
            isBanned: { type: 'boolean', example: true },
          },
        },
        AdminRoleRequest: {
          type: 'object',
          required: ['role'],
          properties: {
            role: {
              type: 'string',
              enum: ['USER', 'DONATOR', 'BENEFICIARY', 'FOOD_SAVER', 'ADMIN', 'COLLECTIVITE'],
              example: 'FOOD_SAVER',
              description: 'Admin can assign or revoke any role (except removing USER)',
            },
          },
        },
        AdminCreateUserRequest: {
          type: 'object',
          required: ['name', 'email', 'password'],
          properties: {
            name:     { type: 'string', example: 'Jane Doe' },
            email:    { type: 'string', format: 'email', example: 'jane@example.com' },
            password: { type: 'string', example: 'Password1', description: 'Min 8 chars, 1 uppercase, 1 number' },
            role:     {
              type: 'string',
              enum: ['USER', 'DONATOR', 'BENEFICIARY', 'FOOD_SAVER', 'ADMIN', 'COLLECTIVITE'],
              default: 'USER',
              example: 'USER',
            },
          },
        },
        // ─── Donation (referenced by Reservation) ────────────
        Donation: {
          type: 'object',
          properties: {
            id:                { type: 'string', format: 'uuid' },
            donorId:           { type: 'string', format: 'uuid' },
            title:             { type: 'string', example: 'Pain baguette' },
            description:       { type: 'string' },
            category:          { type: 'string', enum: ['fruits_vegetables', 'dry_goods', 'cooked_meal', 'dairy', 'bakery', 'other'] },
            quantity:          { type: 'string', example: '5 kg', description: 'Legacy display string' },
            totalQuantity:     { type: 'number', example: 5.0, description: 'Total numeric quantity offered' },
            quantityUnit:      { type: 'string', example: 'kg', description: 'Unit of measurement (kg, items, portions, etc.)' },
            remainingQuantity: { type: 'number', example: 3.5, description: 'Quantity still available for reservation' },
            isUrgent:          { type: 'boolean' },
            expiresAt:         { type: 'string', format: 'date-time' },
            status:            { type: 'string', enum: ['available', 'reserved', 'completed', 'expired', 'cancelled'] },
            photoUrl:          { type: 'string' },
            pickupAddress:     { type: 'string', example: 'Cité Emir, Sétif' },
            pickupType:        { type: 'string', enum: ['home', 'public_place'] },
            latitude:          { type: 'number', example: 36.1911 },
            longitude:         { type: 'number', example: 5.4156 },
            completedAt:       { type: 'string', format: 'date-time' },
            createdAt:         { type: 'string', format: 'date-time' },
          },
        },
        // ─── Chat ────────────────────────────────────────────
        Conversation: {
          type: 'object',
          properties: {
            id:              { type: 'string', format: 'uuid' },
            reservationId:   { type: 'string', format: 'uuid' },
            donorId:         { type: 'string', format: 'uuid' },
            beneficiaryId:   { type: 'string', format: 'uuid' },
            isActive:        { type: 'boolean', example: true, description: 'True only when reservation is confirmed' },
            createdAt:       { type: 'string', format: 'date-time' },
          },
        },
        Message: {
          type: 'object',
          properties: {
            id:             { type: 'string', format: 'uuid' },
            conversationId: { type: 'string', format: 'uuid' },
            senderId:       { type: 'string', format: 'uuid' },
            content:        { type: 'string', example: 'Je peux passer à 17h ?' },
            isVisible:      { type: 'boolean', example: true, description: 'False if hidden by admin moderation' },
            isFlagged:      { type: 'boolean', example: false, description: 'True after 3 user reports' },
            createdAt:      { type: 'string', format: 'date-time' },
            sender: {
              type: 'object',
              properties: {
                id:   { type: 'string', format: 'uuid' },
                name: { type: 'string', example: 'Ali' },
              },
            },
          },
        },
        SendMessageRequest: {
          type: 'object',
          required: ['content'],
          properties: {
            content: { type: 'string', maxLength: 1000, example: 'Je peux passer à 17h ?' },
          },
        },
        MessageReport: {
          type: 'object',
          properties: {
            id:         { type: 'string', format: 'uuid' },
            messageId:  { type: 'string', format: 'uuid' },
            reporterId: { type: 'string', format: 'uuid' },
            reason:     { type: 'string', enum: ['inappropriate', 'harassment', 'spam', 'personal_info', 'other'] },
            details:    { type: 'string', example: 'This message contains a phone number' },
            resolved:   { type: 'boolean', example: false },
            createdAt:  { type: 'string', format: 'date-time' },
          },
        },
        ReportMessageRequest: {
          type: 'object',
          required: ['reason'],
          properties: {
            reason:  { type: 'string', enum: ['inappropriate', 'harassment', 'spam', 'personal_info', 'other'] },
            details: { type: 'string', maxLength: 500, example: 'This message contains a phone number' },
          },
        },
        ModerateMessageRequest: {
          type: 'object',
          required: ['isVisible'],
          properties: {
            isVisible: { type: 'boolean', example: false, description: 'false = hide message, true = restore message' },
          },
        },
        ChatMessagesResponse: {
          type: 'object',
          properties: {
            success:      { type: 'boolean', example: true },
            data: {
              type: 'object',
              properties: {
                conversation: { $ref: '#/components/schemas/Conversation' },
                messages: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/Message' },
                },
                pagination: { $ref: '#/components/schemas/Pagination' },
              },
            },
          },
        },
        // ─── Reservation ─────────────────────────────────────
        Reservation: {
          type: 'object',
          properties: {
            id:                 { type: 'string', format: 'uuid' },
            donationId:         { type: 'string', format: 'uuid' },
            beneficiaryId:      { type: 'string', format: 'uuid' },
            status:             { type: 'string', enum: ['pending', 'confirmed', 'cancelled', 'completed', 'expired'], example: 'pending' },
            requestedQuantity:  { type: 'number', example: 2.5, description: 'Quantity requested by this beneficiary' },
            expiresAt:          { type: 'string', format: 'date-time', description: 'Donor must confirm before this time (createdAt + 2h)' },
            confirmedAt:        { type: 'string', format: 'date-time' },
            cancelledAt:        { type: 'string', format: 'date-time' },
            cancellationReason: { type: 'string' },
            completedAt:        { type: 'string', format: 'date-time' },
            createdAt:          { type: 'string', format: 'date-time' },
            donation:           { $ref: '#/components/schemas/Donation' },
            beneficiary:        { $ref: '#/components/schemas/UserProfile' },
          },
        },
        CreateReservationRequest: {
          type: 'object',
          required: ['donationId', 'requestedQuantity'],
          properties: {
            donationId:        { type: 'string', format: 'uuid', example: 'f47ac10b-58cc-4372-a567-0e02b2c3d479' },
            requestedQuantity: { type: 'number', example: 2.5, description: 'How much of the donation you want (must be ≤ remainingQuantity)' },
          },
        },
        CancelReservationRequest: {
          type: 'object',
          properties: {
            reason: { type: 'string', example: 'I can no longer pick it up', maxLength: 500 },
          },
        },
        // ─── Notification ────────────────────────────────────
        Notification: {
          type: 'object',
          properties: {
            id:        { type: 'string', format: 'uuid' },
            userId:    { type: 'string', format: 'uuid' },
            type:      { type: 'string', enum: ['RESERVATION_REQUESTED', 'RESERVATION_CONFIRMED', 'RESERVATION_CANCELLED', 'RESERVATION_EXPIRED', 'RESERVATION_COMPLETED', 'DONATION_EXPIRED', 'BADGE_EARNED'] },
            title:     { type: 'string', example: 'Nouvelle demande de réservation' },
            message:   { type: 'string', example: 'Ali souhaite réserver votre don "Baguettes".' },
            isRead:    { type: 'boolean', example: false },
            metadata:  { type: 'object', example: { reservationId: 'uuid', donationId: 'uuid' } },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        // ─── Common ──────────────────────────────────────────
        Pagination: {
          type: 'object',
          properties: {
            total:      { type: 'integer', example: 42 },
            page:       { type: 'integer', example: 1 },
            limit:      { type: 'integer', example: 20 },
            totalPages: { type: 'integer', example: 3 },
          },
        },
        // ─── Common ──────────────────────────────────────────
        SuccessResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string' },
          },
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string' },
          },
        },
        ValidationError: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string', example: 'Validation failed' },
            errors:  {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  field:   { type: 'string' },
                  message: { type: 'string' },
                },
              },
            },
          },
        },
      
      
      
      
      // ─── Donations ───────────────────────────────────────────
CreateDonationRequest: {
  type: 'object',
  required: ['title', 'category', 'totalQuantity', 'quantityUnit', 'pickupAddress', 'pickupType', 'photo'],
  properties: {
    title:         { type: 'string', example: 'Pain baguette' },
    description:   { type: 'string', example: 'Fresh bread from this morning' },
    category:      { type: 'string', enum: ['fruits_vegetables', 'dry_goods', 'cooked_meal', 'dairy', 'bakery', 'other'], example: 'bakery' },
    totalQuantity: { type: 'number', example: 5, description: 'Total numeric quantity (e.g. 5)' },
    quantityUnit:  { type: 'string', example: 'kg', description: 'Unit of measurement (kg, items, portions, etc.)' },
    isUrgent:      { type: 'boolean', example: false },
    expiresAt:     { type: 'string', format: 'date', example: '2026-04-10' },
    pickupAddress: { type: 'string', example: 'Cité Emir, Sétif' },
    pickupType:    { type: 'string', enum: ['home', 'public_place'], example: 'public_place' },
    latitude:      { type: 'number', example: 36.1911 },
    longitude:     { type: 'number', example: 5.4156 },
    photo:         { type: 'string', format: 'binary' },
  },
},
UpdateDonationRequest: {
  type: 'object',
  properties: {
    title:         { type: 'string', example: 'Pain baguette frais' },
    description:   { type: 'string', example: 'Updated description' },
    category:      { type: 'string', enum: ['fruits_vegetables', 'dry_goods', 'cooked_meal', 'dairy', 'bakery', 'other'] },
    totalQuantity: { type: 'number', example: 3 },
    quantityUnit:  { type: 'string', example: 'kg' },
    isUrgent:      { type: 'boolean', example: true },
    expiresAt:     { type: 'string', format: 'date', example: '2026-04-10' },
    pickupAddress: { type: 'string', example: 'Cité Emir, Sétif' },
    pickupType:    { type: 'string', enum: ['home', 'public_place'] },
    latitude:      { type: 'number', example: 36.1911 },
    longitude:     { type: 'number', example: 5.4156 },
  },
},
DonationResponse: {
  type: 'object',
  properties: {
    id:                { type: 'string', format: 'uuid' },
    donorId:           { type: 'string', format: 'uuid' },
    title:             { type: 'string' },
    description:       { type: 'string' },
    category:          { type: 'string' },
    totalQuantity:     { type: 'number', example: 5.0 },
    quantityUnit:      { type: 'string', example: 'kg' },
    remainingQuantity: { type: 'number', example: 3.5 },
    isUrgent:          { type: 'boolean' },
    expiresAt:         { type: 'string', format: 'date-time' },
    status:            { type: 'string', enum: ['available', 'reserved', 'completed', 'expired', 'cancelled'] },
    photoUrl:          { type: 'string' },
    pickupAddress:     { type: 'string' },
    pickupType:        { type: 'string' },
    latitude:          { type: 'number' },
    longitude:         { type: 'number' },
    completedAt:       { type: 'string', format: 'date-time' },
    createdAt:         { type: 'string', format: 'date-time' },
    updatedAt:         { type: 'string', format: 'date-time' },
    donor: {
      type: 'object',
      properties: {
        id:              { type: 'string', format: 'uuid' },
        name:            { type: 'string' },
        avatar:          { type: 'string' },
        reputationScore: { type: 'integer' },
        isFoodSaver:     { type: 'boolean' },
      },
    },
  },
},
// ─── FCM ─────────────────────────────────────────────────
FcmTokenRequest: {
  type: 'object',
  required: ['fcmToken'],
  properties: {
    fcmToken: {
      type: 'string',
      example: 'dGhpcyBpcyBhIHNhbXBsZSBmY20gdG9rZW4...',
      description: 'Firebase Cloud Messaging device token from Flutter',
    },
  },
},
// ─── smart notification ─────────────────────────────────────────────────
LocationRequest: {
  type: 'object',
  required: ['latitude', 'longitude'],
  properties: {
    latitude: { type: 'number', example: 36.1911 },
    longitude: { type: 'number', example: 5.4156 },
  },
},

},
    },
  },
  apis: ['./src/routes/*.js'],
};




module.exports = swaggerJsdoc(options);
