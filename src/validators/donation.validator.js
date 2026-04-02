'use strict';
const {body,validationResult} = require('express-validator');

const categories = ['fruits_vegetables','dry_goods','cooked_meal','dairy','bakery','other'];
const pickupType = ['home', 'public_place'];

const handleValidationErrors =(req,res,next)=>{
    const errors = validationResult(req);
    if(!errors.isEmpty()){
        return res.status(422).json({
            success : false,
            message :'Validation failed',
            errors :errors.array().map((e)=>({field: e.path,message:e.msg })),
        });
    }
next();

};

const createDonationRules =[
    body('title')
    .trim()
    .notEmpty().withMessage('Title is required')
    .isLength({min:3,max:255}).withMessage('Title must be between 3 and 255 characters'),
    
    body('description')
    .optional()
    .trim()
    .isLength({max:1000}).withMessage('Description cannot exceed 1000 characters'),

    body('category')
    .trim()
    .notEmpty().withMessage('Category is required')
    .isIn(categories).withMessage(`Category must be one of : ${categories.join(', ')}`),

    body('quantity')
    .trim()
    .notEmpty().withMessage('Quantity is required')
    .isLength({max:100}).withMessage('Description cannot exceed 100 characters'),

    body('isUrgent')
    .optional()
    .isBoolean().withMessage('isUrgent must be a boolean value'),

    body('expiresAt')
    .optional()
    .isISO8601().withMessage('expiresAt must be a valid date')
    .custom((value)=>{
        if(new Date(value) <= new Date()){
            throw new Error('expiresAt must be a future date');
        }
        return true;
    }),

    body('pickupAddress')
    .trim()
    .notEmpty().withMessage('Pickup address is required')
    .isLength({max:255}).withMessage('Pickup address cannot exceed 255 characters'),

    body('pickupType')
    .trim()
    .notEmpty().withMessage('Pickup type is required')
    .isIn(pickupType).withMessage(`Pickup type must be one of : ${pickupType.join(', ')}`),

    body('latitude')
    .optional()
    .isFloat({min:-90 , max :90}).withMessage('Latitude must be between -90 and 90'),

    body('longitude')
    .optional()
    .isFloat({min:-180 , max :180}).withMessage('Longitude must be between -180 and 180'),
]

   
const updateDonationRules =[
    body('title')
    .optional({values : 'falsy'})
    .trim()
    .notEmpty().withMessage('Title cannot be empty')
    .isLength({min:3,max:255}).withMessage('Title must be between 3 and 255 characters'),

    body('description')
    .optional()
    .trim()
    .isLength({max:1000}).withMessage('Description cannot exceed 1000 characters'),

    body('category')
    .optional({values : 'falsy'})
    .trim()
    .notEmpty().withMessage('Category cannot be empty')
    .isIn(categories).withMessage(`Category must be one of : ${categories.join(', ')}`),  
    
    body('quantity')
    .optional({values : 'falsy'})
    .trim()
    .notEmpty().withMessage('Quantity cannot be empty')
    .isLength({max:100}).withMessage('Description cannot exceed 100 characters'),

    body('isUrgent')
    .optional()
    .isBoolean().withMessage('isUrgent must be a boolean value'),

    body('expiresAt')
    .optional()
    .isISO8601().withMessage('expiresAt must be a valid date')      
    .custom((value)=>{
        if(new Date(value) <= new Date()){
            throw new Error('expiresAt must be a future date');
        }       return true;                    
    }),

    body('pickupAddress')
    .optional({values : 'falsy'})
    .trim()
    .notEmpty().withMessage('Pickup address cannot be empty')
    .isLength({max:255}).withMessage('Pickup address cannot exceed 255 characters'),    


    body('pickupType')
    .optional({values : 'falsy'})
    .trim()
    .notEmpty().withMessage('Pickup type cannot be empty')
    .isIn(pickupType).withMessage(`Pickup type must be one of : ${pickupType.join(', ')}`),


    body('latitude')
    .optional()
    .isFloat({min:-90 , max :90}).withMessage('Latitude must be between -90 and 90'),   

    body('longitude')
    .optional()
    .isFloat({min:-180 , max :180}).withMessage('Longitude must be between -180 and 180'),      
    

]

module.exports ={
    validateCreateDonation :[...createDonationRules,handleValidationErrors],
    validateUpdateDonation :[...updateDonationRules,handleValidationErrors],
}