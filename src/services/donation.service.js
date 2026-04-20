'use strict';

const { Donation, User } = require('../models');
const { sequelize } = require('../models');
const path = require('path');
const { notifyNearbyAndMatchingUsers } = require('./smartNotification.service');
const reputationService = require('./reputation.service');
const badgeService = require('./badge.service');
const DONOR_INCLUDE = {
    model: User,
    as: 'donor',
    attributes: ['id', 'name', 'avatar', 'reputationScore', 'isFoodSaver'],
};

const RED_CATEGORIES = ['cooked_meal', 'dairy'];
const ORANGE_CATEGORIES = ['dry_goods'];

function getMarkerColor(category, isUrgent) {
    if (isUrgent || RED_CATEGORIES.includes(category)) return 'red';
    if (ORANGE_CATEGORIES.includes(category)) return 'orange';
    return 'green';
}

async function createDonation(donorId, data, file) {
    if (!file) {
        throw Object.assign(new Error('photo is required'), { status: 400 });
    }
    const photoUrl = file.path;
    const totalQty = parseFloat(data.totalQuantity) || 1;
    const donation = await Donation.create({
        donorId,
        title: data.title,
        description: data.description,
        category: data.category,
        quantity: data.quantity || `${totalQty} ${data.quantityUnit || 'units'}`,
        totalQuantity: totalQty,
        quantityUnit: data.quantityUnit || 'units',
        remainingQuantity: totalQty,
        isUrgent: data.isUrgent,
        expiresAt: data.expiresAt,
        pickupAddress: data.pickupAddress,
        pickupType: data.pickupType,
        latitude: data.latitude,
        longitude: data.longitude,
        photoUrl,
    });
    notifyNearbyAndMatchingUsers(donation).catch((err) => {
        console.error('Error in smart notification:', err);
    });

    // +10 pts for publishing a donation (max 5/day)
    const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
    const donationsToday = await Donation.count({
        where: { donorId, createdAt: { [require('sequelize').Op.gte]: todayStart } },
    });
    if (donationsToday <= 5) {
        reputationService.increaseReputation(donorId, 10).catch(() => {});
        badgeService.checkAndAwardBadges(donorId, 'DONATION_CREATED').catch(() => {});
    }

    return Donation.findByPk(donation.id, { include: [DONOR_INCLUDE] });
}

async function getAllDonations(filters = {}) {
    const { lat, lng, radius, category, pickupType, isUrgent } = filters;

    // With distance filtering (Haversine)
    if (lat && lng && radius) {
        const haversine = `
      (6371 * ACOS(
        COS(RADIANS(:lat)) * COS(RADIANS(latitude)) *
        COS(RADIANS(longitude) - RADIANS(:lng)) +
        SIN(RADIANS(:lat)) * SIN(RADIANS(latitude))
      ))
    `;

        const whereClauses = [`status = 'available'`, `isHidden = 0`, `latitude IS NOT NULL`, `longitude IS NOT NULL`];
        const replacements = { lat: parseFloat(lat), lng: parseFloat(lng), radius: parseFloat(radius) };

        if (category) { whereClauses.push(`category = :category`); replacements.category = category; }
        if (pickupType) { whereClauses.push(`pickupType = :pickupType`); replacements.pickupType = pickupType; }
        if (isUrgent !== undefined) {
            whereClauses.push(`isUrgent = :isUrgent`);
            replacements.isUrgent = (isUrgent === 'true' || isUrgent === true) ? 1 : 0;
        }

        const donations = await sequelize.query(
            `SELECT donations.*,
              users.id AS donorId_user,
              users.name AS donor_name,
              users.avatar AS donor_avatar,
              users.reputationScore AS donor_reputationScore,
              users.isFoodSaver AS donor_isFoodSaver,
              ${haversine} AS distance_km
       FROM donations
       JOIN users ON users.id = donations.donorId
       WHERE ${whereClauses.join(' AND ')}
       HAVING distance_km <= :radius
       ORDER BY distance_km ASC`,
            { replacements, type: sequelize.QueryTypes.SELECT }
        );

        return donations.map((d) => ({
            ...d,
            distance_km: parseFloat(d.distance_km).toFixed(2),
            markerColor: getMarkerColor(d.category, d.isUrgent),
            donor: {
                id: d.donorId_user,
                name: d.donor_name,
                avatar: d.donor_avatar,
                reputationScore: d.donor_reputationScore,
                isFoodSaver: d.donor_isFoodSaver,
            },
        }));
    }

    // Without distance filtering
    const where = { status: 'available', isHidden: false };
    if (category) where.category = category;
    if (pickupType) where.pickupType = pickupType;
    if (isUrgent !== undefined) where.isUrgent = isUrgent === 'true' || isUrgent === true;

    const donations = await Donation.findAll({
        where,
        include: [DONOR_INCLUDE],
        order: [['createdAt', 'DESC']],
    });
    return donations.map((d) => ({
        ...d.toJSON(),
        markerColor: getMarkerColor(d.category, d.isUrgent),
    }));
}

async function getAllDonationsWithStatus(filters = {}) {
    const where = {};
    const VALID_STATUSES = ['available', 'reserved', 'completed', 'expired', 'cancelled'];

    if (filters.status && VALID_STATUSES.includes(filters.status)) where.status = filters.status;
    if (filters.category) where.category = filters.category;
    if (filters.pickupType) where.pickupType = filters.pickupType;
    if (filters.isUrgent !== undefined) where.isUrgent = filters.isUrgent === 'true' || filters.isUrgent === true;
    if (filters.isHidden !== undefined) where.isHidden = filters.isHidden === 'true' || filters.isHidden === true;

    const p = parseInt(filters.page, 10) || 1;
    const l = parseInt(filters.limit, 10) || 20;
    const offset = (p - 1) * l;

    const { count, rows } = await Donation.findAndCountAll({
        where,
        include: [DONOR_INCLUDE],
        order: [['createdAt', 'DESC']],
        limit: l,
        offset,
    });

    return {
        donations: rows,
        pagination: { total: count, page: p, limit: l, totalPages: Math.ceil(count / l) },
    };
}

async function getDonationById(id, { admin = false } = {}) {
    const where = { id };
    if (!admin) where.isHidden = false;
    const donation = await Donation.findOne({ where, include: [DONOR_INCLUDE] });
    if (!donation) throw Object.assign(new Error('Donation not found'), { status: 404 });
    return donation;
}

async function getMyDonations(donorId) {
    return Donation.findAll({ where: { donorId }, include: [DONOR_INCLUDE], order: [['createdAt', 'DESC']] });
}

async function updateDonation(id, donorId, data) {
    const donation = await Donation.findByPk(id);
    if (!donation) throw Object.assign(new Error('Donation not found'), { status: 404 });
    if (donation.donorId !== donorId) throw Object.assign(new Error('You are not allowed to update this donation'), { status: 403 });
    if (donation.status !== 'available') throw Object.assign(new Error('You can only update available donations'), { status: 400 });

    const update = {};
    if (data.title !== undefined)         update.title = data.title;
    if (data.description !== undefined)   update.description = data.description;
    if (data.category !== undefined)      update.category = data.category;
    if (data.quantity !== undefined)      update.quantity = data.quantity;
    if (data.isUrgent !== undefined)      update.isUrgent = data.isUrgent;
    if (data.expiresAt !== undefined)     update.expiresAt = data.expiresAt;
    if (data.pickupAddress !== undefined) update.pickupAddress = data.pickupAddress;
    if (data.pickupType !== undefined)    update.pickupType = data.pickupType;
    if (data.latitude !== undefined)      update.latitude = data.latitude;
    if (data.longitude !== undefined)     update.longitude = data.longitude;

    await donation.update(update);
    return Donation.findByPk(id, { include: [DONOR_INCLUDE] });
}

async function cancelDonation(id, donorId) {
    const donation = await Donation.findByPk(id);
    if (!donation) throw Object.assign(new Error('Donation not found'), { status: 404 });
    if (donation.donorId !== donorId) throw Object.assign(new Error('You are not allowed to cancel this donation'), { status: 403 });
    if (donation.status !== 'available') throw Object.assign(new Error('You can only cancel available donations'), { status: 400 });

    await donation.update({ status: 'cancelled' });
    return { message: 'Donation canceled successfully' };
}

async function completeDonation(id, donorId) {
    const donation = await Donation.findByPk(id);
    if (!donation) throw Object.assign(new Error('Donation not found'), { status: 404 });
    if (donation.donorId !== donorId) throw Object.assign(new Error('You are not allowed to complete this donation'), { status: 403 });
    if (donation.status !== 'reserved') throw Object.assign(new Error('You can only complete reserved donations'), { status: 400 });

    await donation.update({ status: 'completed', completedAt: new Date() });

    // +5 pts for donor when donation is picked up
    reputationService.increaseReputation(donorId, 5).catch(() => {});

    return { message: 'Donation completed successfully' };
}

async function setDonationVisibility(id, isHidden) {
    const donation = await Donation.findByPk(id);
    if (!donation) throw Object.assign(new Error('Donation not found'), { status: 404 });
    await donation.update({ isHidden });
    return Donation.findByPk(id, { include: [DONOR_INCLUDE] });
}

async function getDonationReservations(donationId, donorId) {
    const { Reservation, User } = require('../models');
    const donation = await Donation.findByPk(donationId);
    if (!donation) throw Object.assign(new Error('Donation not found'), { status: 404 });
    if (donation.donorId !== donorId) throw Object.assign(new Error('Forbidden'), { status: 403 });

    const reservations = await Reservation.findAll({
        where: { donationId },
        include: [{ model: User, as: 'beneficiary', attributes: ['id', 'name', 'email', 'avatar'] }],
        order: [['createdAt', 'DESC']],
    });
    return reservations;
}

module.exports = { createDonation, getAllDonations, getAllDonationsWithStatus, getDonationById, getMyDonations, updateDonation, cancelDonation, completeDonation, setDonationVisibility, getDonationReservations };