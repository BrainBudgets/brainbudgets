const { execSync } = require('child_process');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(query) {
  return new Promise(resolve => rl.question(query, resolve));
}

async function setupDatabase() {
  console.log('🔧 Database Setup for Mental Health App\n');
  
  const host = await question('PostgreSQL Host (default: 192.168.68.81): ') || '192.168.68.81';
  const port = await question('PostgreSQL Port (default: 5432): ') || '5432';
  const username = await question('PostgreSQL Username: ');
  const password = await question('PostgreSQL Password: ');
  const dbName = await question('Database Name (default: mental_health_app): ') || 'mental_health_app';
  
  const databaseUrl = `postgresql://${username}:${password}@${host}:${port}/${dbName}`;
  
  // Update .env files
  const envContent = `# Database Configuration
DATABASE_URL="${databaseUrl}"

# NextAuth Configuration
NEXTAUTH_SECRET="your-secret-key-here-change-in-production"
NEXTAUTH_URL="http://localhost:3001"

# API URL for mobile app
API_URL="http://localhost:3001/api"

# Environment
NODE_ENV="development"`;

  const fs = require('fs');
  const path = require('path');
  
  // Write to root .env
  fs.writeFileSync(path.join(__dirname, '..', '.env'), envContent);
  
  // Write to database package .env
  fs.writeFileSync(
    path.join(__dirname, '..', 'packages', 'database', '.env'),
    `DATABASE_URL="${databaseUrl}"`
  );
  
  console.log('\n✅ Environment files updated');
  
  // Test connection and create database
  console.log('\n🔄 Testing database connection...');
  
  try {
    process.chdir(path.join(__dirname, '..', 'packages', 'database'));
    
    // Generate Prisma Client
    console.log('📦 Generating Prisma Client...');
    execSync('npx prisma generate', { stdio: 'inherit' });
    
    // Push schema to database
    console.log('\n📤 Pushing schema to database...');
    execSync('npx prisma db push', { stdio: 'inherit' });
    
    console.log('\n✅ Database setup complete!');
    console.log('\nYou can now run:');
    console.log('  npm run dev - to start all applications');
    console.log('  npm run dev -w @mental-health/mobile - to start the mobile app');
    console.log('  npm run dev -w @mental-health/therapist-portal - to start the therapist portal');
    console.log('  npm run dev -w @mental-health/admin-portal - to start the admin portal');
    
  } catch (error) {
    console.error('\n❌ Database setup failed:', error.message);
    console.error('\nPlease check your credentials and ensure:');
    console.error('1. PostgreSQL is running at the specified host');
    console.error('2. The user has permission to create databases');
    console.error('3. The network connection is accessible');
  }
  
  rl.close();
}

setupDatabase();