'use strict';

const { Notification,User } = require('../models');
const { sendPushNotification } = require('./fcm.service');
/**
 * Create a notification for a single user.
 */
async function notify(userId, type, title, message, metadata = null) {
 const notification =await Notification.create({message, title, type, userId, metadata });
 const user = await User.findByPk(userId, {attributes:['fcmToken']});
 if(user && user.fcmToken){
  await sendPushNotification(user.fcmToken,title,message,{type,notification: notification.id,...metadata});
 }
 return notification;
}

/**
 * Notify both donor and beneficiary at once.
 */
async function notifyBoth({ donorId, beneficiaryId, type, donorTitle, donorMessage, beneficiaryTitle, beneficiaryMessage, metadata }) {
  await Promise.all([
    notify(donorId, type, donorTitle, donorMessage, metadata),
    notify(beneficiaryId, type, beneficiaryTitle, beneficiaryMessage, metadata),
  ]);
}

// ─── Pre-built notification factories ─────────────────────────────────────────

function reservationRequested({ donorId, beneficiaryName, donationTitle, reservationId, donationId }) {
  return notify(
    donorId,
    'RESERVATION_REQUESTED',
    'Nouvelle demande de réservation',
    `${beneficiaryName} souhaite réserver votre don "${donationTitle}". Vous avez 2 heures pour confirmer.`,
    { reservationId, donationId }
  );
}

function reservationConfirmed({ beneficiaryId, donationTitle, reservationId, donationId }) {
  return notify(
    beneficiaryId,
    'RESERVATION_CONFIRMED',
    'Réservation confirmée !',
    `Votre réservation pour "${donationTitle}" a été confirmée. Vous pouvez maintenant récupérer le don.`,
    { reservationId, donationId }
  );
}

async function reservationCancelled({ donorId, beneficiaryId, donationTitle, cancelledBy, reservationId, donationId }) {
  const meta = { reservationId, donationId };
  const reason = cancelledBy === 'donor' ? 'le donateur' : 'le bénéficiaire';
  await notifyBoth({
    donorId,
    beneficiaryId,
    type: 'RESERVATION_CANCELLED',
    donorTitle: 'Réservation annulée',
    donorMessage: `La réservation pour "${donationTitle}" a été annulée par ${reason}.`,
    beneficiaryTitle: 'Réservation annulée',
    beneficiaryMessage: `La réservation pour "${donationTitle}" a été annulée par ${reason}.`,
    metadata: meta,
  });
}

async function reservationExpired({ donorId, beneficiaryId, donationTitle, reservationId, donationId }) {
  const meta = { reservationId, donationId };
  await notifyBoth({
    donorId,
    beneficiaryId,
    type: 'RESERVATION_EXPIRED',
    donorTitle: 'Délai de confirmation expiré',
    donorMessage: `Vous n'avez pas confirmé la réservation pour "${donationTitle}" dans les 2 heures. Le don est à nouveau disponible.`,
    beneficiaryTitle: 'Réservation expirée',
    beneficiaryMessage: `La réservation pour "${donationTitle}" a expiré car le donateur n'a pas confirmé dans les 2 heures.`,
    metadata: meta,
  });
}

async function reservationCompleted({ donorId, beneficiaryId, donationTitle, reservationId, donationId }) {
  const meta = { reservationId, donationId };
  await notifyBoth({
    donorId,
    beneficiaryId,
    type: 'RESERVATION_COMPLETED',
    donorTitle: 'Don remis avec succès',
    donorMessage: `Le don "${donationTitle}" a été remis au bénéficiaire. Merci pour votre générosité !`,
    beneficiaryTitle: 'Don reçu avec succès',
    beneficiaryMessage: `Vous avez bien reçu le don "${donationTitle}". Merci !`,
    metadata: meta,
  });
}

module.exports = {
  notify,
  reservationRequested,
  reservationConfirmed,
  reservationCancelled,
  reservationExpired,
  reservationCompleted,
};
