# Use a Node.js base image
FROM node:18-alpine

# Set the working directory inside the container
WORKDIR /usr/src/app

# Copy package.json and package-lock.json to install dependencies
COPY package*.json ./

# Install application dependencies (optimized for production)
RUN npm ci --only=production && npm cache clean --force

# Copy environment files
COPY docker.env .env

# Copy the rest of the application code
COPY . .

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Change ownership of the app directory
RUN chown -R nodejs:nodejs /usr/src/app
USER nodejs

# Expose the port your Express app listens on
EXPOSE 3000

# Command to start the Express application
CMD ["npm", "start"]