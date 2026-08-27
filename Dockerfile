# Use Amazon Public ECR mirror for Node base image to bypass Docker Hub's 429 Rate Limits
FROM public.ecr.aws/docker/library/node:22-alpine

WORKDIR /app

# Install dependencies
COPY package.json package-lock.json ./
COPY prisma ./prisma/
RUN npm install

# Copy project files
COPY . .

# Build the production Next.js application
RUN npm run build

# Expose Next.js server port
EXPOSE 3000

# Start the production server with automatic schema push and seeding
CMD ["sh", "-c", "npx prisma db push && npx prisma db seed && npm run start"]
