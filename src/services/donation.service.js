'use strict';

const {Donation , User} = require('../models');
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

async function getAllDonations(filters={}){
    const where ={status:'available'};
    if (filters.category)  where.category = filters.category;
    if (filters.pickupType) where.pickupType = filters.pickupType;
    if (filters.isUrgent !== undefined){  where.isUrgent = filters.isUrgent === 'true'|| filters.isUrgent===true ;}

    const donations = await Donation.findAll({where,include:[DONOR_INCLUDE],order:[['createdAt','DESC']]});
    return donations;
}

async function getAllDonationsWithStatus(filters = {}) {
    const where = {};
    const VALID_STATUSES = ['available', 'reserved', 'completed', 'expired', 'cancelled'];

    if (filters.status && VALID_STATUSES.includes(filters.status)) where.status = filters.status;
    if (filters.category) where.category = filters.category;
    if (filters.pickupType) where.pickupType = filters.pickupType;
    if (filters.isUrgent !== undefined) where.isUrgent = filters.isUrgent === 'true' || filters.isUrgent === true;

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

module.exports={createDonation,getAllDonations,getAllDonationsWithStatus,getDonationById,getMyDonations,updateDonation,cancelDonation,completeDonation};
