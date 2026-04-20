'use strict';

const donationService = require('../services/donation.service');



const createDonation = async(req , res , next)=>{
    try{
        const donation = await donationService.createDonation(req.user.sub,req.body,req.file);
        return res.status(201).json({success:true,message:'Donation created successfully',data:{ donation }});

    }catch(err){
        next(err);
    }
};


const getAllDonationsWithStatus = async(req,res,next)=>{
    try{
        const result = await donationService.getAllDonationsWithStatus(req.query);
        return res.status(200).json({success:true,data:result});
    }catch(err){
        next(err);
    }
};

const getAllDonations = async(req,res,next)=>{
    try{
        const donations = await donationService.getAllDonations(req.query);
        return res.status(200).json({success:true,data:{donations}});
    }catch(err){
        next(err);
    }
};

const getDonationById = async(req,res,next)=>{
    try{
        const donation = await donationService.getDonationById(req.params.id);
        return res.status(200).json({success:true,data:{donation}});
    }catch(err){
        next(err);
    }
};


const getMyDonations = async (req , res , next)=>{
    try{
        const donations = await donationService.getMyDonations(req.user.sub);
        return res.status(200).json({success:true, data:{donations}});

    }catch(err){
        next(err);
    }
};

const updateDonation = async(req,res,next)=>{
    try{
        const donation = await donationService.updateDonation(req.params.id, req.user.sub, req.body);
        return res.status(200).json({success:true,message:'Donation updated successfully',data:{donation}});


    }catch(err){

        next(err);
    }
};

const cancelDonation = async(req,res,next)=>{
    try{
        const result = await donationService.cancelDonation(req.params.id, req.user.sub);
        return res.status(200).json({success:true,message:result.message});
    }catch(err){
        next(err);
    }
};
const completeDonation = async(req,res,next)=>{
    try{
        const result = await donationService.completeDonation(req.params.id, req.user.sub);
        return res.status(200).json({success:true,message:result.message});
    }catch(err){
        next(err);
    }
};

const getDonationReservations = async (req, res, next) => {
    try {
        const reservations = await donationService.getDonationReservations(req.params.id, req.user.sub);
        return res.status(200).json({ success: true, data: { reservations } });
    } catch (err) { next(err); }
};

module.exports ={
    createDonation,
    getAllDonations,
    getAllDonationsWithStatus,
    getDonationById,
    getMyDonations,
    updateDonation,
    cancelDonation,
    completeDonation,
    getDonationReservations,
};
