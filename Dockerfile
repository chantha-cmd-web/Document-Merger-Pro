# Production-ready Dockerfile for Document Merger Pro
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy package descriptors
COPY package*.json ./

# Install packages
RUN npm ci

# Copy full application code
COPY . .

# Build frontend static files and compile Express server with esbuild
RUN npm run build

# Expose ingress port 3000
EXPOSE 3000

# Set production environment flags
ENV NODE_ENV=production
ENV PORT=3000

# Start server
CMD ["npm", "start"]
