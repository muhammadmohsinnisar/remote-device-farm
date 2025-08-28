#!/bin/bash

# Remote Device Farm Startup Script
echo "🚀 Remote Device Farm - Starting..."
echo "=================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js is not installed. Please install Node.js first.${NC}"
    echo -e "${YELLOW}Visit: https://nodejs.org${NC}"
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo -e "${RED}❌ npm is not installed. Please install npm first.${NC}"
    exit 1
fi

# Check if ADB is available
if ! command -v adb &> /dev/null; then
    echo -e "${YELLOW}⚠️  ADB not found in PATH. Install Android SDK or platform-tools.${NC}"
    echo -e "${YELLOW}   You can still run the server, but device detection won't work.${NC}"
fi

# Check if scrcpy is available
if ! command -v scrcpy &> /dev/null; then
    echo -e "${YELLOW}⚠️  scrcpy not found. Screen sharing will not work.${NC}"
    echo -e "${YELLOW}   Install with: brew install scrcpy (macOS)${NC}"
fi

echo -e "${BLUE}📦 Installing dependencies...${NC}"

# Install root dependencies
if [ ! -d "node_modules" ]; then
    npm install
fi

# Install client dependencies
if [ ! -d "client/node_modules" ]; then
    echo -e "${BLUE}📦 Installing client dependencies...${NC}"
    cd client && npm install && cd ..
fi

echo -e "${GREEN}✅ Dependencies installed!${NC}"
echo ""
echo -e "${BLUE}🌐 Starting Remote Device Farm...${NC}"
echo -e "${GREEN}   Frontend: http://localhost:3000${NC}"
echo -e "${GREEN}   Backend:  http://localhost:3001${NC}"
echo -e "${GREEN}   API:      http://localhost:3001/api${NC}"
echo ""
echo -e "${YELLOW}💡 Connect Android devices via USB and enable USB debugging!${NC}"
echo -e "${YELLOW}💡 Press Ctrl+C to stop the server${NC}"
echo ""

# Start the development servers
npm run dev
