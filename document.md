backend/
├── .env.example
├── .gitignore
├── package.json
└── src/
    ├── app.js
    ├── server.js
    ├── config/
    │   ├── database.js
    │   └── jwt.js
    ├── models/
    │   ├── index.js
    │   ├── User.js
    │   └── RefreshToken.js
    ├── services/
    │   ├── auth.service.js
    │   └── token.service.js
    ├── validators/
    │   └── auth.validator.js
    ├── middlewares/
    │   ├── auth.middleware.js
    │   ├── rbac.middleware.js
    │   └── error.middleware.js
    ├── controllers/
    │   └── auth.controller.js
    ├── routes/
    │   └── auth.routes.js
    └── scripts/
        └── syncDb.js


# 1. Install dependencies
npm install

# 2. Copy and fill in environment variables
cp .env.example .env

# 3. Run the server
npm run dev


API Endpoints:

Method	Endpoint	Auth	Description
POST	/api/v1/auth/register	—	Register new user
POST	/api/v1/auth/login	—	Login
POST	/api/v1/auth/refresh	—	Rotate refresh token
POST	/api/v1/auth/logout	Bearer	Revoke refresh token
GET	/api/v1/auth/me	Bearer	Get current user

const { authenticateToken } = require('../middlewares/auth.middleware');
const { authorizeRoles } = require('../middlewares/rbac.middleware');

router.get('/admin-panel', authenticateToken, authorizeRoles('ADMIN'), handler);
router.get('/food-dashboard', authenticateToken, authorizeRoles('ADMIN', 'FOOD_SAVER'), handler);
