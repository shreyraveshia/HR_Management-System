
const axios = require('axios');

const testLimit = async () => {
    try {
        // We need a token to access /api/users, but let's see if we get a 401 or a 400.
        // If we get a 400 with "Limit must be between 1 and 100", the validation is still old.
        // If we get a 401, it means validation passed and it reached the auth middleware.
        const response = await axios.get('http://localhost:5000/api/users', {
            params: { limit: 1000 }
        });
        console.log('Response Status:', response.status);
    } catch (error) {
        if (error.response) {
            console.log('Error Status:', error.response.status);
            console.log('Error Data:', JSON.stringify(error.response.data, null, 2));
        } else {
            console.error('Error:', error.message);
        }
    }
};

testLimit();
