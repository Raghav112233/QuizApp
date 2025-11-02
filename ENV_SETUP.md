# Environment Variables Setup

If `.env.example` is not available, create a `.env` file with the following content:

```
# Server Configuration
PORT=4000

# MongoDB Connection
# For local MongoDB: mongodb://localhost:27017/quizapp
# For MongoDB Atlas: mongodb+srv://username:password@cluster.mongodb.net/quizapp
MONGO_URI=

# JWT Secrets
# Generate secure secrets using: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# Run this command twice and paste each output into the respective secret fields below
JWT_ACCESS_SECRET=
JWT_REFRESH_SECRET=

# Token Expiration
ACCESS_TOKEN_EXPIRES=15m
REFRESH_TOKEN_EXPIRES=7d

# Cookie Configuration
COOKIE_DOMAIN=localhost
COOKIE_SECURE=false
```

## Quick Setup Commands

1. **Create .env file:**
   ```bash
   # Windows (PowerShell)
   New-Item -Path .env -ItemType File
   
   # Linux/macOS
   touch .env
   ```

2. **Generate JWT Secrets:**
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
   Run this twice and copy outputs to JWT_ACCESS_SECRET and JWT_REFRESH_SECRET

3. **Fill in MONGO_URI:**
   - Local: `mongodb://localhost:27017/quizapp`
   - Atlas: `mongodb+srv://username:password@cluster.mongodb.net/quizapp`

