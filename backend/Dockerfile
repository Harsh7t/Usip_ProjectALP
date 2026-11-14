FROM node:20-alpine

WORKDIR /app

# Copy package files and install dependencies
COPY package*.json ./
RUN npm ci --omit=dev

# Copy the rest of the backend code
COPY . .

# Run as the unprivileged node user; it only needs to write uploads/temp files.
ENV NODE_ENV=production
RUN mkdir -p storage public/uploads && chown -R node:node storage public
USER node

# Expose the application port (assuming 8000 based on standard setup and previous context)
EXPOSE 8000

# Start the application using standard node rather than nodemon for production
CMD ["node", "--experimental-json-modules", "./src/index.js"]
