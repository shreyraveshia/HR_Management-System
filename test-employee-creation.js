const axios = require('axios');

const testData = {
    email: 'test.debug4@dayflow.com',
    password: 'Test@123456',
    personalDetails: {
        firstName: 'Debug',
        lastName: 'Test',
        phone: '+91 9876543210'
    },
    jobDetails: {
        department: 'Engineering',
        designation: 'Software Engineer',
        joiningDate: '2026-02-01'
    },
    role: 'employee'
};

axios.post('http://localhost:5000/api/auth/signup', testData)
    .then(response => {
        console.log('SUCCESS:', JSON.stringify(response.data, null, 2));
    })
    .catch(error => {
        console.log('ERROR:', JSON.stringify(error.response?.data || error.message, null, 2));
    });
