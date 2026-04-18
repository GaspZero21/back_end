'use strict';
const admin = require('../config/firebase');
async function sendPushNotification(fcmToken,title,body,data={}){
    if(!fcmToken) return;
    try{
        await admin.messaging().send({
            token:fcmToken,
            notification:{title,body},
            data:Object.fromEntries(Object.entries(data).map(([k,v])=>[k,String(v)])),
            android:{priority:'high',
            notification:{sound:'default'},},
            apns:{payload:{aps:{sound:'default', badge:1}}},
        });
        console.log('[FCM] Notification sent successfully');
    }catch(err){
        console.error('[FCM] Error sending notification:',err);

    }
}
async function sendPushMany(fcmTokens,title,body,data={}){
    const validTokens = fcmTokens.filter(Boolean);
    if(!validTokens.length) return;
    await Promise.all(validTokens.map(token=>sendPushNotification(token,title,body,data)));
}
module.exports={sendPushNotification,sendPushMany};
