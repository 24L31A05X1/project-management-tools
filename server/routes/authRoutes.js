const express = require('express');

const bcrypt = require('bcryptjs');

const jwt = require('jsonwebtoken');

const User = require('../models/user');

const router = express.Router();


// REGISTER

router.post('/register', async(req,res)=>{

    const {name,email,password} = req.body;

    const userExists =
    await User.findOne({email});

    if(userExists){

        return res.json({
            message:'User already exists'
        });
    }

    const hashedPassword =
    await bcrypt.hash(password,10);

    const user =
    await User.create({

        name,
        email,
        password:hashedPassword
    });

    res.json({

        message:'Registered Successfully'
    });
});


// LOGIN

router.post('/login', async(req,res)=>{

    const {email,password} = req.body;

    const user =
    await User.findOne({email});

    if(!user){

        return res.json({
            message:'User not found'
        });
    }

    const isMatch =
    await bcrypt.compare(
        password,
        user.password
    );

    if(!isMatch){

        return res.json({
            message:'Wrong Password'
        });
    }

    const token =
    jwt.sign(

        {id:user._id},

        'SECRETKEY'
    );

    res.json({

        token,

        user:{
            name:user.name,
            email:user.email
        }
    });
});

module.exports = router;