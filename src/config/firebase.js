'use strict';
const admin = require('firebase-admin');

if (!admin.apps.length) {
    let credential;

    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
        const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
        credential = admin.credential.cert(serviceAccount);
    } else {
        const serviceAccount = require('./secretKey.json');
        credential = admin.credential.cert(serviceAccount);
    }

    admin.initializeApp({ credential });
}

module.exports = admin;
