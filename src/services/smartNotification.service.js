'use strict';
const {User,UserPreference} = require('../models');
const {notify} = require('./notification.service');    
const {Op} = require('sequelize');

function haversineDistance(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLng = ((lon2 - lon1) * Math.PI) / 180;
    const a =  Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
async function notifyNearbyAndMatchingUsers(donation) {
    try{
        const users = await User.findAll({
        where: {
        id: { [Op.ne]: donation.donorId },
        isActive: true,
        isBanned: false,
        fcmToken: { [Op.ne]: null }, 
      },
      include: [
        {
          model: UserPreference,
          as: 'preferences',
          attributes: [
            'preferredCategories',
            'notificationRadiusKm',
            'urgentOnly',
          ],
          required: false,
        },
      ],
      attributes: ['id', 'fcmToken', 'latitude', 'longitude'],
    });
       const notificationPromises =[];
       for (const user of users) {
         const prefs = user.preferences;
      const preferredCategories = prefs?.preferredCategories || [];
      const radiusKm = prefs?.notificationRadiusKm || 2; // default 2km
      const urgentOnly = prefs?.urgentOnly || false;

      const categoryMatches =
        preferredCategories.length === 0 || // no preference = match all
        preferredCategories.includes(donation.category);

      // skip if user only wants urgent and donation is not urgent
      if (urgentOnly && !donation.isUrgent) continue;

      // ─── Type 1 — Geographic alert (within radius) ────────
      if (
        donation.latitude &&
        donation.longitude &&
        user.latitude &&
        user.longitude
      ) {
        const distance = haversineDistance(
          parseFloat(user.latitude),
          parseFloat(user.longitude),
          parseFloat(donation.latitude),
          parseFloat(donation.longitude)
        );

        if (distance <= radiusKm) {
          // ─── Type 3 — Urgent + nearby ─────────────────────
          if (donation.isUrgent && categoryMatches) {
            notificationPromises.push(
              notify(
                user.id,
                'URGENT_DONATION',
                `URGENT — Don à ${(distance * 1000).toFixed(0)}m de vous`,
                `"${donation.title}" doit être récupéré rapidement. Ne manquez pas cette opportunité !`,
                { donationId: donation.id, distance: distance.toFixed(2) }
              )
            );
            continue; // urgent takes priority — don't send two notifications
          }

          // ─── Type 1 — Nearby donation ─────────────────────
          notificationPromises.push(
            notify(
              user.id,
              'NEARBY_DONATION',
              `Don disponible à ${(distance * 1000).toFixed(0)}m de vous`,
              `"${donation.title}" est disponible près de chez vous. Réservez avant qu'il ne soit trop tard !`,
              { donationId: donation.id, distance: distance.toFixed(2) }
            )
          );
          continue; // already notified — skip category check
        }
      }

      // ─── Type 2 — Preference match (no location needed) ──
      if (categoryMatches && preferredCategories.length > 0) {
        notificationPromises.push(
          notify(
            user.id,
            'MATCHING_DONATION',
            `Un don correspond à vos préférences`,
            `"${donation.title}" vient d'être publié dans votre catégorie favorite.`,
            { donationId: donation.id }
          )
        );
      }
    }
      await Promise.all(notificationPromises)  ;
      console.log(`[Smart Notify] Sent ${notificationPromises.length} notifications for donation "${donation.title}"`);
    }catch(err){
        console.error('[Smart Notify] Error:', err.message);
    }
}
module.exports={notifyNearbyAndMatchingUsers};