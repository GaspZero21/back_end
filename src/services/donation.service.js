'use strict';

const {Donation , User} = require('../models');
const { sequelize } = require('../models');
const { Op } = require('sequelize');
const path =  require('path') ;

const DONOR_INCLUDE = {
    model:User,
    as:'donor',
    attributes:['id','name','avatar','reputationScore','isFoodSaver']
}

async function createDonation(donorId, data ,file){
    if (!file){
        throw Object.assign(new Error('photo is required'),{status:400});
    }
    const photoUrl = `uploads/donations/${file.filename}`;
    const donation = await Donation.create({
        donorId,
        title:data.title,
        description:data.description,
        category:data.category,
        quantity:data.quantity,
        isUrgent:data.isUrgent,
        expiresAt:data.expiresAt,
        pickupAddress:data.pickupAddress,
        pickupType:data.pickupType,
        latitude:data.latitude,
        longitude:data.longitude,
        photoUrl
    });
    return Donation.findByPk(donation.id , {include :[DONOR_INCLUDE]});

}

async function getAllDonations(filters = {}) {
  const { lat, lng, radius, category, pickupType, isUrgent } = filters;

  //With distance filtering
  if (lat && lng && radius) {
    const haversine = `
      (6371 * ACOS(
        COS(RADIANS(:lat)) * COS(RADIANS(latitude)) *
        COS(RADIANS(longitude) - RADIANS(:lng)) +
        SIN(RADIANS(:lat)) * SIN(RADIANS(latitude))
      ))
    `;

    const where = [`status = 'available'`, `latitude IS NOT NULL`, `longitude IS NOT NULL`];
    const replacements = { lat: parseFloat(lat), lng: parseFloat(lng), radius: parseFloat(radius) };

    if (category)              where.push(`category = :category`);
    if (pickupType)            where.push(`pickupType = :pickupType`);
    if (isUrgent !== undefined) where.push(`isUrgent = :isUrgent`);

    if (category)   replacements.category = category;
    if (pickupType) replacements.pickupType = pickupType;
    if (isUrgent !== undefined) replacements.isUrgent = (isUrgent === 'true' || isUrgent === true) ? 1 : 0;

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
       WHERE ${where.join(' AND ')}
       HAVING distance_km <= :radius
       ORDER BY distance_km ASC`,
      {
        replacements,
        type: sequelize.QueryTypes.SELECT,
      }
    );

    return donations.map((d) => ({
      ...d,
      distance_km: parseFloat(d.distance_km).toFixed(2),
      donor: {
        id: d.donorId_user,
        name: d.donor_name,
        avatar: d.donor_avatar,
        reputationScore: d.donor_reputationScore,
        isFoodSaver: d.donor_isFoodSaver,
      },
    }));
  }
  //without
  const where = { status: 'available' };
  if (category)              where.category = category;
  if (pickupType)            where.pickupType = pickupType;
  if (isUrgent !== undefined) where.isUrgent = isUrgent === 'true' || isUrgent === true;

  return Donation.findAll({
    where,
    include: [DONOR_INCLUDE],
    order: [['createdAt', 'DESC']],
  });

}
 
//when the user click on the donation to see details
async function getDonationById(id){
    const donations = await Donation.findByPk(id,{include:[DONOR_INCLUDE]});
    if (!donations) throw Object.assign(new Error ('Donation not found'),{status :404});
    return donations;

}

async function getMyDonations(donorId){
    const donations = await Donation.findAll({where:{donorId},include:[DONOR_INCLUDE],order:[['createdAt','DESC']] });
    return donations;
}

async function updateDonation(id, donorId,data){
    const donation = await Donation.findByPk(id);
    if(!donation) throw Object.assign(new Error ('Donation not found'),{status:404});
    if(donation.donorId !== donorId) throw Object.assign(new Error('You are not allowed to update this donation'),{status:403});
    if(donation.status !== 'available') throw Object.assign(new Error('You can only update available donations'),{status:400});
    const update={};
    if (data.title!==undefined)         update.title=data.title;
    if (data.description!== undefined)   update.description=data.description;
    if (data.category!== undefined)      update.category=data.category;
    if (data.quantity!== undefined)      update.quantity=data.quantity;
    if (data.isUrgent!== undefined)      update.isUrgent=data.isUrgent;
    if (data.expiresAt!== undefined)     update.expiresAt=data.expiresAt;
    if (data.pickupAddress!== undefined) update.pickupAddress=data.pickupAddress;
    if (data.pickupType!== undefined)    update.pickupType=data.pickupType;
    if (data.latitude!== undefined)      update.latitude=data.latitude;
    if (data.longitude!== undefined)     update.longitude=data.longitude;
  await donation.update(update);
return Donation.findByPk(id,{include:[DONOR_INCLUDE]});
}


async function cancelDonation(id,donorId){
    const donation = await Donation.findByPk(id);

    if (!donation) throw Object.assign(new Error ('Donation not found'),{status:404});
    if (donation.donorId !== donorId) throw Object.assign(new Error('You are not allowed to cancel this donation'),{status:403});
    if (donation.status !== 'available') throw Object.assign(new Error('You can only cancel available donations'),{status:400});

    await donation.update({status:'cancelled'});
    return {message:'Donation canceled successfully'};

}

async function completeDonation(id,donorId){
    const donation = await Donation.findByPk(id);

    if (!donation) throw Object.assign(new Error ('Donation not found'),{status:404});
    if (donation.donorId !== donorId) throw Object.assign(new Error('You are not allowed to complete this donation'),{status:403});
    if (donation.status !== 'reserved') throw Object.assign(new Error('You can only complete reserved donations'),{status:400});
    await donation.update({status:'completed', completedAt: new Date()});
    return {message:'Donation completed successfully'};
}

module.exports={createDonation,getAllDonations,getDonationById,getMyDonations,updateDonation,cancelDonation,completeDonation};
