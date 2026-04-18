'use strict';
const admin = require('firebase-admin');
const serviceAccount = require('./secretKey.json');
if (!admin.apps.length){

    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
    });
}
module.exports = admin;