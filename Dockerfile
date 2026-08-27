# Use Amazon Public ECR mirror for Node base image to bypass Docker Hub's 429 Rate Limits
FROM public.ecr.aws/docker/library/node:22-alpine

WORKDIR /app

# Install dependencies
COPY package.json package-lock.json ./
RUN npm install

# Copy project files
COPY . .

# Generate Prisma Client types and build the production Next.js application
RUN npx prisma generate
RUN npm run build

# Expose Next.js server port
EXPOSE 3000

# Start the production server
CMD ["npm", "run", "start"]
